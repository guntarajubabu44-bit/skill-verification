import authService from '../services/auth.service.js';
import { getRefreshTokenCookieOptions } from '../services/token.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { logAudit } from '../utils/audit.js';

/**
 * Get current authenticated user profile
 * GET /api/v1/users/me
 */
export const getMe = catchAsync(async (req, res) => {
  return apiResponse.success(res, {
    statusCode: 200,
    message: 'User profile retrieved successfully',
    data: {
      user: req.user,
    },
  });
});

/**
 * Update current user profile
 * PATCH /api/v1/users/me
 */
export const updateMe = catchAsync(async (req, res) => {
  const { name, avatarUrl } = req.body;

  if (name !== undefined) {
    req.user.name = name.trim();
  }
  if (avatarUrl !== undefined) {
    req.user.avatarUrl = avatarUrl;
  }

  const updatedUser = await req.user.save();

  await logAudit(req, 'USER_PROFILE_UPDATE', 'User', req.user._id, {
    updatedFields: Object.keys(req.body),
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: {
      user: updatedUser,
    },
  });
});

/**
 * Change current user password
 * PATCH /api/v1/users/me/password
 */
export const changeMyPassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  await authService.changePassword({
    user: req.user,
    currentPassword,
    newPassword,
  });

  // Clear cookie to force re-login on next refresh
  res.clearCookie('refreshToken', getRefreshTokenCookieOptions());

  await logAudit(req, 'USER_PASSWORD_CHANGE', 'User', req.user._id);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Password changed successfully. Please log in again with your new credentials.',
  });
});

export default {
  getMe,
  updateMe,
  changeMyPassword,
};
