import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from './prisma.js';

let ioInstance = null;

/**
 * Verify that the authenticated socket user is either the booking's customer or assigned provider.
 *
 * @param {string} bookingId
 * @param {object} user
 */
async function verifyBookingParticipant(bookingId, user) {
  if (!bookingId || typeof bookingId !== 'string') {
    throw new Error('Valid bookingId is required.');
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      customerId: true,
      providerId: true,
      status: true,
    },
  });

  if (!booking) {
    throw new Error('Booking not found.');
  }

  const isCustomer = booking.customerId === user.id;
  const isProvider = Boolean(user.providerProfile && user.providerProfile.id === booking.providerId);

  if (!isCustomer && !isProvider) {
    throw new Error('Forbidden: you are not a participant of this booking.');
  }

  return { booking, isCustomer, isProvider };
}

/**
 * Initialize Socket.io on top of the Node HTTP server.
 *
 * @param {import('http').Server} httpServer
 * @returns {Server}
 */
export function initSocket(httpServer) {
  const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

  ioInstance = new Server(httpServer, {
    cors: {
      origin: clientOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (typeof socket.handshake.headers?.authorization === 'string' &&
        socket.handshake.headers.authorization.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7).trim()
          : '');

      if (!rawToken) {
        return next(new Error('Authentication token is required.'));
      }

      const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        select: {
          id: true,
          name: true,
          role: true,
          isActive: true,
          providerProfile: { select: { id: true } },
        },
      });

      if (!user || !user.isActive) {
        return next(new Error('Unauthorized socket connection.'));
      }

      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error('Invalid authentication token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.on('join_booking_room', async (payload, callback) => {
      try {
        const bookingId = typeof payload === 'string' ? payload : payload?.bookingId;
        await verifyBookingParticipant(bookingId, socket.user);

        const roomName = `booking_${bookingId}`;
        await socket.join(roomName);
        if (typeof callback === 'function') {
          callback({ ok: true, room: roomName });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ ok: false, error: err.message });
        }
      }
    });

    socket.on('send_message', async (payload, callback) => {
      try {
        const bookingId = payload?.bookingId;
        const rawContent = typeof payload?.content === 'string' ? payload.content.trim() : '';

        if (!rawContent || rawContent.length > 2000) {
          throw new Error('Message must be between 1 and 2000 characters.');
        }

        await verifyBookingParticipant(bookingId, socket.user);

        const message = await prisma.message.create({
          data: {
            bookingId,
            senderId: socket.user.id,
            content: rawContent,
          },
          include: {
            sender: {
              select: { id: true, name: true, role: true },
            },
          },
        });

        const roomName = `booking_${bookingId}`;
        ioInstance.to(roomName).emit('receive_message', message);

        if (typeof callback === 'function') {
          callback({ ok: true, message });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ ok: false, error: err.message });
        }
      }
    });

    socket.on('provider_location_update', async (payload, callback) => {
      try {
        const bookingId = payload?.bookingId;
        const lat = Number(payload?.lat);
        const lng = Number(payload?.lng);

        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          throw new Error('Valid numeric lat and lng are required.');
        }

        const { isProvider } = await verifyBookingParticipant(bookingId, socket.user);
        if (!isProvider) {
          throw new Error('Only the assigned provider can broadcast live location.');
        }

        const update = {
          bookingId,
          lat,
          lng,
          updatedAt: payload?.updatedAt || new Date().toISOString(),
        };

        const roomName = `booking_${bookingId}`;
        ioInstance.to(roomName).emit('location_updated', update);

        if (typeof callback === 'function') {
          callback({ ok: true, update });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ ok: false, error: err.message });
        }
      }
    });
  });

  return ioInstance;
}

/**
 * Retrieve the initialized Socket.io server instance if running.
 */
export function getIo() {
  return ioInstance;
}
