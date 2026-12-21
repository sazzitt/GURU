import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { getTodayKolkata, STREAK_TIMEZONE } from '../utils/gamificationLogic.js';
import { idParamSchema } from '../validation/schemas.js';
import {
  createReminderSchema,
  reminderQuerySchema,
  updateReminderSchema,
} from '../validation/phase7Schemas.js';

function getCurrentTimeKolkata(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: STREAK_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return `${map.hour}:${map.minute}`;
  } catch {
    return '00:00';
  }
}

export function createRemindersRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/', validate({ query: reminderQuerySchema }), async (req, res, next) => {
    try {
      const statusFilter = req.validatedQuery?.status;
      const reminders = await prisma.reminder.findMany({
        where: {
          userId: req.user.id,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        orderBy: [{ status: 'asc' }, { remindDate: 'asc' }, { remindTime: 'asc' }],
      });

      const todayIst = getTodayKolkata();
      const timeIst = getCurrentTimeKolkata();

      // Pending reminders whose IST date+time has arrived and haven't notified yet
      const dueNow = reminders.filter((r) => {
        if (r.status !== 'PENDING' || r.notifiedAt) return false;
        if (r.remindDate < todayIst) return true;
        if (r.remindDate === todayIst && r.remindTime <= timeIst) return true;
        return false;
      });

      res.json({
        timezone: STREAK_TIMEZONE,
        today: todayIst,
        currentTime: timeIst,
        reminders,
        dueNow,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', validate({ body: createReminderSchema }), async (req, res, next) => {
    try {
      const reminder = await prisma.reminder.create({
        data: { userId: req.user.id, ...req.body, status: 'PENDING' },
      });
      res.status(201).json({ reminder });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/:id',
    validate({ params: idParamSchema, body: updateReminderSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.reminder.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Reminder not found', 'NOT_FOUND');

        const data = { ...req.body };
        if (data.status === 'COMPLETED' && !existing.completedAt) {
          data.completedAt = new Date();
        } else if (data.status === 'PENDING') {
          data.completedAt = null;
        }
        // Reset notification latch if rescheduled
        if (
          (data.remindDate && data.remindDate !== existing.remindDate) ||
          (data.remindTime && data.remindTime !== existing.remindTime)
        ) {
          data.notifiedAt = null;
        }

        const reminder = await prisma.reminder.update({
          where: { id: existing.id },
          data,
        });
        res.json({ reminder });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/:id/notified',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.reminder.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Reminder not found', 'NOT_FOUND');
        const reminder = await prisma.reminder.update({
          where: { id: existing.id },
          data: { notifiedAt: existing.notifiedAt || new Date() },
        });
        res.json({ reminder });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.reminder.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Reminder not found', 'NOT_FOUND');
      await prisma.reminder.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
