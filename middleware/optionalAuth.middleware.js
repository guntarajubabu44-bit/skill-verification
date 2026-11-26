import { verifyAccessToken } from '../services/token.service.js';
import { User } from '../models/user.model.js';

/**
 * Optional Authentication Middleware
 * If a valid Bearer token is provided, attaches req.user.
 * If no token or invalid token is provided, simply leaves req.user = null and continues.
 */
export const optionalAuth = async (req, _res, next) => {
  req.user = null;

  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token) {
        const decoded = verifyAccessToken(token);
        const currentUser = await User.findById(decoded.sub);
        if (currentUser && currentUser.isActive) {
          req.user = currentUser;
        }
      }
    }
  } catch {
    // Intentionally swallow errors so the route remains accessible anonymously
    req.user = null;
  }

  next();
};

export default optionalAuth;
