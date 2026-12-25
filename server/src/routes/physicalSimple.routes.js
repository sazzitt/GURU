import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { getTodayKolkata } from '../utils/gamificationLogic.js';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const setupDaySchema = z
  .object({
    day_of_week: z.coerce.number().int().min(0).max(6), // 0 = Monday .. 6 = Sunday
    title: z.string().trim().max(120).optional().default(''),
    is_rest: z.boolean().default(false),
  })
  .refine((d) => d.is_rest || d.title.trim().length > 0, {
    message: 'Each day must have a workout title or Rest ticked.',
  });

const physicalSetupSchema = z.object({
  height_cm: z.coerce
    .number({ invalid_type_error: 'Height must be a number.' })
    .finite()
    .positive('Height must be a positive number.')
    .max(300, 'Height must be 300 cm or less.'),
  weight_kg: z.coerce
    .number({ invalid_type_error: 'Weight must be a number.' })
    .finite()
    .positive('Weight must be a positive number.')
    .max(500, 'Weight must be 500 kg or less.'),
  protein_target_g: z.coerce
    .number({ invalid_type_error: 'Daily protein target must be a number.' })
    .finite()
    .positive('Daily protein target must be a positive number.')
    .max(1000, 'Daily protein target must be 1000 g or less.')
    .transform((v) => Math.round(v)),
  water_target_l: z.coerce
    .number({ invalid_type_error: 'Daily water target must be a number.' })
    .finite()
    .positive('Daily water target must be a positive number.')
    .max(20, 'Daily water target must be 20 L or less.'),
  weekly_plan: z
    .array(setupDaySchema)
    .length(7, 'Please provide all 7 days (Monday to Sunday).'),
});

const physicalTodaySchema = z.object({
  workout_done: z.boolean(),
  protein_done: z.boolean(),
  water_done: z.boolean(),
});

// Convert Monday=0..Sunday=6 <-> WorkoutPlan's Sunday=0..Saturday=6
function monDayToDbDay(monDay) {
  return (monDay + 1) % 7;
}

function getIsoWeekdayMonZero(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7; // 0=Mon..6=Sun
}

function shiftIsoDate(isoDate, deltaDays) {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function formatProfile(profile) {
  if (!profile) return null;
  return {
    height_cm: profile.heightCm,
    weight_kg: profile.weightKg,
    protein_target_g: profile.proteinTargetG,
    water_target_l: profile.waterTargetL,
    setup_complete: profile.setupComplete,
    updated_at: profile.updatedAt,
  };
}

function formatWeeklyPlan(dbPlans) {
  const byMonDay = new Map();
  for (const row of dbPlans) {
    const monDay = (row.dayOfWeek + 6) % 7;
    byMonDay.set(monDay, {
      day_of_week: monDay,
      day_name: WEEKDAY_NAMES[monDay],
      title: row.title || '',
      is_rest: Boolean(row.isRestDay),
    });
  }
  return WEEKDAY_NAMES.map(
    (name, idx) =>
      byMonDay.get(idx) || {
        day_of_week: idx,
        day_name: name,
        title: '',
        is_rest: false,
      }
  );
}

async function computeStreak(prisma, userId, todayIso) {
  const rows = await prisma.physicalDailyCheck.findMany({
    where: {
      userId,
      OR: [{ workoutDone: true }, { proteinDone: true }, { waterDone: true }],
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
  const todayDayIndex = getIsoWeekdayMonZero(todayIso);

  const [profile, dbPlans, todayCheck, streak] = await Promise.all([
    prisma.physicalProfile.findUnique({ where: { userId } }),
    prisma.workoutPlan.findMany({ where: { userId } }),
    prisma.physicalDailyCheck.findUnique({
      where: { userId_checkDate: { userId, checkDate: todayIso } },
    }),
    computeStreak(prisma, userId, todayIso),
  ]);

  const weeklyPlan = formatWeeklyPlan(dbPlans);

  return {
    setup_complete: Boolean(profile?.setupComplete),
    profile: formatProfile(profile),
    weekly_plan: weeklyPlan,
    today: {
      date: todayIso,
      day_of_week: todayDayIndex,
      day_name: WEEKDAY_NAMES[todayDayIndex],
    },
    today_checks: {
      workout_done: Boolean(todayCheck?.workoutDone),
      protein_done: Boolean(todayCheck?.proteinDone),
      water_done: Boolean(todayCheck?.waterDone),
      saved: Boolean(todayCheck),
    },
    streak,
  };
}

export function createPhysicalSimpleRouter({ prisma, requireAuth }) {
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
    validate({ body: physicalSetupSchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const { height_cm, weight_kg, protein_target_g, water_target_l, weekly_plan } = req.body;

        await prisma.$transaction(async (tx) => {
          await tx.physicalProfile.upsert({
            where: { userId },
            update: {
              heightCm: height_cm,
              weightKg: weight_kg,
              proteinTargetG: protein_target_g,
              waterTargetL: water_target_l,
              setupComplete: true,
            },
            create: {
              userId,
              heightCm: height_cm,
              weightKg: weight_kg,
              proteinTargetG: protein_target_g,
              waterTargetL: water_target_l,
              setupComplete: true,
            },
          });

          for (const day of weekly_plan) {
            const dbDay = monDayToDbDay(day.day_of_week);
            const cleanTitle = day.is_rest ? 'Rest day' : day.title.trim();

            await tx.workoutPlan.upsert({
              where: {
                userId_dayOfWeek: { userId, dayOfWeek: dbDay },
              },
              update: {
                title: cleanTitle,
                isRestDay: day.is_rest,
              },
              create: {
                userId,
                dayOfWeek: dbDay,
                title: cleanTitle,
                focus: day.is_rest ? 'Recovery' : '',
                targetDurationMins: day.is_rest ? 0 : 45,
                isRestDay: day.is_rest,
                exercises: [],
              },
            });
          }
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
    validate({ body: physicalTodaySchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const todayIso = getTodayKolkata();
        const { workout_done, protein_done, water_done } = req.body;

        await prisma.physicalDailyCheck.upsert({
          where: { userId_checkDate: { userId, checkDate: todayIso } },
          update: {
            workoutDone: workout_done,
            proteinDone: protein_done,
            waterDone: water_done,
          },
          create: {
            userId,
            checkDate: todayIso,
            workoutDone: workout_done,
            proteinDone: protein_done,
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
