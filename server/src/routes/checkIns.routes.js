import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { recordAudit } from '../utils/audit.js';
import {
  awardDailyCheckInXp,
  evaluateAndUnlock,
} from '../services/gamification.service.js';
import { computeDailySummary, formatDateInTimezone } from '../utils/habitLogic.js';
import { dateParamSchema, upsertCheckInSchema } from '../validation/schemas.js';

export function createCheckInsRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // Recent check-ins
  router.get('/', async (req, res, next) => {
    try {
      const checkIns = await prisma.dailyCheckIn.findMany({
        where: { userId: req.user.id },
        orderBy: { date: 'desc' },
        take: 30,
      });
      res.json({ checkIns });
    } catch (err) {
      next(err);
    }
  });

  // Single day check-in + daily completion summary + audit logs
  router.get('/:date', validate({ params: dateParamSchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const targetDate = req.params.date;

      const [checkIn, habits, logs, auditLogs] = await Promise.all([
        prisma.dailyCheckIn.findUnique({
          where: { userId_date: { userId: req.user.id, date: targetDate } },
        }),
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, date: targetDate },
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

      const isClosed = checkIn?.status === 'CLOSED';
      const isEditable = !isClosed || targetDate === today;

      res.json({
        date: targetDate,
        today,
        isEditable,
        checkIn,
        summary,
        auditLogs,
      });
    } catch (err) {
      next(err);
    }
  });

  // Upsert daily check-in with audit trail (never creates duplicate daily record!)
  router.put(
    '/:date',
    validate({ params: dateParamSchema, body: upsertCheckInSchema }),
    async (req, res, next) => {
      try {
        const today = formatDateInTimezone(new Date(), req.user.timezone);
        const targetDate = req.params.date;

        const existing = await prisma.dailyCheckIn.findUnique({
          where: { userId_date: { userId: req.user.id, date: targetDate } },
        });

        // Closed historical days are locked to protect accuracy
        if (existing?.status === 'CLOSED' && targetDate !== today) {
          throw new AppError(
            409,
            `Check-in for ${targetDate} is closed and locked. Only today's entry can be edited.`,
            'DAY_CLOSED'
          );
        }

        const isEditingAfterClose = existing?.status === 'CLOSED' && targetDate === today;

        const checkIn = await prisma.$transaction(async (tx) => {
          const saved = await tx.dailyCheckIn.upsert({
            where: {
              userId_date: {
                userId: req.user.id,
                date: targetDate,
              },
            },
            update: {
              ...req.body,
              revision: (existing?.revision ?? 0) + 1,
            },
            create: {
              userId: req.user.id,
              date: targetDate,
              ...req.body,
              status: 'OPEN',
              revision: 1,
            },
          });

          await recordAudit(tx, {
            userId: req.user.id,
            entityType: 'CHECK_IN',
            entityId: saved.id,
            date: targetDate,
            action: existing
              ? isEditingAfterClose
                ? 'CHECKIN_EDITED_AFTER_CLOSE'
                : 'CHECKIN_UPDATED'
              : 'CHECKIN_CREATED',
            summary: existing
              ? `Updated check-in for ${targetDate} (rev ${saved.revision})${
                  isEditingAfterClose ? ' after close-day' : ''
                }`
              : `Created check-in for ${targetDate}`,
            before: existing
              ? {
                  mood: existing.mood,
                  energy: existing.energy,
                  isRestDay: existing.isRestDay,
                  notes: existing.notes,
                }
              : null,
            after: {
              mood: saved.mood,
              energy: saved.energy,
              isRestDay: saved.isRestDay,
              notes: saved.notes,
              revision: saved.revision,
            },
          });

          return saved;
        });

        const checkInXpTx = await awardDailyCheckInXp(prisma, {
          userId: req.user.id,
          date: targetDate,
        });
        const evaluated = await evaluateAndUnlock(prisma, { userId: req.user.id });
        const transactions = [
          ...(checkInXpTx ? [checkInXpTx] : []),
          ...evaluated.awardedTransactions,
        ];

        res.json({
          checkIn,
          gamification: {
            xpAwarded: transactions.reduce((sum, t) => sum + t.amount, 0),
            transactions,
            newlyUnlockedAchievements: evaluated.newlyUnlocked,
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Close day (locks historical day + snapshots audit entry)
  router.post('/:date/close', validate({ params: dateParamSchema }), async (req, res, next) => {
    try {
      const targetDate = req.params.date;

      const [existing, habits, logs] = await Promise.all([
        prisma.dailyCheckIn.findUnique({
          where: { userId_date: { userId: req.user.id, date: targetDate } },
        }),
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, date: targetDate },
        }),
      ]);

      const logsByHabitId = new Map(logs.map((l) => [l.habitId, l]));

      if (existing?.status === 'CLOSED') {
        const summary = computeDailySummary({
          habits,
          logsByHabitId,
          checkIn: existing,
          isoDate: targetDate,
        });
        return res.json({ checkIn: existing, summary, alreadyClosed: true });
      }

      const now = new Date();
      const checkIn = await prisma.$transaction(async (tx) => {
        const saved = await tx.dailyCheckIn.upsert({
          where: { userId_date: { userId: req.user.id, date: targetDate } },
          update: {
            status: 'CLOSED',
            closedAt: now,
            revision: (existing?.revision ?? 0) + 1,
          },
          create: {
            userId: req.user.id,
            date: targetDate,
            mood: 'Calm',
            energy: 3,
            sleepHours: 7,
            waterLiters: 2,
            steps: 0,
            intention: '',
            priorities: [],
            gratitude: '',
            reflection: '',
            notes: '',
            isRestDay: false,
            status: 'CLOSED',
            closedAt: now,
            revision: 1,
          },
        });

        const finalSummary = computeDailySummary({
          habits,
          logsByHabitId,
          checkIn: saved,
          isoDate: targetDate,
        });

        await recordAudit(tx, {
          userId: req.user.id,
          entityType: 'CHECK_IN',
          entityId: saved.id,
          date: targetDate,
          action: 'CHECKIN_CLOSED',
          summary: `Closed day ${targetDate} (${finalSummary.completedCount}/${finalSummary.countedTotal} completed${
            finalSummary.isRestDay ? ', rest day' : ''
          })`,
          after: {
            status: 'CLOSED',
            completionPct: finalSummary.completionPct,
            isRestDay: finalSummary.isRestDay,
          },
        });

        return { saved, finalSummary };
      });

      const checkInXpTx = await awardDailyCheckInXp(prisma, {
        userId: req.user.id,
        date: targetDate,
      });
      const evaluated = await evaluateAndUnlock(prisma, { userId: req.user.id });
      const transactions = [
        ...(checkInXpTx ? [checkInXpTx] : []),
        ...evaluated.awardedTransactions,
      ];

      res.json({
        checkIn: checkIn.saved,
        summary: checkIn.finalSummary,
        alreadyClosed: false,
        gamification: {
          xpAwarded: transactions.reduce((sum, t) => sum + t.amount, 0),
          transactions,
          newlyUnlockedAchievements: evaluated.newlyUnlocked,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Reopen today only (past closed days remain locked for accurate history)
  router.post('/:date/reopen', validate({ params: dateParamSchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const targetDate = req.params.date;

      if (targetDate !== today) {
        throw new AppError(
          409,
          'Only today can be reopened. Past closed days are locked to preserve historical accuracy.',
          'PAST_DAY_LOCKED'
        );
      }

      const existing = await prisma.dailyCheckIn.findUnique({
        where: { userId_date: { userId: req.user.id, date: targetDate } },
      });

      if (!existing) {
        throw new AppError(404, 'Check-in not found for today', 'NOT_FOUND');
      }

      if (existing.status === 'OPEN') {
        return res.json({ checkIn: existing });
      }

      const checkIn = await prisma.$transaction(async (tx) => {
        const saved = await tx.dailyCheckIn.update({
          where: { id: existing.id },
          data: {
            status: 'OPEN',
            reopenedCount: (existing.reopenedCount ?? 0) + 1,
            revision: (existing.revision ?? 0) + 1,
          },
        });

        await recordAudit(tx, {
          userId: req.user.id,
          entityType: 'CHECK_IN',
          entityId: saved.id,
          date: targetDate,
          action: 'CHECKIN_REOPENED',
          summary: `Reopened today (${targetDate}) for edits (reopen #${saved.reopenedCount})`,
          before: { status: 'CLOSED' },
          after: { status: 'OPEN', reopenedCount: saved.reopenedCount },
        });

        return saved;
      });

      res.json({ checkIn });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
