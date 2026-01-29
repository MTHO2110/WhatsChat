import CryptoJS from 'crypto-js';

// Normalize phone number (remove all non-digits, add + if international)
export const normalizePhoneNumber = (phone) => {
  if (!phone) return phone;
  // Check if original phone starts with +
  const hasPlus = phone.trim().startsWith('+');
  // Remove all non-digits
  const cleaned = phone.replace(/\D/g, '');
  // If it had a +, add it back, otherwise add + prefix
  return hasPlus ? `+${cleaned}` : `+${cleaned}`;
};

// Generate 6-digit OTP (always returns string)
export const generateOTP = () => {
  const code = Math.floor(100000 + Math.random() * 900000);
  return String(code); // Ensure it's always a string
};

// Validate email format
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate phone number format
export const isValidPhoneNumber = (phone) => {
  const phoneRegex = /^[\d\s\-\+\(\)]+$/;
  const cleaned = phone.replace(/\D/g, '');
  return phoneRegex.test(phone) && cleaned.length >= 10 && cleaned.length <= 15;
};

// Generate encryption key
export const generateEncryptionKey = () => {
  return CryptoJS.lib.WordArray.random(256/8).toString();
};

// Sanitize input
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input.trim().replace(/[<>]/g, '');
};

// Format error response
export const formatErrorResponse = (error, statusCode = 500) => {
  return {
    success: false,
    error: error.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  };
};

// Format success response
export const formatSuccessResponse = (data, message = 'Success') => {
  return {
    success: true,
    message,
    data
  };
};
