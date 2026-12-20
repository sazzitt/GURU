import {
  formatDateInTimezone,
  isHabitScheduledOnDate,
  parseIsoDateUtc,
} from './habitLogic.js';

export const STREAK_TIMEZONE = 'Asia/Kolkata';
export const XP_PER_LEVEL = 250;
export const WEEKLY_TARGET_DAYS = 5;

export const XP_RULES = Object.freeze({
  HABIT_COMPLETION: 10,
  WORKOUT_COMPLETION: 20,
  STUDY_SESSION: 15,
  AI_ML_LESSON: 20,
  DAILY_CHECK_IN: 10,
  WEEKLY_TARGET: 50,
});

export const ACHIEVEMENT_DEFS = Object.freeze([
  {
    code: 'FIRST_STEP',
    title: 'First Step',
    description: 'Complete your first habit or daily check-in.',
    category: 'Consistency',
    accent: 'sage',
    target: 1,
    metric: 'firstAction',
  },
  {
    code: 'WARRIOR_7',
    title: '7-Day Warrior',
    description: 'Reach a 7-day daily check-in streak.',
    category: 'Streaks',
    accent: 'lavender',
    target: 7,
    metric: 'bestCheckInStreak',
  },
  {
    code: 'CONSISTENT_30',
    title: '30-Day Consistent',
    description: 'Reach a 30-day daily check-in streak.',
    category: 'Streaks',
    accent: 'sage',
    target: 30,
    metric: 'bestCheckInStreak',
  },
  {
    code: 'FITNESS_STARTER',
    title: 'Fitness Starter',
    description: 'Complete 5 workouts / Fitness habits.',
    category: 'Fitness',
    accent: 'sage',
    target: 5,
    metric: 'fitnessCompletions',
  },
  {
    code: 'CODE_EXPLORER',
    title: 'Code Explorer',
    description: 'Complete 5 AI/ML lessons.',
    category: 'AI/ML',
    accent: 'skysoft',
    target: 5,
    metric: 'aimlCompletions',
  },
  {
    code: 'ACADEMIC_CHAMPION',
    title: 'Academic Champion',
    description: 'Complete 10 Academic study sessions.',
    category: 'Academic',
    accent: 'lavender',
    target: 10,
    metric: 'academicCompletions',
  },
]);

export function getTodayKolkata(now = new Date()) {
  return formatDateInTimezone(now, STREAK_TIMEZONE);
}

export function addDaysIso(isoDate, deltaDays) {
  const dt = parseIsoDateUtc(isoDate);
  if (!dt) return null;
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIsoWeekKey(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  if (!dt) return null;
  // ISO-8601 week (Monday=1 .. Sunday=7)
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt - yearStart) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getIsoWeekDates(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  if (!dt) return [];
  const dayNum = dt.getUTCDay() || 7; // Mon=1 .. Sun=7
  const mondayIso = addDaysIso(isoDate, -(dayNum - 1));
  return Array.from({ length: 7 }, (_, i) => addDaysIso(mondayIso, i));
}

export function mapHabitCategoryToXp(category) {
  switch (category) {
    case 'Fitness':
      return { sourceType: 'WORKOUT_COMPLETION', amount: XP_RULES.WORKOUT_COMPLETION, label: 'Workout completion' };
    case 'Academic':
      return { sourceType: 'STUDY_SESSION', amount: XP_RULES.STUDY_SESSION, label: 'Study session' };
    case 'AI_ML':
      return { sourceType: 'AI_ML_LESSON', amount: XP_RULES.AI_ML_LESSON, label: 'AI/ML lesson' };
    default:
      return { sourceType: 'HABIT_COMPLETION', amount: XP_RULES.HABIT_COMPLETION, label: 'Habit completion' };
  }
}

export function computeLevel(totalXp) {
  const safeXp = Math.max(0, Number(totalXp) || 0);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = safeXp % XP_PER_LEVEL;
  const progressPct = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100);
  return {
    totalXp: safeXp,
    level,
    xpIntoLevel,
    xpForNextLevel: XP_PER_LEVEL,
    progressPct,
  };
}

/**
 * Compute consecutive daily check-in streak using Asia/Kolkata local dates.
 * Forgiving boundary: if today isn't checked in yet, yesterday still holds the current streak.
 */
