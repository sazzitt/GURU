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

const positiveWholeMin = (label, max) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a positive whole number.` })
    .finite(`${label} must be a positive whole number.`)
    .int(`${label} must be a positive whole number.`)
    .positive(`${label} must be a positive whole number.`)
    .max(max, `${label} must be ${max} minutes or less.`);

const mentalSetupSchema = z.object({
  screen_limit_min: positiveWholeMin('Daily screen-time limit', 1440),
  reading_target_min: positiveWholeMin('Reading target', 600),
  meditation_target_min: positiveWholeMin('Meditation target', 300),
  speaking_target_min: positiveWholeMin('English speaking target', 300),
});

const mentalTodaySchema = z.object({
  mood_done: z.boolean(),
  meditation_done: z.boolean(),
  reading_done: z.boolean(),
  speaking_done: z.boolean(),
  screen_free_done: z.boolean(),
  screen_limit_kept: z.boolean(),
  reflection_done: z.boolean().optional().default(false),
});

function shiftIsoDate(isoDate, deltaDays) {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function getWeekdayInfo(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  const jsDay = dt.getUTCDay(); // 0 = Sunday
  return {
    day_of_week: jsDay,
    day_name: WEEKDAYS_JS[jsDay],
    is_sunday: jsDay === 0,
  };
}

function formatGoals(profile) {
  if (!profile) {
    return {
      screen_limit_min: 150,
      reading_target_min: 20,
      meditation_target_min: 10,
      speaking_target_min: 15,
    };
  }
  return {
    screen_limit_min: profile.screenLimitMin,
    reading_target_min: profile.readingTargetMin,
    meditation_target_min: profile.meditationTargetMin,
    speaking_target_min: profile.speakingTargetMin,
  };
}

async function computeStreak(prisma, userId, todayIso) {
  const rows = await prisma.dailyMentalCheck.findMany({
    where: {
      userId,
      OR: [
        { moodDone: true },
        { meditationDone: true },
        { readingDone: true },
        { speakingDone: true },
        { screenFreeDone: true },
        { screenLimitKept: true },
        { reflectionDone: true },
      ],
    },
    select: { checkDate: true },
    orderBy: { checkDate: 'desc' },
    take: 400,
  });

  const activeSet = new Set(rows.map((r) => r.checkDate));
  let cursor = activeSet.has(todayIso) ? todayIso : shiftIsoDate(todayIso, -1);
  let streak = 0;

  while (activeSet.has(cursor)) {
    streak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  return streak;
}

async function buildState(prisma, userId) {
  const todayIso = getTodayKolkata();
  const weekday = getWeekdayInfo(todayIso);

  const [profile, todayCheck, streak] = await Promise.all([
    prisma.mentalProfile.findUnique({ where: { userId } }),
    prisma.dailyMentalCheck.findUnique({
      where: { userId_checkDate: { userId, checkDate: todayIso } },
    }),
    computeStreak(prisma, userId, todayIso),
  ]);

  return {
    setup_complete: Boolean(profile?.setupComplete),
    goals: formatGoals(profile),
    today: {
      date: todayIso,
      ...weekday,
    },
    today_checks: {
      mood_done: Boolean(todayCheck?.moodDone),
      meditation_done: Boolean(todayCheck?.meditationDone),
      reading_done: Boolean(todayCheck?.readingDone),
      speaking_done: Boolean(todayCheck?.speakingDone),
      screen_free_done: Boolean(todayCheck?.screenFreeDone),
      screen_limit_kept: Boolean(todayCheck?.screenLimitKept),
      reflection_done: Boolean(todayCheck?.reflectionDone),
      saved: Boolean(todayCheck),
    },
    streak,
  };
}

export function createMentalSimpleRouter({ prisma, requireAuth }) {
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
    validate({ body: mentalSetupSchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const {
          screen_limit_min,
          reading_target_min,
          meditation_target_min,
          speaking_target_min,
        } = req.body;

        await prisma.mentalProfile.upsert({
          where: { userId },
          update: {
            screenLimitMin: screen_limit_min,
            readingTargetMin: reading_target_min,
            meditationTargetMin: meditation_target_min,
            speakingTargetMin: speaking_target_min,
            setupComplete: true,
          },
          create: {
            userId,
            screenLimitMin: screen_limit_min,
            readingTargetMin: reading_target_min,
            meditationTargetMin: meditation_target_min,
            speakingTargetMin: speaking_target_min,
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
    validate({ body: mentalTodaySchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const todayIso = getTodayKolkata();
        const { is_sunday } = getWeekdayInfo(todayIso);
        const {
          mood_done,
          meditation_done,
          reading_done,
          speaking_done,
          screen_free_done,
          screen_limit_kept,
          reflection_done,
        } = req.body;

        await prisma.dailyMentalCheck.upsert({
          where: { userId_checkDate: { userId, checkDate: todayIso } },
          update: {
            moodDone: mood_done,
            meditationDone: meditation_done,
            readingDone: reading_done,
            speakingDone: speaking_done,
            screenFreeDone: screen_free_done,
            screenLimitKept: screen_limit_kept,
            ...(is_sunday ? { reflectionDone: reflection_done } : {}),
          },
          create: {
            userId,
            checkDate: todayIso,
            moodDone: mood_done,
            meditationDone: meditation_done,
            readingDone: reading_done,
            speakingDone: speaking_done,
            screenFreeDone: screen_free_done,
            screenLimitKept: screen_limit_kept,
            reflectionDone: is_sunday ? reflection_done : false,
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
