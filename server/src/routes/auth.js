const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { pool } = require('../db');
const { jwtSecret, jwtExpiresIn } = require('../config');
const { HttpError } = require('../errors');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6).max(100),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

function signToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, name: user.name, email: user.email },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
}
const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

// Public registration always creates a student. Staff/admin are promoted by an admin.
// Open sign-up is off on deployments unless ALLOW_REGISTRATION=true
const registrationOpen = (_req, _res, next) =>
  process.env.NODE_ENV !== 'production' || process.env.ALLOW_REGISTRATION === 'true'
    ? next()
    : next(new HttpError(403, 'REGISTRATION_CLOSED', 'Registration is closed'));

router.post('/register', registrationOpen, validate({ body: registerSchema }), async (req, res, next) => {
  try {
    const { name, email, password } = req.valid.body;
    const hash = await bcrypt.hash(password, 10);
    const r = await pool.query(
      `INSERT INTO users(name, email, password_hash, role) VALUES ($1, $2, $3, 'student')
       RETURNING id, name, email, role`,
      [name, email, hash]
    );
    const user = r.rows[0];
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (e) {
    if (e.code === '23505') return next(new HttpError(409, 'EMAIL_TAKEN', 'Email is already registered'));
    next(e);
  }
});

router.post('/login', validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const { email, password } = req.valid.body;
    const r = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = r.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

module.exports = router;
