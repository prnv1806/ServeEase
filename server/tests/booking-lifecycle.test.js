import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import {
  createCategory,
  createProviderWithServiceAndSlot,
  createUser,
  prisma,
  resetDatabase,
} from './setup.js';

describe('Booking Lifecycle State Machine & Cancellation', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('allows valid chain REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED and logs 4 history rows', async () => {
    const category = await createCategory('Plumber');
    const provider = await createProviderWithServiceAndSlot({
      name: 'Suresh Plumber',
      email: 'suresh@test.local',
      categoryId: category.id,
    });
    const cust = await createUser({ name: 'Customer A', email: 'ca@test.local', role: 'CUSTOMER' });

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '45 HSR Layout Sector 2',
      });
    expect(createRes.status).toBe(201);
    const bookingId = createRes.body.data.id;

    const acc = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'ACCEPTED' });
    expect(acc.status).toBe(200);

    const prog = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'IN_PROGRESS' });
    expect(prog.status).toBe(200);

    const comp = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'COMPLETED' });
    expect(comp.status).toBe(200);
    expect(comp.body.data.status).toBe('COMPLETED');

    const history = await prisma.bookingStatusHistory.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'asc' },
    });
    expect(history).toHaveLength(4);
    expect(history.map((h) => h.toStatus)).toEqual([
      'REQUESTED',
      'ACCEPTED',
      'IN_PROGRESS',
      'COMPLETED',
    ]);
  });

  it('rejects invalid state jumps with 400 Bad Request', async () => {
    const category = await createCategory('Cleaner');
    const provider = await createProviderWithServiceAndSlot({
      name: 'Priya Cleaner',
      email: 'priya@test.local',
      categoryId: category.id,
    });
    const cust = await createUser({ name: 'Customer B', email: 'cb@test.local', role: 'CUSTOMER' });

    const b1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '12 Whitefield Main Rd',
      });
    const b1Id = b1.body.data.id;

    // REQUESTED -> COMPLETED is invalid
    const jump1 = await request(app)
      .patch(`/api/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'COMPLETED' });
    expect(jump1.status).toBe(400);

    // Reject booking, then REJECTED -> ACCEPTED is invalid
    await request(app)
      .patch(`/api/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'REJECTED' });

    const jump2 = await request(app)
      .patch(`/api/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'ACCEPTED' });
    expect(jump2.status).toBe(400);

    // Complete a booking, then COMPLETED -> CANCELLED is invalid
    const b2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '12 Whitefield Main Rd',
      });
    const b2Id = b2.body.data.id;
    await request(app)
      .patch(`/api/bookings/${b2Id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'ACCEPTED' });
    await request(app)
      .patch(`/api/bookings/${b2Id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'IN_PROGRESS' });
    await request(app)
      .patch(`/api/bookings/${b2Id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'COMPLETED' });

    const jump3 = await request(app)
      .patch(`/api/bookings/${b2Id}/status`)
      .set('Authorization', `Bearer ${cust.token}`)
      .send({ status: 'CANCELLED' });
    expect(jump3.status).toBe(400);
  });

  it('releases availability_slots.is_booked back to false when an ACCEPTED booking is cancelled', async () => {
    const category = await createCategory('Appliance Technician');
    const provider = await createProviderWithServiceAndSlot({
      name: 'Vikram Tech',
      email: 'vikram@test.local',
      categoryId: category.id,
      daysAhead: 3,
    });
    const cust = await createUser({ name: 'Customer C', email: 'cc@test.local', role: 'CUSTOMER' });

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '88 Bellandur Gate',
      });
    const bookingId = createRes.body.data.id;

    await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'ACCEPTED' });

    let slot = await prisma.availabilitySlot.findUnique({ where: { id: provider.slot.id } });
    expect(slot.isBooked).toBe(true);

    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${cust.token}`)
      .send({ status: 'CANCELLED', reason: 'Schedule changed' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELLED');

    slot = await prisma.availabilitySlot.findUnique({ where: { id: provider.slot.id } });
    expect(slot.isBooked).toBe(false);
  });
});
