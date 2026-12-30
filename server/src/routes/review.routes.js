import { Router } from 'express';
import * as reviewController from '../controllers/review.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createReviewSchema } from '../validators/review.validator.js';

const router = Router();

router.post('/', authMiddleware, requireRole('CUSTOMER'), validate({ body: createReviewSchema }), reviewController.createReview);

export default router;
