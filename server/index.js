import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import CryptoJS from 'crypto-js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/database.js';
import User from './models/User.js';
import Message from './models/Message.js';
import logger from './utils/logger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { verifyToken } from './middleware/auth.js';

// Import routes
import authRoutes, { setIOInstance } from './routes/auth.js';
import userRoutes from './routes/user.js';
import messageRoutes from './routes/message.js';
import friendsRoutes from './routes/friends.js';
import statusRoutes from './routes/status.js';
import callsRoutes from './routes/calls.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ENDPOINT || process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 5001;
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET || 'whatschat-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('uploads'));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'ok', 
    message: 'WhatsChat server is running',
    timestamp: new Date().toISOString()
  });
});

// In-memory for active socket connections (lightweight)
const activeUsers = new Map(); // socketId -> user info
const encryptionKeys = new Map(); // userId -> encryption key

// Set Socket.IO instance for auth routes (for real-time OTP updates)
setIOInstance(io);

// Make io instance available to routes
app.set('io', io);

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/message', messageRoutes);
app.use('/api/v1/friends', friendsRoutes);
app.use('/api/v1/status', statusRoutes);
app.use('/api/v1/calls', callsRoutes);

// Encryption key endpoint
app.get('/api/v1/encryption/key', verifyToken, async (req, res, next) => {
  try {
    const userId = req.userId;

    // Generate encryption key if not exists (in production, store in DB)
    if (!encryptionKeys.has(userId)) {
      const encryptionKey = CryptoJS.lib.WordArray.random(256/8).toString();
      encryptionKeys.set(userId, encryptionKey);
    }

    res.json({ 
      success: true,
      data: {
        key: encryptionKeys.get(userId) 
      }
    });
  } catch (error) {
    logger.error('Get encryption key error:', error);
    next(error);
  }
});

// Legacy encryption endpoint (for backward compatibility)
app.get('/api/encryption/key', async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);
    const userId = decoded.userId;

    // Generate encryption key if not exists (in production, store in DB)
    if (!encryptionKeys.has(userId)) {
      const encryptionKey = CryptoJS.lib.WordArray.random(256/8).toString();
      encryptionKeys.set(userId, encryptionKey);
    }

    res.json({ 
      success: true,
      key: encryptionKeys.get(userId) 
    });
  } catch (error) {
    logger.error('Get encryption key error:', error);
    next(error);
  }
});

// Socket.io authentication (optional for OTP flow)
const authenticate = (socket, next) => {
  const token = socket.handshake.auth.token;
  
  // Allow unauthenticated connections for OTP verification flow
  if (!token) {
    socket.userId = null;
    socket.authenticated = false;
    return next();
  }
  
  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);
    
    // Check if userId is a valid MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(decoded.userId)) {
      logger.warn(`Invalid user ID format in socket token: ${decoded.userId}`);
      socket.userId = null;
      socket.authenticated = false;
      return next();
    }
    
    socket.userId = decoded.userId;
    socket.authenticated = true;
    next();
  } catch (err) {
    // Allow connection but mark as unauthenticated
    socket.userId = null;
    socket.authenticated = false;
    next();
  }
};

io.use(authenticate);

