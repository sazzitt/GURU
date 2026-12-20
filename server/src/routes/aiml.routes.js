import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { diffDaysUtc } from '../utils/habitLogic.js';
import { getTodayKolkata } from '../utils/gamificationLogic.js';
import { AIML_CURRICULUM_90 } from '../data/aimlCurriculum.js';
import {
  dayNumberParamSchema,
  pauseChallengeSchema,
  updateAiMlDaySchema,
} from '../validation/learningSchemas.js';
import { awardAiMlDayXp, evaluateAndUnlock } from '../services/gamification.service.js';

async function ensureChallengeSeeded(prisma, userId) {
  const existing = await prisma.aiMlChallenge.findUnique({
    where: { userId },
    include: { days: { orderBy: { dayNumber: 'asc' } } },
  });
  if (existing && existing.days.length > 0) return existing;

  const todayIst = getTodayKolkata();
  return prisma.$transaction(async (tx) => {
    let challenge = await tx.aiMlChallenge.findUnique({ where: { userId } });
    if (!challenge) {
      challenge = await tx.aiMlChallenge.create({
        data: {
          userId,
          startDate: todayIst,
          status: 'ACTIVE',
          totalPausedDays: 0,
          pauseHistory: [],
        },
      });
    }

    const existingDays = await tx.aiMlDay.findMany({
      where: { challengeId: challenge.id },
      select: { dayNumber: true },
    });
    const have = new Set(existingDays.map((d) => d.dayNumber));

    for (const seed of AIML_CURRICULUM_90) {
      if (have.has(seed.dayNumber)) continue;
      await tx.aiMlDay.create({
        data: {
          challengeId: challenge.id,
          ...seed,
        },
      });
    }

    return tx.aiMlChallenge.findUnique({
      where: { id: challenge.id },
      include: { days: { orderBy: { dayNumber: 'asc' } } },
    });
  });
}

function computeChallengeMetrics(challenge, now = new Date()) {
  const todayIst = getTodayKolkata(now);
  const days = challenge.days || [];

  let totalTasks = 0;
  let completedTasks = 0;
  let completedDays = 0;
  let totalLearningMins = 0;
  const phaseStats = [1, 2, 3].map((p) => ({
    phase: p,
    completedDays: 0,
    totalDays: 0,
    completedTasks: 0,
    totalTasks: 0,
    progressPct: 0,
  }));

  const milestones = [];

  for (const day of days) {
    const tasks = Array.isArray(day.tasks) ? day.tasks : [];
    const doneTasks = tasks.filter((t) => t.completed).length;

    totalTasks += tasks.length;
    completedTasks += doneTasks;
    totalLearningMins += day.learningMins || 0;
    if (day.completed) completedDays += 1;

    const ps = phaseStats[day.phase - 1];
    if (ps) {
      ps.totalDays += 1;
      ps.totalTasks += tasks.length;
      ps.completedTasks += doneTasks;
      if (day.completed) ps.completedDays += 1;
    }

    if (day.isProjectMilestone) {
      milestones.push({
        dayNumber: day.dayNumber,
        phase: day.phase,
        label: day.milestoneLabel || day.title,
        completed: day.completed,
      });
    }
  }

  for (const ps of phaseStats) {
    ps.progressPct = ps.totalTasks > 0 ? Math.round((ps.completedTasks / ps.totalTasks) * 100) : 0;
  }

  // Progress strictly depends on COMPLETED tasks, NEVER elapsed calendar days!
  const taskCompletionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const dayCompletionPct = Math.round((completedDays / 90) * 100);

  // Elapsed schedule tracking (respects paused days so exam pauses never create false missed days)
  const rawElapsed = Math.max(0, diffDaysUtc(challenge.startDate, todayIst) ?? 0);
  const currentPauseExtra =
    challenge.status === 'PAUSED' && challenge.pausedAt
      ? Math.max(0, diffDaysUtc(getTodayKolkata(new Date(challenge.pausedAt)), todayIst) ?? 0)
      : 0;
  const effectiveElapsed = Math.max(0, rawElapsed - (challenge.totalPausedDays || 0) - currentPauseExtra);
  const expectedDayNumber = Math.min(90, effectiveElapsed + 1);

  const missedDays =
    challenge.status === 'PAUSED'
      ? []
      : days
          .filter((d) => d.dayNumber < expectedDayNumber && !d.completed)
          .map((d) => ({ dayNumber: d.dayNumber, title: d.title, phase: d.phase }));

  return {
    todayIst,
    completedDays,
    totalDays: 90,
    completedTasks,
    totalTasks,
    taskCompletionPct,
    dayCompletionPct,
    totalLearningMins,
    expectedDayNumber,
    missedDays,
    catchUpCount: missedDays.length,
    phases: phaseStats,
    milestones,
  };
}

