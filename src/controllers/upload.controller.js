import { uploadToR2 } from '../utils/s3.js';
import User from '../models/user.model.js';

export const uploadFile = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No file uploaded' });

    const folder = req.body?.folder ? String(req.body.folder).trim() : 'uploads';
    const { key, url } = await uploadToR2(req.file, folder);

    return res.json({ success: true, key, url });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Failed to upload file' });
  }
};

export const uploadProfileImage = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { key, url } = await uploadToR2(req.file, `profile-images/${req.user.clientId}`);

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { profileImage: url, profileImageKey: key } },
      { new: true }
    ).select('-password -otpCode -otpExpiry');

    if (!user)
      return res.status(404).json({ success: false, message: 'User nahi mila' });

    return res.json({ success: true, message: 'Profile image uploaded', profileImage: url, profileImageKey: key, nextStep: 'done' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Failed to upload profile image' });
  }
};