// Socket.io connection handling
io.on('connection', async (socket) => {
  const userId = socket.userId;
  const authenticated = socket.authenticated;
  
  // Handle authenticated users
  if (authenticated && userId) {
    try {
      // Check if userId is a valid MongoDB ObjectId
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        logger.warn(`Invalid user ID format in socket connection: ${userId}`);
        socket.disconnect();
        return;
      }

      const user = await User.findById(userId);
      
      if (user) {
        // Update last seen
        user.lastSeen = new Date();
        await user.save();
        
        activeUsers.set(socket.id, {
          userId: user._id.toString(),
          displayName: user.displayName,
          socketId: socket.id
        });

        // Broadcast user online status
        socket.broadcast.emit('user-online', { userId: user._id.toString() });
        
        logger.info(`User ${user.displayName} (${user._id}) connected`);
      } else {
        logger.warn(`User not found for socket connection: ${userId}`);
        socket.disconnect();
      }
    } catch (error) {
      logger.error('Socket connection error:', error);
      socket.disconnect();
    }
  } else {
    // Unauthenticated connection (for OTP flow)
    logger.info('Unauthenticated socket connection (OTP flow)');
  }

  // Join a room (conversation)
  socket.on('join-room', async (roomId) => {
    socket.join(roomId);
    try {
      const messageHistory = await Message.find({ roomId })
        .sort({ timestamp: 1 })
        .limit(100)
        .lean();
      
      socket.emit('message-history', messageHistory.map(m => {
        // Convert reactions Map to object
        const reactions = {};
        if (m.reactions && m.reactions instanceof Map) {
          m.reactions.forEach((reactionList, type) => {
            reactions[type] = Array.isArray(reactionList) ? reactionList.map(r => ({
              userId: r.userId.toString(),
              displayName: r.displayName,
              timestamp: r.timestamp
            })) : [];
          });
        }

        return {
          id: m._id.toString(),
          roomId: m.roomId,
          userId: m.userId.toString(),
          displayName: m.displayName,
          content: m.content,
          type: m.type,
          timestamp: m.timestamp,
          expiresAt: m.expiresAt,
          reactions: reactions
        };
      }));
    } catch (error) {
      logger.error('Join room error:', error);
      socket.emit('message-history', []);
    }
  });

  // Send message
  socket.on('send-message', async (data) => {
    const { roomId, content, type = 'text', expiresIn } = data;
    
    try {
      const user = await User.findById(userId);
      if (!user) return;

      const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;

      const message = await Message.create({
        roomId,
        userId: user._id,
        displayName: user.displayName,
        content,
        type,
        expiresAt
      });

      const messageData = {
        id: message._id.toString(),
        roomId: message.roomId,
        userId: message.userId.toString(),
        displayName: message.displayName,
        content: message.content,
        type: message.type,
        timestamp: message.timestamp,
        expiresAt: message.expiresAt
      };

      io.to(roomId).emit('new-message', messageData);
      logger.info(`Message sent by ${userId} in room ${roomId}`);
    } catch (error) {
      logger.error('Send message error:', error);
    }
  });

  // Typing indicator
  socket.on('typing', async (data) => {
    try {
      const user = await User.findById(userId);
      socket.to(data.roomId).emit('user-typing', {
        userId: userId,
        displayName: user?.displayName,
        roomId: data.roomId
      });
    } catch (error) {
      logger.error('Typing error:', error);
    }
  });

  socket.on('stop-typing', (data) => {
    socket.to(data.roomId).emit('user-stopped-typing', {
      userId: userId,
      roomId: data.roomId
    });
  });

  // Handle message reaction
  socket.on('message-reaction', async (data) => {
    const { messageId, reactionType } = data;
    
    if (!authenticated || !userId) {
      socket.emit('error', { message: 'Unauthorized' });
      return;
    }

    try {
      const user = await User.findById(userId);
      if (!user) return;

      const message = await Message.findById(messageId);
      if (!message) return;

      // Initialize reactions if not exists
      if (!message.reactions) {
        message.reactions = new Map();
      }

      // Get current reactions for this type
      const currentReactions = message.reactions.get(reactionType) || [];
      
      // Check if user already reacted
      const existingReactionIndex = currentReactions.findIndex(
        r => r.userId.toString() === userId.toString()
      );

      if (existingReactionIndex >= 0) {
        // Remove reaction (toggle off)
        currentReactions.splice(existingReactionIndex, 1);
        if (currentReactions.length === 0) {
          message.reactions.delete(reactionType);
        } else {
          message.reactions.set(reactionType, currentReactions);
        }
      } else {
        // Add reaction
        currentReactions.push({
          userId: user._id,
          displayName: user.displayName,
          timestamp: new Date()
        });
        message.reactions.set(reactionType, currentReactions);
      }

      await message.save();

      // Convert reactions Map to object
      const reactions = {};
      message.reactions.forEach((reactionList, type) => {
        reactions[type] = reactionList.map(r => ({
          userId: r.userId.toString(),
          displayName: r.displayName,
          timestamp: r.timestamp
        }));
      });

      // Broadcast to room
      io.to(message.roomId).emit('message-reaction', {
        messageId: message._id.toString(),
        reactionType,
        userId: userId,
        reactions
      });
    } catch (error) {
      logger.error('Message reaction error:', error);
      socket.emit('error', { message: 'Failed to update reaction' });
    }
  });

  // Video call signaling (WebRTC)
  socket.on('video-call-offer', async (data) => {
    const { to, offer } = data;
    try {
      const user = await User.findById(userId);
      const targetSocket = Array.from(activeUsers.values())
        .find(u => u.userId === to);
      if (targetSocket) {
        io.to(targetSocket.socketId).emit('video-call-offer', {
          from: userId,
          fromName: user?.displayName,
          offer
        });
      }
    } catch (error) {
      logger.error('Video call offer error:', error);
    }
  });

  socket.on('video-call-answer', (data) => {
    const { to, answer } = data;
    const targetSocket = Array.from(activeUsers.values())
      .find(u => u.userId === to);
    if (targetSocket) {
      io.to(targetSocket.socketId).emit('video-call-answer', {
        from: userId,
        answer
      });
    }
  });

  socket.on('video-call-ice-candidate', (data) => {
    const { to, candidate } = data;
    const targetSocket = Array.from(activeUsers.values())
      .find(u => u.userId === to);
    if (targetSocket) {
      io.to(targetSocket.socketId).emit('video-call-ice-candidate', {
        from: userId,
        candidate
      });
    }
  });

  socket.on('video-call-end', (data) => {
    const { to } = data;
    const targetSocket = Array.from(activeUsers.values())
      .find(u => u.userId === to);
    if (targetSocket) {
      io.to(targetSocket.socketId).emit('video-call-end', {
        from: userId
      });
    }
  });

  socket.on('video-call-reject', (data) => {
    const { to } = data;
    const targetSocket = Array.from(activeUsers.values())
      .find(u => u.userId === to);
    if (targetSocket) {
      io.to(targetSocket.socketId).emit('video-call-reject', {
        from: userId
      });
    }
  });

  // Disconnect
  socket.on('disconnect', async () => {
    const userInfo = activeUsers.get(socket.id);
    activeUsers.delete(socket.id);
    
    if (userInfo) {
      try {
        const user = await User.findById(userInfo.userId);
        if (user) {
          user.lastSeen = new Date();
          await user.save();
        }
        socket.broadcast.emit('user-offline', { userId: userInfo.userId });
        logger.info(`User ${userInfo.displayName} (${userInfo.userId}) disconnected`);
      } catch (error) {
        logger.error('Disconnect error:', error);
      }
    }
  });
});

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Start server after MongoDB connection
connectDB().then(() => {
  httpServer.listen(PORT, 'localhost', () => {
    logger.info(`WhatsChat server running on http://localhost:${PORT}`);
    logger.info(`MongoDB connected - Ready for billions of users! 🚀`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}).catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
