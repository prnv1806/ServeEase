import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../src/config/prisma.js';

export async function resetDatabase() {
  await prisma.$transaction([
    prisma.message.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.complaint.deleteMany(),
    prisma.review.deleteMany(),
    prisma.bookingStatusHistory.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.availabilitySlot.deleteMany(),
    prisma.service.deleteMany(),
    prisma.category.deleteMany(),
    prisma.providerProfile.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export function makeToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export async function createUser({ name, email, role = 'CUSTOMER', phone = '9876543210' }) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, phone, role, isActive: true },
  });
  return { user, token: makeToken(user) };
}

export async function createCategory(name = 'Electrician') {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return prisma.category.create({
    data: { name, slug, description: `${name} services`, isActive: true },
  });
}

export async function createProviderWithServiceAndSlot({
  name = 'Test Provider',
  email = 'provider@test.local',
  approvalStatus = 'APPROVED',
  categoryId,
  daysAhead = 2,
  startHHMM = '10:00',
  endHHMM = '11:00',
}) {
  const { user, token } = await createUser({ name, email, role: 'PROVIDER' });
  const profile = await prisma.providerProfile.create({
    data: {
      userId: user.id,
      bio: 'Experienced certified technician serving local homes.',
      experienceYears: 5,
      serviceAreas: ['Indiranagar', 'Koramangala'],
      approvalStatus,
    },
  });

  const service = categoryId
    ? await prisma.service.create({
        data: {
          providerId: profile.id,
          categoryId,
          title: 'Standard Inspection & Repair',
          description: 'Full home service checkup',
          price: 499,
          durationMinutes: 60,
        },
      })
    : null;

  const slotDate = new Date();
  slotDate.setUTCDate(slotDate.getUTCDate() + daysAhead);
  const dateOnly = new Date(
    Date.UTC(slotDate.getUTCFullYear(), slotDate.getUTCMonth(), slotDate.getUTCDate())
  );

  const slot = await prisma.availabilitySlot.create({
    data: {
      providerId: profile.id,
      slotDate: dateOnly,
      startTime: new Date(`1970-01-01T${startHHMM}:00.000Z`),
      endTime: new Date(`1970-01-01T${endHHMM}:00.000Z`),
      isBooked: false,
    },
  });

  return { user, token, profile, service, slot };
}

export { prisma };
