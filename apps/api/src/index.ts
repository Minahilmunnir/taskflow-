import 'dotenv/config';
import http from 'http';
import { app } from './app';
import { initSocket } from './socket';
import { logger } from './utils/logger';
import { prisma } from './lib/prisma';

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);

// Initialize Socket.IO
initSocket(httpServer);

async function bootstrap() {
  try {
    // Verify DB connection
    await prisma.$connect();
    logger.info('✅ Database connected');

    httpServer.listen(PORT, () => {
      logger.info(`🚀 TaskFlow API running on http://localhost:${PORT}`);
      logger.info(`📡 WebSocket server ready`);
      logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  await prisma.$disconnect();
  httpServer.close(() => {
    logger.info('Server closed.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

bootstrap();

