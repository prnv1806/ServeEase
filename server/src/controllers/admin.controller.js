import prisma from '../config/prisma.js';
import { AppError, buildPaginationMeta, sendSuccess } from '../utils/response.js';
import { createNotification } from '../services/notification.service.js';

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getStats(req, res, next) {
  try {
    const [
      totalUsers,
      totalCustomers,
      pendingProviders,
      approvedProviders,
      rejectedProviders,
      totalCategories,
      bookingsGrouped,
      completedRevenueAgg,
      openComplaints,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.providerProfile.count({ where: { approvalStatus: 'PENDING' } }),
      prisma.providerProfile.count({ where: { approvalStatus: 'APPROVED' } }),
      prisma.providerProfile.count({ where: { approvalStatus: 'REJECTED' } }),
      prisma.category.count({ where: { isActive: true } }),
      prisma.booking.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.booking.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { priceSnapshot: true },
      }),
      prisma.complaint.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
    ]);

    const bookingsByStatus = {
      REQUESTED: 0,
      ACCEPTED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      REJECTED: 0,
      CANCELLED: 0,
    };
    let totalBookings = 0;
    for (const row of bookingsGrouped) {
      bookingsByStatus[row.status] = row._count.status;
      totalBookings += row._count.status;
    }

    return sendSuccess(res, {
      users: { total: totalUsers, customers: totalCustomers },
      providers: {
        pending: pendingProviders,
        approved: approvedProviders,
        rejected: rejectedProviders,
      },
      categories: { active: totalCategories },
      bookings: {
        total: totalBookings,
        byStatus: bookingsByStatus,
        completedRevenue: Number(completedRevenueAgg._sum.priceSnapshot || 0),
      },
      complaints: { open: openComplaints },
    });
  } catch (err) {
    next(err);
  }
}

export async function listProviders(req, res, next) {
  try {
    const approvalStatus = req.query.approval_status || req.query.approvalStatus;
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '20', 10) || 20));
    const skip = (page - 1) * limit;

    const where = {};
    if (approvalStatus && ['PENDING', 'APPROVED', 'REJECTED'].includes(approvalStatus)) {
      where.approvalStatus = approvalStatus;
    }

    const [providers, total] = await Promise.all([
      prisma.providerProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ approvalStatus: 'asc' }, { createdAt: 'desc' }],
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true },
          },
          services: {
            select: { id: true, title: true, price: true, isActive: true, category: { select: { name: true } } },
          },
        },
      }),
      prisma.providerProfile.count({ where }),
    ]);

    return sendSuccess(res, providers, 200, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
}

export async function approveProvider(req, res, next) {
  try {
    const { id } = req.params;
    const { approvalStatus, approvalNote } = req.body;

    const existing = await prisma.providerProfile.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true } } },
    });

    if (!existing) {
      throw new AppError(404, 'PROVIDER_NOT_FOUND', 'Provider profile not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.providerProfile.update({
        where: { id },
        data: {
          approvalStatus,
          approvalNote: approvalNote ?? null,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, isActive: true },
          },
        },
      });

      const title =
        approvalStatus === 'APPROVED'
          ? 'Provider Account Approved'
          : 'Provider Application Update';
      const message =
        approvalStatus === 'APPROVED'
          ? 'Your provider profile has been approved! Customers can now discover and book your services.'
          : `Your provider application was rejected.${approvalNote ? ` Note: ${approvalNote}` : ''}`;

      await createNotification({ userId: existing.userId, title, message }, tx);
      return profile;
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function listCategories(req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { services: true } },
      },
    });
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;
    const slug = req.body.slug || slugify(name);

    const existing = await prisma.category.findFirst({
      where: { OR: [{ name }, { slug }] },
    });
    if (existing) {
      throw new AppError(409, 'CATEGORY_EXISTS', 'A category with this name or slug already exists.');
    }

    const category = await prisma.category.create({
      data: { name, slug, description: description || '' },
    });
    return sendSuccess(res, category, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    const data = { ...req.body };
    if (data.name && !data.slug) {
      data.slug = slugify(data.name);
    }

    const updated = await prisma.category.update({
      where: { id },
      data,
    });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '15', 10) || 15));
    const skip = (page - 1) * limit;

    const where = {};
    if (req.query.role && ['CUSTOMER', 'PROVIDER', 'ADMIN'].includes(req.query.role)) {
      where.role = req.query.role;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
          providerProfile: {
            select: { id: true, approvalStatus: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return sendSuccess(res, users, 200, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (id === req.user.id && !isActive) {
      throw new AppError(400, 'SELF_SUSPEND_NOT_ALLOWED', 'You cannot suspend your own admin account.');
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function listBookings(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '15', 10) || 15));
    const skip = (page - 1) * limit;

    const where = {};
    if (
      req.query.status &&
      ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'].includes(req.query.status)
    ) {
      where.status = req.query.status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          provider: {
            select: {
              id: true,
              user: { select: { id: true, name: true, email: true, phone: true } },
            },
          },
          service: { select: { id: true, title: true, price: true } },
          slot: true,
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return sendSuccess(res, bookings, 200, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
}

export async function listComplaints(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '15', 10) || 15));
    const skip = (page - 1) * limit;

    const where = {};
    if (req.query.status && ['OPEN', 'IN_REVIEW', 'RESOLVED'].includes(req.query.status)) {
      where.status = req.query.status;
    }

    const [complaints, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true, email: true } },
          booking: {
            select: {
              id: true,
              status: true,
              service: { select: { title: true } },
              provider: { select: { user: { select: { name: true } } } },
            },
          },
          resolvedByUser: { select: { id: true, name: true } },
        },
      }),
      prisma.complaint.count({ where }),
    ]);

    return sendSuccess(res, complaints, 200, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
}

export async function resolveComplaint(req, res, next) {
  try {
    const { id } = req.params;
    const { status, adminResolution } = req.body;

    const existing = await prisma.complaint.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const complaint = await tx.complaint.update({
        where: { id },
        data: {
          status,
          adminResolution: adminResolution ?? existing.adminResolution,
          resolvedBy: status === 'RESOLVED' ? req.user.id : existing.resolvedBy,
        },
        include: {
          customer: { select: { id: true, name: true, email: true } },
          booking: { select: { id: true, status: true } },
          resolvedByUser: { select: { id: true, name: true } },
        },
      });

      await createNotification(
        {
          userId: existing.customerId,
          bookingId: existing.bookingId,
          title: `Complaint ${status === 'RESOLVED' ? 'Resolved' : 'In Review'}`,
          message:
            status === 'RESOLVED'
              ? `Your complaint "${existing.subject}" was resolved.${adminResolution ? ` Note: ${adminResolution}` : ''}`
              : `Your complaint "${existing.subject}" is now under admin review.`,
        },
        tx
      );

      return complaint;
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}
