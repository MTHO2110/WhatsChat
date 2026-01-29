import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import { validateRequest, validateEmail, validateDisplayName } from '../middleware/validation.js';
import { normalizePhoneNumber } from '../utils/helpers.js';
import User from '../models/User.js';
import Friendship from '../models/Friendship.js';
import logger from '../utils/logger.js';
import { formatSuccessResponse, formatErrorResponse } from '../utils/helpers.js';

const router = express.Router();

// Get all users (for search)
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const currentUserId = req.userId;
    const { search } = req.query;
    
    let query = { _id: { $ne: currentUserId } };
    
    // Advanced search by username, email, phone, or display name
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      const phoneDigits = search.replace(/\D/g, '');
      
      query.$or = [
        { username: searchRegex },
        { displayName: searchRegex },
        { email: searchRegex },
        { phoneNumber: { $regex: phoneDigits } }
      ];
    }

    const users = await User.find(query)
      .select('phoneNumber displayName username email about')
      .limit(50)
      .lean();

    // Get friendships for current user
    const friendships = await Friendship.find({
      $or: [
        { user1: currentUserId, status: 'accepted' },
        { user2: currentUserId, status: 'accepted' }
      ]
    }).lean();

    const friendIds = new Set();
    friendships.forEach(f => {
      if (f.user1.toString() === currentUserId) {
        friendIds.add(f.user2.toString());
      } else {
        friendIds.add(f.user1.toString());
      }
    });

    // Get pending requests
    const pendingRequests = await Friendship.find({
      user2: currentUserId,
      status: 'pending'
    }).lean();
    const pendingRequestIds = new Set(pendingRequests.map(f => f.user1.toString()));

    const userList = users.map(u => ({
      id: u._id.toString(),
      username: u.username,
      email: u.email,
      phoneNumber: u.phoneNumber,
      displayName: u.displayName,
      about: u.about || '',
      isFriend: friendIds.has(u._id.toString()),
      hasPendingRequest: pendingRequestIds.has(u._id.toString())
    }));

    logger.info(`User search performed by ${currentUserId}, results: ${userList.length}`);
    
    res.json(formatSuccessResponse(userList, 'Users retrieved successfully'));
  } catch (error) {
    logger.error('Get users error:', error);
    next(error);
  }
});

// Get user profile
router.get('/profile', verifyToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId)
      .select('-__v')
      .lean();

    if (!user) {
      return res.status(404).json(formatErrorResponse(
        new Error('User not found'), 
        404
      ));
    }

    res.json(formatSuccessResponse({
      id: user._id.toString(),
      phoneNumber: user.phoneNumber,
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      about: user.about || '',
      profilePicture: user.profilePicture || process.env.DEFAULT_PICTURE,
      isVerified: user.isVerified,
      lastSeen: user.lastSeen
    }, 'Profile retrieved successfully'));
  } catch (error) {
    logger.error('Get profile error:', error);
    next(error);
  }
});

// Update user profile
router.put('/profile', verifyToken, validateRequest({
  displayName: (name) => name ? validateDisplayName(name) : { valid: true }
}), async (req, res, next) => {
  try {
    const { displayName, username, email, phoneNumber, about } = req.body;
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json(formatErrorResponse(
        new Error('User not found'), 
        404
      ));
    }

    // Validate email if provided
    if (email) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        return res.status(400).json(formatErrorResponse(
          new Error(emailValidation.error), 
          400
        ));
      }
    }

    // Check for duplicates
    if (username) {
      const existingUser = await User.findOne({ username, _id: { $ne: req.userId } });
      if (existingUser) {
        return res.status(400).json(formatErrorResponse(
          new Error('Username already taken'), 
          400
        ));
      }
    }
    
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: req.userId } });
      if (existingUser) {
        return res.status(400).json(formatErrorResponse(
          new Error('Email already registered'), 
          400
        ));
      }
    }

    // Update user fields
    if (displayName !== undefined) user.displayName = displayName;
    if (username !== undefined) user.username = username || null;
    if (email !== undefined) user.email = email || null;
    if (phoneNumber !== undefined) user.phoneNumber = normalizePhoneNumber(phoneNumber);
    if (about !== undefined) user.about = about || '';

    await user.save();
    
    logger.info(`Profile updated for user ${req.userId}`);

    res.json(formatSuccessResponse({
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      phoneNumber: user.phoneNumber,
      displayName: user.displayName,
      about: user.about || ''
    }, 'Profile updated successfully'));
  } catch (error) {
    logger.error('Profile update error:', error);
    next(error);
  }
});

export default router;
