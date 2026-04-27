import mongoose from 'mongoose';

const creditPlanSchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  credits: {
    type: Number,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  description: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

export default mongoose.models.CreditPlan || mongoose.model('CreditPlan', creditPlanSchema);
