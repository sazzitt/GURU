import { recordAudit } from '../utils/audit.js';
import {
  ACHIEVEMENT_DEFS,
  STREAK_TIMEZONE,
  WEEKLY_TARGET_DAYS,
  XP_RULES,
  computeCheckInStreak,
  computeHabitStreak,
  computeLevel,
  computeWorkoutStreak,
  getIsoWeekDates,
  getIsoWeekKey,
  getTodayKolkata,
  mapHabitCategoryToXp,
} from '../utils/gamificationLogic.js';

/**
 * Safely insert a single XP transaction using the DB unique constraint
 * (userId, sourceType, sourceKey). Duplicate calls return null without throwing.
 */
async function awardXpOnce(prisma, { userId, amount, sourceType, sourceKey, date, description, metadata = null }) {
  try {
    const existing = await prisma.xpTransaction.findUnique({
      where: {
        userId_sourceType_sourceKey: {
          userId,
          sourceType,
          sourceKey,
        },
      },
    });
    if (existing) return null;

    const tx = await prisma.xpTransaction.create({
      data: {
        userId,
        amount,
        sourceType,
        sourceKey,
        date,
        description,
        metadata: metadata ?? undefined,
      },
    });

    await recordAudit(prisma, {
      userId,
      entityType: 'XP',
      entityId: tx.id,
      date,
      action: 'XP_AWARDED',
      summary: `Awarded +${amount} XP: ${description}`,
      after: { amount, sourceType, sourceKey },
    });

    return tx;
  } catch (err) {
    if (err.code === 'P2002') {
      // Unique constraint guaranteed no duplicate XP
      return null;
    }
    throw err;
  }
}

export async function awardHabitCompletionXp(prisma, { userId, habit, date }) {
  const rule = mapHabitCategoryToXp(habit.category);
  return awardXpOnce(prisma, {
    userId,
    amount: rule.amount,
    sourceType: rule.sourceType,
    sourceKey: `${habit.id}:${date}`,
    date,
    description: `${rule.label}: "${habit.label}" (${date})`,
    metadata: { habitId: habit.id, category: habit.category },
  });
}

export async function awardDailyCheckInXp(prisma, { userId, date }) {
  return awardXpOnce(prisma, {
    userId,
    amount: XP_RULES.DAILY_CHECK_IN,
    sourceType: 'DAILY_CHECK_IN',
    sourceKey: date,
    date,
    description: `Daily check-in completed (${date})`,
  });
}

export async function awardStudySessionXp(prisma, { userId, sessionId, subjectTitle, date, durationMins }) {
  return awardXpOnce(prisma, {
    userId,
    amount: XP_RULES.STUDY_SESSION,
    sourceType: 'STUDY_SESSION',
    sourceKey: `study:${sessionId}`,
    date,
    description: `Study session: ${subjectTitle} (${durationMins} min)`,
    metadata: { sessionId, durationMins },
  });
}

export async function awardAiMlDayXp(prisma, { userId, dayNumber, title, date }) {
  return awardXpOnce(prisma, {
    userId,
    amount: XP_RULES.AI_ML_LESSON,
    sourceType: 'AI_ML_LESSON',
    sourceKey: `aiml-day:${dayNumber}`,
    date,
    description: `AI/ML Day ${dayNumber}: ${title}`,
    metadata: { dayNumber },
  });
}

/**
 * Evaluate weekly target XP (50 XP once per ISO week) and unlock any newly
 * earned achievements. Safe and idempotent to call repeatedly.
 */
