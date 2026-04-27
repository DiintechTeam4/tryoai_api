import mongoose from 'mongoose';

const { Schema } = mongoose;

const clientSchema = new Schema({
  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: function () { return !this.isGoogleUser; } },

  businessName:    { type: String },
  businessLogoKey: { type: String },
  businessLogoUrl: { type: String },
  gstNo:     { type: String, unique: true, sparse: true },
  panNo:     { type: String, unique: true, sparse: true },
  aadharNo:  { type: String, unique: true, sparse: true },
  mobileNo:  { type: String, unique: true, sparse: true },
  address:   { type: String },
  city:      { type: String },
  pincode:   { type: String },
  websiteUrl:{ type: String },

  clientId: { type: String, unique: true, sparse: true },

  isGoogleUser:  { type: Boolean, default: false },
  googleId:      { type: String },
  googlePicture: { type: String },
  emailVerified: { type: Boolean, default: false },

  isProfileCompleted: { type: Boolean, default: false },
  walletBalance: { type: Number, default: 0 },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
}, { timestamps: true });

clientSchema.pre('save', async function () {
  if (this.isNew && !this.clientId) {
    let isUnique = false;
    let clientId;
    while (!isUnique) {
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.random().toString(36).substring(2, 6).toUpperCase();
      clientId = `CLI${timestamp}${random}`;
      const exists = await mongoose.model('Client').findOne({ clientId });
      if (!exists) isUnique = true;
    }
    this.clientId = clientId;
  }
});

export default mongoose.model('Client', clientSchema);
