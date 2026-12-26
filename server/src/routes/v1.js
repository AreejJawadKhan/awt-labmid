// Lab final API contract. Reuses the midterm services, so the loan rules are unchanged.
// Differences from the unversioned routes: username login, public paginated catalogue,
// and 422 (not 400) for invalid input.
const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { pool } = require('../db');
const { jwtSecret, jwtExpiresIn } = require('../config');
const { HttpError } = require('../errors');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const loanService = require('../services/loanService');
const { createSchema } = require('./loans');

const parse = (schema, value) => {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  throw new HttpError(422, 'VALIDATION_ERROR', result.error.issues[0].message,
    result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
};
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

const id = z.coerce.number().int().positive().max(2147483647);
const loginSchema = z.object({ username: z.string().trim().toLowerCase().min(1), password: z.string().min(1) });
const listSchema = z.object({
  page: z.coerce.number().int().positive().max(100000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  q: z.string().trim().max(100).default(''),
});
const statusSchema = z.object({ status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']) });

const toResource = (r) => ({
  id: r.id, name: r.name, description: r.description, category: r.category,
  totalQty: r.total_qty, availableQty: r.available_qty,
});
const toBooking = (l) => ({
  id: l.id, resourceId: l.equipment_id, resourceName: l.equipment_name, userName: l.user_name,
  quantity: l.quantity, dueDate: l.due_date, status: l.status, createdAt: l.created_at,
});
const COLUMNS = 'id, name, description, category, total_qty, available_qty';

router.post('/auth/login', wrap(async (req, res) => {
  const { username, password } = parse(loginSchema, req.body);
  const email = username.includes('@') ? username : `${username}@cui.edu.pk`;
  const { rows: [user] } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }
  const accessToken = jwt.sign(
    { sub: String(user.id), role: user.role, name: user.name, email: user.email },
    jwtSecret, { expiresIn: jwtExpiresIn });
  res.json({
    accessToken,
    user: { id: user.id, username, name: user.name, role: user.role === 'student' ? 'student' : 'staff' },
  });
}));

router.get('/resources', wrap(async (req, res) => {
  const { page, limit, q } = parse(listSchema, req.query);
  const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`; // search text is literal, not a LIKE pattern
  const where = 'WHERE name ILIKE $1 OR category ILIKE $1 OR description ILIKE $1';
  const [count, rows] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS n FROM equipment ${where}`, [pattern]),
    pool.query(`SELECT ${COLUMNS} FROM equipment ${where} ORDER BY name, id LIMIT $2 OFFSET $3`,
      [pattern, limit, (page - 1) * limit]),
  ]);
  const total = count.rows[0].n;
  res.json({ data: rows.rows.map(toResource), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}));

router.get('/resources/:id', wrap(async (req, res) => {
  const parsed = id.safeParse(req.params.id);
  const row = parsed.success
    ? (await pool.query(`SELECT ${COLUMNS} FROM equipment WHERE id = $1`, [parsed.data])).rows[0]
    : null;
  if (!row) throw new HttpError(404, 'EQUIPMENT_NOT_FOUND', 'Equipment not found');
  res.json(toResource(row));
}));

router.post('/bookings', authenticate, authorize('student'), wrap(async (req, res) => {
  const body = req.body ?? {};
  const input = parse(createSchema, { equipmentId: body.resourceId, quantity: body.quantity, dueDate: body.dueDate });
  const { loan } = await loanService.createLoan(req.user.id, input);
  res.status(201).location(`/api/v1/bookings/${loan.id}`).json(toBooking(loan));
}));

router.get('/bookings/mine', authenticate, authorize('student'), wrap(async (req, res) => {
  res.json({ data: (await loanService.listLoans(req.user)).map(toBooking) });
}));

// Not in the exam table: the staff page needs a list to act on.
router.get('/bookings', authenticate, authorize('staff', 'admin'), wrap(async (req, res) => {
  res.json({ data: (await loanService.listLoans(req.user)).map(toBooking) });
}));

router.patch('/bookings/:id/status', authenticate, authorize('staff', 'admin'), wrap(async (req, res) => {
  const loanId = parse(id, req.params.id);
  const { status } = parse(statusSchema, req.body);
  res.json(toBooking(await loanService.changeStatus(req.user, loanId, status)));
}));

module.exports = router;
