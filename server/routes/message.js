import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { formatSuccessResponse, formatErrorResponse } from '../utils/helpers.js';

const router = express.Router();

// Middleware to attach io instance to request
router.use((req, res, next) => {
  req.io = req.app.get('io');
  next();
});

// Get messages for a conversation
router.get('/:conversationId', verifyToken, async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const messages = await Message.find({ roomId: conversationId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();

    const formattedMessages = messages.reverse().map(m => {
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
    });

    logger.info(`Messages retrieved for conversation ${conversationId} by user ${req.userId}`);
    
    res.json(formatSuccessResponse(formattedMessages, 'Messages retrieved successfully'));
  } catch (error) {
    logger.error('Get messages error:', error);
    next(error);
  }
});

// Send a message
router.post('/', verifyToken, validateRequest({
  convo_id: (id) => id ? { valid: true } : { valid: false, error: 'Conversation ID is required' },
  message: (msg) => msg ? { valid: true } : { valid: false, error: 'Message is required' }
}), async (req, res, next) => {
  try {
    const { convo_id, message, type = 'text', expiresIn } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json(formatErrorResponse(
        new Error('User not found'), 
        404
      ));
    }

    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;

    const newMessage = await Message.create({
      roomId: convo_id,
      userId: user._id,
      displayName: user.displayName,
      content: message,
      type,
      expiresAt
    });

    logger.info(`Message sent by ${req.userId} in conversation ${convo_id}`);

    res.json(formatSuccessResponse({
      id: newMessage._id.toString(),
      roomId: newMessage.roomId,
      userId: newMessage.userId.toString(),
      displayName: newMessage.displayName,
      content: newMessage.content,
      type: newMessage.type,
      timestamp: newMessage.timestamp,
      expiresAt: newMessage.expiresAt
    }, 'Message sent successfully'));
  } catch (error) {
    logger.error('Send message error:', error);
    next(error);
  }
});

// Add or remove reaction to a message
router.post('/:messageId/reaction', verifyToken, validateRequest({
  reactionType: (type) => {
    const validTypes = ['good', 'love', 'smile', 'joy', 'wink'];
    return validTypes.includes(type) 
      ? { valid: true } 
      : { valid: false, error: 'Invalid reaction type' };
  }
}), async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const { reactionType } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json(formatErrorResponse(
        new Error('User not found'),
        404
      ));
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json(formatErrorResponse(
        new Error('Message not found'),
        404
      ));
    }

    // Initialize reactions if not exists
    if (!message.reactions) {
      message.reactions = new Map();
    }

    // Get current reactions for this type
    const currentReactions = message.reactions.get(reactionType) || [];
    
    // Check if user already reacted
    const existingReactionIndex = currentReactions.findIndex(
      r => r.userId.toString() === req.userId.toString()
    );

    let updatedReactions;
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
        userId: req.userId,
        displayName: user.displayName,
        timestamp: new Date()
      });
      message.reactions.set(reactionType, currentReactions);
    }

    await message.save();

    // Convert reactions Map to object for response
    const reactions = {};
    message.reactions.forEach((reactionList, type) => {
      reactions[type] = reactionList.map(r => ({
        userId: r.userId.toString(),
        displayName: r.displayName,
        timestamp: r.timestamp
      }));
    });

    logger.info(`Reaction ${existingReactionIndex >= 0 ? 'removed' : 'added'} to message ${messageId} by user ${req.userId}`);

    // Emit socket event for real-time update
    if (req.io) {
      req.io.to(message.roomId).emit('message-reaction', {
        messageId: message._id.toString(),
        reactionType,
        userId: req.userId,
        reactions
      });
    }

    res.json(formatSuccessResponse({ reactions }, 'Reaction updated successfully'));
  } catch (error) {
    logger.error('Reaction error:', error);
    next(error);
  }
});

export default router;
