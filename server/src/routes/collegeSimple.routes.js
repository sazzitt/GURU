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

const SUBJECT_ACCENTS = ['sage', 'lavender', 'skysoft'];

const subjectRowSchema = z.object({
  id: z.string().trim().optional(),
  code: z.string().trim().max(32).default(''),
  title: z.string().trim().max(140).default(''),
});

const collegeSetupSchema = z
  .object({
    name: z
      .string({ required_error: 'Semester name is required.' })
      .trim()
      .min(1, 'Semester name is required.')
      .max(120, 'Semester name must be 120 characters or less.'),
    daily_target_min: z.coerce
      .number({ invalid_type_error: 'Daily study target must be a positive whole number.' })
      .finite('Daily study target must be a positive whole number.')
      .int('Daily study target must be a positive whole number.')
      .positive('Daily study target must be a positive whole number.')
      .max(1440, 'Daily study target must be 1440 minutes or less.'),
    subjects: z.array(subjectRowSchema).max(20, 'You can add up to 20 subjects.'),
  })
  .superRefine((val, ctx) => {
    const filled = val.subjects.filter((s) => s.code || s.title);
    if (filled.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['subjects'],
        message: 'Please add at least one subject with a title.',
      });
      return;
    }
    for (const s of filled) {
      if (!s.title) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['subjects'],
          message: 'Each filled subject row must include a subject title.',
        });
        return;
      }
    }
  });

const collegeTodaySchema = z.object({
  studied_done: z.boolean(),
  lectures_done: z.boolean(),
  revision_done: z.boolean(),
  assignment_done: z.boolean(),
});

function shiftIsoDate(isoDate, deltaDays) {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function getWeekdayInfo(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  const jsDay = dt.getUTCDay();
  return {
    day_of_week: jsDay,
    day_name: WEEKDAYS_JS[jsDay],
  };
}

async function computeStreak(prisma, userId, todayIso) {
  const rows = await prisma.dailyCollegeCheck.findMany({
    where: {
      userId,
      OR: [
        { studiedDone: true },
        { lecturesDone: true },
        { revisionDone: true },
        { assignmentDone: true },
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

  const [activeSemester, todayCheck, streak] = await Promise.all([
    prisma.semester.findFirst({
      where: { userId, isActive: true },
      include: {
        subjects: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, code: true, title: true },
        },
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.dailyCollegeCheck.findUnique({
      where: { userId_checkDate: { userId, checkDate: todayIso } },
    }),
    computeStreak(prisma, userId, todayIso),
  ]);

  const hasSubjects = Boolean(activeSemester && activeSemester.subjects.length > 0);
  const setupComplete = Boolean(activeSemester?.setupComplete && hasSubjects);

  return {
    setup_complete: setupComplete,
    semester: activeSemester
      ? {
          id: activeSemester.id,
          name: activeSemester.name,
          daily_target_min: activeSemester.dailyTargetMin,
          setup_complete: activeSemester.setupComplete,
          subjects: activeSemester.subjects,
        }
      : null,
    daily_target_min: activeSemester?.dailyTargetMin ?? 60,
    today: {
      date: todayIso,
      ...weekday,
    },
    today_checks: {
      studied_done: Boolean(todayCheck?.studiedDone),
      lectures_done: Boolean(todayCheck?.lecturesDone),
      revision_done: Boolean(todayCheck?.revisionDone),
      assignment_done: Boolean(todayCheck?.assignmentDone),
      saved: Boolean(todayCheck),
    },
    streak,
  };
}

export function createCollegeSimpleRouter({ prisma, requireAuth }) {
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
    validate({ body: collegeSetupSchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const { name, daily_target_min, subjects } = req.body;
        const validSubjects = subjects.filter((s) => s.title);

        await prisma.$transaction(async (tx) => {
          let semester = await tx.semester.findFirst({
            where: { userId, isActive: true },
            orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
          });

          if (semester) {
            semester = await tx.semester.update({
              where: { id: semester.id },
              data: {
                name,
                dailyTargetMin: daily_target_min,
                setupComplete: true,
              },
            });
          } else {
            semester = await tx.semester.create({
              data: {
                userId,
                name,
                dailyTargetMin: daily_target_min,
                setupComplete: true,
                isActive: true,
              },
            });
          }

          for (let i = 0; i < validSubjects.length; i++) {
            const sub = validSubjects[i];
            if (sub.id) {
              const existing = await tx.subject.findFirst({
                where: { id: sub.id, userId, semesterId: semester.id },
              });
              if (existing) {
                await tx.subject.update({
                  where: { id: existing.id },
                  data: { code: sub.code, title: sub.title },
                });
                continue;
              }
            }

            await tx.subject.create({
              data: {
                userId,
                semesterId: semester.id,
                code: sub.code,
                title: sub.title,
                credits: 4,
                accent: SUBJECT_ACCENTS[i % SUBJECT_ACCENTS.length],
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
    validate({ body: collegeTodaySchema }),
    async (req, res, next) => {
      try {
        const userId = req.user.id;
        const todayIso = getTodayKolkata();
        const { studied_done, lectures_done, revision_done, assignment_done } = req.body;

        await prisma.dailyCollegeCheck.upsert({
          where: { userId_checkDate: { userId, checkDate: todayIso } },
          update: {
            studiedDone: studied_done,
            lecturesDone: lectures_done,
            revisionDone: revision_done,
            assignmentDone: assignment_done,
          },
          create: {
            userId,
            checkDate: todayIso,
            studiedDone: studied_done,
            lecturesDone: lectures_done,
            revisionDone: revision_done,
            assignmentDone: assignment_done,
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
