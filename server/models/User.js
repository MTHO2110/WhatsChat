import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  phoneNumber: {
    type: String,
    required: true,
    unique: true
  },
  displayName: {
    type: String,
    default: ''
  },
  username: {
    type: String,
    default: null,
    sparse: true
  },
  email: {
    type: String,
    default: null,
    sparse: true
  },
  about: {
    type: String,
    default: ''
  },
  profilePicture: {
    type: String,
    default: null
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// phoneNumber has unique: true (creates index). Avoid duplicate index definitions.

export default mongoose.model('User', userSchema);
