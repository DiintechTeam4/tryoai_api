import mongoose from 'mongoose';

const { Schema } = mongoose;

const fashionModelSchema = new Schema({
  clientId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  category: { type: String },
  age: { type: Number },
  description: { type: String },
  measurements: {
    height: { type: Number },
    chest: { type: Number },
    waist: { type: Number }
  },
  photo: {
    key: String,
    url: String
  }
}, { timestamps: true });

export default mongoose.models.FashionModel || mongoose.model('FashionModel', fashionModelSchema);
