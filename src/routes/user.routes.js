import { Router } from 'express';
import {
  userLogin,
  userEmailOTPLogin,
  verifyEmailOTP,
  resendEmailOTP,
  userGoogleLogin,
  sendOTP,
  verifyOTP,
  getUserProfile,
  updateUserProfile,
  updateProfileImage,
  uploadUserPhotos,
  deleteUserPhoto,
  sendForgotPasswordOTP,
  resetPassword,
  deleteUserById,
  updateUserLocation,
} from '../controllers/user.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import { r2Upload } from '../middlewares/r2.middleware.js';
import { getProfileSchema } from '../controllers/clientTabs.controller.js';

const router = Router({ mergeParams: true });

// Step 1: Email + Password
router.post('/login',              userLogin);

// Step 1 (alternative): Passwordless email OTP
router.post('/email-otp-login',   userEmailOTPLogin);

// Step 2: Verify email OTP
router.post('/verify-email-otp',   verifyEmailOTP);
router.post('/resend-email-otp',   resendEmailOTP);

// Google Login
router.post('/google-login',       userGoogleLogin);

// Mobile OTP
router.post('/send-otp',           authMiddleware(['user']), sendOTP);
router.post('/verify-otp',         verifyOTP);

// Profile
// Profile
router.get('/profile',             authMiddleware(['user']), getUserProfile);
router.put('/profile',             authMiddleware(['user']), updateUserProfile);
router.get('/profile-schema',      authMiddleware(['user']), getProfileSchema);
router.put('/update-location',     authMiddleware(['user']), updateUserLocation);

// Profile Image - r2Upload middleware file upload + R2 pe store karega
router.put('/profile/image',
  authMiddleware(['user']),
  r2Upload('file', (req) => `profile-images/${req.user.clientId}`),
  updateProfileImage
);

// Photos
router.post('/photos',             authMiddleware(['user']), uploadUserPhotos);
router.delete('/photos/:photoId',  authMiddleware(['user']), deleteUserPhoto);

// Forgot Password
router.post('/forgot-password',         sendForgotPasswordOTP);
router.post('/forgot-password/reset',   resetPassword);

// Public delete user by ID (for testing)
router.delete('/:id', deleteUserById);

export default router;
