import { AppError } from '../utils/appError.js';

/**
 * Role-based Authorization Middleware
 * @param  {...string} roles - Roles allowed to access the route (e.g. 'admin', 'verifier')
 * @returns {Function} Express middleware
 */
export const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError('Authentication required prior to role authorization.', 401)
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Requires one of roles: [${roles.join(', ')}]. Current role: '${req.user.role}'.`,
          403
        )
      );
    }

    next();
  };
};

export default authorize;
