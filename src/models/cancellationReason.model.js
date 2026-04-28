import mongoose from 'mongoose';

const cancellationReasonSchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: true,
    index: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

const CancellationReason = mongoose.model('CancellationReason', cancellationReasonSchema);

export default CancellationReason;
