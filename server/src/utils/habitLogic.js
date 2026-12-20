const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse YYYY-MM-DD as a UTC midnight Date so weekday and day-diff math
 * never drifts across local timezones or DST transitions.
 */
export function parseIsoDateUtc(isoDate) {
  if (!ISO_DATE_RE.test(String(isoDate || ''))) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function formatDateInTimezone(date = new Date(), timeZone = 'UTC') {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const map = {};
    for (const part of parts) {
      map[part.type] = part.value;
    }
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getDayOfWeekUtc(isoDate) {
  const dt = parseIsoDateUtc(isoDate);
  if (!dt) return null;
  return dt.getUTCDay(); // 0=Sun..6=Sat
}

export function diffDaysUtc(startIso, targetIso) {
  const start = parseIsoDateUtc(startIso);
  const target = parseIsoDateUtc(targetIso);
  if (!start || !target) return null;
  return Math.round((target.getTime() - start.getTime()) / MS_PER_DAY);
}

export function getMonthDates(yearMonth) {
  const match = String(yearMonth || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return [];
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return [];
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dates = [];
  for (let d = 1; d <= daysInMonth; d++) {
    dates.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return dates;
}

/**
 * Determine whether a habit was scheduled on a specific YYYY-MM-DD date.
 * Preserves historical accuracy:
 *  - Never scheduled before schedule.startDate
 *  - Never scheduled after schedule.endDate (if set)
 *  - If archived, excluded strictly AFTER archivedDate (history prior to archival stays intact!)
 */
export function isHabitScheduledOnDate(habit, isoDate) {
  const targetDt = parseIsoDateUtc(isoDate);
  if (!targetDt) return false;

  const schedule = habit.schedule || {
    type: 'DAILY',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    intervalDays: null,
    startDate: isoDate,
    endDate: null,
  };

  if (schedule.startDate && isoDate < schedule.startDate) return false;
  if (schedule.endDate && isoDate > schedule.endDate) return false;
  if (habit.isArchived && habit.archivedDate && isoDate > habit.archivedDate) return false;

  if (schedule.type === 'DAILY') {
    return true;
  }

  const dow = targetDt.getUTCDay();
  const days = Array.isArray(schedule.daysOfWeek) ? schedule.daysOfWeek : [];

  if (schedule.type === 'WEEKLY') {
    return days.includes(dow);
  }

  if (schedule.type === 'CUSTOM') {
    if (schedule.intervalDays && schedule.intervalDays >= 1) {
      const diff = diffDaysUtc(schedule.startDate, isoDate);
      return diff !== null && diff >= 0 && diff % schedule.intervalDays === 0;
    }
    return days.includes(dow);
  }

  return false;
}

/**
 * Compute accurate daily summary metrics for a single date.
 * Rest days excuse Fitness habits (or any habit flagged isRestExempt)
 * so rest days NEVER count as missed workouts.
 */
export function computeDailySummary({ habits, logsByHabitId, checkIn, isoDate }) {
  const isRestDay = Boolean(checkIn?.isRestDay);
  const isClosed = checkIn?.status === 'CLOSED';

  const scheduledItems = [];
  let completedCount = 0;
  let excusedCount = 0;
  let countedTotal = 0;

  for (const habit of habits) {
    const scheduled = isHabitScheduledOnDate(habit, isoDate);
    if (!scheduled) continue;

    const log = logsByHabitId.get(habit.id) || null;
    const completed = Boolean(log?.completed);
    const isWorkoutExempt = habit.category === 'Fitness' || Boolean(habit.isRestExempt);
    const excused = isRestDay && isWorkoutExempt && !completed;

    let dayStatus = 'pending';
    if (completed) {
      dayStatus = 'completed';
      completedCount += 1;
      countedTotal += 1;
    } else if (excused) {
      dayStatus = 'rest';
      excusedCount += 1;
    } else {
      dayStatus = isClosed ? 'missed' : 'pending';
      countedTotal += 1;
    }

    scheduledItems.push({
      id: habit.id,
      label: habit.label,
      description: habit.description ?? null,
      category: habit.category,
      timeLabel: habit.timeLabel,
      sortOrder: habit.sortOrder,
      isRestExempt: Boolean(habit.isRestExempt),
      isArchived: Boolean(habit.isArchived),
      archivedDate: habit.archivedDate ?? null,
      schedule: habit.schedule,
      scheduled: true,
      completed,
      completedAt: log?.completedAt ?? null,
      note: log?.note ?? null,
      editCount: log?.editCount ?? 0,
      dayStatus,
      excused,
    });
  }

  const missedCount = Math.max(0, countedTotal - completedCount);
  const completionPct =
    countedTotal === 0 ? null : Math.round((completedCount / countedTotal) * 100);

  return {
    date: isoDate,
    isRestDay,
    isClosed,
    scheduledCount: scheduledItems.length,
    countedTotal,
    completedCount,
    excusedCount,
    missedCount,
    completionPct,
    habits: scheduledItems,
  };
}
