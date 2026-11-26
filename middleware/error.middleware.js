import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';
import { captureError } from '../config/errorTracker.js';

/**
 * Handle Mongoose CastError (e.g. invalid ObjectId)
 */
const handleCastError = (err) => {
  const message = `Invalid value '${err.value}' for field '${err.path}'.`;
  return new AppError(message, 400);
};

/**
 * Handle Mongoose duplicate key error (11000)
 */
const handleDuplicateFieldsDB = (err) => {
  const fields = Object.keys(err.keyValue || {});
  const fieldName = fields.length > 0 ? fields.join(', ') : 'field';
  const message = `Duplicate value entered for ${fieldName}. Please use another value.`;
  return new AppError(message, 409, { duplicateFields: err.keyValue });
};

/**
 * Handle Mongoose validation errors
 */
const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors || {}).map((el) => ({
    field: el.path,
    message: el.message,
  }));
  const message = 'Validation failed for one or more fields.';
  return new AppError(message, 400, errors);
};

/**
 * Handle JWT Errors
 */
const handleJWTError = () => {
  return new AppError('Invalid token. Please log in again.', 401);
};

const handleJWTExpiredError = () => {
  return new AppError('Token has expired. Please log in again.', 401);
};

/**
 * Central Error-handling Middleware
 */
export const errorHandler = (err, req, res, _next) => {
  if ((err.statusCode || 500) >= 500) captureError(err, { requestId: req.id, path: req.path, method: req.method });
  let error = { ...err };
  error.message = err.message;
  error.name = err.name;
  error.code = err.code;
  error.statusCode = err.statusCode || 500;
  error.isOperational = err.isOperational || false;
  error.details = err.details || null;

  // Transform specific known errors into AppError instances
  if (err.name === 'CastError') {
    error = handleCastError(err);
  } else if (err.code === 11000) {
    error = handleDuplicateFieldsDB(err);
  } else if (err.name === 'ValidationError') {
    error = handleValidationErrorDB(err);
  } else if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  } else if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  } else if (err.type === 'entity.parse.failed') {
    error = new AppError('Malformed JSON payload provided.', 400);
  }

  const statusCode = error.statusCode || 500;
  const isDev = env.NODE_ENV === 'development';

  if (!error.isOperational) {
    logger.error('UNEXPECTED SYSTEM ERROR:', err);
  }

  const payload = {
    success: false,
    message: error.isOperational ? error.message : 'Internal Server Error',
  };

  if (error.details) {
    payload.error = error.details;
  }

  if (isDev) {
    payload.stack = err.stack;
    if (!payload.error && !error.isOperational) {
      payload.error = {
        name: err.name,
        rawMessage: err.message,
      };
    }
  }

  return res.status(statusCode).json(payload);
};

export default errorHandler;
