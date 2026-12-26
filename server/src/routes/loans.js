const router = require('express').Router();
const { z } = require('zod');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const loanService = require('../services/loanService');

// '2026-02-31' matches the regex but isn't a real day; Date would silently roll it to March 3
function isRealDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
const ymd = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const todayLocal = () => ymd(new Date());
const addDays = (n) => ymd(new Date(Date.now() + n * 864e5));

const STATUS = z.enum(['pending', 'confirmed', 'completed', 'cancelled']);
const idParams = z.object({ id: z.coerce.number().int().positive() });
const createSchema = z.object({
  equipmentId: z.number().int().positive(),
  quantity: z.number().int().positive().max(1000),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'dueDate must be YYYY-MM-DD')
    .refine(isRealDate, 'dueDate is not a real calendar date')
    .refine((d) => !isRealDate(d) || d >= todayLocal(), 'dueDate cannot be in the past')
    .refine((d) => !isRealDate(d) || d <= addDays(365), 'dueDate must be within a year'),
});
const statusSchema = z.object({ status: STATUS });
const listQuery = z.object({
  equipmentId: z.coerce.number().int().positive().optional(),
  status: STATUS.optional(),
});

router.use(authenticate);

// Only students create loans (rule 2)
router.post('/', authorize('student'), validate({ body: createSchema }), async (req, res, next) => {
  try {
    const { loan, stock } = await loanService.createLoan(req.user.id, req.valid.body);
    res.status(201).location(`/loans/${loan.id}`).json({ loan, stock });
  } catch (e) { next(e); }
});

// Students: only their own. Staff/admin: all, with optional filters.
router.get('/', validate({ query: listQuery }), async (req, res, next) => {
  try {
    res.json(await loanService.listLoans(req.user, req.valid.query));
  } catch (e) { next(e); }
});

router.get('/:id', validate({ params: idParams }), async (req, res, next) => {
  try {
    res.json(await loanService.getLoan(req.user, req.valid.params.id));
  } catch (e) { next(e); }
});

// Status transitions (rule 4). Students may only cancel their own.
router.patch('/:id/status', validate({ params: idParams, body: statusSchema }), async (req, res, next) => {
  try {
    res.json(await loanService.changeStatus(req.user, req.valid.params.id, req.valid.body.status));
  } catch (e) { next(e); }
});

// Convenience alias: DELETE /loans/:id == cancel
router.delete('/:id', validate({ params: idParams }), async (req, res, next) => {
  try {
    res.json(await loanService.changeStatus(req.user, req.valid.params.id, 'cancelled'));
  } catch (e) { next(e); }
});

module.exports = router;
// Shared with /api/v1 so both versions validate a loan the same way
module.exports.createSchema = createSchema;
