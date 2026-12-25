import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Edit3,
  Loader2,
  Moon,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import {
  formatScheduleLabel,
  getCategoryMeta,
  HABIT_CATEGORIES,
} from '../../lib/habitConstants.js';

export function HabitManagerCard({
  habits = [],
  loading = false,
  error = '',
  showArchived = false,
  onToggleShowArchived,
  onAdd,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
  onToggleComplete,
  isRestDay = false,
  isLocked = false,
}) {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [busyIds, setBusyIds] = useState(() => new Set());
  const inFlightRef = useRef(new Set());

  const filtered = useMemo(() => {
    return habits.filter((h) => {
      if (categoryFilter !== 'ALL' && h.category !== categoryFilter) return false;
      return true;
    });
  }, [habits, categoryFilter]);

  const handleToggle = async (habit) => {
    if (isLocked || habit.isArchived || !habit.scheduled) return;
    // Prevent duplicate concurrent requests on repeated rapid clicks
    if (inFlightRef.current.has(habit.id)) return;
    inFlightRef.current.add(habit.id);
    setBusyIds(new Set(inFlightRef.current));
    try {
      await onToggleComplete(habit, !habit.completed);
    } finally {
      inFlightRef.current.delete(habit.id);
      setBusyIds(new Set(inFlightRef.current));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
              categoryFilter === 'ALL'
                ? 'glass-pill-active font-semibold'
                : 'border-white/42 bg-white/14 text-[#1A261F] hover:bg-white/30 backdrop-blur-md'
            }`}
          >
            All
          </button>
          {HABIT_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategoryFilter(cat.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                categoryFilter === cat.value
                  ? 'glass-pill-active font-semibold'
                  : 'border-white/42 bg-white/14 text-[#1A261F] hover:bg-white/30 backdrop-blur-md'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleShowArchived}
            className="text-[11px] font-semibold text-[#607067] hover:text-[#18211C] cursor-pointer"
          >
            {showArchived ? 'Hide Archived' : 'Show Archived'}
          </button>
          <Button size="sm" onClick={onAdd}>
            <Plus className="h-3.5 w-3.5" />
            New Habit
          </Button>
        </div>
      </div>

      {isRestDay && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#F0EBFE]/26 backdrop-blur-md px-3 py-2 text-xs text-[#34216F]">
          <Moon className="h-3.5 w-3.5 shrink-0" />
          <span>
            Rest day active — Fitness and rest-exempt habits do not count as missed today.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#F3DADA] bg-[#FCF1F1] px-3 py-2 text-xs text-[#9A3A3A]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-10 text-xs text-[#78877F]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" />
          Loading habits…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/44 bg-white/10 backdrop-blur-md px-4 py-8 text-center">
          <p className="text-sm font-medium text-[#4E5D55]">
            {habits.length === 0
              ? 'No habits yet — add your first daily, weekly, or custom habit.'
              : 'No habits match this category filter.'}
          </p>
          {habits.length === 0 && (
            <Button size="sm" className="mt-3" onClick={onAdd}>
              <Plus className="h-3.5 w-3.5" />
              Create first habit
            </Button>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((habit) => {
            const cat = getCategoryMeta(habit.category);
            const busy = busyIds.has(habit.id);
            const excused = Boolean(habit.excused);
            const offSchedule = !habit.scheduled && !habit.isArchived;

            return (
              <li
                key={habit.id}
                className={`group flex items-start gap-3 rounded-2xl border px-3.5 py-3 backdrop-blur-md transition-all ${
                  habit.isArchived
                    ? 'border-white/32 bg-white/10 opacity-75'
                    : habit.completed
                    ? 'border-white/48 bg-[#E6F8ED]/24 shadow-[inset_0_1px_0_rgba(255,255,255,0.50)]'
                    : excused
                    ? 'border-white/48 bg-[#F1ECFE]/24 shadow-[inset_0_1px_0_rgba(255,255,255,0.50)]'
                    : offSchedule
                    ? 'border-white/34 bg-white/10'
                    : 'border-white/40 bg-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.46)] hover:border-white/64 hover:bg-white/26'
                }`}
              >
                <button
                  type="button"
                  disabled={busy || isLocked || habit.isArchived || !habit.scheduled}
                  onClick={() => handleToggle(habit)}
                  aria-label={`Mark ${habit.label} as ${habit.completed ? 'incomplete' : 'complete'}`}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                    habit.completed
                      ? 'border-[#3D8E66] bg-[#3D8E66] text-white'
                      : excused
                      ? 'border-[#C9BDE8] bg-[#F0ECFB] text-[#6651AD]'
                      : 'border-white/55 bg-white/24 hover:border-[#5BB97C]'
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : habit.completed ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                  ) : excused ? (
                    <Moon className="h-3 w-3" />
                  ) : null}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-sm font-medium leading-snug ${
                        habit.completed
                          ? 'text-[#61756A] line-through decoration-[#A6BFB1]'
                          : 'text-[#18211C]'
                      }`}
                    >
                      {habit.label}
                    </p>
                    <Badge variant={cat.badge}>{cat.label}</Badge>
                    {excused && <Badge variant="lavender">Rest day</Badge>}
                    {offSchedule && <Badge variant="neutral">Not scheduled</Badge>}
                    {habit.isArchived && (
                      <Badge variant="neutral">
                        Archived{habit.archivedDate ? ` · ${habit.archivedDate}` : ''}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#78877F]">
                    {habit.timeLabel} · {formatScheduleLabel(habit.schedule)}
                    {habit.description ? ` · ${habit.description}` : ''}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1 opacity-100 sm:opacity-75 sm:group-hover:opacity-100">
                  {!habit.isArchived ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onEdit(habit)}
                        title="Edit habit"
                        aria-label={`Edit ${habit.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[#607067] hover:bg-[#EFF3F0] hover:text-[#18211C] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onArchive(habit)}
                        title="Archive habit"
                        aria-label={`Archive ${habit.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[#607067] hover:bg-[#EFF3F0] hover:text-[#18211C] cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRestore(habit)}
                      title="Restore habit"
                      aria-label={`Restore ${habit.label}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#0F4222] hover:bg-[#E5F7EC]/30 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(habit)}
                    title="Delete habit"
                    aria-label={`Delete ${habit.label}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9A3A3A] hover:bg-[#FCF1F1] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
