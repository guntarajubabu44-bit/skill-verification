import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'private-uploads', 'clinical-media');

// Ensure private upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const getEncryptionKey = () => {
  const secret = env.JWT_SECRET || 'supersecretjwtkeythatisatleast32characterslongforsecurity';
  return crypto.createHash('sha256').update(secret).digest();
};

/**
 * Encrypts a binary buffer using AES-256-GCM for storage at rest
 */
export const encryptBuffer = (buffer) => {
  const iv = crypto.randomBytes(12);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Format: [12 bytes IV][16 bytes authTag][ciphertext]
  return Buffer.concat([iv, authTag, encrypted]);
};

/**
 * Decrypts a binary buffer stored at rest
 */
export const decryptBuffer = (encryptedPackage) => {
  if (encryptedPackage.length < 28) {
    throw new Error('Malformed encrypted buffer payload.');
  }

  const iv = encryptedPackage.subarray(0, 12);
  const authTag = encryptedPackage.subarray(12, 28);
  const ciphertext = encryptedPackage.subarray(28);

  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
};

/**
 * Saves image buffer to private storage (encrypted at rest)
 */
export const savePrivateFile = async (buffer, extension = '.jpg') => {
  const fileKey = `${crypto.randomUUID()}${extension}`;
  const filePath = path.join(UPLOAD_DIR, fileKey);

  const encrypted = encryptBuffer(buffer);
  await fs.promises.writeFile(filePath, encrypted);

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    storageKey: fileKey,
    fileSizeBytes: buffer.length,
    sha256,
  };
};

/**
 * Reads and decrypts file from private storage
 */
export const readPrivateFile = async (storageKey) => {
  const filePath = path.join(UPLOAD_DIR, storageKey);
  if (!fs.existsSync(filePath)) {
    throw ApiError.notFound('FILE_NOT_FOUND', 'Requested file does not exist in private storage.', 'ఫైల్ కనుగొనబడలేదు.');
  }

  const encrypted = await fs.promises.readFile(filePath);
  return decryptBuffer(encrypted);
};

/**
 * Generates a short-lived signed URL for clinical image viewing (default 15 minutes)
 */
export const generateSignedImageUrl = (imageId, expiresInSeconds = 900) => {
  const token = jwt.sign(
    {
      imageId: imageId.toString(),
      type: 'clinical_image_stream',
    },
    env.JWT_SECRET,
    { expiresIn: expiresInSeconds }
  );

  return `/api/v1/images/stream?token=${token}`;
};

/**
 * Verifies signed image stream token
 */
export const verifySignedImageToken = (token) => {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (payload.type !== 'clinical_image_stream') {
      throw ApiError.forbidden('INVALID_TOKEN_TYPE', 'Invalid stream token type.', 'చెల్లని టోకెన్ రకం.');
    }
    return payload;
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('SIGNED_URL_EXPIRED', 'The signed image access URL has expired.', 'చిత్రం యాక్సెస్ లింక్ గడువు ముగిసింది.');
    }
    throw ApiError.unauthorized('INVALID_SIGNED_URL', 'Invalid signed image access token.', 'చెల్లని చిత్రం యాక్సెస్ టోకెన్.');
  }
};
