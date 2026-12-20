import { AppError } from '../utils/appError.js';

export function validate({ body, params, query }) {
  return function validateRequest(req, res, next) {
    try {
      if (body) {
        const result = body.safeParse(req.body ?? {});
        if (!result.success) {
          return next(
            new AppError(
              400,
              'Validation failed',
              'VALIDATION_ERROR',
              result.error.issues.map((i) => ({
                field: i.path.join('.') || 'body',
                message: i.message,
              }))
            )
          );
        }
        req.body = result.data;
      }

      if (params) {
        const result = params.safeParse(req.params ?? {});
        if (!result.success) {
          return next(
            new AppError(
              400,
              'Invalid route parameters',
              'VALIDATION_ERROR',
              result.error.issues.map((i) => ({
                field: i.path.join('.') || 'params',
                message: i.message,
              }))
            )
          );
        }
        req.params = result.data;
      }

      if (query) {
        const result = query.safeParse(req.query ?? {});
        if (!result.success) {
          return next(
            new AppError(
              400,
              'Invalid query parameters',
              'VALIDATION_ERROR',
              result.error.issues.map((i) => ({
                field: i.path.join('.') || 'query',
                message: i.message,
              }))
            )
          );
        }
        req.validatedQuery = result.data;
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
