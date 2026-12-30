import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createCategorySchema,
  providerApprovalSchema,
  resolveComplaintSchema,
  updateCategorySchema,
  updateUserStatusSchema,
  uuidParamSchema,
} from '../validators/admin.validator.js';

const router = Router();

router.use(authMiddleware, requireRole('ADMIN'));

router.get('/stats', adminController.getStats);

router.get('/providers', adminController.listProviders);
router.patch(
  '/providers/:id/approval',
  validate({ params: uuidParamSchema, body: providerApprovalSchema }),
  adminController.approveProvider
);

router.get('/categories', adminController.listCategories);
router.post('/categories', validate({ body: createCategorySchema }), adminController.createCategory);
router.patch(
  '/categories/:id',
  validate({ params: uuidParamSchema, body: updateCategorySchema }),
  adminController.updateCategory
);

router.get('/users', adminController.listUsers);
router.patch(
  '/users/:id/status',
  validate({ params: uuidParamSchema, body: updateUserStatusSchema }),
  adminController.updateUserStatus
);

router.get('/bookings', adminController.listBookings);

router.get('/complaints', adminController.listComplaints);
router.patch(
  '/complaints/:id',
  validate({ params: uuidParamSchema, body: resolveComplaintSchema }),
  adminController.resolveComplaint
);

export default router;
