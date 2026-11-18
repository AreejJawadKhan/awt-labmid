const router = require('express').Router();
const { z } = require('zod');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const equipmentService = require('../services/equipmentService');
const loanService = require('../services/loanService');

const idParams = z.object({ id: z.coerce.number().int().positive() });
const createSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().max(2000).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  totalQty: z.number().int().min(0).max(100000),
});
const updateSchema = createSchema.partial().refine((o) => Object.keys(o).length > 0, 'At least one field is required');
const loanQuery = z.object({ status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional() });

router.use(authenticate);

// ---- Reads: every role (cached, rule 6) ----
router.get('/', async (_req, res, next) => {
  try {
    const { data, hit } = await equipmentService.listEquipment();
    res.set('X-Cache', hit ? 'HIT' : 'MISS').json(data);
  } catch (e) { next(e); }
});

router.get('/:id', validate({ params: idParams }), async (req, res, next) => {
  try {
    const { data, hit } = await equipmentService.getEquipment(req.valid.params.id);
    res.set('X-Cache', hit ? 'HIT' : 'MISS').json(data);
  } catch (e) { next(e); }
});

// ---- Nested: staff list the loans of one equipment item (rule 3) ----
router.get('/:id/loans', authorize('staff', 'admin'), validate({ params: idParams, query: loanQuery }),
  async (req, res, next) => {
    try {
      await equipmentService.getEquipment(req.valid.params.id); // 404 if missing
      const loans = await loanService.listLoans(req.user, { equipmentId: req.valid.params.id, ...req.valid.query });
      res.json(loans);
    } catch (e) { next(e); }
  });

// ---- Writes: staff/admin only (rule 1) ----
router.post('/', authorize('staff', 'admin'), validate({ body: createSchema }), async (req, res, next) => {
  try {
    const item = await equipmentService.createEquipment(req.valid.body);
    res.status(201).location(`/equipment/${item.id}`).json(item);
  } catch (e) { next(e); }
});

router.patch('/:id', authorize('staff', 'admin'), validate({ params: idParams, body: updateSchema }),
  async (req, res, next) => {
    try {
      res.json(await equipmentService.updateEquipment(req.valid.params.id, req.valid.body));
    } catch (e) { next(e); }
  });
// PUT behaves the same as PATCH here (full or partial update)
router.put('/:id', authorize('staff', 'admin'), validate({ params: idParams, body: updateSchema }),
  async (req, res, next) => {
    try {
      res.json(await equipmentService.updateEquipment(req.valid.params.id, req.valid.body));
    } catch (e) { next(e); }
  });

router.delete('/:id', authorize('staff', 'admin'), validate({ params: idParams }), async (req, res, next) => {
  try {
    await equipmentService.deleteEquipment(req.valid.params.id);
    res.status(204).end();
  } catch (e) { next(e); }
});

module.exports = router;
