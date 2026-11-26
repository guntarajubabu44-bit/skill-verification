import authService from '../services/auth.service.js';
import { getRefreshTokenCookieOptions } from '../services/token.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError } from '../utils/appError.js';
import { logAudit } from '../utils/audit.js';
import { env } from '../config/env.js';
import { enqueueEmail } from '../services/backgroundJobs.service.js';

/**
 * Register a new user
 * POST /api/v1/auth/register
 */
export const register = catchAsync(async (req, res) => {
  const { name, email, password, role } = req.body;

  const { user, rawVerifyToken } = await authService.registerUser({
    name,
    email,
    password,
    role,
  });

  if (env.NODE_ENV === 'production') {
    const client = env.CLIENT_URL.split(',')[0].trim();
    await enqueueEmail({ to: user.email, subject: 'Verify your Skill Verification account', text: `Hello ${user.name}, verify your account: ${client}/verify-email?token=${encodeURIComponent(rawVerifyToken)}` });
  }

  await logAudit(req, 'AUTH_REGISTER', 'User', user._id, {
    email: user.email,
    role: user.role,
  });

  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Registration successful. Please verify your email to activate all features.',
    data: {
      user,
      ...(env.NODE_ENV === 'production' ? {} : { verificationToken: rawVerifyToken }),
    },
  });
});

/**
 * Log in an existing user
 * POST /api/v1/auth/login
 */
export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const device = req.headers['user-agent'] || 'unknown';

  const { user, accessToken, refreshToken } = await authService.loginUser({
    email,
    password,
    device,
  });

  // Set httpOnly secure refresh token cookie
  res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());

  await logAudit(req, 'AUTH_LOGIN', 'User', user._id, {
    email: user.email,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Login successful',
    data: {
      user,
      accessToken,
    },
  });
});

/**
 * Refresh access token with refresh token rotation
 * POST /api/v1/auth/refresh
 */
export const refresh = catchAsync(async (req, res) => {
  const rawRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!rawRefreshToken) {
    throw new AppError('Refresh token is required. Please log in.', 401);
  }

  const device = req.headers['user-agent'] || 'unknown';
  const { accessToken, refreshToken, user } = await authService.refreshTokens({
    rawRefreshToken,
    device,
  });

  // Replace cookie with rotated refresh token
  res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());

  await logAudit(req, 'AUTH_REFRESH', 'User', user._id);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Token refreshed successfully',
    data: {
      accessToken,
    },
  });
});

/**
 * Log out user and revoke current session
 * POST /api/v1/auth/logout
 */
export const logout = catchAsync(async (req, res) => {
  const rawRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  if (rawRefreshToken) {
    await authService.logoutUser({
      rawRefreshToken,
      userId: req.user?._id,
    });
  }

  // Clear refresh token cookie
  res.clearCookie('refreshToken', getRefreshTokenCookieOptions());

  await logAudit(req, 'AUTH_LOGOUT', 'User', req.user?._id || null);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Logged out successfully',
  });
});

/**
 * Request password reset
 * POST /api/v1/auth/forgot-password
 */
export const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;

  const result = await authService.forgotPassword({ email });

  if (env.NODE_ENV === 'production' && result?.rawResetToken) {
    const client = env.CLIENT_URL.split(',')[0].trim();
    await enqueueEmail({ to: result.user.email, subject: 'Reset your Skill Verification password', text: `Reset your password: ${client}/reset-password?token=${encodeURIComponent(result.rawResetToken)}` });
  }

  await logAudit(req, 'AUTH_FORGOT_PASSWORD', 'User', result?.user?._id || null, {
    email,
  });

  const responseData = result?.rawResetToken && env.NODE_ENV !== 'production' ? { resetToken: result.rawResetToken } : null;

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'If an account with that email exists, password reset instructions have been dispatched.',
    data: responseData,
  });
});

/**
 * Reset password using token
 * POST /api/v1/auth/reset-password
 */
export const resetPassword = catchAsync(async (req, res) => {
  const { token, password } = req.body;

  const user = await authService.resetPassword({ token, password });

  // Clear any existing session cookie
  res.clearCookie('refreshToken', getRefreshTokenCookieOptions());

  await logAudit(req, 'AUTH_RESET_PASSWORD', 'User', user._id);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Password has been successfully reset. Please log in with your new password.',
  });
});

/**
 * Verify user email address
 * POST /api/v1/auth/verify-email
 */
export const verifyEmail = catchAsync(async (req, res) => {
  const token = req.body?.token || req.query?.token;

  if (!token) {
    throw new AppError('Verification token is required.', 400);
  }

  const user = await authService.verifyEmail({ token });

  await logAudit(req, 'AUTH_VERIFY_EMAIL', 'User', user._id);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Email has been successfully verified.',
  });
});

export default {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
};
