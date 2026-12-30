import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uuidParamSchema } from '../validators/admin.validator.js';
import { createBookingSchema, updateBookingStatusSchema } from '../validators/booking.validator.js';

const router = Router();

router.use(authMiddleware);

router.post('/', requireRole('CUSTOMER'), validate({ body: createBookingSchema }), bookingController.createBooking);
router.get('/', requireRole('CUSTOMER', 'PROVIDER'), bookingController.listBookings);
router.get('/:id', validate({ params: uuidParamSchema }), bookingController.getBookingById);
router.patch(
  '/:id/status',
  validate({ params: uuidParamSchema, body: updateBookingStatusSchema }),
  bookingController.updateBookingStatus
);

export default router;
