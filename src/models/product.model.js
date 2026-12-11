import mongoose from 'mongoose';

const { Schema } = mongoose;

const dressSchema = new Schema({
  clientId:    { type: String, required: true, index: true },
  clientRef:   { type: Schema.Types.ObjectId, ref: 'Client' },
  userId:      { type: Schema.Types.ObjectId, ref: 'User', index: true },
  storeUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  brand: String, category: { type: String, required: true }, subcategory: String,
  type: { type: String, required: true }, name: String, description: String,
  imageKey: String, imageUrl: String,
  images: [{ key: String, url: String }],
  price: Number, originalPrice: Number,
  sizes: [{ type: String, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'] }],
  stockStatus:  { type: String, enum: ['in_stock', 'out_of_stock', 'limited'], default: 'in_stock' },
  stockQuantity: { type: Number, default: 0 },
  visibility:   { type: String, enum: ['public', 'private'], default: 'private' },
  disabled:     { type: Boolean, default: false },
  isNewArrival: { type: Boolean, default: false },
  discountPercent: { type: Number, default: 0 },
  tags: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
}, { timestamps: true });

dressSchema.index({ clientId: 1, category: 1 });
dressSchema.index({ clientId: 1, isNewArrival: 1 });

const modelSchema = new Schema({
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  name:        { type: String, required: true },
  category:    { type: String, required: true },
  imageKey:    { type: String, required: true },
  imageUrl:    String, description: String, age: Number,
  bodyMeasurements: { height: Number, chest: Number, waist: Number },
  visibility: { type: String, enum: ['public', 'private'], default: 'private' },
}, { timestamps: true });

const userImageSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  type:      { type: String, enum: ['model', 'dress'], required: true },
  key:       { type: String, required: true },
  url:       String,
  meta:      { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

const generatedImageSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', index: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  taskId:    { type: String, required: true, index: true },
  modelId:   { type: Schema.Types.ObjectId, ref: 'Model' },
  dressId:   { type: Schema.Types.ObjectId, ref: 'Dress' },
  clothType: String, status: String, progress: Number,
  apiKeyId:  { type: Schema.Types.ObjectId, ref: 'LightXApiKey' },
  key:       { type: String, required: true },
  url:       String, rawProviderUrl: String,
  meta:      { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

generatedImageSchema.index({ clientId: 1, userId: 1, createdAt: -1 });

export const Dress          = mongoose.model('Dress', dressSchema);
export const Model          = mongoose.model('Model', modelSchema);
export const UserImage      = mongoose.model('UserImage', userImageSchema);
export const GeneratedImage = mongoose.model('GeneratedImage', generatedImageSchema);
