import { verifyAccessToken } from '../services/token.service.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { catchAsync } from '../utils/catchAsync.js';

/**
 * Authentication Middleware (protect)
 * Verifies Bearer JWT access token, checks user existence and active status, attaches req.user
 */
export const protect = catchAsync(async (req, _res, next) => {
  let token;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return next(
      new AppError('You are not logged in. Please provide a valid Bearer token.', 401)
    );
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please refresh your token.', 401));
    }
    return next(new AppError('Invalid authentication token. Please log in again.', 401));
  }

  const currentUser = await User.findById(decoded.sub);
  if (!currentUser) {
    return next(
      new AppError('The user belonging to this token no longer exists.', 401)
    );
  }

  if (!currentUser.isActive) {
    return next(
      new AppError('Your account has been deactivated. Please contact support.', 403)
    );
  }

  req.user = currentUser;
  next();
});

export default protect;
