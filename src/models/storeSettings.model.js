import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
  clientId: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  imageKey: { type: String },
  imageUrl: { type: String },
}, { timestamps: true });

const subCategorySchema = new mongoose.Schema({
  clientId: { type: String, required: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  name: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  imageKey: { type: String },
  imageUrl: { type: String },
}, { timestamps: true });

const clothTypeSchema = new mongoose.Schema({
  clientId: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
}, { timestamps: true });

const tagSchema = new mongoose.Schema({
  clientId: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
}, { timestamps: true });

export const Category = mongoose.model('Category', categorySchema);
export const SubCategory = mongoose.model('SubCategory', subCategorySchema);
export const ClothType = mongoose.model('ClothType', clothTypeSchema);
export const Tag = mongoose.model('Tag', tagSchema);
