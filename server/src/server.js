import 'dotenv/config';
import http from 'http';
import app from './app.js';
import prisma from './config/prisma.js';
import { initSocket } from './config/socket.js';

const PORT = Number(process.env.PORT) || 5000;

const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(PORT, () => {
  console.log(`ServeEase API & Socket.io server running on http://localhost:${PORT}`);
});

async function shutdown() {
  httpServer.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
