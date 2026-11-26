import { createServer } from 'node:http';
import app from './app.js';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { logger } from './src/utils/logger.js';
import { User } from './src/models/User.js';
import { setSocketIOInstance } from './src/services/notificationService.js';

const startServer = async () => {
  try {
    await connectDB();
    const allowedOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim());
    const server = createServer(app);
    const io = new Server(server, {
      cors: {
        origin: allowedOrigins,
        credentials: true,
      },
    });

    io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        if (!token) throw new Error('Missing token');

        const payload = jwt.verify(token, env.JWT_SECRET);
        const user = await User.findById(payload.userId).select('status tokenVersion');
        if (
          !user ||
          user.status === 'suspended' ||
          (payload.tokenVersion !== undefined && payload.tokenVersion !== user.tokenVersion)
        ) {
          throw new Error('Invalid session');
        }

        socket.data.userId = user._id.toString();
        next();
      } catch {
        next(new Error('Authentication failed'));
      }
    });

    io.on('connection', (socket) => {
      socket.join(`user:${socket.data.userId}`);
    });
    setSocketIOInstance(io);

    server.listen(env.PORT, () => {
      logger.info(`AAROGYA DRISHTI Backend running in ${env.NODE_ENV} mode on port ${env.PORT}`);
      logger.info(`OpenAPI docs available at: http://localhost:${env.PORT}/api/v1/docs`);
    });

    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Gracefully shutting down...`);
      io.close(async () => {
        await disconnectDB();
        logger.info('HTTP, Socket.IO, and DB connections closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', { error: error.message });
    process.exit(1);
  }
};

startServer();
