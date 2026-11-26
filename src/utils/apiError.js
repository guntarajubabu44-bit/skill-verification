export class ApiError extends Error {
  constructor(
    statusCode = 500,
    code = 'INTERNAL_ERROR',
    messageEn = 'An unexpected error occurred.',
    messageTe = 'ఊహించని లోపం సంభవించింది.'
  ) {
    super(messageEn);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.messageEn = messageEn;
    this.messageTe = messageTe;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(code = 'BAD_REQUEST', messageEn = 'Invalid request data.', messageTe = 'చెల్లని అభ్యర్థన సమాచారం.') {
    return new ApiError(400, code, messageEn, messageTe);
  }

  static unauthorized(code = 'UNAUTHORIZED', messageEn = 'Authentication required.', messageTe = 'ధృవీకరణ అవసరం.') {
    return new ApiError(401, code, messageEn, messageTe);
  }

  static forbidden(code = 'FORBIDDEN', messageEn = 'Access denied.', messageTe = 'యాక్సెస్ నిరాకరించబడింది.') {
    return new ApiError(403, code, messageEn, messageTe);
  }

  static notFound(code = 'NOT_FOUND', messageEn = 'Resource not found.', messageTe = 'వనరు కనుగొనబడలేదు.') {
    return new ApiError(404, code, messageEn, messageTe);
  }

  static conflict(code = 'CONFLICT', messageEn = 'Resource conflict.', messageTe = 'వనరు వివాదం ఏర్పడింది.') {
    return new ApiError(409, code, messageEn, messageTe);
  }

  static internal(code = 'INTERNAL_ERROR', messageEn = 'Internal server error.', messageTe = 'అంతర్గత సర్వర్ లోపం.') {
    return new ApiError(500, code, messageEn, messageTe);
  }
}
