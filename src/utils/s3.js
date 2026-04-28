import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import path from 'path';
import crypto from 'crypto';

// Cloudflare R2 — forcePathStyle required for R2 compatibility
export const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  forcePathStyle: true,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

export const uploadToR2 = async (file, folder = 'uploads') => {
  const ext        = path.extname(file.originalname);
  const uniqueName = crypto.randomUUID() + ext;
  const folder_    = folder.replace(/\/+$/g, '');
  const key        = folder_ ? `${folder_}/${uniqueName}` : uniqueName;

  await s3.send(new PutObjectCommand({
    Bucket:      process.env.R2_BUCKET_NAME,
    Key:         key,
    Body:        file.buffer,
    ContentType: file.mimetype || 'application/octet-stream',
  }));

  const url = process.env.R2_PUBLIC_URL ? `${process.env.R2_PUBLIC_URL}/${key}` : null;
  return { key, url };
};

export const deleteFromR2 = async (key) => {
  if (!key) return;
  try {
    await s3.send(new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key:    key,
    }));
    return true;
  } catch (err) {
    console.error('R2 Delete Error:', err);
    return false;
  }
};

// AWS S3 — commented out
// export const s3 = new S3Client({
//   region: process.env.AWS_REGION,
//   credentials: {
//     accessKeyId:     process.env.AWS_ACCESS_KEY_ID,
//     secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
//   },
// });
// export const uploadToS3 = async (file, folder = 'uploads') => {
//   const ext = path.extname(file.originalname);
//   const key = `${folder}/${uuidv4()}${ext}`;
//   await s3.send(new PutObjectCommand({
//     Bucket: process.env.AWS_BUCKET_NAME, Key: key,
//     Body: file.buffer, ContentType: file.mimetype,
//   }));
//   return { key, url: `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}` };
// };