export async function evaluateAndUnlock(prisma, { userId, now = new Date() }) {
  const todayIst = getTodayKolkata(now);
  const weekDates = getIsoWeekDates(todayIst);
  const weekKey = getIsoWeekKey(todayIst);

  const [habits, completedLogs, checkIns, existingAchievements] = await Promise.all([
    prisma.habit.findMany({
      where: { userId },
      include: { schedule: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.habitLog.findMany({
      where: { userId, completed: true },
    }),
    prisma.dailyCheckIn.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
    }),
    prisma.userAchievement.findMany({
      where: { userId },
    }),
  ]);

  const habitById = new Map(habits.map((h) => [h.id, h]));
  const checkInDates = checkIns.map((c) => c.date);
  const restDates = checkIns.filter((c) => c.isRestDay).map((c) => c.date);
  const restDatesSet = new Set(restDates);

  // Active days this ISO week (distinct check-in or completed habit dates)
  const weekDateSet = new Set(weekDates);
  const weekActiveSet = new Set();
  for (const d of checkInDates) {
    if (weekDateSet.has(d)) weekActiveSet.add(d);
  }
  for (const l of completedLogs) {
    if (weekDateSet.has(l.date)) weekActiveSet.add(l.date);
  }

  const awardedTransactions = [];
  if (weekActiveSet.size >= WEEKLY_TARGET_DAYS && weekKey) {
    const weeklyTx = await awardXpOnce(prisma, {
      userId,
      amount: XP_RULES.WEEKLY_TARGET,
      sourceType: 'WEEKLY_TARGET',
      sourceKey: weekKey,
      date: todayIst,
      description: `Weekly target reached (${weekActiveSet.size}/${WEEKLY_TARGET_DAYS} active days in ${weekKey})`,
      metadata: { weekKey, activeDays: weekActiveSet.size },
    });
    if (weeklyTx) awardedTransactions.push(weeklyTx);
  }

  // Category completion counts
  let fitnessCompletions = 0;
  let aimlCompletions = 0;
  let academicCompletions = 0;
  const fitnessCompletedDates = [];
  const logsByHabitId = new Map();

  for (const log of completedLogs) {
    const habit = habitById.get(log.habitId);
    if (!habit) continue;
    if (!logsByHabitId.has(habit.id)) logsByHabitId.set(habit.id, new Set());
    logsByHabitId.get(habit.id).add(log.date);

    if (habit.category === 'Fitness') {
      fitnessCompletions += 1;
      fitnessCompletedDates.push(log.date);
    } else if (habit.category === 'AI_ML') {
      aimlCompletions += 1;
    } else if (habit.category === 'Academic') {
      academicCompletions += 1;
    }
  }

  const checkInStreak = computeCheckInStreak(checkInDates, todayIst);
  const workoutStreak = computeWorkoutStreak({
    fitnessCompletedDates,
    restDates,
    todayIst,
  });

  const habitStreaks = habits
    .filter((h) => !h.isArchived)
    .map((habit) =>
      computeHabitStreak({
        habit,
        completedDatesSet: logsByHabitId.get(habit.id) || new Set(),
        restDatesSet,
        todayIst,
      })
    );

  const metrics = {
    firstAction: completedLogs.length + checkIns.length > 0 ? 1 : 0,
    bestCheckInStreak: Math.max(checkInStreak.current, checkInStreak.longest),
    fitnessCompletions,
    aimlCompletions,
    academicCompletions,
  };

  const unlockedMap = new Map(existingAchievements.map((a) => [a.code, a]));
  const newlyUnlocked = [];

  for (const def of ACHIEVEMENT_DEFS) {
    const currentProgress = metrics[def.metric] ?? 0;
    const qualified = currentProgress >= def.target;

    if (qualified && !unlockedMap.has(def.code)) {
      try {
        const created = await prisma.userAchievement.create({
          data: {
            userId,
            code: def.code,
            metadata: { progress: currentProgress, target: def.target },
          },
        });
        unlockedMap.set(def.code, created);
        newlyUnlocked.push({
          ...def,
          unlocked: true,
          unlockedAt: created.unlockedAt,
          unseen: true,
          progress: def.target,
          progressPct: 100,
        });

        await recordAudit(prisma, {
          userId,
          entityType: 'ACHIEVEMENT',
          entityId: created.id,
          date: todayIst,
          action: 'ACHIEVEMENT_UNLOCKED',
          summary: `Unlocked achievement: ${def.title}`,
          after: { code: def.code, title: def.title },
        });
      } catch (err) {
        if (err.code !== 'P2002') throw err;
      }
    }
  }

  return {
    todayIst,
    weekKey,
    weekActiveDays: weekActiveSet.size,
    weekTargetDays: WEEKLY_TARGET_DAYS,
    weekTargetMet: weekActiveSet.size >= WEEKLY_TARGET_DAYS,
    awardedTransactions,
    newlyUnlocked,
    checkInStreak,
    workoutStreak,
    habitStreaks,
    metrics,
    unlockedMap,
  };
}

export async function getGamificationOverview(prisma, { userId, now = new Date() }) {
  const evaluated = await evaluateAndUnlock(prisma, { userId, now });

  const xpTransactions = await prisma.xpTransaction.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  // Sum ALL XP transactions accurately
  const allXp = await prisma.xpTransaction.findMany({
    where: { userId },
    select: { amount: true },
  });
  const totalXp = allXp.reduce((sum, row) => sum + row.amount, 0);
  const levelInfo = computeLevel(totalXp);

  const achievements = ACHIEVEMENT_DEFS.map((def) => {
    const unlockedRow = evaluated.unlockedMap.get(def.code);
    const rawProgress = evaluated.metrics[def.metric] ?? 0;
    const progress = Math.min(def.target, rawProgress);
    return {
      ...def,
      progress,
      progressPct: Math.round((progress / def.target) * 100),
      unlocked: Boolean(unlockedRow),
      unlockedAt: unlockedRow?.unlockedAt ?? null,
      unseen: Boolean(unlockedRow && !unlockedRow.seenAt),
    };
  });

  const unseenAchievements = achievements.filter((a) => a.unseen);

  return {
    timezone: STREAK_TIMEZONE,
    today: evaluated.todayIst,
    xpRules: XP_RULES,
    xp: {
      ...levelInfo,
      weekKey: evaluated.weekKey,
      weekActiveDays: evaluated.weekActiveDays,
      weekTargetDays: evaluated.weekTargetDays,
      weekTargetMet: evaluated.weekTargetMet,
    },
    streaks: {
      checkIn: evaluated.checkInStreak,
      workout: evaluated.workoutStreak,
      habits: evaluated.habitStreaks,
    },
    achievements,
    unseenAchievements,
    recentXp: xpTransactions,
  };
}
