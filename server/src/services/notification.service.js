import prisma from '../config/prisma.js';

export async function createNotification({ userId, bookingId = null, title, message }, db = prisma) {
  return db.notification.create({
    data: {
      userId,
      bookingId,
      title: title.slice(0, 120),
      message,
    },
  });
}
