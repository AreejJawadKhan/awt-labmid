const { pool } = require('../db');
const { HttpError } = require('../errors');
const cache = require('../cache');
const { emitAvailabilityChanged, emitLoanChanged } = require('../socket');

// Forward-only state machine (rule 4)
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};
// Units go back to the shelf when the loan ends
const RELEASES_UNITS = new Set(['cancelled', 'completed']);

const LOAN_SELECT = `
  SELECT l.*, e.name AS equipment_name, u.name AS user_name, u.email AS user_email
  FROM loans l
  JOIN equipment e ON e.id = l.equipment_id
  JOIN users u     ON u.id = l.user_id`;

async function withTransaction(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const result = await fn(c);
    await c.query('COMMIT');
    return result;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

async function loadLoan(id) {
  const r = await pool.query(`${LOAN_SELECT} WHERE l.id = $1`, [id]);
  return r.rows[0];
}

/** Rule 5: atomic conditional decrement -> 409 when not enough units are left. */
async function createLoan(userId, { equipmentId, quantity, dueDate }) {
  const { loanId, stock } = await withTransaction(async (c) => {
    const r = await c.query(
      `UPDATE equipment SET available_qty = available_qty - $1, updated_at = now()
       WHERE id = $2 AND available_qty >= $1
       RETURNING id, available_qty, total_qty`,
      [quantity, equipmentId]
    );
    if (r.rowCount === 0) {
      const exists = await c.query('SELECT available_qty FROM equipment WHERE id = $1', [equipmentId]);
      if (exists.rowCount === 0) throw new HttpError(404, 'EQUIPMENT_NOT_FOUND', 'Equipment not found');
      throw new HttpError(409, 'INSUFFICIENT_UNITS', 'Not enough units left',
        { requested: quantity, available: exists.rows[0].available_qty });
    }
    const loan = await c.query(
      `INSERT INTO loans(equipment_id, user_id, quantity, due_date, status)
       VALUES ($1, $2, $3, $4, 'pending') RETURNING id`,
      [equipmentId, userId, quantity, dueDate]
    );
    return { loanId: loan.rows[0].id, stock: r.rows[0] };
  });

  // After COMMIT: invalidate cache, then push live events
  await cache.invalidateEquipment(equipmentId);
  const loan = await loadLoan(loanId);
  emitAvailabilityChanged(stock);
  emitLoanChanged(loan, 'created');
  return { loan, stock };
}

/**
 * Students may only cancel their own loans. Staff/admin may make any allowed transition.
 * Invalid transitions (e.g. completed -> pending) return 409.
 */
async function changeStatus(user, loanId, newStatus) {
  const isStaff = user.role === 'staff' || user.role === 'admin';

  const { stock } = await withTransaction(async (c) => {
    const r = await c.query('SELECT * FROM loans WHERE id = $1 FOR UPDATE', [loanId]);
    const loan = r.rows[0];
    // Hide other people's loans from students (404, not 403)
    if (!loan || (!isStaff && loan.user_id !== user.id)) {
      throw new HttpError(404, 'LOAN_NOT_FOUND', 'Loan not found');
    }
    if (!isStaff && newStatus !== 'cancelled') {
      throw new HttpError(403, 'FORBIDDEN', 'Students can only cancel their own loans');
    }
    if (!TRANSITIONS[loan.status].includes(newStatus)) {
      throw new HttpError(409, 'INVALID_TRANSITION', `Cannot move loan from ${loan.status} to ${newStatus}`,
        { from: loan.status, to: newStatus, allowed: TRANSITIONS[loan.status] });
    }
    await c.query('UPDATE loans SET status = $1, updated_at = now() WHERE id = $2', [newStatus, loanId]);

    let stock = null;
    if (RELEASES_UNITS.has(newStatus)) {
      const s = await c.query(
        `UPDATE equipment SET available_qty = available_qty + $1, updated_at = now()
         WHERE id = $2 RETURNING id, available_qty, total_qty`,
        [loan.quantity, loan.equipment_id]
      );
      stock = s.rows[0];
    }
    return { stock };
  });

  const loan = await loadLoan(loanId);
  if (stock) {
    await cache.invalidateEquipment(stock.id);
    emitAvailabilityChanged(stock);
  }
  emitLoanChanged(loan, 'status');
  return loan;
}

/** Rule 2/3: students see only their own loans; staff see all, optionally filtered. */
async function listLoans(user, { equipmentId, status } = {}) {
  const where = [];
  const params = [];
  if (user.role === 'student') {
    params.push(user.id);
    where.push(`l.user_id = $${params.length}`);
  }
  if (equipmentId) {
    params.push(equipmentId);
    where.push(`l.equipment_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`l.status = $${params.length}`);
  }
  const sql = `${LOAN_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY l.created_at DESC`;
  const r = await pool.query(sql, params);
  return r.rows;
}

async function getLoan(user, id) {
  const loan = await loadLoan(id);
  if (!loan || (user.role === 'student' && loan.user_id !== user.id)) {
    throw new HttpError(404, 'LOAN_NOT_FOUND', 'Loan not found');
  }
  return loan;
}

module.exports = { TRANSITIONS, createLoan, changeStatus, listLoans, getLoan };
