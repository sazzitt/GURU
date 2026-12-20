import { AppError } from '../utils/appError.js';
import { verifySessionToken } from '../utils/jwt.js';

export function createRequireAuth({ prisma, env }) {
  return async function requireAuth(req, res, next) {
    try {
      const token = req.cookies?.[env.COOKIE_NAME];
      if (!token) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHENTICATED'));
      }

      let payload;
      try {
        payload = verifySessionToken(token, env);
      } catch (err) {
        if (err.name === 'TokenExpiredError') {
          return next(new AppError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED'));
        }
        return next(new AppError(401, 'Invalid session token', 'INVALID_TOKEN'));
      }

      if (!payload?.sub) {
        return next(new AppError(401, 'Invalid session token', 'INVALID_TOKEN'));
      }

      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          timezone: true,
          vision: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        return next(new AppError(401, 'Account not found. Please sign in again.', 'UNAUTHENTICATED'));
      }

      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
