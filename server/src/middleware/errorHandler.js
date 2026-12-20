import { AppError } from '../utils/appError.js';

export function notFoundHandler(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function createErrorHandler(env) {
  // eslint-disable-next-line no-unused-vars
  return function errorHandler(err, req, res, next) {
    let statusCode = err.statusCode || 500;
    let code = err.code || 'INTERNAL_ERROR';
    let message = err.message || 'An unexpected error occurred';
    let details = err.details;

    // Malformed JSON request body
    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
      statusCode = 400;
      code = 'INVALID_JSON';
      message = 'Request body contains invalid JSON';
      details = undefined;
    }

    // Multer file upload errors
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = 413;
      code = 'FILE_TOO_LARGE';
      message = 'Uploaded image exceeds the 5 MB limit';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      statusCode = 400;
      code = 'UPLOAD_ERROR';
      message = 'Please upload a single image file in the "photo" field';
    }

    // Prisma known request errors
    if (err.code === 'P2002') {
      statusCode = 409;
      code = 'CONFLICT';
      message = 'A record with that unique value already exists';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      code = 'NOT_FOUND';
      message = 'Requested record was not found';
    } else if (err.code === 'P1001' || err.code === 'P1002') {
      statusCode = 503;
      code = 'DATABASE_UNAVAILABLE';
      message = 'Database service is currently unavailable';
    }

    if (statusCode >= 500 && env.isProduction) {
      message = 'An unexpected server error occurred';
      details = undefined;
    }

    if (statusCode >= 500 && env.NODE_ENV !== 'test') {
      console.error('[server error]', err);
    }

    const payload = {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    };

    res.status(statusCode).json(payload);
  };
}
