const router = require('express').Router();
const bcrypt = require('bcrypt');
const { z } = require('zod');
const { pool } = require('../db');
const { HttpError } = require('../errors');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const ROLE = z.enum(['student', 'staff', 'admin']);
const idParams = z.object({ id: z.coerce.number().int().positive() });

router.use(authenticate, authorize('admin'));

router.get('/', async (_req, res, next) => {
  try {
    const r = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY id');
    res.json(r.rows);
  } catch (e) { next(e); }
});

// Admin creates staff/admin accounts directly
router.post('/', validate({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(6),
    role: ROLE,
  }),
}), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.valid.body;
    const hash = await bcrypt.hash(password, 10);
    const r = await pool.query(
      'INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',
      [name, email, hash, role]);
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return next(new HttpError(409, 'EMAIL_TAKEN', 'Email is already registered'));
    next(e);
  }
});

router.patch('/:id/role', validate({ params: idParams, body: z.object({ role: ROLE }) }), async (req, res, next) => {
  try {
    const r = await pool.query('UPDATE users SET role=$1 WHERE id=$2 RETURNING id,name,email,role',
      [req.valid.body.role, req.valid.params.id]);
    if (r.rowCount === 0) throw new HttpError(404, 'USER_NOT_FOUND', 'User not found');
    res.json(r.rows[0]);
  } catch (e) { next(e); }
});

module.exports = router;
