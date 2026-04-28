import mongoose from 'mongoose';

const lightXApiKeySchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: true,
    index: true
  },
  keyName: {
    type: String,
    required: true,
    trim: true
  },
  apiKey: {
    type: String,
    required: true,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isWorking: {
    type: Boolean,
    default: true
  },
  lastError: {
    type: String
  },
  usageCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const LightXApiKey = mongoose.model('LightXApiKey', lightXApiKeySchema);

export default LightXApiKey;
