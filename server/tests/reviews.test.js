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

describe('Reviews — One Review Per Completed Booking', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('enforces COMPLETED status, booking ownership, rating recalculation, and 409 on duplicate review', async () => {
    const category = await createCategory('Electrician');
    const provider = await createProviderWithServiceAndSlot({
      name: 'Rajesh Electrician',
      email: 'rajesh@test.local',
      categoryId: category.id,
    });
    const owner = await createUser({ name: 'Owner Cust', email: 'owner@test.local', role: 'CUSTOMER' });
    const other = await createUser({ name: 'Other Cust', email: 'other@test.local', role: 'CUSTOMER' });

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        providerId: provider.profile.id,
        serviceId: provider.service.id,
        slotId: provider.slot.id,
        serviceAddress: '101 MG Road',
      });
    const bookingId = createRes.body.data.id;

    // Review on REQUESTED -> 400
    const revRequested = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ bookingId, rating: 5, comment: 'Too early!' });
    expect(revRequested.status).toBe(400);

    // Move to ACCEPTED -> review still returns 400
    await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'ACCEPTED' });

    const revAccepted = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ bookingId, rating: 5, comment: 'Still not completed' });
    expect(revAccepted.status).toBe(400);

    // Complete booking
    await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'IN_PROGRESS' });
    await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'COMPLETED' });

    // Different customer reviewing someone else's booking -> 403
    const revOther = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${other.token}`)
      .send({ bookingId, rating: 1, comment: 'Not my booking' });
    expect(revOther.status).toBe(403);

    // First valid review -> 201 and updates provider average_rating
    const revValid = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ bookingId, rating: 4, comment: 'Very professional service!' });
    expect(revValid.status).toBe(201);

    const updatedProfile = await prisma.providerProfile.findUnique({
      where: { id: provider.profile.id },
    });
    expect(Number(updatedProfile.averageRating)).toBe(4);
    expect(updatedProfile.totalReviews).toBe(1);

    // Second review on same booking -> 409 Conflict
    const revDup = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ bookingId, rating: 5, comment: 'Trying again' });
    expect(revDup.status).toBe(409);
  });
});
