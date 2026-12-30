import { Router } from 'express';
import * as complaintController from '../controllers/complaint.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createComplaintSchema } from '../validators/review.validator.js';

const router = Router();

router.use(authMiddleware, requireRole('CUSTOMER'));

router.post('/', validate({ body: createComplaintSchema }), complaintController.createComplaint);
router.get('/my', complaintController.listMyComplaints);

export default router;
