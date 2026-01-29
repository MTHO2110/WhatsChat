import CryptoJS from 'crypto-js';

// Generate a key for encryption (should be stored securely)
export const generateEncryptionKey = (): string => {
  return CryptoJS.lib.WordArray.random(256/8).toString();
};

// Encrypt message
export const encryptMessage = (message: string, key: string): string => {
  return CryptoJS.AES.encrypt(message, key).toString();
};

// Decrypt message
export const decryptMessage = (encryptedMessage: string, key: string): string => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedMessage, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedMessage; // Return original if decryption fails
  }
};

// Derive shared key from two user keys (simplified approach)
export const deriveSharedKey = (key1: string, key2: string): string => {
  // In production, use proper key derivation (e.g., ECDH)
  // This is a simplified version
  return CryptoJS.SHA256(key1 + key2).toString();
};