export function createAiMlRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // Get full challenge & 90-day curriculum (progress strictly task-based)
  router.get('/', async (req, res, next) => {
    try {
      const challenge = await ensureChallengeSeeded(prisma, req.user.id);
      const metrics = computeChallengeMetrics(challenge);
      res.json({ challenge, metrics });
    } catch (err) {
      next(err);
    }
  });

  // Update a specific day's tasks, notes, learning time, resource links, or completion
  router.patch(
    '/days/:dayNumber',
    validate({ params: dayNumberParamSchema, body: updateAiMlDaySchema }),
    async (req, res, next) => {
      try {
        const challenge = await ensureChallengeSeeded(prisma, req.user.id);
        const day = challenge.days.find((d) => d.dayNumber === req.params.dayNumber);
        if (!day) throw new AppError(404, 'Challenge day not found', 'NOT_FOUND');

        const nextTasks = req.body.tasks ?? day.tasks;
        const allTasksDone =
          Array.isArray(nextTasks) && nextTasks.length > 0 && nextTasks.every((t) => t.completed);

        const nextCompleted =
          req.body.completed !== undefined
            ? req.body.completed
            : req.body.tasks !== undefined
            ? allTasksDone
            : day.completed;

        const updatedDay = await prisma.aiMlDay.update({
          where: { id: day.id },
          data: {
            ...(req.body.tasks !== undefined ? { tasks: nextTasks } : {}),
            ...(req.body.resourceLinks !== undefined ? { resourceLinks: req.body.resourceLinks } : {}),
            ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
            ...(req.body.learningMins !== undefined ? { learningMins: req.body.learningMins } : {}),
            completed: nextCompleted,
            completedAt: nextCompleted ? (day.completedAt || new Date()) : null,
          },
        });

        let xpAwarded = 0;
        let transactions = [];
        let newlyUnlockedAchievements = [];

        if (nextCompleted) {
          const todayIst = getTodayKolkata();
          const dayXp = await awardAiMlDayXp(prisma, {
            userId: req.user.id,
            dayNumber: updatedDay.dayNumber,
            title: updatedDay.title,
            date: todayIst,
          });
          if (dayXp) transactions.push(dayXp);

          const evaluated = await evaluateAndUnlock(prisma, { userId: req.user.id });
          if (evaluated.awardedTransactions.length) {
            transactions.push(...evaluated.awardedTransactions);
          }
          newlyUnlockedAchievements = evaluated.newlyUnlocked;
          xpAwarded = transactions.reduce((s, t) => s + t.amount, 0);
        }

        const refreshed = await prisma.aiMlChallenge.findUnique({
          where: { id: challenge.id },
          include: { days: { orderBy: { dayNumber: 'asc' } } },
        });
        const metrics = computeChallengeMetrics(refreshed);

        res.json({
          day: updatedDay,
          metrics,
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

  // Pause challenge during exams (preserves all progress!)
  router.post(
    '/pause',
    validate({ body: pauseChallengeSchema }),
    async (req, res, next) => {
      try {
        const challenge = await ensureChallengeSeeded(prisma, req.user.id);
        if (challenge.status === 'PAUSED') {
          return res.json({ challenge, metrics: computeChallengeMetrics(challenge) });
        }

        const now = new Date();
        const history = Array.isArray(challenge.pauseHistory) ? [...challenge.pauseHistory] : [];
        history.push({
          pausedAt: now.toISOString(),
          pausedDateIst: getTodayKolkata(now),
          reason: req.body.reason || 'Exam preparation break',
          resumedAt: null,
        });

        const updated = await prisma.aiMlChallenge.update({
          where: { id: challenge.id },
          data: {
            status: 'PAUSED',
            pausedAt: now,
            pauseReason: req.body.reason || 'Exam preparation break',
            pauseHistory: history,
          },
          include: { days: { orderBy: { dayNumber: 'asc' } } },
        });

        res.json({ challenge: updated, metrics: computeChallengeMetrics(updated) });
      } catch (err) {
        next(err);
      }
    }
  );

  // Resume challenge after exams (adds paused duration cleanly without wiping progress!)
  router.post('/resume', async (req, res, next) => {
    try {
      const challenge = await ensureChallengeSeeded(prisma, req.user.id);
      if (challenge.status !== 'PAUSED') {
        return res.json({ challenge, metrics: computeChallengeMetrics(challenge) });
      }

      const now = new Date();
      const todayIst = getTodayKolkata(now);
      const pausedDateIst = challenge.pausedAt
        ? getTodayKolkata(new Date(challenge.pausedAt))
        : todayIst;
      const pausedDaysDelta = Math.max(0, diffDaysUtc(pausedDateIst, todayIst) ?? 0);

      const history = Array.isArray(challenge.pauseHistory) ? [...challenge.pauseHistory] : [];
      if (history.length > 0 && !history[history.length - 1].resumedAt) {
        history[history.length - 1] = {
          ...history[history.length - 1],
          resumedAt: now.toISOString(),
          resumedDateIst: todayIst,
          daysPaused: pausedDaysDelta,
        };
      }

      const updated = await prisma.aiMlChallenge.update({
        where: { id: challenge.id },
        data: {
          status: 'ACTIVE',
          pausedAt: null,
          pauseReason: null,
          totalPausedDays: (challenge.totalPausedDays || 0) + pausedDaysDelta,
          pauseHistory: history,
        },
        include: { days: { orderBy: { dayNumber: 'asc' } } },
      });

      res.json({ challenge: updated, metrics: computeChallengeMetrics(updated) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
