import { Router } from 'express';
import * as providerController from '../controllers/provider.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uuidParamSchema } from '../validators/admin.validator.js';
import {
  createServiceSchema,
  serviceIdParamSchema,
  updateProfileSchema,
  updateServiceSchema,
} from '../validators/provider.validator.js';

export const publicProvidersRouter = Router();
publicProvidersRouter.get('/', providerController.listPublicProviders);
publicProvidersRouter.get('/:id', validate({ params: uuidParamSchema }), providerController.getPublicProviderDetail);

export const providerManageRouter = Router();
providerManageRouter.use(authMiddleware, requireRole('PROVIDER'));

providerManageRouter.get('/profile', providerController.getOwnProfile);
providerManageRouter.put('/profile', validate({ body: updateProfileSchema }), providerController.updateOwnProfile);

providerManageRouter.get('/services', providerController.listOwnServices);
providerManageRouter.post('/services', validate({ body: createServiceSchema }), providerController.createOwnService);
providerManageRouter.patch(
  '/services/:serviceId',
  validate({ params: serviceIdParamSchema, body: updateServiceSchema }),
  providerController.updateOwnService
);
providerManageRouter.delete(
  '/services/:serviceId',
  validate({ params: serviceIdParamSchema }),
  providerController.deleteOwnService
);
providerManageRouter.get('/reviews', providerController.listOwnReviews);
providerManageRouter.get('/earnings', providerController.getOwnEarnings);

export default publicProvidersRouter;
