import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { AppError } from '../utils/appError.js';

// Configure Cloudinary
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Upload a single memory buffer to Cloudinary or mock store for test/offline environments
 *
 * @param {Express.Multer.File} file - Multer file object with buffer
 * @returns {Promise<{ url: string, publicId: string, name: string, size: number, mimeType: string }>}
 */
export const uploadFileToStorage = async (file) => {
  if (!file || !file.buffer) {
    throw new AppError('No file buffer provided for upload.', 400);
  }

  const isTestOrDemo =
    env.NODE_ENV === 'test' ||
    env.CLOUDINARY_CLOUD_NAME === 'demo_cloud_name' ||
    env.CLOUDINARY_API_KEY === '123456789012345';

  // Test / Offline Mode Fallback
  if (isTestOrDemo) {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const mockPublicId = `skill_submissions/${Date.now()}_${cleanName}`;
    return {
      url: `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/raw/upload/${mockPublicId}`,
      publicId: mockPublicId,
      name: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
    };
  }

  // Live Cloudinary Upload via buffer stream
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'skill_submissions',
        resource_type: 'auto',
        filename_override: file.originalname,
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          logger.error('Cloudinary upload error:', error);
          return reject(new AppError(`File upload failed: ${error.message}`, 502));
        }

        resolve({
          url: result.secure_url || result.url,
          publicId: result.public_id,
          name: file.originalname,
          size: file.size || result.bytes,
          mimeType: file.mimetype,
        });
      }
    );

    uploadStream.end(file.buffer);
  });
};

/**
 * Upload an array of Multer files
 *
 * @param {Array<Express.Multer.File>} files
 * @returns {Promise<Array<{ url: string, publicId: string, name: string, size: number, mimeType: string }>>}
 */
export const uploadMultipleFiles = async (files = []) => {
  return Promise.all(files.map((file) => uploadFileToStorage(file)));
};

export default {
  uploadFileToStorage,
  uploadMultipleFiles,
};
