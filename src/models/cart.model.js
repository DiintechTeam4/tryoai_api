import mongoose from 'mongoose';

const { Schema } = mongoose;

const cartSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  clientId: {
    type: String,
    required: true
  },
  items: [
    {
      product: {
        type: Schema.Types.ObjectId,
        ref: 'Dress',
        required: true
      },
      quantity: {
        type: Number,
        default: 1
      },
      size: {
        type: String
      },
      addedAt: {
        type: Date,
        default: Date.now
      }
    }
  ]
}, { timestamps: true });

// Ensure one cart per user
cartSchema.index({ user: 1 }, { unique: true });

export const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
