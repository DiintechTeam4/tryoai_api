import mongoose from 'mongoose';

const creditUsageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  clientId: {
    type: String,
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['image_generation', 'video_generation'],
    required: true
  },
  creditsSpent: {
    type: Number,
    required: true
  },
  details: {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dress' },
    videoDuration: { type: Number }, // in seconds
    taskId: { type: String }
  }
}, { timestamps: true });

export default mongoose.models.CreditUsage || mongoose.model('CreditUsage', creditUsageSchema);
