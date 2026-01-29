import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import Friendship from '../models/Friendship.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { formatSuccessResponse, formatErrorResponse } from '../utils/helpers.js';

const router = express.Router();

// Get friends list
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const currentUserId = req.userId;
    
    const friendships = await Friendship.find({
      $or: [
        { user1: currentUserId, status: 'accepted' },
        { user2: currentUserId, status: 'accepted' }
      ]
    })
      .populate('user1', 'phoneNumber displayName username email about')
      .populate('user2', 'phoneNumber displayName username email about')
      .lean();
    
    const friendsList = friendships.map(f => {
      const friend = f.user1._id.toString() === currentUserId ? f.user2 : f.user1;
      return {
        id: friend._id.toString(),
        username: friend.username,
        email: friend.email,
        phoneNumber: friend.phoneNumber,
        displayName: friend.displayName,
        about: friend.about || ''
      };
    });

    logger.info(`Friends list retrieved for user ${currentUserId}`);
    
    res.json(formatSuccessResponse(friendsList, 'Friends retrieved successfully'));
  } catch (error) {
    logger.error('Get friends error:', error);
    next(error);
  }
});

// Send friend request
router.post('/request', verifyToken, validateRequest({
  userId: (id) => id ? { valid: true } : { valid: false, error: 'User ID is required' }
}), async (req, res, next) => {
  try {
    const { userId: targetUserId } = req.body;
    const currentUserId = req.userId;
    
    if (currentUserId === targetUserId) {
      return res.status(400).json(formatErrorResponse(
        new Error('Cannot send request to yourself'), 
        400
      ));
    }
    
    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json(formatErrorResponse(
        new Error('User not found'), 
        404
      ));
    }
    
    // Check if already friends
    const existingFriendship = await Friendship.findOne({
      $or: [
        { user1: currentUserId, user2: targetUserId, status: 'accepted' },
        { user1: targetUserId, user2: currentUserId, status: 'accepted' }
      ]
    });
    
    if (existingFriendship) {
      return res.status(400).json(formatErrorResponse(
        new Error('Already friends'), 
        400
      ));
    }
    
    // Check if request already exists
    const existingRequest = await Friendship.findOne({
      user1: currentUserId,
      user2: targetUserId,
      status: 'pending'
    });
    
    if (existingRequest) {
      return res.status(400).json(formatErrorResponse(
        new Error('Request already sent'), 
        400
      ));
    }
    
    // Create friend request
    await Friendship.create({
      user1: currentUserId,
      user2: targetUserId,
      status: 'pending',
      requestedBy: currentUserId
    });
    
    logger.info(`Friend request sent from ${currentUserId} to ${targetUserId}`);
    
    res.json(formatSuccessResponse(null, 'Friend request sent'));
  } catch (error) {
    logger.error('Friend request error:', error);
    next(error);
  }
});

// Accept friend request
router.post('/accept', verifyToken, validateRequest({
  userId: (id) => id ? { valid: true } : { valid: false, error: 'User ID is required' }
}), async (req, res, next) => {
  try {
    const { userId: requesterId } = req.body;
    const currentUserId = req.userId;
    
    const friendship = await Friendship.findOne({
      user1: requesterId,
      user2: currentUserId,
      status: 'pending'
    });
    
    if (!friendship) {
      return res.status(400).json(formatErrorResponse(
        new Error('No pending request'), 
        400
      ));
    }
    
    friendship.status = 'accepted';
    await friendship.save();
    
    logger.info(`Friend request accepted by ${currentUserId} from ${requesterId}`);
    
    res.json(formatSuccessResponse(null, 'Friend request accepted'));
  } catch (error) {
    logger.error('Accept friend error:', error);
    next(error);
  }
});

export default router;
