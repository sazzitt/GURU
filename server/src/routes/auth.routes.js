import { Router } from 'express';
import bcrypt from 'bcrypt';
import { AppError } from '../utils/appError.js';
import { normalizeEmail, sanitizeUser } from '../utils/sanitize.js';
import { clearAuthCookie, setAuthCookie, signSessionToken } from '../utils/jwt.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validation/schemas.js';

export function createAuthRouter({ prisma, env, requireAuth, authLimiter }) {
  const router = Router();

  // Public status so frontend knows whether single-user registration is open
  // without exposing any existing user information.
  router.get('/status', async (req, res, next) => {
    try {
      const userCount = await prisma.user.count();
      res.json({
        hasUser: userCount > 0,
        registrationOpen: userCount === 0,
      });
    } catch (err) {
      next(err);
    }
  });

  // Single-user registration
  router.post(
    '/register',
    authLimiter,
    validate({ body: registerSchema }),
    async (req, res, next) => {
      try {
        const email = normalizeEmail(req.body.email);
        const { password, fullName, role, timezone } = req.body;

        const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);

        const user = await prisma.$transaction(async (tx) => {
          const existingCount = await tx.user.count();
          if (existingCount > 0) {
            throw new AppError(
              409,
              'Registration is closed. This workspace already has its single registered owner.',
              'REGISTRATION_CLOSED'
            );
          }

          return tx.user.create({
            data: {
              email,
              passwordHash,
              fullName,
              role: role || 'Personal Transformation Member',
              timezone: timezone || 'UTC',
              settings: {
                create: {},
              },
            },
            include: { settings: true },
          });
        });

        const token = signSessionToken(user, env);
        setAuthCookie(res, token, env);

        res.status(201).json({
          user: sanitizeUser(user),
          message: 'Account created and signed in.',
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Login with bcrypt verification + HTTP-only JWT cookie
  router.post(
    '/login',
    authLimiter,
    validate({ body: loginSchema }),
    async (req, res, next) => {
      try {
        const email = normalizeEmail(req.body.email);
        const { password } = req.body;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        // Always perform generic error to avoid user enumeration
        if (!user) {
          throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
          throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
        }

        const token = signSessionToken(user, env);
        setAuthCookie(res, token, env);

        res.json({
          user: sanitizeUser(user),
          message: 'Signed in successfully.',
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Logout clears the HTTP-only session cookie
  router.post('/logout', (req, res) => {
    clearAuthCookie(res, env);
    res.json({ message: 'Signed out successfully.' });
  });

  // Protected current-user endpoint
  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const settings = await prisma.userSettings.findUnique({
        where: { userId: req.user.id },
      });
      res.json({
        user: req.user,
        settings,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
