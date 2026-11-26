import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';
import { getLocalizedErrorMessage } from '../i18n/catalogs.js';

export const errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let messageEn = 'An unexpected internal error occurred.';
  let messageTe = 'ఊహించని అంతర్గత లోపం సంభవించింది.';

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    code = err.code;
    messageEn = err.messageEn || getLocalizedErrorMessage(code, 'en');
    messageTe = err.messageTe || getLocalizedErrorMessage(code, 'te');
  } else if (err.name === 'ValidationError') {
    // Mongoose validation error
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    messageEn = Object.values(err.errors).map((e) => e.message).join(', ') || 'Validation failed.';
    messageTe = 'నమోదు చేసిన డేటా ధృవీకరణ విఫలమైంది.';
  } else if (err.name === 'CastError') {
    // Mongoose invalid ObjectId
    statusCode = 400;
    code = 'INVALID_ID';
    messageEn = `Invalid identifier format: ${err.value}`;
    messageTe = 'చెల్లని ఐడెంటిఫైయర్ ఫార్మాట్.';
  } else if (err.code === 11000) {
    // Mongo duplicate key error
    statusCode = 409;
    code = 'DUPLICATE_ENTRY';
    const field = Object.keys(err.keyValue || {})[0] || 'record';
    messageEn = `A record with this ${field} already exists.`;
    messageTe = `ఈ ${field} తో రికార్డు ఇప్పటికే ఉంది.`;
  } else if (err.name === 'ZodError') {
    // Zod validation error
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    messageEn = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
    messageTe = 'అభ్యర్థన డేటా చెల్లుబాటు కావడం లేదు.';
  } else if (err.type === 'entity.parse.failed') {
    // JSON malformed
    statusCode = 400;
    code = 'MALFORMED_JSON';
    messageEn = 'Malformed JSON payload in request.';
    messageTe = 'అభ్యర్థనలో తప్పుడు JSON డేటా ఉంది.';
  }

  // Safe logging: log the real error and stack trace on the server, but NEVER send to client
  logger.error(`Error processing ${req.method} ${req.originalUrl}: ${err.message}`, {
    code,
    statusCode,
    stack: env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  const clientLang = req.language || (req.headers && req.headers['accept-language']?.includes('te') ? 'te' : 'en');
  const localizedMessage = clientLang === 'te' ? (messageTe || getLocalizedErrorMessage(code, 'te')) : messageEn;

  return res.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code,
      message: localizedMessage,
      messageEn,
      messageTe: messageTe || getLocalizedErrorMessage(code, 'te'),
    },
  });
};

export const notFoundHandler = (req, res, next) => {
  const err = new ApiError(
    404,
    'NOT_FOUND',
    `The requested route '${req.method} ${req.originalUrl}' does not exist.`,
    `అభ్యర్థించిన మార్గం '${req.method} ${req.originalUrl}' అందుబాటులో లేదు.`
  );
  next(err);
};
