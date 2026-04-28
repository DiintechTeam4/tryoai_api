import mongoose from 'mongoose';

const planPurchaseSchema = new mongoose.Schema({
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
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CreditPlan',
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  creditsAdded: {
    type: Number,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'completed'
  },
  transactionId: {
    type: String
  },
  cfOrderId: {
    type: String
  }
}, { timestamps: true });

export default mongoose.models.PlanPurchase || mongoose.model('PlanPurchase', planPurchaseSchema);
