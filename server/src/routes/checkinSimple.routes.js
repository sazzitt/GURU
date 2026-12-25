import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { getTodayKolkata } from '../utils/gamificationLogic.js';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

const WEEKDAYS_JS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const checkinSetupSchema = z.object({
  sleep_goal_hours: z.coerce
    .number({ invalid_type_error: 'Sleep goal must be a number.' })
    .finite('Sleep goal must be a number.')
    .positive('Sleep goal must be a positive number.')
    .max(12, 'Sleep goal must be 12 hours or less.'),
});

const checkinTodaySchema = z.object({
  planned_done: z.boolean(),
  sleep_done: z.boolean(),
  water_done: z.boolean().optional().default(false),
});

function getWeekdayName(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  return WEEKDAYS_JS[dt.getUTCDay()];
}

async function buildState(prisma, userId) {
  const todayIso = getTodayKolkata();

  const [profile, physicalProfile, simpleToday, legacyCheckIn] = await Promise.all([
    prisma.checkinProfile.findUnique({ where: { userId } }),
    prisma.physicalProfile.findUnique({
      where: { userId },
      select: { waterTargetL: true, setupComplete: true },
    }),
    prisma.simpleDailyCheckin.findUnique({
      where: { userId_checkinDate: { userId, checkinDate: todayIso } },
    }),
    prisma.dailyCheckIn.findUnique({
      where: { userId_date: { userId, date: todayIso } },
    }),
  ]);

  const hasWaterTarget = Boolean(physicalProfile);
  const isClosed = legacyCheckIn?.status === 'CLOSED';

  return {
    setup_complete: Boolean(profile?.setupComplete),
    sleep_goal_hours: profile?.sleepGoalHours ?? 7,
    has_water_target: hasWaterTarget,
    water_target_l: hasWaterTarget ? physicalProfile.waterTargetL : null,
    today: {
      date: todayIso,
      day_name: getWeekdayName(todayIso),
    },
    today_ticks: {
      planned_done: Boolean(simpleToday?.plannedDone),
      sleep_done: Boolean(simpleToday?.sleepDone),
      water_done: Boolean(simpleToday?.waterDone),
      saved: Boolean(simpleToday),
    },
    is_rest_day: Boolean(legacyCheckIn?.isRestDay),
    is_closed: isClosed,
    check_in: legacyCheckIn || null,
  };
}

export function createCheckinSimpleRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/state', async (req, res, next) => {
    try {
      const state = await buildState(prisma, req.user.id);
      res.json(state);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/setup',
    validate({ body: checkinSetupSchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const { sleep_goal_hours } = req.body;

        await prisma.checkinProfile.upsert({
          where: { userId },
          update: {
            sleepGoalHours: sleep_goal_hours,
            setupComplete: true,
          },
          create: {
            userId,
            sleepGoalHours: sleep_goal_hours,
            setupComplete: true,
          },
        });

        const state = await buildState(prisma, userId);
        res.json(state);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/today',
    validate({ body: checkinTodaySchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const todayIso = getTodayKolkata();
        const { planned_done, sleep_done, water_done } = req.body;

        await prisma.simpleDailyCheckin.upsert({
          where: { userId_checkinDate: { userId, checkinDate: todayIso } },
          update: {
            plannedDone: planned_done,
            sleepDone: sleep_done,
            waterDone: water_done,
          },
          create: {
            userId,
            checkinDate: todayIso,
            plannedDone: planned_done,
            sleepDone: sleep_done,
            waterDone: water_done,
          },
        });

        const state = await buildState(prisma, userId);
        res.json(state);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
