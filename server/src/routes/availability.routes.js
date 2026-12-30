import { Router } from 'express';
import * as availabilityController from '../controllers/availability.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { bulkCreateSlotsSchema, createSlotSchema, slotIdParamSchema } from '../validators/provider.validator.js';

const router = Router();

router.use(authMiddleware, requireRole('PROVIDER'));

router.get('/', availabilityController.listOwnSlots);
router.post('/', validate({ body: createSlotSchema }), availabilityController.createOwnSlot);
router.post('/bulk', validate({ body: bulkCreateSlotsSchema }), availabilityController.bulkCreateOwnSlots);
router.delete('/:slotId', validate({ params: slotIdParamSchema }), availabilityController.deleteOwnSlot);

export default router;
