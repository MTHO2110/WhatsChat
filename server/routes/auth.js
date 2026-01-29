import express from 'express';
import { verifyToken, generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth.js';
import { validateRequest, validatePhoneNumber, validateOTP, validateDisplayName } from '../middleware/validation.js';
import { normalizePhoneNumber, generateOTP } from '../utils/helpers.js';
import User from '../models/User.js';
import OTP from '../models/OTP.js';
import logger from '../utils/logger.js';
import { formatSuccessResponse, formatErrorResponse } from '../utils/helpers.js';
import CryptoJS from 'crypto-js';

const router = express.Router();

// Store io instance for real-time updates (will be set from index.js)
let ioInstance = null;
export const setIOInstance = (io) => {
  ioInstance = io;
};

// Request OTP
router.post('/verify/request', validateRequest({
  phoneNumber: validatePhoneNumber
}), async (req, res, next) => {
  try {
    const { phoneNumber, method = 'sms' } = req.body;
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    logger.info(`OTP request for ${phoneNumber} -> normalized to ${normalizedPhone}`);

    // Delete old OTPs for this phone number (try both formats)
    await OTP.deleteMany({ 
      $or: [
        { phoneNumber: normalizedPhone },
        { phoneNumber: normalizedPhone.startsWith('+') ? normalizedPhone.substring(1) : `+${normalizedPhone}` }
      ]
    });

    // Create new OTP (ensure code is stored as string)
    const otpDoc = await OTP.create({
      phoneNumber: normalizedPhone,
      code: String(code), // Ensure it's stored as string
      expiresAt,
      attempts: 0,
      verified: false
    });
    
    logger.info(`OTP created for ${normalizedPhone}: code="${code}", stored as="${otpDoc.code}"`);

    logger.info(`OTP requested for ${normalizedPhone} via ${method}`);

    // In production, send SMS via Twilio, AWS SNS, etc.
    // For development, log the code and return it
    if (process.env.NODE_ENV === 'development') {
      console.log(`\n${'='.repeat(50)}`);
      console.log(`📱 ${method.toUpperCase()} OTP for ${normalizedPhone}: ${code}`);
      console.log(`⏰ Expires in 10 minutes`);
      console.log(`${'='.repeat(50)}\n`);
    }

    // Emit real-time event if Socket.IO is available
    if (ioInstance) {
      // Find any connected sockets for this phone number (if user is already connected)
      ioInstance.emit('otp-sent', {
        phoneNumber: normalizedPhone,
        method,
        expiresAt: expiresAt.toISOString()
      });
    }

    // Always return code in development, even if NODE_ENV is not set
    const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV || process.env.NODE_ENV === '';
    
    res.json({
      success: true,
      message: method === 'voice' ? 'Calling you with the code...' : 'OTP sent via SMS',
      code: isDevelopment ? code : undefined,
      phoneNumber: normalizedPhone,
      expiresAt: expiresAt.toISOString()
    });
  } catch (error) {
    logger.error('OTP request error:', error);
    next(error);
  }
});

// Verify OTP
router.post('/verify/confirm', validateRequest({
  phoneNumber: validatePhoneNumber,
  code: validateOTP
}), async (req, res, next) => {
  try {
    const { phoneNumber, code, displayName } = req.body;
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    // Ensure code is a string and trim it
    const trimmedCode = String(code || '').trim();
    
    logger.info(`OTP verification attempt: phone="${phoneNumber}" -> normalized="${normalizedPhone}", code="${trimmedCode}" (length: ${trimmedCode.length})`);

    logger.info(`OTP verification attempt for ${normalizedPhone} with code ${trimmedCode}`);

    // Find OTP - try both normalized and original formats
    let otpRecord = await OTP.findOne({ 
      phoneNumber: normalizedPhone,
      verified: false
    }).sort({ createdAt: -1 });

    // If not found, try without the + prefix
    if (!otpRecord && normalizedPhone.startsWith('+')) {
      const withoutPlus = normalizedPhone.substring(1);
      otpRecord = await OTP.findOne({ 
        phoneNumber: withoutPlus,
        verified: false
      }).sort({ createdAt: -1 });
    }

    // If still not found, try with + prefix
    if (!otpRecord && !normalizedPhone.startsWith('+')) {
      otpRecord = await OTP.findOne({ 
        phoneNumber: `+${normalizedPhone}`,
        verified: false
      }).sort({ createdAt: -1 });
    }

    if (!otpRecord) {
      logger.warn(`No OTP found for ${normalizedPhone}`);
      return res.status(400).json(formatErrorResponse(
        new Error('No OTP found. Please request a new code.'), 
        400
      ));
    }

    // Check if expired
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json(formatErrorResponse(
        new Error('OTP expired. Please request a new code.'), 
        400
      ));
    }

    // Check attempts
    if (otpRecord.attempts >= 5) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json(formatErrorResponse(
        new Error('Too many attempts. Please request a new code.'), 
        400
      ));
    }

    // Verify code (trim whitespace and compare as strings)
    const storedCode = String(otpRecord.code).trim();
    const providedCode = String(trimmedCode).trim();
    
    logger.info(`OTP verification: stored="${storedCode}", provided="${providedCode}", match=${storedCode === providedCode}`);
    
    if (storedCode !== providedCode) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      logger.warn(`Invalid OTP code for ${normalizedPhone}. Stored: "${storedCode}", Provided: "${providedCode}". Attempts: ${otpRecord.attempts}`);
      return res.status(400).json(formatErrorResponse(
        new Error(`Invalid code. ${5 - otpRecord.attempts} attempts remaining.`), 
        400
      ));
    }

    // Mark OTP as verified
    otpRecord.verified = true;
    await otpRecord.save();

    // Find or create user
    let user = await User.findOne({ phoneNumber: normalizedPhone });
    
    if (!user) {
      user = await User.create({
        phoneNumber: normalizedPhone,
        displayName: displayName || normalizedPhone,
        isVerified: true
      });
      logger.info(`New user created: ${user._id}`);
    } else {
      user.isVerified = true;
      user.lastSeen = new Date();
      await user.save();
      logger.info(`User verified: ${user._id}`);
    }

    // Generate tokens
    const accessToken = generateAccessToken(user._id.toString());
    const refreshToken = generateRefreshToken(user._id.toString());

    // Return response in format expected by frontend
    res.json({
      success: true,
      token: accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        phoneNumber: user.phoneNumber,
        displayName: user.displayName,
        username: user.username,
        email: user.email,
        about: user.about || '',
        isVerified: user.isVerified
      },
      message: 'Verification successful'
    });
  } catch (error) {
    logger.error('OTP verification error:', error);
    next(error);
  }
});

// Refresh token
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json(formatErrorResponse(
        new Error('Refresh token required'), 
        401
      ));
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json(formatErrorResponse(
        new Error('User not found'), 
        401
      ));
    }

    const newAccessToken = generateAccessToken(user._id.toString());
    
    res.json(formatSuccessResponse({
      token: newAccessToken
    }, 'Token refreshed'));
  } catch (error) {
    logger.error('Token refresh error:', error);
    next(error);
  }
});

export default router;
