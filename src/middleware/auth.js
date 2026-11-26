import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';

export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('AUTH_HEADER_MISSING', 'Authorization token is missing or malformed.', 'ధృవీకరణ టోకెన్ లేదు లేదా తప్పుగా ఉంది.');
    }

    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('TOKEN_EXPIRED', 'Access token has expired. Please refresh your session.', 'యాక్సెస్ టోకెన్ గడువు ముగిసింది. దయచేసి సెషన్‌ను రిఫ్రెష్ చేయండి.');
      }
      throw ApiError.unauthorized('TOKEN_INVALID', 'Invalid authentication token.', 'చెల్లని ప్రామాణీకరణ టోకెన్.');
    }

    const user = await User.findById(payload.userId);
    if (!user) {
      throw ApiError.unauthorized('USER_NOT_FOUND', 'User associated with this token no longer exists.', 'ఈ టోకెన్‌తో అనుబంధించబడిన వినియోగదారు లేరు.');
    }

    if (user.status === 'suspended') {
      throw ApiError.forbidden('ACCOUNT_SUSPENDED', 'Your account has been suspended. Please contact administrator.', 'మీ ఖాతా నిలిపివేయబడింది. దయచేసి అడ్మిన్‌ను సంప్రదించండి.');
    }

    // Verify token version (for logout-all invalidation)
    if (payload.tokenVersion !== undefined && payload.tokenVersion !== user.tokenVersion) {
      throw ApiError.unauthorized('SESSION_REVOKED', 'Session has been invalidated. Please log in again.', 'సెషన్ రద్దు చేయబడింది. దయచేసి మళ్లీ లాగిన్ అవ్వండి.');
    }

    req.user = user;
    req.tokenPayload = payload;
    next();
  } catch (error) {
    next(error);
  }
};
