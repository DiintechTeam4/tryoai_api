import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { sendOTPEmail } from "../utils/emailService.js";
import { sendWhatsAppOTP } from "../utils/whatsappService.js";
import { sendSMSOTP } from "../utils/smsService.js";

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: "user", clientId: user.clientId },
    process.env.JWT_SECRET,
    { expiresIn: "30d" },
  );

const userResponse = (user, token) => ({
  success: true,
  token,
  id: user._id,
  name: user.name,
  email: user.email,
  clientId: user.clientId,
  role: "user",
  isBasicProfileCompleted: user.isBasicProfileCompleted,
  mobileVerified: user.mobileVerified || false,
  whatsappVerified: user.whatsappVerified || false,
  profileImage: user.profileImage || user.googlePicture || null,
  hasPhotos: user.photos && user.photos.length > 0,
});

const getNextStep = (user) => {
  if (!user.mobileVerified && !user.whatsappVerified) return "mobile_verify";
  if (!user.isBasicProfileCompleted) return "complete_profile";
  if (!user.profileImage) return "upload_photo";
  return "done";
};

export const userLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const { clientId, client } = req;

    if (!email || !password)
      return res
        .status(400)
        .json({ success: false, message: "Email aur password required hain" });

    const emailLower = email.trim().toLowerCase();
    let user = await User.findOne({ clientId, email: emailLower });
    let isNewUser = false;

    if (!user) {
      const hashed = await bcrypt.hash(password, 10);
      user = await User.create({
        name: emailLower.split("@")[0],
        email: emailLower,
        password: hashed,
        clientId,
        clientRef: client._id,
      });
      isNewUser = true;
    } else {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch)
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });

      // Agar email verified hai toh direct login
      if (user.emailVerified) {
        const nextStep = getNextStep(user);
        return res.json({
          ...userResponse(user, signToken(user)),
          nextStep,
          message: "Login successful",
        });
      }
    }

    if (user.lastOTPSentAt && Date.now() - user.lastOTPSentAt.getTime() < 60000)
      return res.status(429).json({
        success: false,
        message: "Please wait 1 minute before requesting another OTP",
      });

    const otp = user.generateOTP();
    await user.save();

    try {
      await sendOTPEmail(user.email, otp, user.name);
    } catch (mailErr) {
      console.error("Email send failed:", mailErr.message);
      console.log(`[DEV] Email OTP for ${user.email}: ${otp}`);
    }

    return res.json({
      success: true,
      message: `OTP sent to ${user.email}`,
      email: user.email,
      isNewUser,
      nextStep: "email_verify",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Passwordless email OTP sign-in (alternative to Google login).
export const userEmailOTPLogin = async (req, res) => {
  try {
    const { email, name } = req.body;
    const { clientId, client } = req;

    if (!email)
      return res
        .status(400)
        .json({ success: false, message: "Email required hai" });

    const emailLower = email.trim().toLowerCase();
    let user = await User.findOne({ clientId, email: emailLower });
    let isNewUser = false;

    if (!user) {
      user = await User.create({
        name: name && name.trim() ? name.trim() : emailLower.split("@")[0],
        email: emailLower,
        // Password is required for existing password-login logic to not crash.
        password: await bcrypt.hash(Math.random().toString(36), 10),
        clientId,
        clientRef: client._id,
        isOTPUser: true,
        emailVerified: false,
      });
      isNewUser = true;
    } else {
      // Remove block for Google users so they can login with OTP.
      // If the user existed, mark them as OTP-capable.
      user.isOTPUser = true;
      await user.save();
    }

    if (user.lastOTPSentAt && Date.now() - user.lastOTPSentAt.getTime() < 60000)
      return res.status(429).json({
        success: false,
        message: "Please wait 1 minute before requesting another OTP",
      });

    const otp = user.generateOTP();
    await user.save();

    try {
      await sendOTPEmail(user.email, otp, user.name);
    } catch (mailErr) {
      console.error("Email send failed:", mailErr.message);
      console.log(`[DEV] Email OTP for ${user.email}: ${otp}`);
    }

    return res.json({
      success: true,
      message: `OTP sent to ${user.email}`,
      email: user.email,
      isNewUser,
      nextStep: "email_verify",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const verifyEmailOTP = async (req, res) => {
  try {
    const { email, otp, purpose } = req.body;
    const { clientId } = req;

    if (!email || !otp)
      return res
        .status(400)
        .json({ success: false, message: "Email aur OTP required hain" });

    const user = await User.findOne({
      clientId,
      email: email.trim().toLowerCase(),
    });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    const isValid = user.verifyOTP(otp);
    if (!isValid) {
      await user.save();
      return res
        .status(401)
        .json({ success: false, message: "Invalid or expired OTP" });
    }

    user.emailVerified = true; // Any OTP verification via email marks it as verified
    await user.save();

    // If purpose is reset_password, return a reset token instead of user data
    if (purpose === "reset_password") {
      const resetToken = jwt.sign(
        { id: user._id, purpose: "reset_password" },
        process.env.JWT_SECRET,
        { expiresIn: "10m" },
      );
      return res.json({ success: true, message: "OTP verified!", resetToken });
    }

    const nextStep = getNextStep(user);
    return res.json({
      ...userResponse(user, signToken(user)),
      nextStep,
      message: "Email verified successfully",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const resendEmailOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const { clientId } = req;

    if (!email)
      return res
        .status(400)
        .json({ success: false, message: "Email required hai" });

    const user = await User.findOne({
      clientId,
      email: email.trim().toLowerCase(),
    });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    if (user.lastOTPSentAt && Date.now() - user.lastOTPSentAt.getTime() < 60000)
      return res.status(429).json({
        success: false,
        message: "Please wait 1 minute before requesting another OTP",
      });

    const otp = user.generateOTP();
    await user.save();

    try {
      await sendOTPEmail(user.email, otp, user.name);
    } catch (mailErr) {
      console.error("Email send failed:", mailErr.message);
      console.log(`[DEV] Email OTP for ${user.email}: ${otp}`);
    }

    return res.json({ success: true, message: `OTP resent to ${user.email}` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

import { OAuth2Client } from "google-auth-library";
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const userGoogleLogin = async (req, res) => {
  try {
    const { token, email, name, picture, googleClientId } = req.body;
    const { clientId, client } = req;

    if (!token || !email)
      return res.status(400).json({
        success: false,
        message: "Google token aur email required hain",
      });

    const targetAudience = googleClientId || process.env.GOOGLE_CLIENT_ID;

    let payload;
    try {
      // Verify using idToken (Standard for Mobile/Android devs)
      const ticket = await googleClient.verifyIdToken({
        idToken: token,
        audience: targetAudience,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      // Fallback: Agar Android dev access_token bhej raha hai toh userinfo se check karo
      const gRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!gRes.ok)
        return res
          .status(401)
          .json({ success: false, message: "Google verification failed" });
      payload = await gRes.json();
    }

    if (payload.email !== email)
      return res
        .status(401)
        .json({ success: false, message: "Email mismatch" });

    let user = await User.findOne({
      clientId,
      email: payload.email.toLowerCase(),
    });

    if (!user) {
      user = await User.create({
        name: name || payload.name || "User",
        email: payload.email.toLowerCase(),
        password: await bcrypt.hash(Math.random().toString(36), 10),
        clientId,
        clientRef: client._id,
        isGoogleUser: true,
        googleId: payload.sub,
        googlePicture: picture || payload.picture,
        emailVerified: payload.email_verified || true,
      });
    } else if (!user.isGoogleUser) {
      user.isGoogleUser = true;
      user.googleId = payload.sub;
      user.googlePicture = picture || payload.picture;
      user.emailVerified = payload.email_verified || true;
      await user.save();
    }

    const nextStep = getNextStep(user);
    return res.json({
      ...userResponse(user, signToken(user)),
      nextStep,
      message:
        nextStep === "done" ? "Login successful" : "Additional steps required",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const sendOTP = async (req, res) => {
  try {
    const { phoneNumber, type } = req.body;
    const { clientId } = req;

    if (!phoneNumber || !type)
      return res.status(400).json({
        success: false,
        message: "phoneNumber aur type required hain",
      });

    if (!["mobile", "whatsapp"].includes(type))
      return res.status(400).json({
        success: false,
        message: "Type mobile ya whatsapp hona chahiye",
      });

    const field = type === "mobile" ? "mobileNo" : "whatsappNo";

    let user = req.user?.id ? await User.findById(req.user.id) : null;
    if (!user) user = await User.findOne({ clientId, [field]: phoneNumber });
    if (!user)
      return res.status(404).json({
        success: false,
        message: "User nahi mila. Pehle email verify karein.",
      });

    if (user.lastOTPSentAt && Date.now() - user.lastOTPSentAt.getTime() < 60000)
      return res.status(429).json({
        success: false,
        message: "Please wait 1 minute before requesting another OTP",
      });

    user[field] = phoneNumber;
    const otp = user.generateOTP();
    await user.save();

    if (type === "whatsapp") {
      try {
        // Ensure phoneNumber has country code (default 91 for India if not present)
        let formattedPhone = phoneNumber.replace(/\D/g, "");
        if (formattedPhone.length === 10) {
          formattedPhone = "91" + formattedPhone;
        }
        await sendWhatsAppOTP(formattedPhone, otp);
      } catch (wsErr) {
        console.error("WhatsApp send failed:", wsErr.message);
        // We don't necessarily fail the request here, but log it.
        // In dev, we still log the OTP.
        console.log(`[DEV] WhatsApp OTP for ${phoneNumber}: ${otp}`);
      }
    } else {
      // Logic for Mobile SMS Gateway (Gupshup)
      try {
        let formattedPhone = phoneNumber.replace(/\D/g, "");
        if (formattedPhone.length === 10) {
          formattedPhone = "91" + formattedPhone;
        }
        await sendSMSOTP(formattedPhone, otp);
      } catch (smsErr) {
        console.error("SMS send failed:", smsErr.message);
        console.log(`[DEV] SMS OTP for ${phoneNumber}: ${otp}`);
      }
    }

    return res.json({
      success: true,
      message: `OTP sent to ${type}`,
      otp: process.env.NODE_ENV === "production" ? undefined : otp,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { phoneNumber, otp, type, name, email } = req.body;
    const { clientId } = req;

    if (!phoneNumber || !otp || !type)
      return res.status(400).json({
        success: false,
        message: "phoneNumber, otp aur type required hain",
      });

    const field = type === "mobile" ? "mobileNo" : "whatsappNo";
    const verifiedField =
      type === "mobile" ? "mobileVerified" : "whatsappVerified";

    const user = await User.findOne({
      clientId,
      [field]: phoneNumber,
      email: email.toLowerCase(),
    });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    const isValid = user.verifyOTP(otp);
    if (!isValid) {
      await user.save();
      return res
        .status(401)
        .json({ success: false, message: "Invalid or expired OTP" });
    }

    user[verifiedField] = true;
    if (name && name.trim()) user.name = name.trim();
    await user.save();

    const nextStep = getNextStep(user);
    return res.json({ ...userResponse(user, signToken(user)), nextStep });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "-password -otpCode -otpExpiry",
    );
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });
    return res.json({ success: true, data: user });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const updates = req.body;
    const blocked = [
      "password",
      "clientId",
      "clientRef",
      "otpCode",
      "otpExpiry",
      "otpAttempts",
      "emailVerified",
      "mobileVerified",
      "whatsappVerified",
      "isGoogleUser",
      "googleId",
    ];
    blocked.forEach((f) => delete updates[f]);
    updates.isBasicProfileCompleted = true;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true },
    ).select("-password -otpCode -otpExpiry");
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    const nextStep = getNextStep(user);
    return res.json({ success: true, data: user, nextStep });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateProfileImage = async (req, res) => {
  try {
    if (!req.uploadedFile)
      return res
        .status(400)
        .json({ success: false, message: "Image file required hai" });

    const { key, url } = req.uploadedFile;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { profileImage: url, profileImageKey: key } },
      { new: true },
    ).select("-password -otpCode -otpExpiry");
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    return res.json({
      success: true,
      message: "Profile image updated",
      profileImage: url,
      profileImageKey: key,
      nextStep: "done",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const uploadUserPhotos = async (req, res) => {
  try {
    const { photos } = req.body;
    if (!photos || !Array.isArray(photos))
      return res
        .status(400)
        .json({ success: false, message: "Photos array required hai" });

    const user = await User.findById(req.user.id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    photos.forEach((photo) =>
      user.photos.push({
        url: photo.url,
        key: photo.key,
        uploadedAt: new Date(),
      }),
    );
    await user.save();
    return res.json({
      success: true,
      message: "Photos uploaded",
      data: user.photos,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteUserPhoto = async (req, res) => {
  try {
    const { photoId } = req.params;
    const user = await User.findById(req.user.id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    user.photos = user.photos.filter((p) => p._id.toString() !== photoId);
    await user.save();
    return res.json({ success: true, message: "Photo deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── FORGOT PASSWORD — Step 1: Send OTP to email ───
export const sendForgotPasswordOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const { clientId } = req;

    if (!email)
      return res
        .status(400)
        .json({ success: false, message: "Email required hai" });

    const user = await User.findOne({
      clientId,
      email: email.trim().toLowerCase(),
    });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "Is email se koi account nahi mila" });
    // isGoogleUser check removed to allow them to set/reset password.

    if (user.lastOTPSentAt && Date.now() - user.lastOTPSentAt.getTime() < 60000)
      return res.status(429).json({
        success: false,
        message: "Please wait 1 minute before requesting another OTP",
      });

    const otp = user.generateOTP();
    await user.save();

    try {
      await sendOTPEmail(user.email, otp, user.name, "Password Reset");
    } catch (mailErr) {
      console.error("Email send failed:", mailErr.message);
      console.log(`[DEV] Forgot Password OTP for ${user.email}: ${otp}`);
    }

    return res.json({
      success: true,
      message: `Password reset OTP sent to ${user.email}`,
      email: user.email,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// verifyForgotPasswordOTP was consolidated into verifyEmailOTP.

// ─── FORGOT PASSWORD — Step 3: Reset Password ───
export const resetPassword = async (req, res) => {
  try {
    const resetToken = req.headers.authorization?.split(" ")[1]; // Expecting 'Bearer xyz'
    const { newPassword } = req.body;

    if (!resetToken)
      return res.status(401).json({
        success: false,
        message: "Reset token missing (Header mein Authorization bhejien)",
      });

    if (!newPassword)
      return res
        .status(400)
        .json({ success: false, message: "New password required hai" });

    if (newPassword.length < 6)
      return res.status(400).json({
        success: false,
        message: "Password kam se kam 6 characters ka hona chahiye",
      });

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Reset token invalid ya expire ho gaya. Please start again.",
      });
    }

    if (decoded.purpose !== "reset_password")
      return res
        .status(401)
        .json({ success: false, message: "Invalid reset token" });

    const user = await User.findById(decoded.id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({
      success: true,
      message: "Password successfully reset! Ab aap login kar sakte hain.",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUBLIC DELETE USER BY ID OR EMAIL ───
// Use as DELETE /api/user/:id (where id can be MongoID or Email)
export const deleteUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const clientId = req.clientId || req.params.clientId;

    let query;
    if (id.includes("@")) {
      query = { email: id.toLowerCase().trim() };
      // If clientId available, add to query to be specific
      if (clientId) query.clientId = clientId;
    } else {
      query = { _id: id };
    }

    const user = await User.findOneAndDelete(query);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User nahi mila iss ID/Email se." });
    }

    return res.json({
      success: true,
      message: `User (${id}) delete ho gaya hai.`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateUserLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ success: false, message: "Latitude and Longitude are required" });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          currentLocation: {
            lat,
            lng,
            updatedAt: new Date()
          }
        }
      },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({ success: true, message: "Location updated successfully", data: user.currentLocation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
