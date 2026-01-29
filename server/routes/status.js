import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import Status from '../models/Status.js';
import Friendship from '../models/Friendship.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { formatSuccessResponse, formatErrorResponse } from '../utils/helpers.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}-${file.originalname}`);
  }
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

// Upload status
router.post('/upload', verifyToken, upload.single('media'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json(formatErrorResponse(
        new Error('No file uploaded'), 
        400
      ));
    }
    
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    
    const status = await Status.create({
      userId: req.userId,
      mediaUrl: `/uploads/${req.file.filename}`,
      mediaType: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
      expiresAt
    });
    
    logger.info(`Status uploaded by user ${req.userId}`);
    
    res.json(formatSuccessResponse({
      id: status._id.toString(),
      userId: status.userId.toString(),
      mediaUrl: status.mediaUrl,
      mediaType: status.mediaType,
      createdAt: status.createdAt,
      expiresAt: status.expiresAt
    }, 'Status uploaded successfully'));
  } catch (error) {
    logger.error('Status upload error:', error);
    next(error);
  }
});

// Get user statuses
router.get('/:userId', verifyToken, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;
    
    // Check if friends or own statuses
    if (userId !== currentUserId) {
      const friendship = await Friendship.findOne({
        $or: [
          { user1: currentUserId, user2: userId, status: 'accepted' },
          { user1: userId, user2: currentUserId, status: 'accepted' }
        ]
      });
      
      if (!friendship) {
        return res.status(403).json(formatErrorResponse(
          new Error('Not friends'), 
          403
        ));
      }
    }
    
    const user = await User.findById(userId);
    const statuses = await Status.find({ 
      userId,
      expiresAt: { $gt: new Date() }
    })
      .sort({ createdAt: -1 })
      .lean();
    
    const result = statuses.map(s => ({
      id: s._id.toString(),
      userId: s.userId.toString(),
      mediaUrl: s.mediaUrl,
      mediaType: s.mediaType,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      displayName: user?.displayName
    }));
    
    res.json(formatSuccessResponse(result, 'Statuses retrieved successfully'));
  } catch (error) {
    logger.error('Get statuses error:', error);
    next(error);
  }
});

// Get all friends' statuses
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const currentUserId = req.userId;
    
    // Get all friends
    const friendships = await Friendship.find({
      $or: [
        { user1: currentUserId, status: 'accepted' },
        { user2: currentUserId, status: 'accepted' }
      ]
    }).lean();
    
    const friendIds = [currentUserId];
    friendships.forEach(f => {
      if (f.user1.toString() === currentUserId) {
        friendIds.push(f.user2.toString());
      } else {
        friendIds.push(f.user1.toString());
      }
    });
    
    // Get statuses for all friends
    const statuses = await Status.find({
      userId: { $in: friendIds },
      expiresAt: { $gt: new Date() }
    })
      .populate('userId', 'displayName')
      .sort({ createdAt: -1 })
      .lean();
    
    const result = statuses.map(s => ({
      id: s._id.toString(),
      userId: s.userId._id.toString(),
      mediaUrl: s.mediaUrl,
      mediaType: s.mediaType,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      displayName: s.userId.displayName,
      isOwn: s.userId._id.toString() === currentUserId
    }));
    
    res.json(formatSuccessResponse(result, 'Statuses retrieved successfully'));
  } catch (error) {
    logger.error('Get all statuses error:', error);
    next(error);
  }
});

export default router;
