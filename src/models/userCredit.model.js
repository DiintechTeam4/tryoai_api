import mongoose from 'mongoose';

const userCreditSchema = new mongoose.Schema({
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
  availableCredits: {
    type: Number,
    default: 0
  },
  totalPurchased: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

export default mongoose.models.UserCredit || mongoose.model('UserCredit', userCreditSchema);
