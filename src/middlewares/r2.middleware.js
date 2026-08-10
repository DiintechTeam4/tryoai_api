import multer from 'multer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import path from 'path';
import crypto from 'crypto';

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  forcePathStyle: true,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only jpg, png, webp images allowed'));
  },
});

// Upload file to R2 and return { key, url }
const uploadToR2 = async (file, folder = 'uploads') => {
  const ext  = path.extname(file.originalname) || '.jpg';
  const key  = `${folder}/${crypto.randomUUID()}${ext}`;

  await s3.send(new PutObjectCommand({
    Bucket:      process.env.R2_BUCKET_NAME,
    Key:         key,
    Body:        file.buffer,
    ContentType: file.mimetype || 'image/jpeg',
  }));

  const url = `${process.env.R2_PUBLIC_URL}/${key}`;
  return { key, url };
};

// Middleware factory - field name aur folder pass karo
// Usage: r2Upload('file', 'profile-images/clientId')
export const r2Upload = (fieldName = 'file', folder = 'uploads') => [
  multerUpload.single(fieldName),
  async (req, res, next) => {
    if (!req.file) return next(); // file optional hai, controller check karega

    try {
      const uploadFolder = typeof folder === 'function' ? folder(req) : folder;
      const { key, url } = await uploadToR2(req.file, uploadFolder);
      req.uploadedFile = { key, url, originalName: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size };
      next();
    } catch (err) {
      res.status(500).json({ success: false, message: `R2 upload failed: ${err.message}` });
    }
  },
];
