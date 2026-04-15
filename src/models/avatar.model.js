import mongoose from 'mongoose';

const { Schema } = mongoose;

const avatarTemplateSchema = new Schema({
  clientId:  { type: String, required: true, index: true },
  clientRef: { type: Schema.Types.ObjectId, ref: 'Client' },
  name:        { type: String, required: true, trim: true },
  category:    { type: String, required: true },
  type:        { type: String, required: true },
  description: { type: String },
  credits:     { type: Number, required: true, min: 0 },
  avatarType:  { type: String, enum: ['image', 'video', 'both'], default: 'video' },
  avatarClass: { type: String, enum: ['Realistic', 'Cartoon', 'Anime', '3D'], required: true },
  promptTemplate: { type: String, default: 'Create an avatar based on {{user_image}} with {{tone}} tone, {{background}} background, speaking in {{language}} with {{emotion}} emotion.' },
  thumbnailImageKey: String, thumbnailImageUrl: String,
  thumbnailVideoKey: String, thumbnailVideoUrl: String,
}, { timestamps: true });

const avatarGenerationSchema = new Schema({
  templateId: { type: Schema.Types.ObjectId, ref: 'AvatarTemplate', required: true, index: true },
  userId:     { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId:   { type: String, required: true, index: true },
  clientRef:  { type: Schema.Types.ObjectId, ref: 'Client' },
  userImageKey: String, userImageUrl: String,
  generatedImageKey: String, generatedImageUrl: String,
  generatedVideoKey: String, generatedVideoUrl: String,
  finalPrompt: String,
  variables: { tone: String, background: String, language: String, emotion: String },
  audioKey: String, audioUrl: String,
  status:      { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
  creditsUsed: { type: Number, default: 0 },
}, { timestamps: true });

avatarGenerationSchema.index({ userId: 1, createdAt: -1 });
avatarGenerationSchema.index({ clientId: 1, createdAt: -1 });

export const AvatarTemplate   = mongoose.model('AvatarTemplate', avatarTemplateSchema);
export const AvatarGeneration = mongoose.model('AvatarGeneration', avatarGenerationSchema);
