import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  computeDailySummary,
  formatDateInTimezone,
  getMonthDates,
} from '../utils/habitLogic.js';
import { dateParamSchema, monthQuerySchema } from '../validation/schemas.js';

export function createHistoryRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // Calendar month summary (scheduled count, completed, excused rest days, completion %, closed status)
  router.get('/calendar', validate({ query: monthQuerySchema }), async (req, res, next) => {
    try {
      const month = req.validatedQuery.month;
      const dates = getMonthDates(month);
      const firstDate = dates[0];
      const lastDate = dates[dates.length - 1];
      const today = formatDateInTimezone(new Date(), req.user.timezone);

      const [habits, logs, checkIns] = await Promise.all([
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.habitLog.findMany({
          where: {
            userId: req.user.id,
            date: { gte: firstDate, lte: lastDate },
          },
        }),
        prisma.dailyCheckIn.findMany({
          where: {
            userId: req.user.id,
            date: { gte: firstDate, lte: lastDate },
          },
        }),
      ]);

      const logsByDate = new Map();
      for (const log of logs) {
        if (!logsByDate.has(log.date)) logsByDate.set(log.date, new Map());
        logsByDate.get(log.date).set(log.habitId, log);
      }

      const checkInByDate = new Map(checkIns.map((c) => [c.date, c]));

      const days = dates.map((isoDate) => {
        const checkIn = checkInByDate.get(isoDate) || null;
        const summary = computeDailySummary({
          habits,
          logsByHabitId: logsByDate.get(isoDate) || new Map(),
          checkIn,
          isoDate,
        });

        return {
          date: isoDate,
          scheduledCount: summary.scheduledCount,
          countedTotal: summary.countedTotal,
          completedCount: summary.completedCount,
          excusedCount: summary.excusedCount,
          missedCount: summary.missedCount,
          completionPct: summary.completionPct,
          isRestDay: summary.isRestDay,
          isClosed: summary.isClosed,
          hasNotes: Boolean(checkIn?.notes?.trim() || checkIn?.reflection?.trim()),
          mood: checkIn?.mood ?? null,
        };
      });

      res.json({
        month,
        today,
        days,
      });
    } catch (err) {
      next(err);
    }
  });

  // Detailed history for a single date (scheduled habits + completion + check-in + audit logs)
  router.get('/day/:date', validate({ params: dateParamSchema }), async (req, res, next) => {
    try {
      const targetDate = req.params.date;
      const today = formatDateInTimezone(new Date(), req.user.timezone);

      const [habits, logs, checkIn, auditLogs] = await Promise.all([
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, date: targetDate },
        }),
        prisma.dailyCheckIn.findUnique({
          where: { userId_date: { userId: req.user.id, date: targetDate } },
        }),
        prisma.auditLog.findMany({
          where: { userId: req.user.id, date: targetDate },
          orderBy: { createdAt: 'desc' },
          take: 40,
        }),
      ]);

      const logsByHabitId = new Map(logs.map((l) => [l.habitId, l]));
      const summary = computeDailySummary({
        habits,
        logsByHabitId,
        checkIn,
        isoDate: targetDate,
      });

      res.json({
        date: targetDate,
        today,
        summary,
        checkIn,
        auditLogs,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
