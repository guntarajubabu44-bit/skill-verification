/**
 * Standard API Response envelope helpers
 */
export const apiResponse = {
  /**
   * Send a successful JSON response
   * @param {import('express').Response} res
   * @param {Object} options
   * @param {number} [options.statusCode=200]
   * @param {string} [options.message='Success']
   * @param {any} [options.data=null]
   * @param {Object} [options.meta=null]
   */
  success: (res, { statusCode = 200, message = 'Success', data = null, meta = null } = {}) => {
    const payload = {
      success: true,
      message,
    };

    if (data !== null && data !== undefined) {
      payload.data = data;
    }

    if (meta !== null && meta !== undefined) {
      payload.meta = meta;
    }

    return res.status(statusCode).json(payload);
  },

  /**
   * Send an error JSON response
   * @param {import('express').Response} res
   * @param {Object} options
   * @param {number} [options.statusCode=500]
   * @param {string} [options.message='Internal Server Error']
   * @param {any} [options.error=null]
   * @param {string} [options.stack=null]
   */
  error: (res, { statusCode = 500, message = 'Internal Server Error', error = null, stack = null } = {}) => {
    const payload = {
      success: false,
      message,
    };

    if (error !== null && error !== undefined) {
      payload.error = error;
    }

    if (stack) {
      payload.stack = stack;
    }

    return res.status(statusCode).json(payload);
  },
};

export default apiResponse;
