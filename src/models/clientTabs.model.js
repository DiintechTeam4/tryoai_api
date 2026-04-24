import mongoose from 'mongoose';

const { Schema } = mongoose;

const schemaOptions = { toJSON: { virtuals: true }, toObject: { virtuals: true } };

// Profile Schema Builder
const fieldSchema = new Schema({
  id:       { type: String },
  label:    { type: String, required: true },
  key:      { type: String, required: true },
  type:     { type: String, enum: ['text', 'number', 'email', 'tel', 'date', 'select', 'multi-select', 'textarea', 'checkbox', 'single-file', 'multi-file'], default: 'text' },
  required: { type: Boolean, default: false },
  options:  [{ type: String }], // for select/dropdown
  accept:   { type: String }, // for file uploads
}, schemaOptions);

const sectionSchema = new Schema({
  id:      { type: String },
  name:    { type: String, required: true },
  enabled: { type: Boolean, default: true },
  fields:  [fieldSchema],
}, schemaOptions);

const typeSchema        = new Schema({ id: { type: String }, name: { type: String, required: true } }, schemaOptions);
const subcategorySchema = new Schema({ id: { type: String }, name: { type: String, required: true }, types: [typeSchema] }, schemaOptions);
const categorySchema    = new Schema({ id: { type: String }, name: { type: String, required: true }, icon: { type: String, default: '' }, subcategories: [subcategorySchema], types: [typeSchema] }, schemaOptions);
const tabSchema         = new Schema({ id: { type: String }, name: { type: String, required: true }, description: String, icon: String, order: { type: Number, default: 0 }, enabled: { type: Boolean, default: true }, categories: [categorySchema] }, schemaOptions);

const clientTabsSchema = new Schema({
  clientId:      { type: String, required: true, unique: true },
  clientRef:     { type: Schema.Types.ObjectId, ref: 'Client' },
  tabs:          [tabSchema],
  userTabs:      [tabSchema], // user panel dynamic sidebar
  profileSchema: [sectionSchema], // dynamic user profile form
}, { timestamps: true });

export default mongoose.model('ClientTabs', clientTabsSchema);
