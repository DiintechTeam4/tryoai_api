import { UserImage } from '../models/product.model.js';
import { uploadToR2 } from '../utils/s3.js';

export const saveUserPhoto = async (req, res) => {
  try {
    const userId = req.user.id;
    const clientId = req.clientId;
    let { key, url, type = 'model' } = req.body;

    // If a file is uploaded via FormData
    if (req.file) {
      const uploadRes = await uploadToR2(req.file, `user-uploads/${userId}`);
      key = uploadRes.key;
      url = uploadRes.url;
    }

    if (!key || !url) {
      return res.status(400).json({ success: false, message: 'File or (Key and URL) are required' });
    }

    const newUserImage = await UserImage.create({
      userId,
      clientId,
      type,
      key,
      url
    });

    res.json({ success: true, data: newUserImage });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getUserPhotos = async (req, res) => {
  try {
    const userId = req.user.id;
    const clientId = req.clientId;

    const { type = 'model' } = req.query;
    const photos = await UserImage.find({ userId, clientId, type }).sort({ createdAt: -1 });

    res.json({ success: true, data: photos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteUserPhoto = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const photo = await UserImage.findOneAndDelete({ _id: id, userId });
    if (!photo) return res.status(404).json({ success: false, message: 'Photo not found' });

    res.json({ success: true, message: 'Photo deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
