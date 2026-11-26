import crypto from 'crypto';
import { env } from '../config/env.js';

// Derive a 32-byte key from JWT_SECRET or specific ENCRYPTION_KEY
const getEncryptionKey = () => {
  const secret = env.JWT_SECRET || 'supersecretjwtkeythatisatleast32characterslongforsecurity';
  return crypto.createHash('sha256').update(secret).digest();
};

/**
 * Encrypts plain text using AES-256-GCM
 * @param {string} text - Plain text to encrypt
 * @returns {string} iv:authTag:encryptedData in hex
 */
export const encrypt = (text) => {
  if (!text) return text;
  const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
};

/**
 * Decrypts AES-256-GCM encrypted text
 * @param {string} encryptedPayload - iv:authTag:encryptedData in hex
 * @returns {string} Decrypted plain text
 */
export const decrypt = (encryptedPayload) => {
  if (!encryptedPayload || typeof encryptedPayload !== 'string') return encryptedPayload;
  const parts = encryptedPayload.split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted payload.');
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const key = getEncryptionKey();

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
};

/**
 * Computes SHA-256 hash
 * @param {string} data
 * @returns {string} hex hash
 */
export const hashData = (data) => {
  return crypto.createHash('sha256').update(data).digest('hex');
};
