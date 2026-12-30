import prisma from '../config/prisma.js';
import { AppError, buildPaginationMeta, sendSuccess } from '../utils/response.js';
import { formatSlot, getSlotStartTimestamp } from '../utils/dateTime.js';

export async function listPublicProviders(req, res, next) {
  try {
    const search = req.query.search?.trim();
    const categoryId = req.query.categoryId?.trim();
    const area = req.query.area?.trim();
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined;
    const minRating = req.query.minRating !== undefined && req.query.minRating !== '' ? Number(req.query.minRating) : undefined;

    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '9', 10) || 9));
    const skip = (page - 1) * limit;

    const serviceWhere = {
      isActive: true,
      category: { isActive: true },
    };

    if (categoryId) {
      serviceWhere.categoryId = categoryId;
    }
    if (minPrice !== undefined && !Number.isNaN(minPrice)) {
      serviceWhere.price = { ...(serviceWhere.price || {}), gte: minPrice };
    }
    if (maxPrice !== undefined && !Number.isNaN(maxPrice)) {
      serviceWhere.price = { ...(serviceWhere.price || {}), lte: maxPrice };
    }

    const where = {
      approvalStatus: 'APPROVED',
      user: { isActive: true },
      services: { some: serviceWhere },
    };

    if (minRating !== undefined && !Number.isNaN(minRating)) {
      where.averageRating = { gte: minRating };
    }

    if (area) {
      const rows = await prisma.$queryRaw`
        SELECT id FROM provider_profiles
        WHERE EXISTS (
          SELECT 1 FROM unnest(service_areas) AS a
          WHERE a ILIKE ${`%${area}%`}
        )
      `;
      where.id = { in: rows.map((r) => r.id) };
    }

    if (search) {
      where.OR = [
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { bio: { contains: search, mode: 'insensitive' } },
        {
          services: {
            some: {
              ...serviceWhere,
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            },
          },
        },
      ];
    }

    const sort = req.query.sort?.trim() || 'rating';
    const orderBy =
      sort === 'reviews'
        ? [{ totalReviews: 'desc' }, { averageRating: 'desc' }]
        : sort === 'experience'
          ? [{ experienceYears: 'desc' }, { averageRating: 'desc' }]
          : [{ averageRating: 'desc' }, { totalReviews: 'desc' }, { createdAt: 'desc' }];

    const [providers, total] = await Promise.all([
      prisma.providerProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          user: {
            select: { id: true, name: true },
          },
          services: {
            where: serviceWhere,
            orderBy: { price: 'asc' },
            include: {
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      }),
      prisma.providerProfile.count({ where }),
    ]);

    if (sort === 'price_asc' || sort === 'price_desc') {
      providers.sort((a, b) => {
        const minA = a.services.length ? Math.min(...a.services.map((s) => Number(s.price))) : 0;
        const minB = b.services.length ? Math.min(...b.services.map((s) => Number(s.price))) : 0;
        return sort === 'price_asc' ? minA - minB : minB - minA;
      });
    }

    return sendSuccess(res, providers, 200, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
}

export async function getPublicProviderDetail(req, res, next) {
  try {
    const { id } = req.params;
    const reviewsPage = Math.max(1, parseInt(req.query.reviewsPage || '1', 10) || 1);
    const reviewsLimit = Math.min(20, Math.max(1, parseInt(req.query.reviewsLimit || '5', 10) || 5));

    const provider = await prisma.providerProfile.findFirst({
      where: {
        id,
        approvalStatus: 'APPROVED',
        user: { isActive: true },
      },
      include: {
        user: {
          select: { id: true, name: true, createdAt: true },
        },
        services: {
          where: { isActive: true, category: { isActive: true } },
          orderBy: { price: 'asc' },
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
        availabilitySlots: {
          where: { isBooked: false },
          orderBy: [{ slotDate: 'asc' }, { startTime: 'asc' }],
        },
      },
    });

    if (!provider) {
      throw new AppError(404, 'PROVIDER_NOT_FOUND', 'Approved provider not found.');
    }

    const now = new Date();
    const upcomingSlots = provider.availabilitySlots
      .filter((slot) => getSlotStartTimestamp(slot.slotDate, slot.startTime) > now)
      .map(formatSlot);

    const [reviews, totalReviews] = await Promise.all([
      prisma.review.findMany({
        where: { providerId: provider.id },
        skip: (reviewsPage - 1) * reviewsLimit,
        take: reviewsLimit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true } },
        },
      }),
      prisma.review.count({ where: { providerId: provider.id } }),
    ]);

    const { availabilitySlots, ...rest } = provider;
    return sendSuccess(res, {
      ...rest,
      availabilitySlots: upcomingSlots,
      reviews: {
        items: reviews,
        meta: buildPaginationMeta(reviewsPage, reviewsLimit, totalReviews),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getOwnProfile(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, role: true, isActive: true },
        },
      },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }
    return sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
}

