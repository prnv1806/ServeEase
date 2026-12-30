import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uuidParamSchema } from '../validators/admin.validator.js';

const router = Router();

router.use(authMiddleware);

router.get('/', notificationController.listNotifications);
router.patch('/read-all', notificationController.markAllNotificationsRead);
router.patch('/:id/read', validate({ params: uuidParamSchema }), notificationController.markNotificationRead);

export default router;
