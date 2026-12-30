import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateAccountProfileSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/login', validate({ body: loginSchema }), authController.login);
router.get('/me', authMiddleware, authController.me);
router.patch(
  '/profile',
  authMiddleware,
  validate({ body: updateAccountProfileSchema }),
  authController.updateAccountProfile
);
router.patch(
  '/password',
  authMiddleware,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;
