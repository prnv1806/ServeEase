import prisma from '../config/prisma.js';
import { sendSuccess } from '../utils/response.js';

export async function listActiveCategories(req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
    });
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}
