import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { HABIT_CATEGORIES, WEEKDAY_LABELS } from '../../lib/habitConstants.js';

export function HabitModal({ open, onClose, onSave, initialHabit = null, defaultDate }) {
  const isEdit = Boolean(initialHabit);

  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Fitness');
  const [timeLabel, setTimeLabel] = useState('07:00 AM');
  const [scheduleType, setScheduleType] = useState('DAILY');
  const [daysOfWeek, setDaysOfWeek] = useState([1, 3, 5]);
  const [customMode, setCustomMode] = useState('interval'); // 'interval' | 'days'
  const [intervalDays, setIntervalDays] = useState(2);
  const [startDate, setStartDate] = useState(defaultDate || '');
  const [isRestExempt, setIsRestExempt] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialHabit) {
      setLabel(initialHabit.label || '');
      setDescription(initialHabit.description || '');
      setCategory(initialHabit.category || 'Personal');
      setTimeLabel(initialHabit.timeLabel || 'Anytime');
      const sched = initialHabit.schedule || { type: 'DAILY' };
      setScheduleType(sched.type || 'DAILY');
      setDaysOfWeek(
        Array.isArray(sched.daysOfWeek) && sched.daysOfWeek.length > 0
          ? sched.daysOfWeek
          : [1, 3, 5]
      );
      if (sched.type === 'CUSTOM' && sched.intervalDays) {
        setCustomMode('interval');
        setIntervalDays(sched.intervalDays);
      } else {
        setCustomMode('days');
        setIntervalDays(2);
      }
      setStartDate(sched.startDate || defaultDate || '');
      setIsRestExempt(Boolean(initialHabit.isRestExempt));
    } else {
      setLabel('');
      setDescription('');
      setCategory('Fitness');
      setTimeLabel('07:00 AM');
      setScheduleType('DAILY');
      setDaysOfWeek([1, 3, 5]);
      setCustomMode('interval');
      setIntervalDays(2);
      setStartDate(defaultDate || new Date().toISOString().slice(0, 10));
      setIsRestExempt(true);
    }
  }, [open, initialHabit, defaultDate]);

  if (!open) return null;

  const toggleDay = (dayVal) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayVal)
        ? prev.filter((d) => d !== dayVal)
        : [...prev, dayVal].sort((a, b) => a - b)
    );
  };

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    if (!isEdit) {
      setIsRestExempt(nextCat === 'Fitness');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (label.trim().length < 2) {
      setError('Habit name must be at least 2 characters.');
      return;
    }

    if (
      (scheduleType === 'WEEKLY' || (scheduleType === 'CUSTOM' && customMode === 'days')) &&
      daysOfWeek.length === 0
    ) {
      setError('Select at least one day of the week.');
      return;
    }

    const schedule = {
      type: scheduleType,
      startDate: startDate || defaultDate,
      ...(scheduleType === 'WEEKLY' ? { daysOfWeek } : {}),
      ...(scheduleType === 'CUSTOM' && customMode === 'interval'
        ? { intervalDays: Math.max(1, Number(intervalDays) || 1), daysOfWeek: [] }
        : {}),
      ...(scheduleType === 'CUSTOM' && customMode === 'days'
        ? { daysOfWeek, intervalDays: null }
        : {}),
    };

    setSubmitting(true);
    try {
      await onSave({
        label: label.trim(),
        description: description.trim() || null,
        category,
        timeLabel: timeLabel.trim() || 'Anytime',
        isRestExempt,
        schedule,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save habit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#18211C]/30 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-[28px] glass-modal p-6 max-h-[92vh] overflow-y-auto">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#18211C]">
              {isEdit ? 'Edit Habit' : 'Create New Habit'}
            </h2>
            <p className="text-xs text-[#78877F]">
              Scheduled habits automatically calculate your daily completion %.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#607067] hover:bg-[#F2F5F3] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#3F4E46]">
              Habit name
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., 45 min strength training"
              className="w-full rounded-xl border border-white/44 bg-white/14 px-3.5 py-2.5 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#3F4E46]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2.5 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#3F4E46]">
                Preferred time
              </label>
              <input
                type="text"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                placeholder="07:00 AM or Anytime"
                className="w-full rounded-xl border border-white/44 bg-white/14 px-3.5 py-2.5 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#3F4E46]">
              Notes (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short cue or target definition"
              className="w-full rounded-xl border border-white/44 bg-white/14 px-3.5 py-2 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none"
            />
          </div>

          {/* Schedule Builder */}
          <div className="space-y-3 rounded-xl border border-white/42 bg-white/12 backdrop-blur-md p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#3F4E46]">Schedule</p>
              <div className="inline-flex rounded-lg border border-white/44 bg-white/14 p-0.5 backdrop-blur-md">
                {['DAILY', 'WEEKLY', 'CUSTOM'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setScheduleType(type)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      scheduleType === type
                        ? 'bg-[#E5F7EC]/38 text-[#0F4222]'
                        : 'text-[#607067] hover:text-[#18211C]'
                    }`}
                  >
                    {type === 'DAILY' ? 'Daily' : type === 'WEEKLY' ? 'Weekly' : 'Custom'}
                  </button>
                ))}
              </div>
            </div>

            {scheduleType === 'WEEKLY' && (
              <div>
                <p className="mb-2 text-[11px] text-[#78877F]">Repeat on selected weekdays</p>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAY_LABELS.map((day) => {
                    const active = daysOfWeek.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleDay(day.value)}
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#34A85D]/60 bg-[#E5F7EC]/34 text-[#0F4222]'
                            : 'border-white/42 bg-white/14 text-[#1E2C24]'
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {scheduleType === 'CUSTOM' && (
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomMode('interval')}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      customMode === 'interval'
                        ? 'border-[#467FC0]/60 bg-[#E6F2FE]/34 text-[#163D6B]'
                        : 'border-white/42 bg-white/14 text-[#1E2C24]'
                    }`}
                  >
                    Every N days
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomMode('days')}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      customMode === 'days'
                        ? 'border-[#467FC0]/60 bg-[#E6F2FE]/34 text-[#163D6B]'
                        : 'border-white/42 bg-white/14 text-[#1E2C24]'
                    }`}
                  >
                    Specific days
                  </button>
                </div>

                {customMode === 'interval' ? (
                  <div className="flex items-center gap-2 text-xs text-[#4E5D55]">
                    <span>Every</span>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={intervalDays}
                      onChange={(e) => setIntervalDays(e.target.value)}
                      className="w-16 rounded-lg border border-white/44 bg-white/14 px-2.5 py-1.5 text-center font-semibold text-[#0E1812] tabular-nums"
                    />
                    <span>day(s) starting from start date</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAY_LABELS.map((day) => {
                      const active = daysOfWeek.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => toggleDay(day.value)}
                          className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#467FC0]/60 bg-[#E6F2FE]/34 text-[#163D6B]'
                              : 'border-white/42 bg-white/14 text-[#1E2C24]'
                          }`}
                        >
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#607067]">
                  Start date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-white/44 bg-white/14 px-2.5 py-1.5 text-xs text-[#0E1812]"
                />
              </div>
              <label className="flex items-center gap-2 self-end pb-1.5 text-xs text-[#4E5D55] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRestExempt}
                  onChange={(e) => setIsRestExempt(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#3D8E66]"
                />
                <span>Exempt on rest days</span>
              </label>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#F3DADA] bg-[#FCF1F1] px-3 py-2 text-xs text-[#9A3A3A]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Habit'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
