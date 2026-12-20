import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { recordAudit } from '../utils/audit.js';
import {
  awardHabitCompletionXp,
  evaluateAndUnlock,
} from '../services/gamification.service.js';
import {
  computeDailySummary,
  formatDateInTimezone,
  isHabitScheduledOnDate,
} from '../utils/habitLogic.js';
import {
  createHabitSchema,
  habitLogBodySchema,
  habitQuerySchema,
  idParamSchema,
  updateHabitSchema,
} from '../validation/schemas.js';

function normalizeScheduleInput(scheduleInput, defaultStartDate) {
  const type = scheduleInput?.type || 'DAILY';
  let daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
  if (type === 'WEEKLY' || (type === 'CUSTOM' && !scheduleInput?.intervalDays)) {
    daysOfWeek = [...new Set(scheduleInput?.daysOfWeek || [])].sort((a, b) => a - b);
  }
  return {
    type,
    daysOfWeek,
    intervalDays: type === 'CUSTOM' ? (scheduleInput?.intervalDays ?? null) : null,
    startDate: scheduleInput?.startDate || defaultStartDate,
    endDate: scheduleInput?.endDate ?? null,
  };
}

export function createHabitsRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // List habits with optional date-based schedule filtering and accurate daily summary
  router.get('/', validate({ query: habitQuerySchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const queryDate = req.validatedQuery?.date || today;
      const includeArchived = req.validatedQuery?.includeArchived === 'true';
      const category = req.validatedQuery?.category;

      const where = {
        userId: req.user.id,
        ...(category ? { category } : {}),
        ...(includeArchived ? {} : { isArchived: false }),
      };

      const [allUserHabits, filteredHabits, logs, checkIn] = await Promise.all([
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.habit.findMany({
          where,
          include: { schedule: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, date: queryDate },
        }),
        prisma.dailyCheckIn.findUnique({
          where: { userId_date: { userId: req.user.id, date: queryDate } },
        }),
      ]);

      const logsByHabitId = new Map(logs.map((l) => [l.habitId, l]));

      // Accurate daily completion always uses ALL habits (including archived prior to date)
      const summary = computeDailySummary({
        habits: allUserHabits,
        logsByHabitId,
        checkIn,
        isoDate: queryDate,
      });

      const isRestDay = Boolean(checkIn?.isRestDay);
      const habits = filteredHabits.map((habit) => {
        const log = logsByHabitId.get(habit.id) || null;
        const scheduled = isHabitScheduledOnDate(habit, queryDate);
        const completed = Boolean(log?.completed);
        const excused =
          scheduled &&
          isRestDay &&
          !completed &&
          (habit.category === 'Fitness' || Boolean(habit.isRestExempt));

        return {
          ...habit,
          scheduled,
          completed,
          completedAt: log?.completedAt ?? null,
          note: log?.note ?? null,
          editCount: log?.editCount ?? 0,
          excused,
          date: queryDate,
        };
      });

      res.json({
        date: queryDate,
        today,
        summary: {
          date: summary.date,
          isRestDay: summary.isRestDay,
          isClosed: summary.isClosed,
          scheduledCount: summary.scheduledCount,
          countedTotal: summary.countedTotal,
          completedCount: summary.completedCount,
          excusedCount: summary.excusedCount,
          missedCount: summary.missedCount,
          completionPct: summary.completionPct,
        },
        habits,
      });
    } catch (err) {
      next(err);
    }
  });

  // Create habit with schedule + audit entry
  router.post('/', validate({ body: createHabitSchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const scheduleData = normalizeScheduleInput(req.body.schedule, today);

      const habit = await prisma.$transaction(async (tx) => {
        const created = await tx.habit.create({
          data: {
            userId: req.user.id,
            label: req.body.label,
            description: req.body.description ?? null,
            category: req.body.category,
            timeLabel: req.body.timeLabel || 'Anytime',
            sortOrder: req.body.sortOrder ?? 0,
            isRestExempt:
              req.body.isRestExempt ?? req.body.category === 'Fitness',
            schedule: {
              create: scheduleData,
            },
          },
          include: { schedule: true },
        });

        await recordAudit(tx, {
          userId: req.user.id,
          entityType: 'HABIT',
          entityId: created.id,
          date: today,
          action: 'HABIT_CREATED',
          summary: `Created habit "${created.label}" (${created.category}, ${scheduleData.type})`,
          after: {
            label: created.label,
            category: created.category,
            schedule: scheduleData,
          },
        });

        return created;
      });

      res.status(201).json({ habit });
    } catch (err) {
      next(err);
    }
  });

  // Update habit & schedule + audit entry
  router.patch(
    '/:id',
    validate({ params: idParamSchema, body: updateHabitSchema }),
    async (req, res, next) => {
      try {
        const today = formatDateInTimezone(new Date(), req.user.timezone);
        const existing = await prisma.habit.findFirst({
          where: { id: req.params.id, userId: req.user.id },
          include: { schedule: true },
        });
        if (!existing) {
          throw new AppError(404, 'Habit not found', 'NOT_FOUND');
        }

        const { schedule, ...habitFields } = req.body;

        const updated = await prisma.$transaction(async (tx) => {
          let scheduleUpdate = undefined;
          if (schedule) {
            const normalized = normalizeScheduleInput(
              schedule,
              existing.schedule?.startDate || today
            );
            scheduleUpdate = {
              upsert: {
                create: normalized,
                update: normalized,
              },
            };
          }

          const nextHabit = await tx.habit.update({
            where: { id: existing.id },
            data: {
              ...habitFields,
              ...(scheduleUpdate ? { schedule: scheduleUpdate } : {}),
            },
            include: { schedule: true },
          });

          await recordAudit(tx, {
            userId: req.user.id,
            entityType: 'HABIT',
            entityId: nextHabit.id,
            date: today,
            action: 'HABIT_UPDATED',
            summary: `Updated habit "${nextHabit.label}"`,
            before: {
              label: existing.label,
              category: existing.category,
              schedule: existing.schedule,
            },
            after: {
              label: nextHabit.label,
              category: nextHabit.category,
              schedule: nextHabit.schedule,
            },
          });

          return nextHabit;
        });

        res.json({ habit: updated });
      } catch (err) {
        next(err);
      }
    }
  );

  // Archive habit (preserves historical logs before archivedDate!)
  router.post('/:id/archive', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const existing = await prisma.habit.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) {
        throw new AppError(404, 'Habit not found', 'NOT_FOUND');
      }

      const habit = await prisma.$transaction(async (tx) => {
        const updated = await tx.habit.update({
          where: { id: existing.id },
          data: {
            isArchived: true,
            archivedAt: existing.archivedAt || new Date(),
            archivedDate: existing.archivedDate || today,
          },
          include: { schedule: true },
        });

        await recordAudit(tx, {
          userId: req.user.id,
          entityType: 'HABIT',
          entityId: updated.id,
          date: today,
          action: 'HABIT_ARCHIVED',
          summary: `Archived habit "${updated.label}" (history preserved through ${updated.archivedDate})`,
          before: { isArchived: existing.isArchived },
          after: { isArchived: true, archivedDate: updated.archivedDate },
        });

        return updated;
      });

      res.json({ habit });
    } catch (err) {
      next(err);
    }
  });

  // Restore archived habit
  router.post('/:id/restore', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const existing = await prisma.habit.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) {
        throw new AppError(404, 'Habit not found', 'NOT_FOUND');
      }

      const habit = await prisma.$transaction(async (tx) => {
        const updated = await tx.habit.update({
          where: { id: existing.id },
          data: {
            isArchived: false,
            archivedAt: null,
            archivedDate: null,
          },
          include: { schedule: true },
        });

        await recordAudit(tx, {
          userId: req.user.id,
          entityType: 'HABIT',
          entityId: updated.id,
          date: today,
          action: 'HABIT_RESTORED',
          summary: `Restored habit "${updated.label}"`,
          before: { isArchived: true, archivedDate: existing.archivedDate },
          after: { isArchived: false },
        });

        return updated;
      });

      res.json({ habit });
    } catch (err) {
      next(err);
    }
  });

  // Idempotent habit completion toggle (never creates duplicate daily rows!)
  router.put(
    '/:id/log',
    validate({ params: idParamSchema, body: habitLogBodySchema }),
    async (req, res, next) => {
      try {
        const today = formatDateInTimezone(new Date(), req.user.timezone);
        const targetDate = req.body.date;

        const [existingHabit, existingCheckIn, existingLog] = await Promise.all([
          prisma.habit.findFirst({
            where: { id: req.params.id, userId: req.user.id },
            include: { schedule: true },
          }),
          prisma.dailyCheckIn.findUnique({
            where: { userId_date: { userId: req.user.id, date: targetDate } },
          }),
          prisma.habitLog.findUnique({
            where: { habitId_date: { habitId: req.params.id, date: targetDate } },
          }),
        ]);

        if (!existingHabit) {
          throw new AppError(404, 'Habit not found', 'NOT_FOUND');
        }

        // Prevent mutating past closed days to preserve historical integrity
        if (existingCheckIn?.status === 'CLOSED' && targetDate !== today) {
          throw new AppError(
            409,
            `Day ${targetDate} is closed and locked. Only today's entries can be edited.`,
            'DAY_CLOSED'
          );
        }

        const nextNote = req.body.note === undefined ? existingLog?.note ?? null : req.body.note;

        // True idempotency: repeated click with identical state returns existing record unchanged
        if (
          existingLog &&
          existingLog.completed === req.body.completed &&
          (existingLog.note ?? null) === nextNote
        ) {
          return res.json({ log: existingLog, idempotentNoop: true });
        }

        const isEditingAfterClose = existingCheckIn?.status === 'CLOSED' && targetDate === today;

        const log = await prisma.$transaction(async (tx) => {
          const saved = await tx.habitLog.upsert({
            where: {
              habitId_date: {
                habitId: existingHabit.id,
                date: targetDate,
              },
            },
            update: {
              completed: req.body.completed,
              completedAt: req.body.completed ? new Date() : null,
              note: nextNote,
              editCount: (existingLog?.editCount ?? 0) + 1,
            },
            create: {
              userId: req.user.id,
              habitId: existingHabit.id,
              date: targetDate,
              completed: req.body.completed,
              completedAt: req.body.completed ? new Date() : null,
              note: nextNote,
              editCount: 1,
            },
          });

          await recordAudit(tx, {
            userId: req.user.id,
            entityType: 'HABIT_LOG',
            entityId: existingHabit.id,
            date: targetDate,
            action: isEditingAfterClose ? 'HABIT_LOG_EDITED_AFTER_CLOSE' : 'HABIT_LOG_TOGGLED',
            summary: `${req.body.completed ? 'Completed' : 'Unchecked'} "${existingHabit.label}" on ${targetDate}${
              isEditingAfterClose ? ' (after close-day)' : ''
            }`,
            before: existingLog
              ? { completed: existingLog.completed, note: existingLog.note }
              : null,
            after: { completed: saved.completed, note: saved.note, editCount: saved.editCount },
          });

          return saved;
        });

        let xpAwarded = 0;
        let transactions = [];
        let newlyUnlockedAchievements = [];

        if (req.body.completed) {
          const habitXpTx = await awardHabitCompletionXp(prisma, {
            userId: req.user.id,
            habit: existingHabit,
            date: targetDate,
          });
          if (habitXpTx) transactions.push(habitXpTx);

          const evaluated = await evaluateAndUnlock(prisma, { userId: req.user.id });
          if (evaluated.awardedTransactions.length) {
            transactions.push(...evaluated.awardedTransactions);
          }
          newlyUnlockedAchievements = evaluated.newlyUnlocked;
          xpAwarded = transactions.reduce((sum, t) => sum + t.amount, 0);
        }

        res.json({
          log,
          idempotentNoop: false,
          gamification: {
            xpAwarded,
            transactions,
            newlyUnlockedAchievements,
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Permanently delete habit + audit entry
  router.delete('/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const today = formatDateInTimezone(new Date(), req.user.timezone);
      const existing = await prisma.habit.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) {
        throw new AppError(404, 'Habit not found', 'NOT_FOUND');
      }

      await prisma.$transaction(async (tx) => {
        await tx.habit.delete({ where: { id: existing.id } });
        await recordAudit(tx, {
          userId: req.user.id,
          entityType: 'HABIT',
          entityId: existing.id,
          date: today,
          action: 'HABIT_DELETED',
          summary: `Deleted habit "${existing.label}"`,
          before: { label: existing.label, category: existing.category },
        });
      });

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
