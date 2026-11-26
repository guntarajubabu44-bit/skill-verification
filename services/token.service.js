import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Sign an Access Token (default 15m)
 * Includes a cryptographically unique jti (JWT ID) to ensure uniqueness
 * @param {Object} user
 * @returns {string} Signed JWT Access Token
 */
export const signAccessToken = (user) => {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    jti: crypto.randomUUID(),
  };

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES || '15m',
  });
};

/**
 * Sign a Refresh Token (default 7d)
 * @param {Object} user
 * @returns {string} Signed JWT Refresh Token
 */
export const signRefreshToken = (user) => {
  const payload = {
    sub: user._id.toString(),
    jti: crypto.randomUUID(),
  };

  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES || '7d',
  });
};

/**
 * Verify an Access Token
 * @param {string} token
 * @returns {Object} Decoded JWT payload
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
};

/**
 * Verify a Refresh Token
 * @param {string} token
 * @returns {Object} Decoded JWT payload
 */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
};

/**
 * Hash a plain string token (refresh token, verification token, reset token) with SHA-256
 * @param {string} token
 * @returns {string} Hex encoded hash
 */
export const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate a cryptographically secure random token string
 * @param {number} [bytes=32]
 * @returns {string}
 */
export const generateRandomToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex');
};

/**
 * Get standard cookie configuration for httpOnly refresh token
 * @returns {import('express').CookieOptions}
 */
export const getRefreshTokenCookieOptions = () => {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    path: '/api/v1/auth',
  };
};

export default {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  generateRandomToken,
  getRefreshTokenCookieOptions,
};
