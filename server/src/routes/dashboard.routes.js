import { Router } from 'express';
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

function shiftIsoDate(isoDate, deltaDays) {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function computeStreaksFromDates(dateSet, todayIso) {
  if (dateSet.size === 0) {
    return { current: 0, longest: 0 };
  }

  // Current streak: consecutive days ending today (or yesterday if today not ticked yet)
  let cursor = dateSet.has(todayIso) ? todayIso : shiftIsoDate(todayIso, -1);
  let current = 0;
  while (dateSet.has(cursor)) {
    current += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  // Longest streak across all recorded dates
  const sorted = [...dateSet].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of sorted) {
    if (prev && shiftIsoDate(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prev = d;
  }

  return { current, longest };
}

export function createDashboardRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/summary', async (req, res, next) => {
    try {
      const userId = req.user.id;
      const todayIso = getTodayKolkata();
      const dt = parseIsoDateUtc(todayIso);
      const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat (matches WorkoutPlan.dayOfWeek)
      const isSunday = jsDay === 0;

      const [
        physicalProfile,
        todayWorkoutPlan,
        physicalToday,
        physicalActiveRows,
        mentalProfile,
        mentalToday,
        mentalActiveRows,
        activeSemester,
        collegeToday,
        collegeActiveRows,
        aimlChallenge,
        hackathons,
      ] = await Promise.all([
        prisma.physicalProfile.findUnique({ where: { userId } }),
        prisma.workoutPlan.findUnique({
          where: { userId_dayOfWeek: { userId, dayOfWeek: jsDay } },
        }),
        prisma.physicalDailyCheck.findUnique({
          where: { userId_checkDate: { userId, checkDate: todayIso } },
        }),
        prisma.physicalDailyCheck.findMany({
          where: {
            userId,
            OR: [{ workoutDone: true }, { proteinDone: true }, { waterDone: true }],
          },
          select: { checkDate: true },
        }),
        prisma.mentalProfile.findUnique({ where: { userId } }),
        prisma.dailyMentalCheck.findUnique({
          where: { userId_checkDate: { userId, checkDate: todayIso } },
        }),
        prisma.dailyMentalCheck.findMany({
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
        }),
        prisma.semester.findFirst({
          where: { userId, isActive: true },
          include: { subjects: { select: { id: true } } },
          orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
        }),
        prisma.dailyCollegeCheck.findUnique({
          where: { userId_checkDate: { userId, checkDate: todayIso } },
        }),
        prisma.dailyCollegeCheck.findMany({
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
        }),
        prisma.aiMlChallenge.findUnique({
          where: { userId },
          include: {
            days: { select: { completed: true, tasks: true } },
          },
        }),
        prisma.hackathon.findMany({
          where: { userId },
          select: { status: true },
        }),
      ]);

      const setupPhysical = Boolean(physicalProfile?.setupComplete);
      const setupMental = Boolean(mentalProfile?.setupComplete);
      const setupCollege = Boolean(
        activeSemester?.setupComplete && activeSemester.subjects.length > 0
      );
      const allSetupComplete = setupPhysical && setupMental && setupCollege;

      // Physical ticks (on rest days, workout tick is NOT counted)
      const isRestDay = Boolean(todayWorkoutPlan?.isRestDay);
      const physicalTotal = isRestDay ? 2 : 3;
      const physicalDone =
        (isRestDay ? 0 : physicalToday?.workoutDone ? 1 : 0) +
        (physicalToday?.proteinDone ? 1 : 0) +
        (physicalToday?.waterDone ? 1 : 0);

      // Mental ticks (Weekly reflection counted ONLY on Sundays)
      const mentalTotal = isSunday ? 7 : 6;
      const mentalDone =
        (mentalToday?.moodDone ? 1 : 0) +
        (mentalToday?.meditationDone ? 1 : 0) +
        (mentalToday?.readingDone ? 1 : 0) +
        (mentalToday?.speakingDone ? 1 : 0) +
        (mentalToday?.screenFreeDone ? 1 : 0) +
        (mentalToday?.screenLimitKept ? 1 : 0) +
        (isSunday && mentalToday?.reflectionDone ? 1 : 0);

      // College ticks (always 4)
      const collegeTotal = 4;
      const collegeDone =
        (collegeToday?.studiedDone ? 1 : 0) +
        (collegeToday?.lecturesDone ? 1 : 0) +
        (collegeToday?.revisionDone ? 1 : 0) +
        (collegeToday?.assignmentDone ? 1 : 0);

      const doneTicks = physicalDone + mentalDone + collegeDone;
      const totalTicks = physicalTotal + mentalTotal + collegeTotal;
      const ringPct = totalTicks > 0 ? Math.round((doneTicks / totalTicks) * 100) : 0;

      // Union of dates where at least one pillar tick was saved
      const activeDates = new Set([
        ...physicalActiveRows.map((r) => r.checkDate),
        ...mentalActiveRows.map((r) => r.checkDate),
        ...collegeActiveRows.map((r) => r.checkDate),
      ]);
      const streaks = computeStreaksFromDates(activeDates, todayIso);

      // AI/ML 90-Day progress
      let aimlCompletedDays = 0;
      let aimlCompletedTasks = 0;
      let aimlTotalTasks = 0;
      if (aimlChallenge?.days) {
        for (const day of aimlChallenge.days) {
          if (day.completed) aimlCompletedDays += 1;
          if (Array.isArray(day.tasks)) {
            aimlTotalTasks += day.tasks.length;
            aimlCompletedTasks += day.tasks.filter((t) => t?.completed).length;
          }
        }
      }
      const aimlProgressPct =
        aimlTotalTasks > 0 ? Math.round((aimlCompletedTasks / aimlTotalTasks) * 100) : 0;

      // Hackathons summary
      const hackathonTotal = hackathons.length;
      const hackathonUpcoming = hackathons.filter((h) =>
        ['UPCOMING', 'REGISTERED', 'IN_PROGRESS'].includes(h.status)
      ).length;
      const hackathonWon = hackathons.filter((h) => h.status === 'WON').length;

      res.json({
        today: {
          date: todayIso,
          day_name: WEEKDAYS_JS[jsDay],
          is_sunday: isSunday,
        },
        all_setup_complete: allSetupComplete,
        setup: {
          physical: setupPhysical,
          mental: setupMental,
          college: setupCollege,
        },
        pillars: {
          physical: {
            label: 'Physical Glow-up',
            route: '/physical',
            done: physicalDone,
            total: physicalTotal,
            pct: physicalTotal > 0 ? Math.round((physicalDone / physicalTotal) * 100) : 0,
            is_rest_day: isRestDay,
          },
          mental: {
            label: 'Mental Growth',
            route: '/mental',
            done: mentalDone,
            total: mentalTotal,
            pct: mentalTotal > 0 ? Math.round((mentalDone / mentalTotal) * 100) : 0,
            is_sunday: isSunday,
          },
          college: {
            label: 'College & Semester',
            route: '/college',
            done: collegeDone,
            total: collegeTotal,
            pct: collegeTotal > 0 ? Math.round((collegeDone / collegeTotal) * 100) : 0,
          },
          aiml: {
            label: 'AI/ML 90-Day',
            route: '/ai-ml',
            started: Boolean(aimlChallenge),
            completed_days: aimlCompletedDays,
            total_days: 90,
            completed_tasks: aimlCompletedTasks,
            total_tasks: aimlTotalTasks,
            pct: aimlProgressPct,
            status: aimlChallenge?.status || null,
          },
          hackathons: {
            label: 'Hackathons',
            route: '/hackathons',
            total: hackathonTotal,
            upcoming: hackathonUpcoming,
            won: hackathonWon,
            pct:
              hackathonTotal > 0
                ? Math.round(((hackathonTotal - hackathonUpcoming) / hackathonTotal) * 100)
                : 0,
          },
        },
        done_ticks: doneTicks,
        total_ticks: totalTicks,
        ring_pct: ringPct,
        current_streak: streaks.current,
        longest_streak: streaks.longest,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
