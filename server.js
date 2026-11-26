<<<<<<< HEAD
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
=======
import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { logger } from './utils/logger.js';
import { Server as SocketServer } from 'socket.io';
import { setLeaderboardSocket } from './services/leaderboard.service.js';
import { closeRateLimitStores } from './middleware/rateLimit.middleware.js';
import { verifyAccessToken } from './services/token.service.js';
import { User } from './models/user.model.js';
import { domainEvents, DOMAIN_EVENTS } from './utils/events.js';
import chatService from './services/chat.service.js';
import callService from './services/call.service.js';

// Create HTTP server from Express app so WebSockets / Socket.io can attach later
export const server = http.createServer(app);
export const io = new SocketServer(server, {
  cors: { origin: env.CLIENT_URL.split(',').map((url) => url.trim()), credentials: true },
});
setLeaderboardSocket(io);

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).select('_id isActive');
    if (!user?.isActive) return next(new Error('Authentication required'));
    socket.data.userId = user._id.toString();
    next();
  } catch {
    next(new Error('Authentication required'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.data.userId}`);
  socket.data.callRooms = new Map();

  socket.on('chat:join', async ({ roomId } = {}, acknowledge = () => {}) => {
    try {
      await chatService.getRoomForUser(roomId, socket.data.userId);
      await socket.join(`chat:${roomId}`);
      acknowledge({ ok: true });
    } catch (error) {
      acknowledge({ ok: false, message: error.message });
    }
  });

  socket.on('chat:leave', ({ roomId } = {}) => {
    if (roomId) socket.leave(`chat:${roomId}`);
  });

  socket.on('chat:message', async (payload = {}, acknowledge = () => {}) => {
    try {
      if (!socket.rooms.has(`chat:${payload.roomId}`))
        throw new Error('Join the chat room before sending messages.');
      const message = await chatService.sendMessage({ ...payload, userId: socket.data.userId });
      acknowledge({ ok: true, message });
    } catch (error) {
      acknowledge({ ok: false, message: error.message });
    }
  });

  socket.on('chat:read', async ({ roomId } = {}) => {
    try {
      if (!socket.rooms.has(`chat:${roomId}`)) return;
      await chatService.markRoomRead({ roomId, userId: socket.data.userId });
    } catch {
      // A stale room membership is harmless; the next room load refreshes receipts.
    }
  });

  socket.on('chat:typing', ({ roomId, typing } = {}) => {
    if (!roomId || !socket.rooms.has(`chat:${roomId}`)) return;
    socket.to(`chat:${roomId}`).emit('chat:typing', {
      roomId,
      userId: socket.data.userId,
      typing: Boolean(typing),
    });
  });

  socket.on('call:join', async ({ callId, token } = {}, acknowledge = () => {}) => {
    try {
      const result = await callService.authorizeSocketJoin({
        callId,
        userId: socket.data.userId,
        token,
      });
      const room = `call:${result.room}`;
      await socket.join(room);
      socket.data.callRooms.set(callId, result.room);
      socket.to(room).emit('call:participant-joined', {
        userId: socket.data.userId,
        micEnabled: true,
        cameraEnabled: true,
      });
      acknowledge({ ok: true, participants: result.participants });
    } catch (error) {
      acknowledge({ ok: false, message: error.message });
    }
  });

  const relayCallEvent = (eventName, payload = {}) => {
    const callId = payload.callId;
    const roomId = socket.data.callRooms.get(callId);
    if (!roomId) return;
    const data = { ...payload, userId: socket.data.userId };
    socket.to(`call:${roomId}`).emit(eventName, data);
  };

  socket.on('call:offer', (payload = {}) => {
    if (typeof payload.description?.sdp !== 'string' || payload.description.sdp.length > 200_000)
      return;
    relayCallEvent('call:offer', payload);
  });
  socket.on('call:answer', (payload = {}) => {
    if (typeof payload.description?.sdp !== 'string' || payload.description.sdp.length > 200_000)
      return;
    relayCallEvent('call:answer', payload);
  });
  socket.on('call:ice-candidate', (payload = {}) => {
    if (payload.candidate && String(payload.candidate.candidate || '').length > 4096) return;
    relayCallEvent('call:ice-candidate', payload);
  });
  socket.on('call:toggle-media', async (payload = {}) => {
    const roomId = socket.data.callRooms.get(payload.callId);
    if (!roomId) return;
    try {
      const state = await callService.updateMediaState({
        callId: payload.callId,
        userId: socket.data.userId,
        media: payload.media || {},
      });
      socket.to(`call:${roomId}`).emit('call:toggle-media', { ...state, callId: payload.callId });
    } catch {
      // Ignore stale media updates after a call has ended.
    }
  });
  socket.on('call:leave', async ({ callId } = {}) => {
    const roomId = socket.data.callRooms.get(callId);
    if (!callId || !roomId) return;
    try {
      await callService.leaveCall(callId, socket.data.userId);
      socket.leave(`call:${roomId}`);
      socket.data.callRooms.delete(callId);
    } catch {
      // A stale leave event is harmless.
    }
  });

  socket.on('call:room-leave', ({ callId } = {}) => {
    const roomId = socket.data.callRooms.get(callId);
    if (!roomId) return;
    socket.leave(`call:${roomId}`);
    socket.data.callRooms.delete(callId);
  });
});

domainEvents.on(DOMAIN_EVENTS.REVIEW_ASSIGNED, (event) => {
  if (event.learnerId) {
    io.to(`user:${event.learnerId}`).emit(DOMAIN_EVENTS.REVIEW_ASSIGNED, {
      reviewId: event.reviewId,
    });
  }
});

domainEvents.on('notify:new', (notification) => {
  const userId = notification.user?._id?.toString() || notification.user?.toString();
  if (userId) io.to(`user:${userId}`).emit('notify:new', notification.toObject?.() || notification);
});

domainEvents.on('chat:message:new', (message) => {
  const roomId = message.room?._id?.toString() || message.room?.toString();
  if (roomId) io.to(`chat:${roomId}`).emit('chat:message', message.toObject?.() || message);
});

domainEvents.on('chat:read:new', (event) => {
  io.to(`chat:${event.roomId}`).emit('chat:read', event);
});

domainEvents.on('call:participant-left', (event) => {
  io.to(`call:${event.room}`).emit('call:leave', event);
});

domainEvents.on('call:ended', (event) => {
  io.to(`call:${event.room}`).emit('call:ended', event);
});

let isShuttingDown = false;

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.warn(`Received ${signal}. Initiating graceful shutdown...`);

  // Force shutdown after 10 seconds if connections hang
  const forceExitTimeout = setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing process exit.');
    process.exit(1);
  }, 10000);

  server.close(async () => {
    logger.info('HTTP server closed.');
    try {
      await closeRateLimitStores();
      await disconnectDB();
      logger.info('Database disconnected cleanly.');
      clearTimeout(forceExitTimeout);
      process.exit(0);
    } catch (err) {
      logger.error('Error during database disconnection during shutdown:', err);
      clearTimeout(forceExitTimeout);
      process.exit(1);
    }
  });
};

// Handle process termination signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled Promise rejections
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection detected:', reason);
  gracefulShutdown('unhandledRejection');
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception occurred:', err);
  process.exit(1);
});

// Start the server
const startServer = async () => {
  try {
    await connectDB();
    server.listen(env.PORT, () => {
      logger.info(
        `Server running in ${env.NODE_ENV} mode on port ${env.PORT} (http://localhost:${env.PORT})`
      );
      logger.info(`Health check available at http://localhost:${env.PORT}/api/v1/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error.message);
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
    process.exit(1);
  }
};

startServer();
<<<<<<< HEAD
=======

export default server;
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
