import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';

const COOKIE_NAME = 'aarogya_refresh_token';

const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth',
});

const getClearCookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/v1/auth',
});

export const registerHandler = async (req, res, next) => {
  try {
    const result = await authService.registerPatient(req.body);
    res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());
    return sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 201);
  } catch (error) {
    next(error);
  }
};

export const requestOtpHandler = async (req, res, next) => {
  try {
    const result = await authService.requestOtp(req.body.phone);
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};

export const verifyOtpHandler = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];
    const result = await authService.verifyOtpAndLogin({ phone, otp, ipAddress, userAgent });
    res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());
    return sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 200);
  } catch (error) {
    next(error);
  }
};

export const patientRegisterRealtimeHandler = async (req, res, next) => {
  try {
    const result = await authService.registerPatientRealtime(req.body);
    res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());
    return sendSuccess(res, { user: result.user, patient: result.patient, accessToken: result.accessToken }, 201);
  } catch (error) {
    next(error);
  }
};

export const adminCreateStaffHandler = async (req, res, next) => {
  try {
    const staff = await authService.adminCreateStaff(req.body);
    return sendSuccess(res, { user: staff }, 201);
  } catch (error) {
    next(error);
  }
};

export const loginHandler = async (req, res, next) => {
  try {
    const identifier = req.body.identifier || req.body.email || req.body.username;
    const { password, mfaToken } = req.body;
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];

    const result = await authService.login({
      identifier,
      password,
      mfaToken,
      ipAddress,
      userAgent,
    });

    if (result.requiresMfaSetup || result.requiresMfa) {
      return sendSuccess(res, result, 200);
    }

    res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());
    return sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 200);
  } catch (error) {
    next(error);
  }
};

export const refreshHandler = async (req, res, next) => {
  try {
    // Read from httpOnly cookie or fallback to request body/header
    const refreshToken = req.cookies?.[COOKIE_NAME] || req.body?.refreshToken;
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];

    const result = await authService.refreshAccessToken({
      refreshToken,
      ipAddress,
      userAgent,
    });

    res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());
    return sendSuccess(res, { accessToken: result.accessToken }, 200);
  } catch (error) {
    next(error);
  }
};

export const logoutHandler = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[COOKIE_NAME] || req.body?.refreshToken;
    await authService.logout(refreshToken);
    res.clearCookie(COOKIE_NAME, getClearCookieOptions());
    return sendSuccess(res, { message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
};

export const logoutAllHandler = async (req, res, next) => {
  try {
    await authService.logoutAll(req.user._id);
    res.clearCookie(COOKIE_NAME, getClearCookieOptions());
    return sendSuccess(res, { message: 'All active sessions have been revoked.' });
  } catch (error) {
    next(error);
  }
};

export const getMeHandler = async (req, res, next) => {
  try {
    const user = req.user.toObject();
    delete user.passwordHash;
    delete user.mfa?.secretEnc;
    return sendSuccess(res, { user });
  } catch (error) {
    next(error);
  }
};

export const updateProfileHandler = async (req, res, next) => {
  try {
    const updated = await authService.updateProfile(req.user._id, req.body);
    const userObj = updated.toObject();
    delete userObj.passwordHash;
    delete userObj.mfa?.secretEnc;
    return sendSuccess(res, { user: userObj });
  } catch (error) {
    next(error);
  }
};

export const changePasswordHandler = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    await authService.changePassword(req.user._id, oldPassword, newPassword);
    res.clearCookie(COOKIE_NAME, getCookieOptions());
    return sendSuccess(res, { message: 'Password changed successfully. Please log in again.' });
  } catch (error) {
    next(error);
  }
};

export const mfaSetupHandler = async (req, res, next) => {
  try {
    // Can be called by authenticated user or via tempToken in authorization header
    let userId = req.user?._id;
    if (!userId) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        const payload = jwt.verify(token, env.JWT_SECRET);
        userId = payload.userId;
      }
    }

    if (!userId) {
      throw ApiError.unauthorized('AUTH_REQUIRED', 'Authentication required for MFA setup.', 'MFA సెటప్ కోసం ధృవీకరణ అవసరం.');
    }

    const result = await authService.setupMfa(userId);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const mfaVerifyHandler = async (req, res, next) => {
  try {
    let userId = req.user?._id || req.body.userId;
    if (!userId) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        const payload = jwt.verify(token, env.JWT_SECRET);
        userId = payload.userId;
      }
    }

    if (!userId) {
      throw ApiError.unauthorized('AUTH_REQUIRED', 'Authentication required for MFA verification.', 'MFA ధృవీకరణ కోసం ప్రామాణీకరణ అవసరం.');
    }

    const result = await authService.verifyMfa(userId, req.body.token);
    res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());
    return sendSuccess(res, { user: result.user, accessToken: result.accessToken });
  } catch (error) {
    next(error);
  }
};
