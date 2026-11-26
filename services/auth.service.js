import bcrypt from 'bcrypt';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateRandomToken,
} from './token.service.js';

const BCRYPT_SALT_ROUNDS = 12;

/**
 * Hash password with bcrypt cost 12
 * @param {string} password
 * @returns {Promise<string>}
 */
export const hashPassword = async (password) => {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
};

/**
 * Compare plain password against bcrypt hash
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

/**
 * Register a new user (learner or employer only)
 */
export const registerUser = async ({ name, email, password, role = 'learner' }) => {
  // Public registration restriction: only learner or employer allowed
  const allowedRoles = ['learner', 'employer'];
  if (!allowedRoles.includes(role)) {
    throw new AppError(
      `Public registration only permits roles: ${allowedRoles.join(', ')}. Verifier and Admin require specific application or provisioning.`,
      400
    );
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const passwordHash = await hashPassword(password);
  const rawVerifyToken = generateRandomToken(32);
  const emailVerifyToken = hashToken(rawVerifyToken);
  const emailVerifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    emailVerifyToken,
    emailVerifyExpiry,
    emailVerified: false,
    isActive: true,
  });

  return { user, rawVerifyToken };
};

/**
 * Login user and issue access & refresh token pair
 */
export const loginUser = async ({ email, password, device = 'unknown' }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +refreshTokens');

  if (!user || !(await comparePassword(password, user.passwordHash))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  // Maintain at most 10 active sessions per user
  if (!user.refreshTokens) {
    user.refreshTokens = [];
  }
  if (user.refreshTokens.length >= 10) {
    user.refreshTokens.shift();
  }

  user.refreshTokens.push({
    tokenHash,
    device,
    createdAt: new Date(),
  });
  user.lastLoginAt = new Date();

  await user.save();

  return { user, accessToken, refreshToken };
};

/**
 * Refresh tokens with rotation and reuse detection
 */
export const refreshTokens = async ({ rawRefreshToken, device = 'unknown' }) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token. Please log in again.', 401);
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || !user.isActive) {
    throw new AppError('User not found or account deactivated.', 401);
  }

  const incomingHash = hashToken(rawRefreshToken);
  const tokenIndex = (user.refreshTokens || []).findIndex((t) => t.tokenHash === incomingHash);

  // REUSE DETECTION: If token was not found in active tokens, a reused or revoked token was presented!
  if (tokenIndex === -1) {
    // Revoke all existing sessions for this user immediately
    user.refreshTokens = [];
    await user.save();

    throw new AppError(
      'Refresh token reuse detected. All active sessions have been revoked for your security. Please log in again.',
      403,
      { code: 'REFRESH_TOKEN_REUSE' }
    );
  }

  // Rotate token: remove the consumed refresh token
  user.refreshTokens.splice(tokenIndex, 1);

  // Issue new pair
  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  const newTokenHash = hashToken(newRefreshToken);

  user.refreshTokens.push({
    tokenHash: newTokenHash,
    device,
    createdAt: new Date(),
  });

  await user.save();

  return { accessToken: newAccessToken, refreshToken: newRefreshToken, user };
};

/**
 * Logout user by invalidating the refresh token
 */
export const logoutUser = async ({ rawRefreshToken, userId }) => {
  if (!rawRefreshToken) return;

  const incomingHash = hashToken(rawRefreshToken);

  if (userId) {
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: { tokenHash: incomingHash } },
    });
  } else {
    await User.updateOne(
      { 'refreshTokens.tokenHash': incomingHash },
      { $pull: { refreshTokens: { tokenHash: incomingHash } } }
    );
  }
};

/**
 * Request password reset token
 */
export const forgotPassword = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !user.isActive) {
    return null; // Return null silently to prevent user enumeration
  }

  const rawResetToken = generateRandomToken(32);
  user.resetPasswordToken = hashToken(rawResetToken);
  user.resetPasswordExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await user.save();

  return { user, rawResetToken };
};

/**
 * Reset password using token
 */
export const resetPassword = async ({ token, password }) => {
  const hashedToken = hashToken(token);

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpiry: { $gt: new Date() },
  }).select('+refreshTokens');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400);
  }

  user.passwordHash = await hashPassword(password);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpiry = undefined;
  // Invalidate all active sessions upon password reset
  user.refreshTokens = [];

  await user.save();

  return user;
};

/**
 * Verify email using verification token
 */
export const verifyEmail = async ({ token }) => {
  const hashedToken = hashToken(token);

  const user = await User.findOne({
    emailVerifyToken: hashedToken,
    emailVerifyExpiry: { $gt: new Date() },
  });

  if (!user) {
    throw new AppError('Email verification token is invalid or has expired.', 400);
  }

  user.emailVerified = true;
  user.emailVerifyToken = undefined;
  user.emailVerifyExpiry = undefined;

  await user.save();

  return user;
};

/**
 * Change user password
 */
export const changePassword = async ({ user, currentPassword, newPassword }) => {
  const userWithPassword = await User.findById(user._id).select('+passwordHash +refreshTokens');
  if (!userWithPassword) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await comparePassword(currentPassword, userWithPassword.passwordHash);
  if (!isMatch) {
    throw new AppError('Incorrect current password.', 400);
  }

  userWithPassword.passwordHash = await hashPassword(newPassword);
  // Revoke other refresh tokens upon password change
  userWithPassword.refreshTokens = [];

  await userWithPassword.save();

  return userWithPassword;
};

export default {
  hashPassword,
  comparePassword,
  registerUser,
  loginUser,
  refreshTokens,
  logoutUser,
  forgotPassword,
  resetPassword,
  verifyEmail,
  changePassword,
};
