import { AppError } from '../utils/appError.js';

/**
 * 404 Not Found Middleware
 * Catches unhandled routes and forwards an operational AppError to the central error handler
 */
export const notFound = (req, _res, next) => {
  const message = `Route '${req.originalUrl}' with method '${req.method}' not found.`;
  next(new AppError(message, 404));
};

export default notFound;
