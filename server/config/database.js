import mongoose from 'mongoose';
import logger from '../utils/logger.js';

const DATABASE_URL =
  process.env.DATABASE_URL ||
  process.env.MONGODB_URI ||
  'mongodb://localhost:27017/whatschat';

export const connectDB = async () => {
  try {
    await mongoose.connect(DATABASE_URL);
    logger.info('MongoDB connected successfully');
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export default connectDB;
