const { pool } = require('../db');
const { HttpError } = require('../errors');
const cache = require('../cache');
const { emitAvailabilityChanged } = require('../socket');

const COLUMNS = 'id, name, description, category, total_qty, available_qty, created_at, updated_at';

/** Cache-aside list. Returns { data, hit }. */
async function listEquipment() {
  const key = await cache.getListKey();
  return cache.getOrLoad(key, async () => {
    const r = await pool.query(`SELECT ${COLUMNS} FROM equipment ORDER BY name`);
    return r.rows;
  });
}

/** Cache-aside single item. Returns { data, hit }. */
async function getEquipment(id) {
  const result = await cache.getOrLoad(cache.KEYS.item(id), async () => {
    const r = await pool.query(`SELECT ${COLUMNS} FROM equipment WHERE id = $1`, [id]);
    return r.rows[0] || null;
  });
  if (!result.data) throw new HttpError(404, 'EQUIPMENT_NOT_FOUND', 'Equipment not found');
  return result;
}

async function createEquipment({ name, description = '', category = 'General', totalQty }) {
  const r = await pool.query(
    `INSERT INTO equipment(name, description, category, total_qty, available_qty)
     VALUES ($1, $2, $3, $4, $4) RETURNING ${COLUMNS}`,
    [name, description, category, totalQty]
  );
  const item = r.rows[0];
  await cache.invalidateEquipment(item.id);
  emitAvailabilityChanged(item);
  return item;
}

async function updateEquipment(id, { name, description, category, totalQty }) {
  // Changing total_qty shifts available_qty by the same delta; refuse if units on loan would go negative.
  const r = await pool.query(
    `UPDATE equipment SET
        name          = COALESCE($2, name),
        description   = COALESCE($3, description),
        category      = COALESCE($4, category),
        available_qty = available_qty + (COALESCE($5, total_qty) - total_qty),
        total_qty     = COALESCE($5, total_qty),
        updated_at    = now()
     WHERE id = $1 AND available_qty + (COALESCE($5, total_qty) - total_qty) >= 0
     RETURNING ${COLUMNS}`,
    [id, name ?? null, description ?? null, category ?? null, totalQty ?? null]
  );
  if (r.rowCount === 0) {
    const exists = await pool.query('SELECT total_qty, available_qty FROM equipment WHERE id = $1', [id]);
    if (exists.rowCount === 0) throw new HttpError(404, 'EQUIPMENT_NOT_FOUND', 'Equipment not found');
    const { total_qty, available_qty } = exists.rows[0];
    throw new HttpError(409, 'UNITS_ON_LOAN',
      `Cannot reduce total below units currently on loan (${total_qty - available_qty})`);
  }
  const item = r.rows[0];
  await cache.invalidateEquipment(id);
  emitAvailabilityChanged(item);
  return item;
}

async function deleteEquipment(id) {
  // One statement, so a loan created between a separate check and the delete
  // can't be silently cascaded away. FOR UPDATE on the equipment row serialises
  // with createLoan, which updates that same row.
  const c = await pool.connect();
  let r;
  try {
    await c.query('BEGIN');
    const lock = await c.query('SELECT id FROM equipment WHERE id = $1 FOR UPDATE', [id]);
    if (lock.rowCount === 0) throw new HttpError(404, 'EQUIPMENT_NOT_FOUND', 'Equipment not found');
    const active = await c.query(
      `SELECT COUNT(*)::int AS n FROM loans WHERE equipment_id = $1 AND status IN ('pending','confirmed')`, [id]);
    if (active.rows[0].n > 0) {
      throw new HttpError(409, 'ACTIVE_LOANS', 'Equipment has active loans and cannot be deleted');
    }
    r = await c.query(`DELETE FROM equipment WHERE id = $1 RETURNING ${COLUMNS}`, [id]);
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
  await cache.invalidateEquipment(id);
  emitAvailabilityChanged({ ...r.rows[0], available_qty: 0, deleted: true });
}

module.exports = { listEquipment, getEquipment, createEquipment, updateEquipment, deleteEquipment };
