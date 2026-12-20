export const HABIT_CATEGORIES = [
  { value: 'Fitness', label: 'Fitness', badge: 'sage' },
  { value: 'Mental', label: 'Mental', badge: 'lavender' },
  { value: 'Academic', label: 'Academic', badge: 'neutral' },
  { value: 'AI_ML', label: 'AI/ML', badge: 'skysoft' },
  { value: 'Personal', label: 'Personal', badge: 'amber' },
];

export const WEEKDAY_LABELS = [
  { value: 0, short: 'Sun', full: 'Sunday' },
  { value: 1, short: 'Mon', full: 'Monday' },
  { value: 2, short: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'Thu', full: 'Thursday' },
  { value: 5, short: 'Fri', full: 'Friday' },
  { value: 6, short: 'Sat', full: 'Saturday' },
];

export function getCategoryMeta(category) {
  return (
    HABIT_CATEGORIES.find((c) => c.value === category) || {
      value: category || 'Personal',
      label: category === 'AI_ML' ? 'AI/ML' : category || 'Personal',
      badge: 'neutral',
    }
  );
}

export function formatScheduleLabel(schedule) {
  if (!schedule || schedule.type === 'DAILY') return 'Daily';
  if (schedule.type === 'CUSTOM' && schedule.intervalDays) {
    return schedule.intervalDays === 1
      ? 'Every day'
      : `Every ${schedule.intervalDays} days`;
  }
  const days = Array.isArray(schedule.daysOfWeek) ? schedule.daysOfWeek : [];
  if (days.length === 0) return 'Custom';
  if (days.length === 7) return 'Daily';
  return days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_LABELS.find((w) => w.value === d)?.short || d)
    .join(' · ');
}

export function getLocalTodayIso(timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
