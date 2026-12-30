import { Router } from 'express';
import authRoutes from './auth.routes.js';
import categoryRoutes from './category.routes.js';
import { publicProvidersRouter, providerManageRouter } from './provider.routes.js';
import availabilityRoutes from './availability.routes.js';
import bookingRoutes from './booking.routes.js';
import reviewRoutes from './review.routes.js';
import notificationRoutes from './notification.routes.js';
import complaintRoutes from './complaint.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', service: 'serveease-api' } });
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/providers', publicProvidersRouter);
router.use('/provider', providerManageRouter);
router.use('/provider/slots', availabilityRoutes);
router.use('/bookings', bookingRoutes);
router.use('/reviews', reviewRoutes);
router.use('/notifications', notificationRoutes);
router.use('/complaints', complaintRoutes);
router.use('/admin', adminRoutes);

export default router;
