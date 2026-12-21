import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  computeDailySummary,
  diffDaysUtc,
  formatDateInTimezone,
} from '../utils/habitLogic.js';
import {
  addDaysIso,
  computeCheckInStreak,
  getTodayKolkata,
  STREAK_TIMEZONE,
} from '../utils/gamificationLogic.js';
import { dateRangeQuerySchema } from '../validation/phase7Schemas.js';

function listDates(start, end, maxDays = 180) {
  const out = [];
  let cursor = start;
  while (cursor && cursor <= end && out.length < maxDays) {
    out.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }
  return out;
}

/**
 * Deduplicated aggregate report endpoint — every metric is computed directly
 * from unique database records without double-counting across overlapping joins.
 */
export function createAnalyticsRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/report', validate({ query: dateRangeQuerySchema }), async (req, res, next) => {
    try {
      const { start, end } = req.validatedQuery;
      const todayIst = getTodayKolkata();
      const rangeDays = listDates(start, end, 180);
      const spanLength = Math.max(1, (diffDaysUtc(start, end) ?? 0) + 1);
      const prevEnd = addDaysIso(start, -1);
      const prevStart = addDaysIso(start, -spanLength);
      const prevDates = listDates(prevStart, prevEnd, 180);

      const [
        habits,
        habitLogs,
        checkIns,
        studySessions,
        workoutSessions,
        xpTransactions,
        measurements,
        subjects,
        aimlChallenge,
      ] = await Promise.all([
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, date: { gte: prevStart, lte: end } },
        }),
        prisma.dailyCheckIn.findMany({
          where: { userId: req.user.id },
          orderBy: { date: 'asc' },
        }),
        prisma.studySession.findMany({
          where: { userId: req.user.id, date: { gte: prevStart, lte: end } },
        }),
        prisma.workoutSession.findMany({
          where: { userId: req.user.id, date: { gte: prevStart, lte: end } },
        }),
        prisma.xpTransaction.findMany({
          where: { userId: req.user.id, date: { gte: prevStart, lte: end } },
        }),
        prisma.bodyMeasurement.findMany({
          where: { userId: req.user.id, date: { gte: start, lte: end } },
          orderBy: { date: 'asc' },
        }),
        prisma.subject.findMany({
          where: { userId: req.user.id },
          include: { chapters: { include: { topics: true } } },
        }),
        prisma.aiMlChallenge.findUnique({
          where: { userId: req.user.id },
          include: { days: true },
        }),
      ]);

      // Deduplicate habitLogs by (habitId, date)
      const logsByDate = new Map();
      for (const l of habitLogs) {
        if (!logsByDate.has(l.date)) logsByDate.set(l.date, new Map());
        logsByDate.get(l.date).set(l.habitId, l);
      }
      const checkInByDate = new Map(checkIns.map((c) => [c.date, c]));

      // Deduplicate study, workout, XP by unique row id
      const studyByDate = new Map();
      const seenStudy = new Set();
      for (const s of studySessions) {
        if (seenStudy.has(s.id)) continue;
        seenStudy.add(s.id);
        studyByDate.set(s.date, (studyByDate.get(s.date) || 0) + s.durationMins);
      }

      const workoutByDate = new Map();
      const seenWorkout = new Set();
      for (const w of workoutSessions) {
        if (seenWorkout.has(w.id)) continue;
        seenWorkout.add(w.id);
        workoutByDate.set(w.date, (workoutByDate.get(w.date) || 0) + 1);
      }

      const xpByDate = new Map();
      const seenXp = new Set();
      for (const tx of xpTransactions) {
        if (seenXp.has(tx.id)) continue;
        seenXp.add(tx.id);
        xpByDate.set(tx.date, (xpByDate.get(tx.date) || 0) + tx.amount);
      }

      // Deduplicate AI/ML completed days by dayNumber, mapped to IST date
      const aimlByDate = new Map();
      const seenAimlDays = new Set();
      let aimlTotalTasks = 0;
      let aimlDoneTasks = 0;
      let aimlDoneDays = 0;

      if (aimlChallenge?.days) {
        for (const d of aimlChallenge.days) {
          const tasks = Array.isArray(d.tasks) ? d.tasks : [];
          aimlTotalTasks += tasks.length;
          aimlDoneTasks += tasks.filter((t) => t.completed).length;
          if (!d.completed) continue;
          aimlDoneDays += 1;
          if (seenAimlDays.has(d.dayNumber)) continue;
          seenAimlDays.add(d.dayNumber);
          const dateIst = d.completedAt
            ? formatDateInTimezone(new Date(d.completedAt), STREAK_TIMEZONE)
            : addDaysIso(aimlChallenge.startDate, d.dayNumber - 1);
          if (dateIst) {
            aimlByDate.set(dateIst, (aimlByDate.get(dateIst) || 0) + 1);
          }
        }
      }

      const summarizeDates = (dates) => {
        let completedHabits = 0;
        let countedHabits = 0;
        let studyMinutes = 0;
        let workouts = 0;
        let aimlSessions = 0;
        let xpEarned = 0;

        const series = dates.map((date) => {
          const sum = computeDailySummary({
            habits,
            logsByHabitId: logsByDate.get(date) || new Map(),
            checkIn: checkInByDate.get(date) || null,
            isoDate: date,
          });
          completedHabits += sum.completedCount;
          countedHabits += sum.countedTotal;
          const sMins = studyByDate.get(date) || 0;
          const wCnt = workoutByDate.get(date) || 0;
          const aCnt = aimlByDate.get(date) || 0;
          const xp = xpByDate.get(date) || 0;
          studyMinutes += sMins;
          workouts += wCnt;
          aimlSessions += aCnt;
          xpEarned += xp;

          return {
            date,
            label: date.slice(5),
            habitCompletionPct: sum.completionPct ?? 0,
            hasScheduledHabits: sum.countedTotal > 0,
            studyMinutes: sMins,
            workoutCount: wCnt,
            aimlSessions: aCnt,
            xpEarned: xp,
            checkedIn: checkInByDate.has(date),
          };
        });

        const completionPct =
          countedHabits > 0 ? Math.round((completedHabits / countedHabits) * 100) : null;

        return {
          completionPct,
          completedHabits,
          countedHabits,
          studyMinutes,
          workouts,
          aimlSessions,
          xpEarned,
          series,
        };
      };

      const current = summarizeDates(rangeDays);
      const previous = summarizeDates(prevDates);

      // Streak history across check-in timeline
      const checkInDates = checkIns.map((c) => c.date);
      const streak = computeCheckInStreak(checkInDates, todayIst);

      const checkInSet = new Set(checkInDates);
      let runningStreak = 0;
      const streakHistory = rangeDays.map((d) => {
        if (checkInSet.has(d)) runningStreak += 1;
        else runningStreak = 0;
        return { date: d, label: d.slice(5), streak: runningStreak };
      });

      // Semester topic-based progress
      let totalTopics = 0;
      let completedTopics = 0;
      for (const subj of subjects) {
        for (const ch of subj.chapters || []) {
          for (const t of ch.topics || []) {
            totalTopics += 1;
            if (t.completed) completedTopics += 1;
          }
        }
      }

      res.json({
        timezone: STREAK_TIMEZONE,
        range: { start, end, days: spanLength },
        previousRange: { start: prevStart, end: prevEnd },
        summary: {
          completionPct: current.completionPct,
          studyMinutes: current.studyMinutes,
          workouts: current.workouts,
          aimlSessions: current.aimlSessions,
          xpEarned: current.xpEarned,
          currentStreak: streak.current,
          longestStreak: streak.longest,
        },
        comparison: {
          completionPctDelta:
            current.completionPct !== null && previous.completionPct !== null
              ? current.completionPct - previous.completionPct
              : null,
          studyMinutesDelta: current.studyMinutes - previous.studyMinutes,
          workoutsDelta: current.workouts - previous.workouts,
          aimlSessionsDelta: current.aimlSessions - previous.aimlSessions,
          xpEarnedDelta: current.xpEarned - previous.xpEarned,
          previous: {
            completionPct: previous.completionPct,
            studyMinutes: previous.studyMinutes,
            workouts: previous.workouts,
            aimlSessions: previous.aimlSessions,
            xpEarned: previous.xpEarned,
          },
        },
        series: current.series,
        streakHistory,
        measurements: measurements.map((m) => ({
          date: m.date,
          label: m.date.slice(5),
          weightKg: m.weightKg,
          waistCm: m.waistCm,
          chestCm: m.chestCm,
        })),
        semesterProgress: {
          subjectsCount: subjects.length,
          totalTopics,
          completedTopics,
          progressPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
        },
        learningChallengeProgress: {
          initialized: Boolean(aimlChallenge),
          status: aimlChallenge?.status || 'NOT_STARTED',
          completedDays: aimlDoneDays,
          totalDays: 90,
          completedTasks: aimlDoneTasks,
          totalTasks: aimlTotalTasks,
          progressPct: aimlTotalTasks > 0 ? Math.round((aimlDoneTasks / aimlTotalTasks) * 100) : 0,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
