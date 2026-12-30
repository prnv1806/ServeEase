import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function dateDaysFromNow(days) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
}

function timeUTC(hhmm) {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

// Deterministic UUIDs for idempotent sample bookings, reviews, complaints, notifications
const IDS = {
  bookingRequested: '11111111-1111-4111-8111-111111111101',
  bookingAccepted: '11111111-1111-4111-8111-111111111102',
  bookingCompleted: '11111111-1111-4111-8111-111111111103',
  reviewCompleted: '22222222-2222-4222-8222-222222222201',
  complaintOpen: '33333333-3333-4333-8333-333333333301',
  notif1: '44444444-4444-4444-8444-444444444401',
  notif2: '44444444-4444-4444-8444-444444444402',
  notif3: '44444444-4444-4444-8444-444444444403',
};

async function ensureService(providerId, categoryId, data) {
  const existing = await prisma.service.findFirst({
    where: { providerId, title: data.title },
  });
  if (existing) {
    return prisma.service.update({
      where: { id: existing.id },
      data: {
        categoryId,
        description: data.description,
        price: data.price,
        durationMinutes: data.durationMinutes,
        isActive: true,
      },
    });
  }
  return prisma.service.create({
    data: {
      providerId,
      categoryId,
      ...data,
      isActive: true,
    },
  });
}

async function ensureSlot(providerId, slotDate, startHHMM, endHHMM, isBooked = false) {
  const startTime = timeUTC(startHHMM);
  const endTime = timeUTC(endHHMM);
  return prisma.availabilitySlot.upsert({
    where: {
      providerId_slotDate_startTime_endTime: {
        providerId,
        slotDate,
        startTime,
        endTime,
      },
    },
    update: {},
    create: {
      providerId,
      slotDate,
      startTime,
      endTime,
      isBooked,
    },
  });
}

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@serveease.local' },
    update: { name: 'ServeEase Admin', role: 'ADMIN', isActive: true },
    create: {
      name: 'ServeEase Admin',
      email: 'admin@serveease.local',
      passwordHash,
      phone: '+91-9000000001',
      role: 'ADMIN',
      isActive: true,
    },
  });

  // 2. Customers
  const customer1 = await prisma.user.upsert({
    where: { email: 'customer1@serveease.local' },
    update: { name: 'Aarav Sharma', role: 'CUSTOMER', isActive: true },
    create: {
      name: 'Aarav Sharma',
      email: 'customer1@serveease.local',
      passwordHash,
      phone: '+91-9876543210',
      role: 'CUSTOMER',
      isActive: true,
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'customer2@serveease.local' },
    update: { name: 'Meera Nair', role: 'CUSTOMER', isActive: true },
    create: {
      name: 'Meera Nair',
      email: 'customer2@serveease.local',
      passwordHash,
      phone: '+91-9876543211',
      role: 'CUSTOMER',
      isActive: true,
    },
  });

  // 3. Categories
  const categoryDefs = [
    {
      name: 'Electrician',
      slug: 'electrician',
      description: 'Wiring, MCB repairs, ceiling fans, switches, and inverter installation.',
    },
    {
      name: 'Plumber',
      slug: 'plumber',
      description: 'Leak repairs, tap & mixer replacement, pipe fitting, and drain clearing.',
    },
    {
      name: 'Cleaner',
      slug: 'cleaner',
      description: 'Deep home cleaning, kitchen degreasing, bathroom sanitization, and sofa cleaning.',
    },
    {
      name: 'Appliance Technician',
      slug: 'appliance-technician',
      description: 'AC servicing, washing machine, refrigerator, and microwave diagnostics & repair.',
    },
  ];

  const categories = {};
  for (const cat of categoryDefs) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, isActive: true },
      create: { ...cat, isActive: true },
    });
    categories[cat.slug] = record;
  }

  // 4. Providers (4 APPROVED + 1 PENDING)
  const providerDefs = [
    {
      email: 'provider1@serveease.local',
      name: 'Rajesh Kumar',
      phone: '+91-9811111101',
      bio: 'Licensed master electrician with 9 years of residential troubleshooting, panel upgrades, and safety inspections.',
      experienceYears: 9,
      serviceAreas: ['Indiranagar', 'Koramangala', 'HSR Layout'],
      approvalStatus: 'APPROVED',
      categorySlug: 'electrician',
      services: [
        {
          title: 'MCB & Circuit Breaker Diagnostics',
          description: 'Full load check, tripping fault diagnosis, and MCB replacement.',
          price: 499,
          durationMinutes: 60,
        },
        {
          title: 'Ceiling Fan & Lighting Installation',
          description: 'Installation or replacement of up to 2 ceiling fans or LED fixtures.',
          price: 399,
          durationMinutes: 60,
        },
      ],
    },
    {
      email: 'provider2@serveease.local',
      name: 'Suresh Gowda',
      phone: '+91-9811111102',
      bio: 'Experienced plumber specializing in concealed leak detection, bathroom fittings, and kitchen sink drainage.',
      experienceYears: 7,
      serviceAreas: ['Koramangala', 'Jayanagar', 'Indiranagar'],
      approvalStatus: 'APPROVED',
      categorySlug: 'plumber',
      services: [
        {
          title: 'Tap, Mixer & Valve Replacement',
          description: 'Leak-proof replacement of kitchen or bathroom taps and angle valves.',
          price: 449,
          durationMinutes: 60,
        },
        {
          title: 'Kitchen & Bathroom Drain Unclogging',
          description: 'Mechanical clearing of blocked traps, floor drains, and sink pipes.',
          price: 599,
          durationMinutes: 90,
        },
      ],
    },
    {
      email: 'provider3@serveease.local',
      name: 'Priya Menon',
      phone: '+91-9811111103',
      bio: 'Trained home hygiene specialist using eco-safe disinfectants for deep kitchen and bathroom cleaning.',
      experienceYears: 5,
      serviceAreas: ['Whitefield', 'Indiranagar', 'Marathahalli'],
      approvalStatus: 'APPROVED',
      categorySlug: 'cleaner',
      services: [
        {
          title: '2-Bathroom Deep Sanitization',
          description: 'Descaling tiles, glass partitions, fixtures, and exhaust vents.',
          price: 899,
          durationMinutes: 120,
        },
        {
          title: 'Kitchen Degreasing & Chimney Wipe',
          description: 'Countertops, stove hob, backsplash, and cabinet exterior degreasing.',
          price: 999,
          durationMinutes: 120,
        },
      ],
    },
    {
      email: 'provider4@serveease.local',
      name: 'Vikram Patel',
      phone: '+91-9811111104',
      bio: 'Certified HVAC and home appliance technician servicing split ACs, front-load washers, and refrigerators.',
      experienceYears: 8,
      serviceAreas: ['Whitefield', 'Koramangala', 'Bellandur'],
      approvalStatus: 'APPROVED',
      categorySlug: 'appliance-technician',
      services: [
        {
          title: 'Split AC Jet-Pump Servicing',
          description: 'Indoor coil foam wash, filter cleaning, drain flush, and cooling check.',
          price: 699,
          durationMinutes: 60,
        },
        {
          title: 'Washing Machine Inspection & Repair',
          description: 'Error code diagnosis, inlet valve cleaning, and drum balance check.',
          price: 549,
          durationMinutes: 60,
        },
      ],
    },
    {
      email: 'provider5@serveease.local',
      name: 'Karthik Reddy',
      phone: '+91-9811111105',
      bio: 'New electrician applicant offering inverter backup wiring and smart switch setup across East Bengaluru.',
      experienceYears: 4,
      serviceAreas: ['Indiranagar', 'Whitefield'],
      approvalStatus: 'PENDING',
      categorySlug: 'electrician',
      services: [
        {
          title: 'Smart Switchboard Setup',
          description: 'Install and pair Wi-Fi modular switches for lighting and fans.',
          price: 649,
          durationMinutes: 60,
        },
        {
          title: 'Home Inverter Wiring Check',
          description: 'Battery terminal maintenance and backup circuit verification.',
          price: 450,
          durationMinutes: 60,
        },
      ],
    },
  ];

  const createdProviders = [];
  const slotWindows = [
    ['09:00', '10:00'],
    ['11:00', '12:00'],
    ['15:00', '16:00'],
  ];

  for (const pDef of providerDefs) {
    const user = await prisma.user.upsert({
      where: { email: pDef.email },
      update: { name: pDef.name, phone: pDef.phone, role: 'PROVIDER', isActive: true },
      create: {
        name: pDef.name,
        email: pDef.email,
        passwordHash,
        phone: pDef.phone,
        role: 'PROVIDER',
        isActive: true,
      },
    });

    const profile = await prisma.providerProfile.upsert({
      where: { userId: user.id },
      update: {
        bio: pDef.bio,
        experienceYears: pDef.experienceYears,
        serviceAreas: pDef.serviceAreas,
        approvalStatus: pDef.approvalStatus,
      },
      create: {
        userId: user.id,
        bio: pDef.bio,
        experienceYears: pDef.experienceYears,
        serviceAreas: pDef.serviceAreas,
        approvalStatus: pDef.approvalStatus,
      },
    });

    const category = categories[pDef.categorySlug];
    const services = [];
    for (const sDef of pDef.services) {
      services.push(await ensureService(profile.id, category.id, sDef));
    }

    // Create 9 upcoming slots (3 days x 3 windows)
    const slots = [];
    for (let dayOffset = 1; dayOffset <= 3; dayOffset++) {
      const slotDate = dateDaysFromNow(dayOffset);
      for (const [startHHMM, endHHMM] of slotWindows) {
        slots.push(await ensureSlot(profile.id, slotDate, startHHMM, endHHMM, false));
      }
    }

    createdProviders.push({ user, profile, services, slots });
  }

  // 5. Sample Bookings (1 REQUESTED, 1 ACCEPTED, 1 COMPLETED) + History + Review + Complaint + Notifications
  const p1 = createdProviders[0]; // Electrician (APPROVED)
  const p2 = createdProviders[1]; // Plumber (APPROVED)
  const p3 = createdProviders[2]; // Cleaner (APPROVED)

  // Ensure p2's slot[0] is marked booked for the ACCEPTED booking
  const acceptedSlot = await prisma.availabilitySlot.update({
    where: { id: p2.slots[0].id },
    data: { isBooked: true },
  });

  // Ensure p3's completed slot (a past slot) exists
  const completedSlot = await ensureSlot(p3.profile.id, dateDaysFromNow(-1), '10:00', '12:00', true);

  // Booking 1: REQUESTED (Customer 1 -> Provider 1)
  const existingReq = await prisma.booking.findUnique({ where: { id: IDS.bookingRequested } });
  if (!existingReq) {
    await prisma.booking.create({
      data: {
        id: IDS.bookingRequested,
        customerId: customer1.id,
        providerId: p1.profile.id,
        serviceId: p1.services[0].id,
        slotId: p1.slots[0].id,
        status: 'REQUESTED',
        serviceAddress: 'Flat 302, Palm Grove Apartments, 12th Main Indiranagar, Bengaluru',
        notes: 'Main hall MCB trips whenever the geyser turns on.',
        priceSnapshot: p1.services[0].price,
        paymentMethod: 'PAY_AFTER_SERVICE',
        statusHistory: {
          create: [
            {
              fromStatus: null,
              toStatus: 'REQUESTED',
              changedBy: customer1.id,
              note: 'Booking requested by customer',
            },
          ],
        },
      },
    });
  }

  // Booking 2: ACCEPTED (Customer 2 -> Provider 2)
  const existingAcc = await prisma.booking.findUnique({ where: { id: IDS.bookingAccepted } });
  if (!existingAcc) {
    await prisma.booking.create({
      data: {
        id: IDS.bookingAccepted,
        customerId: customer2.id,
        providerId: p2.profile.id,
        serviceId: p2.services[0].id,
        slotId: acceptedSlot.id,
        status: 'ACCEPTED',
        serviceAddress: '44, 4th Cross Koramangala 4th Block, Bengaluru',
        notes: 'Kitchen sink mixer dripping continuously.',
        priceSnapshot: p2.services[0].price,
        paymentMethod: 'PAY_AFTER_SERVICE',
        statusHistory: {
          create: [
            {
              fromStatus: null,
              toStatus: 'REQUESTED',
              changedBy: customer2.id,
              note: 'Booking requested by customer',
            },
            {
              fromStatus: 'REQUESTED',
              toStatus: 'ACCEPTED',
              changedBy: p2.user.id,
              note: 'Accepted by provider',
            },
          ],
        },
      },
    });
  }

  // Booking 3: COMPLETED (Customer 1 -> Provider 3) + Review + Complaint
  const existingComp = await prisma.booking.findUnique({ where: { id: IDS.bookingCompleted } });
  if (!existingComp) {
    await prisma.booking.create({
      data: {
        id: IDS.bookingCompleted,
        customerId: customer1.id,
        providerId: p3.profile.id,
        serviceId: p3.services[0].id,
        slotId: completedSlot.id,
        status: 'COMPLETED',
        serviceAddress: 'Flat 302, Palm Grove Apartments, 12th Main Indiranagar, Bengaluru',
        notes: 'Deep cleaning for both guest and master bathrooms.',
        priceSnapshot: p3.services[0].price,
        paymentMethod: 'PAY_AFTER_SERVICE',
        statusHistory: {
          create: [
            {
              fromStatus: null,
              toStatus: 'REQUESTED',
              changedBy: customer1.id,
              note: 'Booking requested by customer',
            },
            {
              fromStatus: 'REQUESTED',
              toStatus: 'ACCEPTED',
              changedBy: p3.user.id,
              note: 'Accepted by provider',
            },
            {
              fromStatus: 'ACCEPTED',
              toStatus: 'IN_PROGRESS',
              changedBy: p3.user.id,
              note: 'Provider arrived and started work',
            },
            {
              fromStatus: 'IN_PROGRESS',
              toStatus: 'COMPLETED',
              changedBy: p3.user.id,
              note: 'Service completed; pay after service',
            },
          ],
        },
      },
    });
  }

  // Sample Review on Completed Booking
  await prisma.review.upsert({
    where: { id: IDS.reviewCompleted },
    update: {},
    create: {
      id: IDS.reviewCompleted,
      bookingId: IDS.bookingCompleted,
      customerId: customer1.id,
      providerId: p3.profile.id,
      rating: 5,
      comment: 'Punctual, thorough, and left both bathrooms spotless.',
    },
  });

  // Recalculate p3 rating from reviews
  const agg = await prisma.review.aggregate({
    where: { providerId: p3.profile.id },
    _avg: { rating: true },
    _count: { rating: true },
  });
  await prisma.providerProfile.update({
    where: { id: p3.profile.id },
    data: {
      averageRating: agg._avg.rating ?? 0,
      totalReviews: agg._count.rating,
    },
  });

  // Sample Open Complaint on Completed Booking (or Accepted Booking)
  await prisma.complaint.upsert({
    where: { id: IDS.complaintOpen },
    update: {},
    create: {
      id: IDS.complaintOpen,
      bookingId: IDS.bookingCompleted,
      customerId: customer1.id,
      subject: 'Arrival delayed by 20 minutes',
      description: 'The cleaning quality was great, though arrival was 20 minutes past the slot start without prior notice.',
      status: 'OPEN',
    },
  });

  // Sample Notifications
  await prisma.notification.upsert({
    where: { id: IDS.notif1 },
    update: {},
    create: {
      id: IDS.notif1,
      userId: p1.user.id,
      bookingId: IDS.bookingRequested,
      title: 'New Booking Request',
      message: `${customer1.name} requested ${p1.services[0].title}.`,
      isRead: false,
    },
  });

  await prisma.notification.upsert({
    where: { id: IDS.notif2 },
    update: {},
    create: {
      id: IDS.notif2,
      userId: customer2.id,
      bookingId: IDS.bookingAccepted,
      title: 'Booking Accepted',
      message: `${p2.user.name} accepted your booking for ${p2.services[0].title}.`,
      isRead: false,
    },
  });

  await prisma.notification.upsert({
    where: { id: IDS.notif3 },
    update: {},
    create: {
      id: IDS.notif3,
      userId: customer1.id,
      bookingId: IDS.bookingCompleted,
      title: 'Service Completed',
      message: 'Service completed — Pay after service and leave a review.',
      isRead: true,
    },
  });

  const counts = {
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    providers: await prisma.providerProfile.count(),
    services: await prisma.service.count(),
    slots: await prisma.availabilitySlot.count(),
    bookings: await prisma.booking.count(),
    reviews: await prisma.review.count(),
    complaints: await prisma.complaint.count(),
  };

  console.log('Seed completed successfully:', { adminEmail: admin.email, ...counts });
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