export async function updateOwnProfile(req, res, next) {
  try {
    const { bio, experienceYears, serviceAreas } = req.body;
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const updated = await prisma.providerProfile.update({
      where: { id: profile.id },
      data: {
        bio,
        experienceYears,
        serviceAreas: [...new Set(serviceAreas.map((a) => a.trim()))],
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, role: true },
        },
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function listOwnServices(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const services = await prisma.service.findMany({
      where: { providerId: profile.id },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      include: {
        category: { select: { id: true, name: true, slug: true, isActive: true } },
      },
    });
    return sendSuccess(res, services);
  } catch (err) {
    next(err);
  }
}

export async function createOwnService(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const category = await prisma.category.findUnique({
      where: { id: req.body.categoryId },
    });
    if (!category || !category.isActive) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Selected category does not exist or is inactive.');
    }

    const service = await prisma.service.create({
      data: {
        providerId: profile.id,
        categoryId: req.body.categoryId,
        title: req.body.title,
        description: req.body.description,
        price: req.body.price,
        durationMinutes: req.body.durationMinutes,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return sendSuccess(res, service, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateOwnService(req, res, next) {
  try {
    const { serviceId } = req.params;
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const existing = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existing) {
      throw new AppError(404, 'SERVICE_NOT_FOUND', 'Service not found.');
    }
    if (existing.providerId !== profile.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only update your own services.');
    }

    if (req.body.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: req.body.categoryId } });
      if (!category || !category.isActive) {
        throw new AppError(400, 'INVALID_CATEGORY', 'Selected category does not exist or is inactive.');
      }
    }

    const updated = await prisma.service.update({
      where: { id: serviceId },
      data: req.body,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function deleteOwnService(req, res, next) {
  try {
    const { serviceId } = req.params;
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const existing = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existing) {
      throw new AppError(404, 'SERVICE_NOT_FOUND', 'Service not found.');
    }
    if (existing.providerId !== profile.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only delete your own services.');
    }

    const updated = await prisma.service.update({
      where: { id: serviceId },
      data: { isActive: false },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function listOwnReviews(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const reviews = await prisma.review.findMany({
      where: { providerId: profile.id },
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true } },
        booking: {
          select: {
            id: true,
            service: { select: { title: true } },
            createdAt: true,
          },
        },
      },
    });

    return sendSuccess(res, {
      averageRating: Number(profile.averageRating),
      totalReviews: profile.totalReviews,
      reviews,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOwnEarnings(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const completedBookings = await prisma.booking.findMany({
      where: { providerId: profile.id, status: 'COMPLETED' },
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true } },
        service: { select: { id: true, title: true } },
        slot: true,
      },
    });

    const totalEarnings = completedBookings.reduce((sum, b) => sum + Number(b.priceSnapshot), 0);

    const pendingBookings = await prisma.booking.findMany({
      where: { providerId: profile.id, status: { in: ['ACCEPTED', 'IN_PROGRESS'] } },
      select: { priceSnapshot: true },
    });
    const projectedEarnings = pendingBookings.reduce((sum, b) => sum + Number(b.priceSnapshot), 0);

    return sendSuccess(res, {
      totalEarnings,
      projectedEarnings,
      completedCount: completedBookings.length,
      transactions: completedBookings.map((b) => ({
        id: b.id,
        serviceTitle: b.service?.title,
        customerName: b.customer?.name,
        amount: Number(b.priceSnapshot),
        paymentMethod: b.paymentMethod,
        slotDate: formatSlot(b.slot)?.slotDate,
        completedAt: b.updatedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}
