import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import Call from '../models/Call.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { formatSuccessResponse } from '../utils/helpers.js';

const router = express.Router();

// Get call history for current user (grouped by other participant)
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const currentUserId = req.userId;

    const calls = await Call.find({
      $or: [{ callerId: currentUserId }, { receiverId: currentUserId }]
    })
      .sort({ createdAt: -1 })
      .populate('callerId', 'displayName phoneNumber')
      .populate('receiverId', 'displayName phoneNumber')
      .lean();

    // Group by other user and build CallHistoryUser shape
    const byOther = new Map();
    for (const c of calls) {
      const otherId = c.callerId._id.toString() === currentUserId
        ? c.receiverId._id.toString()
        : c.callerId._id.toString();
      const otherUser = c.callerId._id.toString() === currentUserId ? c.receiverId : c.callerId;
      const direction = c.callerId._id.toString() === currentUserId ? 'outgoing' : 'incoming';

      const callEntry = {
        id: c._id.toString(),
        callerId: c.callerId._id.toString(),
        receiverId: c.receiverId._id.toString(),
        type: c.type || 'voice',
        status: c.status || 'missed',
        duration: c.duration || 0,
        startedAt: c.startedAt ? new Date(c.startedAt).toISOString() : new Date().toISOString(),
        endedAt: c.endedAt ? new Date(c.endedAt).toISOString() : null,
        direction,
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString()
      };

      if (!byOther.has(otherId)) {
        byOther.set(otherId, {
          userId: otherId,
          user: {
            id: otherId,
            displayName: otherUser.displayName || 'Unknown',
            phoneNumber: otherUser.phoneNumber,
            profilePicture: null
          },
          lastCall: callEntry,
          callCount: 0
        });
      }
      const entry = byOther.get(otherId);
      entry.callCount += 1;
      // Keep first (most recent) as lastCall
      if (entry.callCount === 1) {
        entry.lastCall = callEntry;
      }
    }

    const data = Array.from(byOther.values());

    logger.info(`Call history retrieved for user ${currentUserId}`);
    res.json(formatSuccessResponse(data, 'Call history retrieved successfully'));
  } catch (error) {
    logger.error('Get call history error:', error);
    next(error);
  }
});

export default router;
