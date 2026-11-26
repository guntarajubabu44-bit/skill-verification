import { AppError } from '../utils/appError.js';

/**
 * Validate a data slice against a Zod or Joi schema
 * @param {any} schema - Zod or Joi schema
 * @param {any} data - Data to validate
 * @returns {Promise<{ isValid: boolean, data?: any, errors?: Array<{ field: string, message: string }> }>}
 */
const validateSegment = async (schema, data) => {
  if (!schema) return { isValid: true, data };

  // Handle Zod schema
  if (typeof schema.safeParseAsync === 'function' || typeof schema.safeParse === 'function') {
    const parseFn = schema.safeParseAsync ? schema.safeParseAsync.bind(schema) : schema.safeParse.bind(schema);
    const result = await parseFn(data);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
      }));
      return { isValid: false, errors };
    }

    return { isValid: true, data: result.data };
  }

  // Handle Joi schema
  if (typeof schema.validateAsync === 'function' || typeof schema.validate === 'function') {
    try {
      const value = schema.validateAsync
        ? await schema.validateAsync(data, { abortEarly: false, stripUnknown: true })
        : schema.validate(data, { abortEarly: false, stripUnknown: true }).value;

      return { isValid: true, data: value };
    } catch (joiErr) {
      const errors = (joiErr.details || []).map((detail) => ({
        field: detail.path.join('.') || 'root',
        message: detail.message.replace(/['"]/g, ''),
      }));
      return { isValid: false, errors: errors.length > 0 ? errors : [{ field: 'root', message: joiErr.message }] };
    }
  }

  throw new Error('Unsupported schema type provided to validate middleware. Expected Zod or Joi.');
};

/**
 * Validation Middleware for Express
 * Accepts either:
 * 1. An object specifying schemas for { body, query, params }
 * 2. A direct Zod/Joi schema (defaulted to validating req.body)
 *
 * @param {Object|any} schemas - { body?, query?, params? } or a standalone schema
 * @returns {Function} Express middleware (req, res, next)
 */
export const validate = (schemas) => async (req, _res, next) => {
  try {
    const isDirectSchema =
      schemas &&
      (typeof schemas.safeParse === 'function' ||
        typeof schemas.safeParseAsync === 'function' ||
        typeof schemas.validate === 'function' ||
        typeof schemas.validateAsync === 'function');

    const targets = isDirectSchema
      ? { body: schemas }
      : {
          ...(schemas?.body && { body: schemas.body }),
          ...(schemas?.query && { query: schemas.query }),
          ...(schemas?.params && { params: schemas.params }),
        };

    const aggregatedErrors = [];

    for (const [targetKey, targetSchema] of Object.entries(targets)) {
      const result = await validateSegment(targetSchema, req[targetKey]);
      if (!result.isValid) {
        aggregatedErrors.push(
          ...(result.errors || []).map((err) => ({
            location: targetKey,
            ...err,
          }))
        );
      } else if (result.data !== undefined) {
        // Express 5 compatibility: req.query is a getter-only property
        if (targetKey === 'query') {
          if (req.query && typeof req.query === 'object') {
            for (const prop of Object.keys(req.query)) {
              delete req.query[prop];
            }
            Object.assign(req.query, result.data);
          }
        } else {
          req[targetKey] = result.data;
        }
      }
    }

    if (aggregatedErrors.length > 0) {
      return next(
        new AppError('Validation failed for incoming request data.', 400, aggregatedErrors)
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export default validate;
