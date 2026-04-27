import mongoose from 'mongoose';

const creditChargeSchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  imageCharge: {
    type: Number,
    default: 10
  },
  videoCharge: {
    type: Number,
    default: 50
  }
}, { timestamps: true });

export default mongoose.models.CreditCharge || mongoose.model('CreditCharge', creditChargeSchema);
