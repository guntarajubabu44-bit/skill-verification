export class AppError extends Error {
  /**
   * Custom Application Error
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code
   * @param {any} [details=null] - Additional validation or contextual error details
   */
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
