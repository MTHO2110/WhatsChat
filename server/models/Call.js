import mongoose from 'mongoose';

const callSchema = new mongoose.Schema({
  callerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['voice', 'video'],
    required: true,
    default: 'voice'
  },
  status: {
    type: String,
    enum: ['missed', 'answered', 'rejected', 'cancelled'],
    required: true,
    default: 'missed'
  },
  duration: {
    type: Number, // Duration in seconds
    default: 0
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  endedAt: {
    type: Date,
    default: null
  },
  direction: {
    type: String,
    enum: ['incoming', 'outgoing'],
    required: true
  }
}, {
  timestamps: true
});

// Indexes for performance
callSchema.index({ callerId: 1, createdAt: -1 });
callSchema.index({ receiverId: 1, createdAt: -1 });
callSchema.index({ callerId: 1, receiverId: 1 });

export default mongoose.model('Call', callSchema);
