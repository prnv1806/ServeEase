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

describe('Booking Concurrency & Double-Booking Prevention', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('serializes simultaneous acceptance on the same slot: one 200 OK, one 409 Conflict', async () => {
    const category = await createCategory('Electrician');
    const provider = await createProviderWithServiceAndSlot({
      name: 'Rajesh Electrician',
      email: 'rajesh@test.local',
      categoryId: category.id,
    });
    const cust1 = await createUser({ name: 'Customer 1', email: 'c1@test.local', role: 'CUSTOMER' });
    const cust2 = await createUser({ name: 'Customer 2', email: 'c2@test.local', role: 'CUSTOMER' });

    const req1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust1.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '101 Indiranagar 100ft Rd',
      });
    expect(req1.status).toBe(201);

    const req2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust2.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '202 Koramangala 4th Block',
      });
    expect(req2.status).toBe(201);

    const booking1Id = req1.body.data.id;
    const booking2Id = req2.body.data.id;

    // Fire both acceptances simultaneously
    const [res1, res2] = await Promise.all([
      request(app)
        .patch(`/api/bookings/${booking1Id}/status`)
        .set('Authorization', `Bearer ${provider.token}`)
        .send({ status: 'ACCEPTED' }),
      request(app)
        .patch(`/api/bookings/${booking2Id}/status`)
        .set('Authorization', `Bearer ${provider.token}`)
        .send({ status: 'ACCEPTED' }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const acceptedCount = await prisma.booking.count({
      where: { slotId: provider.slot.id, status: 'ACCEPTED' },
    });
    expect(acceptedCount).toBe(1);

    const rejectedCount = await prisma.booking.count({
      where: { slotId: provider.slot.id, status: 'REJECTED' },
    });
    expect(rejectedCount).toBe(1);

    const slotRecord = await prisma.availabilitySlot.findUnique({
      where: { id: provider.slot.id },
    });
    expect(slotRecord.isBooked).toBe(true);
  });
});
