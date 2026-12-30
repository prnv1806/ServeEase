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

describe('RBAC & Resource Ownership Access Control', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('blocks unauthenticated requests with 401 and cross-role routes with 403', async () => {
    const unauthBookings = await request(app).get('/api/bookings');
    expect(unauthBookings.status).toBe(401);

    const unauthAdmin = await request(app).get('/api/admin/stats');
    expect(unauthAdmin.status).toBe(401);

    const cust = await createUser({ name: 'Cust', email: 'cust@test.local', role: 'CUSTOMER' });
    const custAdmin = await request(app)
      .get('/api/admin/providers')
      .set('Authorization', `Bearer ${cust.token}`);
    expect(custAdmin.status).toBe(403);

    const custProv = await request(app)
      .get('/api/provider/services')
      .set('Authorization', `Bearer ${cust.token}`);
    expect(custProv.status).toBe(403);
  });

  it('prevents Provider A from modifying Provider B services/slots or accepting Provider B bookings', async () => {
    const category = await createCategory('Plumber');
    const provA = await createProviderWithServiceAndSlot({
      name: 'Provider A',
      email: 'prova@test.local',
      categoryId: category.id,
      startHHMM: '09:00',
      endHHMM: '10:00',
    });
    const provB = await createProviderWithServiceAndSlot({
      name: 'Provider B',
      email: 'provb@test.local',
      categoryId: category.id,
      startHHMM: '11:00',
      endHHMM: '12:00',
    });
    const cust = await createUser({ name: 'Cust', email: 'cust2@test.local', role: 'CUSTOMER' });

    const bookingB = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${cust.token}`)
      .send({
        providerId: provB.profile.id,
        serviceId: provB.service.id,
        slotId: provB.slot.id,
        serviceAddress: '99 Jayanagar',
      });
    expect(bookingB.status).toBe(201);

    const editBService = await request(app)
      .patch(`/api/provider/services/${provB.service.id}`)
      .set('Authorization', `Bearer ${provA.token}`)
      .send({ price: 999 });
    expect(editBService.status).toBe(403);

    const delBSlot = await request(app)
      .delete(`/api/provider/slots/${provB.slot.id}`)
      .set('Authorization', `Bearer ${provA.token}`);
    expect(delBSlot.status).toBe(403);

    const acceptBBooking = await request(app)
      .patch(`/api/bookings/${bookingB.body.data.id}/status`)
      .set('Authorization', `Bearer ${provA.token}`)
      .send({ status: 'ACCEPTED' });
    expect(acceptBBooking.status).toBe(403);
  });

  it('excludes PENDING providers from GET /api/providers and blocks them from accepting bookings', async () => {
    const category = await createCategory('Cleaner');
    const approved = await createProviderWithServiceAndSlot({
      name: 'Approved Pro',
      email: 'approved@test.local',
      approvalStatus: 'APPROVED',
      categoryId: category.id,
    });
    const pending = await createProviderWithServiceAndSlot({
      name: 'Pending Pro',
      email: 'pending@test.local',
      approvalStatus: 'PENDING',
      categoryId: category.id,
    });

    const listRes = await request(app).get('/api/providers');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].id).toBe(approved.profile.id);

    const cust = await createUser({ name: 'Cust', email: 'cust3@test.local', role: 'CUSTOMER' });
    // Even if a booking existed against a pending provider, accepting returns 403
    const forcedBooking = await prisma.booking.create({
      data: {
        customerId: cust.user.id,
        providerId: pending.profile.id,
        serviceId: pending.service.id,
        slotId: pending.slot.id,
        status: 'REQUESTED',
        serviceAddress: '55 Indiranagar',
        priceSnapshot: 499,
      },
    });

    const acceptRes = await request(app)
      .patch(`/api/bookings/${forcedBooking.id}/status`)
      .set('Authorization', `Bearer ${pending.token}`)
      .send({ status: 'ACCEPTED' });
    expect(acceptRes.status).toBe(403);
  });
});
