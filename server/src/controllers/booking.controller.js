import * as bookingService from '../services/booking.service.js';
import { sendSuccess } from '../utils/response.js';

export async function createBooking(req, res, next) {
  try {
    const booking = await bookingService.createBooking(req.user.id, req.body);
    return sendSuccess(res, booking, 201);
  } catch (err) {
    next(err);
  }
}

export async function listBookings(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10) || 10));
    const status = req.query.status?.trim();

    const result = await bookingService.listUserBookings(req.user, { status, page, limit });
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(req, res, next) {
  try {
    const booking = await bookingService.getBookingDetail(req.params.id, req.user);
    return sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(req, res, next) {
  try {
    const updated = await bookingService.updateBookingStatus(req.params.id, req.user, req.body);
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function getBookingMessages(req, res, next) {
  try {
    const messages = await bookingService.listBookingMessages(req.params.id, req.user);
    return sendSuccess(res, messages);
  } catch (err) {
    next(err);
  }
}

export async function postBookingMessage(req, res, next) {
  try {
    const message = await bookingService.createBookingMessage(req.params.id, req.user, req.body);
    return sendSuccess(res, message, 201);
  } catch (err) {
    next(err);
  }
}
