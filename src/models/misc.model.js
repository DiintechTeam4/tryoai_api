import mongoose from 'mongoose';

const { Schema } = mongoose;

// ─── Reel ─────────────────────────────────────────────────────────────────────
const reelSchema = new Schema({
  clientId:   { type: String, required: true, index: true },
  clientRef:  { type: Schema.Types.ObjectId, ref: 'Client' },
  creatorId:  { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  creatorName: String,
  avatarGenerationId: { type: Schema.Types.ObjectId, ref: 'AvatarGeneration' },
  videoKey: { type: String, required: true }, videoUrl: String,
  thumbnailKey: String, thumbnailUrl: String,
  title: String, description: String,
  likeCount: { type: Number, default: 0 }, viewCount: { type: Number, default: 0 },
  shareCount: { type: Number, default: 0 }, downloadCount: { type: Number, default: 0 },
  likes: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, createdAt: { type: Date, default: Date.now } }],
  isPublic: { type: Boolean, default: true },
  status:   { type: String, enum: ['draft', 'published', 'archived'], default: 'published' },
}, { timestamps: true });

reelSchema.pre('save', function (next) {
  if (this.isModified('likes')) this.likeCount = this.likes.length;
  next();
});
reelSchema.index({ clientId: 1, status: 1, createdAt: -1 });
reelSchema.index({ creatorId: 1, createdAt: -1 });

// ─── Cart ─────────────────────────────────────────────────────────────────────
const cartItemSchema = new Schema({
  product:    { type: Schema.Types.ObjectId, ref: 'Dress', required: true },
  size:       { type: String, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  quantity:   { type: Number, default: 1, min: 1, required: true },
  priceAtAdd: { type: Number, required: true },
  addedAt:    { type: Date, default: Date.now },
}, { _id: false });

const cartSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  items:     { type: [cartItemSchema], default: [] },
}, { timestamps: true });

// ─── Order ────────────────────────────────────────────────────────────────────
const orderSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  items: [{ product: { type: Schema.Types.ObjectId, ref: 'Dress', required: true }, quantity: { type: Number, required: true, min: 1 }, size: { type: String, required: true }, price: { type: Number, required: true } }],
  deliveryAddress: { address: String, city: String, state: String, pincode: String, landmark: String, mobileNo: String },
  paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
  totalAmount:   { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
  trackingNumber: String, estimatedDelivery: Date,
}, { timestamps: true });

orderSchema.index({ clientId: 1, userId: 1, createdAt: -1 });
orderSchema.index({ clientId: 1, status: 1 });

// ─── Wishlist ─────────────────────────────────────────────────────────────────
const wishlistSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  products: [{ productId: { type: Schema.Types.ObjectId, ref: 'Dress' }, addedAt: { type: Date, default: Date.now } }],
}, { timestamps: true });

// ─── Payment ──────────────────────────────────────────────────────────────────
const paymentSchema = new Schema({
  orderId:   { type: String, required: true, unique: true, index: true },
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  planId:    { type: Schema.Types.ObjectId, ref: 'CreditRechargePlan' },
  amount:    { type: Number, required: true },
  gateway:   { type: String, enum: ['cashfree', 'razorpay'], default: 'cashfree' },
  status:    { type: String, enum: ['INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'], default: 'INITIATED', index: true },
  sessionId: String, paymentLink: String, transactionId: String,
  credited: { type: Boolean, default: false }, creditsAdded: { type: Number, default: 0 },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

paymentSchema.index({ clientId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, credited: 1 });

// ─── Credit ───────────────────────────────────────────────────────────────────
const creditAccountSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  mobile:    String,
  balance: { type: Number, default: 0, min: 0 }, totalEarned: { type: Number, default: 0 }, totalSpent: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'suspended', 'closed'], default: 'active' },
  lastTransactionDate: { type: Date, default: Date.now },
}, { timestamps: true });

const creditRechargePlanSchema = new Schema({
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  name: { type: String, required: true }, description: String,
  credits: { type: Number, required: true, min: 1 },
  mrp: { type: Number, required: true, min: 0 }, offerPrice: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
}, { timestamps: true });

export const Reel               = mongoose.model('Reel', reelSchema);
export const Cart               = mongoose.model('Cart', cartSchema);
export const Order              = mongoose.model('Order', orderSchema);
export const Wishlist           = mongoose.model('Wishlist', wishlistSchema);
export const Payment            = mongoose.model('Payment', paymentSchema);
export const CreditAccount      = mongoose.model('CreditAccount', creditAccountSchema);
export const CreditRechargePlan = mongoose.model('CreditRechargePlan', creditRechargePlanSchema);
