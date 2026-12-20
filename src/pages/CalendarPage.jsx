import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  Lock,
  Moon,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { historyApi } from '../lib/habitsApi.js';
import { getCategoryMeta, getLocalTodayIso } from '../lib/habitConstants.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatYearMonth(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getHeatmapBg(day) {
  if (!day) return 'bg-[#FAFBF9] border-[#ECEFEC]';
  if (day.isRestDay && day.completionPct === null) return 'bg-[#F5F3FD] border-[#DDD4F7]';
  if (day.scheduledCount === 0) return 'bg-[#FAFBF9] border-[#ECEFEC]';
  if (day.completionPct === 100) return 'bg-[#DFF3E7] border-[#9FD3B5]';
  if (day.completionPct >= 60) return 'bg-[#EFF8F3] border-[#CBE5D6]';
  if (day.completionPct > 0) return 'bg-[#F7F9F8] border-[#D5DDD8]';
  return 'bg-white border-[#E7ECE9]';
}

export function CalendarPage() {
  const { user } = useAuth();
  const initialToday = getLocalTodayIso(user?.timezone);
  const [todayIso, setTodayIso] = useState(initialToday);
  const [viewDate, setViewDate] = useState(() => {
    const [y, m] = initialToday.split('-').map(Number);
    return new Date(y, m - 1, 1);
  });
  const [selectedIso, setSelectedIso] = useState(initialToday);
  const [monthDays, setMonthDays] = useState([]);
  const [dayDetail, setDayDetail] = useState(null);
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [loadingDay, setLoadingDay] = useState(false);
  const [error, setError] = useState('');

  const year = viewDate.getFullYear();
  const monthIdx = viewDate.getMonth();
  const yearMonth = formatYearMonth(viewDate);
  const monthLabel = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const loadMonth = useCallback(async () => {
    setLoadingMonth(true);
    setError('');
    try {
      const data = await historyApi.getCalendar(yearMonth);
      setMonthDays(data.days || []);
      if (data.today) setTodayIso(data.today);
    } catch (err) {
      setError(err.message || 'Could not load calendar history.');
    } finally {
      setLoadingMonth(false);
    }
  }, [yearMonth]);

  const loadDayDetail = useCallback(async (iso) => {
    setLoadingDay(true);
    try {
      const data = await historyApi.getDay(iso);
      setDayDetail(data);
    } catch {
      setDayDetail(null);
    } finally {
      setLoadingDay(false);
    }
  }, []);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    loadDayDetail(selectedIso);
  }, [selectedIso, loadDayDetail]);

  const dayMap = useMemo(() => {
    const map = new Map();
    for (const d of monthDays) map.set(d.date, d);
    return map;
  }, [monthDays]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, monthIdx, 1).getDay();
    const totalDays = new Date(year, monthIdx + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return cells;
  }, [year, monthIdx]);

  const handlePrevMonth = () => setViewDate(new Date(year, monthIdx - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(year, monthIdx + 1, 1));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Historical Records"
        title="Calendar & Habit History"
        description="Accurate day-by-day history based only on habits scheduled on each date. Rest days and closed days are preserved."
        badge={<Badge variant="sage">Live History API</Badge>}
      />

      {error && (
        <div className="rounded-xl border border-[#F3DADA] bg-[#FCF1F1] px-4 py-2.5 text-xs font-medium text-[#9A3A3A]">
          {error}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#607067]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-[#9FD3B5] bg-[#DFF3E7]" /> 100% done
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-[#CBE5D6] bg-[#EFF8F3]" /> Partial
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-[#DDD4F7] bg-[#F5F3FD]" /> Rest day
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3 w-3 text-[#6651AD]" /> Day closed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <FileText className="h-3 w-3 text-[#467FC0]" /> Has notes
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Monthly Grid */}
        <Card className="lg:col-span-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#18211C]">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAE7] bg-white text-[#4E5D55] hover:bg-[#F4F7F5] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAE7] bg-white text-[#4E5D55] hover:bg-[#F4F7F5] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          {loadingMonth ? (
            <div className="flex items-center justify-center py-20 text-xs text-[#78877F]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" />
              Loading {monthLabel}…
            </div>
          ) : (
            <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarCells.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="aspect-square" />;
                const iso = `${yearMonth}-${String(day).padStart(2, '0')}`;
                const info = dayMap.get(iso);
                const isSelected = iso === selectedIso;
                const isToday = iso === todayIso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedIso(iso)}
                    className={`flex aspect-square flex-col items-center justify-between rounded-xl border p-1.5 transition-all cursor-pointer sm:p-2 ${getHeatmapBg(
                      info
                    )} ${isSelected ? 'ring-2 ring-[#2F7552] ring-offset-1' : ''} ${
                      isToday ? 'border-[#2F7552]' : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`text-[11px] font-semibold tabular-nums sm:text-xs ${
                          isToday ? 'text-[#2F7552]' : 'text-[#18211C]'
                        }`}
                      >
                        {day}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {info?.isClosed && <Lock className="h-2.5 w-2.5 text-[#6651AD]" />}
                        {info?.hasNotes && <FileText className="h-2.5 w-2.5 text-[#467FC0]" />}
                      </div>
                    </div>

                    <div className="w-full text-center">
                      {info?.isRestDay && info?.completionPct === null ? (
                        <Moon className="mx-auto h-3.5 w-3.5 text-[#6651AD]" />
                      ) : info && info.scheduledCount > 0 && info.completionPct !== null ? (
                        <span className="text-[10px] font-bold text-[#265D42] tabular-nums sm:text-[11px]">
                          {info.completionPct}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#9AA69F]">—</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Selected Day History Detail */}
        <Card className="flex flex-col lg:col-span-4">
          <SectionHeader
            title={selectedIso}
            subtitle={selectedIso === todayIso ? 'Today' : 'Historical snapshot'}
            right={<CalendarDays className="h-4 w-4 text-[#3D8E66]" />}
          />

          {loadingDay ? (
            <div className="flex items-center justify-center py-12 text-xs text-[#78877F]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" />
              Loading day…
            </div>
          ) : !dayDetail ? (
            <p className="text-xs text-[#78877F]">Could not load details for {selectedIso}.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {dayDetail.summary?.isRestDay && <Badge variant="lavender">Rest Day</Badge>}
                {dayDetail.summary?.isClosed ? (
                  <Badge variant="neutral">Closed</Badge>
                ) : (
                  <Badge variant="sage">Open</Badge>
                )}
                <span className="text-xs font-semibold text-[#18211C] tabular-nums">
                  {dayDetail.summary?.completedCount ?? 0} / {dayDetail.summary?.countedTotal ?? 0}{' '}
                  counted
                </span>
              </div>

              {/* Scheduled Habits Breakdown */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                  Scheduled Habits
                </p>
                {dayDetail.summary?.habits?.length > 0 ? (
                  <ul className="space-y-2">
                    {dayDetail.summary.habits.map((h) => {
                      const cat = getCategoryMeta(h.category);
                      return (
                        <li
                          key={h.id}
                          className="flex items-start justify-between gap-2 rounded-xl border border-[#ECEFEC] bg-[#FAFBF9] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[#18211C]">{h.label}</p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <Badge variant={cat.badge}>{cat.label}</Badge>
                              {h.isArchived && <Badge variant="neutral">Archived later</Badge>}
                            </div>
                          </div>
                          <span className="shrink-0 font-semibold">
                            {h.dayStatus === 'completed' ? (
                              <CheckCircle2 className="h-4 w-4 text-[#2F7552]" />
                            ) : h.dayStatus === 'rest' ? (
                              <Badge variant="lavender">Rest</Badge>
                            ) : h.dayStatus === 'missed' ? (
                              <Badge variant="rose">Missed</Badge>
                            ) : (
                              <Badge variant="neutral">Pending</Badge>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#DCE3DF] bg-[#FAFBF9] p-4 text-center text-xs text-[#78877F]">
                    No habits scheduled on this date.
                  </p>
                )}
              </div>

              {/* Notes snapshot */}
              {(dayDetail.checkIn?.notes || dayDetail.checkIn?.reflection) && (
                <div className="rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-[#18211C]">Daily Notes</p>
                  {dayDetail.checkIn.notes && (
                    <p className="text-[#4E5D55] whitespace-pre-wrap">{dayDetail.checkIn.notes}</p>
                  )}
                  {dayDetail.checkIn.reflection && (
                    <p className="text-[#607067] italic">“{dayDetail.checkIn.reflection}”</p>
                  )}
                </div>
              )}

              <Link
                to="/check-in"
                className="inline-flex w-full items-center justify-center rounded-xl border border-[#DCE3DF] bg-white px-3 py-2 text-xs font-semibold text-[#2F7552] hover:bg-[#EFF8F3]"
              >
                Open in Daily Check-in
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
