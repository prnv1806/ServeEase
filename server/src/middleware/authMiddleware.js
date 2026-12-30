import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/response.js';

export async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        providerProfile: true,
      },
    });

    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.');
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account has been suspended. Please contact support.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
