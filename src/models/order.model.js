import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  clientId: {
    type: String,
    required: true
  },
  items: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dress',
      required: true
    },
    quantity: { type: Number, required: true },
    size: String
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  shippingAddress: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Address',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  cashfreeOrderId: String,
  paymentSessionId: String,
  paymentOrderId: String,
  cancellationReason: String,
  cancellationMessage: String
}, {
  timestamps: true
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