export function computeCheckInStreak(checkInDatesIterable, todayIst) {
  const dateSet = new Set(checkInDatesIterable);
  if (dateSet.size === 0) {
    return { current: 0, longest: 0, totalDays: 0, lastDate: null };
  }

  const sorted = [...dateSet].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of sorted) {
    if (prev && addDaysIso(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prev = d;
  }

  const yesterday = addDaysIso(todayIst, -1);
  let cursor = dateSet.has(todayIst)
    ? todayIst
    : dateSet.has(yesterday)
    ? yesterday
    : null;

  let current = 0;
  while (cursor && dateSet.has(cursor)) {
    current += 1;
    cursor = addDaysIso(cursor, -1);
  }

  return {
    current,
    longest,
    totalDays: sorted.length,
    lastDate: sorted[sorted.length - 1],
  };
}

/**
 * Rest-day-aware workout streak:
 *  - Days with a completed Fitness habit increment the workout streak.
 *  - Days marked isRestDay bridge/preserve the streak (never break it and never count as missed).
 *  - Missed days (no workout and not a rest day) break the streak.
 *  - If today has neither workout nor rest day yet, checking starts from yesterday.
 */
export function computeWorkoutStreak({ fitnessCompletedDates, restDates, todayIst }) {
  const completedSet = new Set(fitnessCompletedDates);
  const restSet = new Set(restDates);

  if (completedSet.size === 0) {
    return { current: 0, longest: 0, restDaysPreserved: 0, lastCompletedDate: null };
  }

  const allDates = [...new Set([...completedSet, ...restSet])].sort();
  const earliest = allDates[0];
  const latest = todayIst > allDates[allDates.length - 1] ? todayIst : allDates[allDates.length - 1];

  // Longest run across timeline
  let longest = 0;
  let running = 0;
  let cursor = earliest;
  while (cursor <= latest) {
    if (completedSet.has(cursor)) {
      running += 1;
      if (running > longest) longest = running;
    } else if (restSet.has(cursor)) {
      // Rest day preserves continuity without artificially inflating workout count
    } else {
      running = 0;
    }
    cursor = addDaysIso(cursor, 1);
  }

  // Current streak walking backward from today (or yesterday if today isn't logged yet)
  let current = 0;
  let restDaysPreserved = 0;
  const yesterday = addDaysIso(todayIst, -1);

  let backCursor = completedSet.has(todayIst) || restSet.has(todayIst)
    ? todayIst
    : yesterday;

  // Walk backwards while day is completed or bridged by rest day
  let safety = 0;
  while (backCursor >= earliest && safety < 3660) {
    safety += 1;
    if (completedSet.has(backCursor)) {
      current += 1;
    } else if (restSet.has(backCursor)) {
      restDaysPreserved += 1;
    } else {
      break;
    }
    backCursor = addDaysIso(backCursor, -1);
  }

  const sortedCompleted = [...completedSet].sort();
  return {
    current,
    longest,
    restDaysPreserved: current > 0 ? restDaysPreserved : 0,
    lastCompletedDate: sortedCompleted[sortedCompleted.length - 1],
  };
}

/**
 * Individual habit streak that only evaluates scheduled days and respects rest days
 * for Fitness / rest-exempt habits.
 */
export function computeHabitStreak({ habit, completedDatesSet, restDatesSet, todayIst }) {
  const startDate = habit.schedule?.startDate || [...completedDatesSet].sort()[0] || todayIst;
  const upperBound =
    habit.isArchived && habit.archivedDate && habit.archivedDate < todayIst
      ? habit.archivedDate
      : todayIst;

  if (startDate > upperBound) {
    return {
      habitId: habit.id,
      label: habit.label,
      category: habit.category,
      current: 0,
      longest: 0,
      lastCompletedDate: null,
      isRestProtected: habit.category === 'Fitness' || Boolean(habit.isRestExempt),
    };
  }

  const isRestProtected = habit.category === 'Fitness' || Boolean(habit.isRestExempt);
  const completedSorted = [...completedDatesSet].sort();
  const lastCompletedDate = completedSorted.length
    ? completedSorted[completedSorted.length - 1]
    : null;

  // Walk forward for longest streak
  let longest = 0;
  let run = 0;
  let cursor = startDate;
  let safety = 0;
  while (cursor <= upperBound && safety < 3660) {
    safety += 1;
    if (isHabitScheduledOnDate(habit, cursor)) {
      if (completedDatesSet.has(cursor)) {
        run += 1;
        if (run > longest) longest = run;
      } else if (isRestProtected && restDatesSet.has(cursor)) {
        // Rest day bridges streak without breaking
      } else {
        run = 0;
      }
    }
    cursor = addDaysIso(cursor, 1);
  }

  // Walk backward for current streak
  let current = 0;
  let back = upperBound;
  safety = 0;
  while (back >= startDate && safety < 3660) {
    safety += 1;
    if (isHabitScheduledOnDate(habit, back)) {
      if (completedDatesSet.has(back)) {
        current += 1;
      } else if (isRestProtected && restDatesSet.has(back)) {
        // Rest day preserves streak
      } else if (back === todayIst) {
        // Today isn't over yet — don't prematurely zero yesterday's streak
      } else {
        break;
      }
    }
    back = addDaysIso(back, -1);
  }

  return {
    habitId: habit.id,
    label: habit.label,
    category: habit.category,
    current,
    longest,
    lastCompletedDate,
    isRestProtected,
  };
}
