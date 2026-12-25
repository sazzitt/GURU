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
        physicalChecks,
        mentalChecks,
        collegeChecks,
        workoutPlans,
        hackathons,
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
        prisma.physicalDailyCheck?.findMany
          ? prisma.physicalDailyCheck.findMany({
              where: { userId: req.user.id, checkDate: { gte: prevStart, lte: end } },
            })
          : [],
        prisma.dailyMentalCheck?.findMany
          ? prisma.dailyMentalCheck.findMany({
              where: { userId: req.user.id, checkDate: { gte: prevStart, lte: end } },
            })
          : [],
        prisma.dailyCollegeCheck?.findMany
          ? prisma.dailyCollegeCheck.findMany({
              where: { userId: req.user.id, checkDate: { gte: prevStart, lte: end } },
            })
          : [],
        prisma.workoutPlan?.findMany
          ? prisma.workoutPlan.findMany({ where: { userId: req.user.id } })
          : [],
        prisma.hackathon?.findMany
          ? prisma.hackathon.findMany({
              where: { userId: req.user.id },
              select: { status: true },
            })
          : [],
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

      const physCheckByDate = new Map(physicalChecks.map((r) => [r.checkDate, r]));
      const mentCheckByDate = new Map(mentalChecks.map((r) => [r.checkDate, r]));
      const colCheckByDate = new Map(collegeChecks.map((r) => [r.checkDate, r]));
      const planByDow = new Map(workoutPlans.map((p) => [p.dayOfWeek, p]));

      const calcDayPillars = (isoDate) => {
        const dt = new Date(`${isoDate}T00:00:00Z`);
        const dow = dt.getUTCDay();
        const isRest = Boolean(planByDow.get(dow)?.isRestDay);
        const isSun = dow === 0;
        const pc = physCheckByDate.get(isoDate);
        const mc = mentCheckByDate.get(isoDate);
        const cc = colCheckByDate.get(isoDate);

        let physDone = 0;
        let physTot = 0;
        if (pc) {
          physTot = isRest ? 2 : 3;
          physDone =
            (isRest ? 0 : pc.workoutDone ? 1 : 0) +
            (pc.proteinDone ? 1 : 0) +
            (pc.waterDone ? 1 : 0);
        }

        let mentDone = 0;
        let mentTot = 0;
        if (mc) {
          mentTot = isSun ? 7 : 6;
          mentDone =
            (mc.moodDone ? 1 : 0) +
            (mc.meditationDone ? 1 : 0) +
            (mc.readingDone ? 1 : 0) +
            (mc.speakingDone ? 1 : 0) +
            (mc.screenFreeDone ? 1 : 0) +
            (mc.screenLimitKept ? 1 : 0) +
            (isSun && mc.reflectionDone ? 1 : 0);
        }

        let colDone = 0;
        let colTot = 0;
        if (cc) {
          colTot = 4;
          colDone =
            (cc.studiedDone ? 1 : 0) +
            (cc.lecturesDone ? 1 : 0) +
            (cc.revisionDone ? 1 : 0) +
            (cc.assignmentDone ? 1 : 0);
        }

        const total = physTot + mentTot + colTot;
        const done = physDone + mentDone + colDone;
        return {
          physDone, physTot, pc,
          mentDone, mentTot, mc,
          colDone, colTot, cc,
          done, total,
          pct: total > 0 ? Math.round((done / total) * 100) : null,
          active: done > 0,
        };
      };

      const summarizeDates = (dates) => {
        let completedHabits = 0;
        let countedHabits = 0;
        let studyMinutes = 0;
        let workouts = 0;
        let aimlSessions = 0;
        let xpEarned = 0;
        let activeDays = 0;
        let pillarDoneAll = 0;
        let pillarTotAll = 0;

        const pb = {
          physical: { doneTicks: 0, totalTicks: 0, activeDays: 0, workoutsDone: 0, proteinDays: 0, waterDays: 0 },
          mental: { doneTicks: 0, totalTicks: 0, activeDays: 0, moodDays: 0, meditationDays: 0, readingDays: 0, speakingDays: 0 },
          college: { doneTicks: 0, totalTicks: 0, activeDays: 0, studiedDays: 0, lectureDays: 0, revisionDays: 0, assignmentDays: 0 },
        };

        let bestDay = null;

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

          const dp = calcDayPillars(date);
          pillarDoneAll += dp.done;
          pillarTotAll += dp.total;
          if (dp.pc) {
            pb.physical.doneTicks += dp.physDone;
            pb.physical.totalTicks += dp.physTot;
            if (dp.physDone > 0) pb.physical.activeDays += 1;
            if (dp.pc.workoutDone) pb.physical.workoutsDone += 1;
            if (dp.pc.proteinDone) pb.physical.proteinDays += 1;
            if (dp.pc.waterDone) pb.physical.waterDays += 1;
          }
          if (dp.mc) {
            pb.mental.doneTicks += dp.mentDone;
            pb.mental.totalTicks += dp.mentTot;
            if (dp.mentDone > 0) pb.mental.activeDays += 1;
            if (dp.mc.moodDone) pb.mental.moodDays += 1;
            if (dp.mc.meditationDone) pb.mental.meditationDays += 1;
            if (dp.mc.readingDone) pb.mental.readingDays += 1;
            if (dp.mc.speakingDone) pb.mental.speakingDays += 1;
          }
          if (dp.cc) {
            pb.college.doneTicks += dp.colDone;
            pb.college.totalTicks += dp.colTot;
            if (dp.colDone > 0) pb.college.activeDays += 1;
            if (dp.cc.studiedDone) pb.college.studiedDays += 1;
            if (dp.cc.lecturesDone) pb.college.lectureDays += 1;
            if (dp.cc.revisionDone) pb.college.revisionDays += 1;
            if (dp.cc.assignmentDone) pb.college.assignmentDays += 1;
          }

          const dailyPct = dp.pct ?? sum.completionPct ?? 0;
          const isDayActive = dp.active || sum.completedCount > 0 || sMins > 0 || wCnt > 0 || aCnt > 0;
          if (isDayActive) activeDays += 1;

          if ((dp.total > 0 || sum.countedTotal > 0) && (!bestDay || dailyPct > bestDay.pct)) {
            bestDay = { date, label: date.slice(5), pct: dailyPct };
          }

          return {
            date,
            label: date.slice(5),
            habitCompletionPct: sum.completionPct ?? 0,
            dailyCompletionPct: dailyPct,
            hasScheduledHabits: sum.countedTotal > 0,
            hasPillarChecks: dp.total > 0,
            physicalTicks: dp.physDone,
            mentalTicks: dp.mentDone,
            collegeTicks: dp.colDone,
            studyMinutes: sMins,
            workoutCount: wCnt,
            aimlSessions: aCnt,
            xpEarned: xp,
            checkedIn: checkInByDate.has(date) || dp.active,
          };
        });

        const completionPct =
          countedHabits > 0 ? Math.round((completedHabits / countedHabits) * 100) : null;
        const overallScorePct =
          pillarTotAll > 0
            ? Math.round((pillarDoneAll / pillarTotAll) * 100)
            : completionPct;

        pb.physical.pct =
          pb.physical.totalTicks > 0
            ? Math.round((pb.physical.doneTicks / pb.physical.totalTicks) * 100)
            : null;
        pb.mental.pct =
          pb.mental.totalTicks > 0
            ? Math.round((pb.mental.doneTicks / pb.mental.totalTicks) * 100)
            : null;
        pb.college.pct =
          pb.college.totalTicks > 0
            ? Math.round((pb.college.doneTicks / pb.college.totalTicks) * 100)
            : null;

        return {
          completionPct,
          overallScorePct,
          activeDays,
          bestDay,
          pillarBreakdown: pb,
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

      // Streak history across check-in + pillar check dates
      const pillarActiveDateSet = new Set([
        ...checkIns.map((c) => c.date),
        ...physicalChecks
          .filter((c) => c.workoutDone || c.proteinDone || c.waterDone)
          .map((c) => c.checkDate),
        ...mentalChecks
          .filter((c) => c.moodDone || c.meditationDone || c.readingDone || c.speakingDone || c.screenFreeDone || c.screenLimitKept || c.reflectionDone)
          .map((c) => c.checkDate),
        ...collegeChecks
          .filter((c) => c.studiedDone || c.lecturesDone || c.revisionDone || c.assignmentDone)
          .map((c) => c.checkDate),
      ]);
      const checkInDates = [...pillarActiveDateSet].sort();
      const streak = computeCheckInStreak(checkInDates, todayIst);

      const checkInSet = pillarActiveDateSet;
      let runningStreak = 0;
      const streakHistory = rangeDays.map((d) => {
        if (checkInSet.has(d)) runningStreak += 1;
        else runningStreak = 0;
        return { date: d, label: d.slice(5), streak: runningStreak };
      });

      // Plain-English insights so analytics is effortless to understand
      const rankedPillars = [
        { name: 'Physical Glow-up', pct: current.pillarBreakdown.physical.pct },
        { name: 'Mental Growth', pct: current.pillarBreakdown.mental.pct },
        { name: 'College & Semester', pct: current.pillarBreakdown.college.pct },
      ].filter((p) => p.pct !== null);
      rankedPillars.sort((a, b) => b.pct - a.pct);
      const strongestPillar = rankedPillars[0] || null;
      const weakestPillar = rankedPillars.length > 1 ? rankedPillars[rankedPillars.length - 1] : null;

      const insights = [];
      if (current.activeDays === 0) {
        insights.push('No activity saved in this date range yet. Complete today’s check-in to start seeing trends.');
      } else {
        insights.push(`You showed up on ${current.activeDays} of ${spanLength} day(s) in this period.`);
        if (strongestPillar) {
          insights.push(`Strongest area: ${strongestPillar.name} (${strongestPillar.pct}%).`);
        }
        if (weakestPillar && weakestPillar.pct < 80) {
          insights.push(`Needs focus: ${weakestPillar.name} (${weakestPillar.pct}%). Try ticking one small win there daily.`);
        }
        if (current.bestDay) {
          insights.push(`Best day: ${current.bestDay.label} (${current.bestDay.pct}% completed).`);
        }
      }

      const hackathonsSummary = {
        total: hackathons.length,
        upcoming: hackathons.filter((h) => ['UPCOMING', 'REGISTERED', 'IN_PROGRESS'].includes(h.status)).length,
        won: hackathons.filter((h) => h.status === 'WON').length,
        eliminated: hackathons.filter((h) => h.status === 'ELIMINATED').length,
      };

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
          overallScorePct: current.overallScorePct,
          activeDays: current.activeDays,
          totalRangeDays: spanLength,
          bestDay: current.bestDay,
          studyMinutes: current.studyMinutes,
          workouts: current.workouts,
          aimlSessions: current.aimlSessions,
          xpEarned: current.xpEarned,
          currentStreak: streak.current,
          longestStreak: streak.longest,
        },
        insights,
        pillarBreakdown: current.pillarBreakdown,
        hackathonsSummary,
        comparison: {
          overallScoreDelta:
            current.overallScorePct !== null && previous.overallScorePct !== null
              ? current.overallScorePct - previous.overallScorePct
              : null,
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
