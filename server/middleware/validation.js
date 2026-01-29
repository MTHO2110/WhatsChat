import validator from 'validator';
import logger from '../utils/logger.js';

// Validate email
export const validateEmail = (email) => {
  if (!email) return { valid: false, error: 'Email is required' };
  if (!validator.isEmail(email)) {
    return { valid: false, error: 'Invalid email format' };
  }
  return { valid: true };
};

// Validate phone number
export const validatePhoneNumber = (phone) => {
  if (!phone) return { valid: false, error: 'Phone number is required' };
  
  // Remove all non-digit characters for validation
  const cleaned = phone.replace(/\D/g, '');
  
  if (cleaned.length < 10 || cleaned.length > 15) {
    return { valid: false, error: 'Phone number must be between 10 and 15 digits' };
  }
  
  // Check if it contains only digits and allowed characters
  if (!/^[\d\s\-\+\(\)]+$/.test(phone)) {
    return { valid: false, error: 'Phone number contains invalid characters' };
  }
  
  return { valid: true };
};

// Validate password
export const validatePassword = (password) => {
  if (!password) return { valid: false, error: 'Password is required' };
  if (password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters' };
  }
  return { valid: true };
};

// Validate display name
export const validateDisplayName = (name) => {
  if (!name || name.trim().length === 0) {
    return { valid: false, error: 'Display name is required' };
  }
  if (name.length > 50) {
    return { valid: false, error: 'Display name must be less than 50 characters' };
  }
  return { valid: true };
};

// Validate OTP code
export const validateOTP = (code) => {
  if (!code) return { valid: false, error: 'OTP code is required' };
  if (!/^\d{6}$/.test(code)) {
    return { valid: false, error: 'OTP must be a 6-digit number' };
  }
  return { valid: true };
};

// Middleware to validate request body
export const validateRequest = (validators) => {
  return (req, res, next) => {
    const errors = [];
    
    for (const [field, validatorFn] of Object.entries(validators)) {
      const value = req.body[field];
      const result = validatorFn(value);
      
      if (!result.valid) {
        errors.push({ field, message: result.error });
      }
    }
    
    if (errors.length > 0) {
      logger.warn('Validation errors:', { errors, body: req.body });
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        errors
      });
    }
    
    next();
  };
};
