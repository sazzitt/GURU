import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createRequireAuth } from './middleware/auth.js';
import { createApiRateLimiter, createAuthRateLimiter } from './middleware/rateLimit.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/appError.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createProfileRouter } from './routes/profile.routes.js';
import { createSettingsRouter } from './routes/settings.routes.js';
import { createHabitsRouter } from './routes/habits.routes.js';
import { createCheckInsRouter } from './routes/checkIns.routes.js';
import { createCheckinSimpleRouter } from './routes/checkinSimple.routes.js';
import { createHistoryRouter } from './routes/history.routes.js';
import { createGamificationRouter } from './routes/gamification.routes.js';
import { createPhysicalRouter } from './routes/physical.routes.js';
import { createPhysicalSimpleRouter } from './routes/physicalSimple.routes.js';
import { createMentalRouter } from './routes/mental.routes.js';
import { createMentalSimpleRouter } from './routes/mentalSimple.routes.js';
import { createCollegeRouter } from './routes/college.routes.js';
import { createCollegeSimpleRouter } from './routes/collegeSimple.routes.js';
import { createAiMlRouter } from './routes/aiml.routes.js';
import { createCalendarRouter } from './routes/calendar.routes.js';
import { createRemindersRouter } from './routes/reminders.routes.js';
import { createAnalyticsRouter } from './routes/analytics.routes.js';
import { createHackathonsRouter } from './routes/hackathons.routes.js';
import { createDashboardRouter } from './routes/dashboard.routes.js';

export function createApp({ prisma, env, photoStorageRoot }) {
  const app = express();

  app.set('trust proxy', env.isProduction ? 1 : 0);

  // Security headers
  app.use(helmet());

  // Strict CORS with credentials for HTTP-only cookies
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new AppError(403, 'Origin not allowed by CORS', 'CORS_DENIED'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  const apiLimiter = createApiRateLimiter();
  const authLimiter = createAuthRateLimiter(env);
  const requireAuth = createRequireAuth({ prisma, env });

  const v1 = express.Router();
  v1.use(apiLimiter);
  v1.use('/health', createHealthRouter({ prisma }));
  v1.use('/auth', createAuthRouter({ prisma, env, requireAuth, authLimiter }));
  v1.use('/profile', createProfileRouter({ prisma, requireAuth }));
  v1.use('/settings', createSettingsRouter({ prisma, requireAuth }));
  v1.use('/habits', createHabitsRouter({ prisma, requireAuth }));
  v1.use('/check-ins', createCheckInsRouter({ prisma, requireAuth }));
  const checkinSimpleRouter = createCheckinSimpleRouter({ prisma, requireAuth });
  v1.use('/checkin', checkinSimpleRouter);
  v1.use('/history', createHistoryRouter({ prisma, requireAuth }));
  v1.use('/gamification', createGamificationRouter({ prisma, requireAuth }));
  const physicalSimpleRouter = createPhysicalSimpleRouter({ prisma, requireAuth });
  v1.use('/physical', physicalSimpleRouter);
  v1.use('/physical', createPhysicalRouter({ prisma, requireAuth, storageRoot: photoStorageRoot }));
  const mentalSimpleRouter = createMentalSimpleRouter({ prisma, requireAuth });
  v1.use('/mental', mentalSimpleRouter);
  v1.use('/mental', createMentalRouter({ prisma, requireAuth }));
  const collegeSimpleRouter = createCollegeSimpleRouter({ prisma, requireAuth });
  v1.use('/college', collegeSimpleRouter);
  v1.use('/college', createCollegeRouter({ prisma, requireAuth }));
  v1.use('/aiml', createAiMlRouter({ prisma, requireAuth }));
  v1.use('/calendar', createCalendarRouter({ prisma, requireAuth }));
  v1.use('/reminders', createRemindersRouter({ prisma, requireAuth }));
  v1.use('/analytics', createAnalyticsRouter({ prisma, requireAuth }));
  v1.use('/hackathons', createHackathonsRouter({ prisma, requireAuth }));
  const dashboardRouter = createDashboardRouter({ prisma, requireAuth });
  v1.use('/dashboard', dashboardRouter);

  app.use('/api/v1', v1);
  app.use('/api/physical', apiLimiter, physicalSimpleRouter);
  app.use('/api/mental', apiLimiter, mentalSimpleRouter);
  app.use('/api/college', apiLimiter, collegeSimpleRouter);
  app.use('/api/dashboard', apiLimiter, dashboardRouter);
  app.use('/api/checkin', apiLimiter, checkinSimpleRouter);

  app.use(notFoundHandler);
  app.use(createErrorHandler(env));

  return app;
}
