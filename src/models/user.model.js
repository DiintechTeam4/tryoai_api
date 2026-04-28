import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    // ─── Basic Info ───────────────────────────────────────
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    password: { type: String },

    clientId: { type: String, required: true },
    clientRef: { type: Schema.Types.ObjectId, ref: "Client" },

    // ─── Auth Type ────────────────────────────────────────
    isGoogleUser: { type: Boolean, default: false },
    googleId: { type: String },
    googlePicture: { type: String },
    isOTPUser: { type: Boolean, default: false },

    // ─── Email Verification ───────────────────────────────
    emailVerified: { type: Boolean, default: false },

    // ─── Mobile / WhatsApp ────────────────────────────────
    mobileNo: { type: String, default: undefined },
    mobileVerified: { type: Boolean, default: false },
    whatsappNo: { type: String, default: undefined },
    whatsappVerified: { type: Boolean, default: false },

    // ─── OTP (temporary storage) ──────────────────────────
    otpCode: { type: String },
    otpExpiry: { type: Date },
    otpAttempts: { type: Number, default: 0 },
    lastOTPSentAt: { type: Date },

    // ─── Profile Completion Flags ─────────────────────────
    isBasicProfileCompleted: { type: Boolean, default: false },

    // ─── Basic Profile Details ────────────────────────────
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    age: { type: Number, min: 1, max: 120 },
    dob: { type: Date },
    city: { type: String, trim: true },
    pincode: { type: String, trim: true },
    state: { type: String, trim: true },
    profession: { type: String, trim: true },

    // ─── Body Measurements ────────────────────────────────
    height: { type: String }, // e.g. "5'8" or "172cm"
    weight: { type: String }, // e.g. "70kg"
    chest: { type: String },
    waist: { type: String },
    hips: { type: String },

    // ─── Profile Image ────────────────────────────────────
    profileImage: { type: String }, // URL or base64
    profileImageKey: { type: String }, // S3/R2 key

    // ─── User Photos (for avatar/tryon) ───────────────────
    photos: [
      {
        url: { type: String },
        key: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ─── Shipping Address ─────────────────────────────────
    shippingAddress: {
      address: { type: String },
      city: { type: String },
      pincode: { type: String },
      state: { type: String },
      landmark: { type: String },
    },

    // ─── Style Preferences ────────────────────────────────
    preferredFit: { type: String, enum: ["Slim", "Regular", "Loose"] },
    styleType: [{ type: String }],
    preferredColors: [{ type: String }],
    preferredFabrics: [{ type: String }],
    occasionType: [{ type: String }],
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date }
    }
  },
  { timestamps: true, strict: false },
);

// ─── Indexes ──────────────────────────────────────────────
userSchema.index({ clientId: 1 });
userSchema.index({ clientId: 1, email: 1 }, { unique: true, sparse: true });
userSchema.index(
  { clientId: 1, mobileNo: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { mobileNo: { $type: "string" } },
  },
);
userSchema.index(
  { clientId: 1, whatsappNo: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { whatsappNo: { $type: "string" } },
  },
);

// ─── OTP Methods ──────────────────────────────────────────
userSchema.methods.generateOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.otpCode = otp;
  this.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min
  this.lastOTPSentAt = new Date();
  this.otpAttempts = 0;
  return otp;
};

userSchema.methods.verifyOTP = function (otp) {
  if (!this.otpCode || !this.otpExpiry) return false;
  if (new Date() > this.otpExpiry) return false;
  if (this.otpCode !== otp) {
    this.otpAttempts += 1;
    return false;
  }
  this.otpAttempts = 0;
  this.otpCode = undefined;
  this.otpExpiry = undefined;
  return true;
};

export default mongoose.model("User", userSchema);
