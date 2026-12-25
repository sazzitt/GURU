import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { calendarApi } from '../lib/phase7Api.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SOURCE_FILTERS = [
  { id: 'ALL', label: 'All Pillars' },
  { id: 'PHYSICAL', label: 'Physical' },
  { id: 'MENTAL', label: 'Mental' },
  { id: 'COLLEGE', label: 'College' },
  { id: 'check_in', label: 'Check-in' },
  { id: 'aiml', label: 'AI/ML' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'reminder', label: 'Reminders' },
  { id: 'custom', label: 'Custom Events' },
];

function matchesSourceFilter(event, filterId) {
  if (filterId === 'ALL') return true;
  if (filterId === 'PHYSICAL') {
    return ['physical_check', 'workout_plan', 'workout_session'].includes(event.source);
  }
  if (filterId === 'MENTAL') {
    return event.source === 'mental_check';
  }
  if (filterId === 'COLLEGE') {
    return ['college_check', 'study_session', 'exam', 'assignment'].includes(event.source);
  }
  return event.source === filterId;
}

function addDaysIso(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function getMonthBounds(anchorIso) {
  const [y, m] = anchorIso.split('-').map(Number);
  const first = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const last = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start: first, end: last, year: y, monthIdx: m - 1, lastDay };
}

function getWeekBounds(anchorIso) {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  const start = addDaysIso(anchorIso, -dow);
  const end = addDaysIso(start, 6);
  return { start, end };
}

export function CalendarPage() {
  const todayIst = getLocalTodayIso('Asia/Kolkata');
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week'
  const [anchorIso, setAnchorIso] = useState(todayIst);
  const [selectedIso, setSelectedIso] = useState(todayIst);
  const [sourceFilter, setSourceFilter] = useState('ALL');

  const [feed, setFeed] = useState({ days: [], events: [], today: todayIst });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Custom event modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: todayIst,
    time: '18:00',
    category: 'Personal',
    color: 'sage',
  });

  const bounds = useMemo(
    () => (viewMode === 'month' ? getMonthBounds(anchorIso) : getWeekBounds(anchorIso)),
    [viewMode, anchorIso]
  );

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await calendarApi.getFeed(bounds.start, bounds.end);
      setFeed(res);
    } catch (err) {
      setError(err.message || 'Could not load calendar feed.');
    } finally {
      setLoading(false);
    }
  }, [bounds.start, bounds.end]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleNavigate = (dir) => {
    if (viewMode === 'month') {
      const [y, m] = anchorIso.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1 + dir, 1));
      setAnchorIso(dt.toISOString().slice(0, 10));
    } else {
      setAnchorIso(addDaysIso(anchorIso, dir * 7));
    }
  };

  const filteredEvents = useMemo(
    () =>
      sourceFilter === 'ALL'
        ? feed.events || []
        : (feed.events || []).filter((e) => matchesSourceFilter(e, sourceFilter)),
    [feed.events, sourceFilter]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const ev of filteredEvents) {
      if (!map.has(ev.date)) map.set(ev.date, []);
      map.get(ev.date).push(ev);
    }
    return map;
  }, [filteredEvents]);

  const dayMetaMap = useMemo(() => {
    const map = new Map();
    for (const d of feed.days || []) map.set(d.date, d);
    return map;
  }, [feed.days]);

  const selectedEvents = eventsByDate.get(selectedIso) || [];

  const titleLabel =
    viewMode === 'month'
      ? new Date(`${bounds.start}T00:00:00Z`).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        })
      : `${bounds.start} → ${bounds.end}`;

  const monthCells = useMemo(() => {
    if (viewMode !== 'month') return [];
    const firstDow = new Date(`${bounds.start}T00:00:00Z`).getUTCDay();
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= bounds.lastDay; d++) {
      cells.push(`${bounds.start.slice(0, 7)}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [viewMode, bounds]);

  const weekCells = useMemo(() => {
    if (viewMode !== 'week') return [];
    return Array.from({ length: 7 }, (_, i) => addDaysIso(bounds.start, i));
  }, [viewMode, bounds.start]);

  const openNewEvent = () => {
    setEditingEvent(null);
    setEventForm({
      title: '',
      description: '',
      date: selectedIso,
      time: '18:00',
      category: 'Personal',
      color: 'sage',
    });
    setEventModalOpen(true);
  };

  const openEditEvent = (ev) => {
    setEditingEvent(ev);
    setEventForm({
      title: ev.title,
      description: ev.description || '',
      date: ev.date,
      time: ev.time || '',
      category: ev.category || 'Personal',
      color: ev.color || 'sage',
    });
    setEventModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    const payload = {
      title: eventForm.title.trim(),
      description: eventForm.description.trim() || null,
      date: eventForm.date,
      time: eventForm.time || null,
      category: eventForm.category,
      color: eventForm.color,
    };
    if (editingEvent) {
      await calendarApi.updateEvent(editingEvent.rawId, payload);
    } else {
      await calendarApi.createEvent(payload);
    }
    setEventModalOpen(false);
    await loadFeed();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Asia/Kolkata Schedule"
        title="Calendar"
        description="Unified month & week view across workouts, exams, assignments, AI/ML sessions, reminders, and custom events."
        badge={<Badge variant="sage">IST · Live Feed</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/34 bg-white/12 backdrop-blur-md p-1">
              {['month', 'week'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                    viewMode === m ? 'bg-[#289652]/28 text-[#8CF5B2]' : 'text-white/90'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={openNewEvent}>
              <Plus className="h-3.5 w-3.5" /> Add Event
            </Button>
          </div>
        }
      />

      {/* Source Filters */}
      <div className="flex flex-wrap gap-1.5">
        {SOURCE_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSourceFilter(f.id)}
            className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
              sourceFilter === f.id
                ? 'border-[#34A85D]/50 bg-[#289652]/26 text-[#8CF5B2] font-semibold backdrop-blur-sm'
                : 'border-white/32 bg-white/12 text-white backdrop-blur-sm hover:bg-white/18'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 backdrop-blur-sm px-4 py-2.5 text-xs text-[#FFC9C9]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Calendar Grid */}
        <Card className="lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">{titleLabel}</h2>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => { setAnchorIso(todayIst); setSelectedIso(todayIst); }}>
                Today
              </Button>
              <button
                type="button"
                onClick={() => handleNavigate(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/34 bg-white/12 backdrop-blur-md hover:bg-white/18 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/34 bg-white/12 backdrop-blur-md hover:bg-white/18 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-white/68">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-xs text-white/70">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" /> Loading calendar…
            </div>
          ) : viewMode === 'month' ? (
            <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
              {monthCells.map((iso, idx) => {
                if (!iso) return <div key={`e-${idx}`} className="aspect-square" />;
                const evs = eventsByDate.get(iso) || [];
                const meta = dayMetaMap.get(iso);
                const isSelected = iso === selectedIso;
                const isToday = iso === todayIst;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedIso(iso)}
                    className={`flex min-h-[72px] flex-col justify-between rounded-xl border p-1.5 text-left transition-all cursor-pointer sm:p-2 ${
                      isSelected
                        ? 'border-[#34A85D]/50 bg-[#289652]/24 backdrop-blur-sm'
                        : isToday
                        ? 'border-[#34A85D]/38 bg-white/11 backdrop-blur-sm'
                        : 'border-white/24 bg-white/12 backdrop-blur-sm hover:bg-white/14'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-bold tabular-nums text-white">
                        {Number(iso.slice(8))}
                      </span>
                      {meta?.completionPct !== null && meta?.completionPct !== undefined && (
                        <span className="text-[10px] font-semibold text-[#7CF0A6] tabular-nums">
                          {meta.completionPct}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {evs.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={`h-1.5 w-1.5 rounded-full ${
                            ev.color === 'lavender'
                              ? 'bg-[#7C67C4]'
                              : ev.color === 'skysoft'
                              ? 'bg-[#467FC0]'
                              : ev.color === 'amber'
                              ? 'bg-[#C48B2B]'
                              : 'bg-[#3D8E66]'
                          }`}
                        />
                      ))}
                      {evs.length > 3 && (
                        <span className="text-[9px] font-semibold text-white/70">+{evs.length - 3}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-7">
              {weekCells.map((iso) => {
                const evs = eventsByDate.get(iso) || [];
                const meta = dayMetaMap.get(iso);
                const isSelected = iso === selectedIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedIso(iso)}
                    className={`flex min-h-[180px] flex-col gap-1.5 rounded-xl border p-2.5 text-left cursor-pointer ${
                      isSelected ? 'border-[#34A85D]/50 bg-[#289652]/24 backdrop-blur-sm' : 'border-white/26 bg-white/12 backdrop-blur-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-white/20 pb-1">
                      <span className="text-xs font-bold tabular-nums">{iso.slice(5)}</span>
                      {meta?.completionPct != null && (
                        <span className="text-[10px] font-semibold text-[#7CF0A6]">{meta.completionPct}%</span>
                      )}
                    </div>
                    {evs.length === 0 ? (
                      <span className="text-[10px] text-white/65">Clear</span>
                    ) : (
                      evs.map((ev) => (
                        <div key={ev.id} className="truncate rounded-md border border-white/28 bg-white/10 px-1.5 py-1 text-[10px] font-medium text-white">
                          {ev.time ? `${ev.time} ` : ''}{ev.title}
                        </div>
                      ))
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Day Agenda Panel */}
        <Card className="lg:col-span-4 space-y-4">
          <SectionHeader
            title={selectedIso}
            subtitle={selectedIso === todayIst ? 'Today (Asia/Kolkata)' : 'Selected day agenda'}
            right={<CalendarDays className="h-4 w-4 text-[#7CF0A6]" />}
          />
          {selectedEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/34 bg-white/12 backdrop-blur-sm p-6 text-center text-xs text-white/75">
              No items scheduled for {selectedIso}.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {selectedEvents.map((ev) => (
                <li key={ev.id} className="rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-3 text-xs space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-white">{ev.title}</p>
                    <Badge variant={ev.color || 'neutral'}>{ev.source.replace('_', ' ')}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-white/76">
                    <span className="inline-flex items-center gap-1">
                      {ev.time && <Clock className="h-3 w-3" />}
                      {ev.time ? `${ev.time} · ` : ''}{ev.meta}
                    </span>
                    {ev.editable && (
                      <div className="flex gap-1">
                        <button type="button" onClick={() => openEditEvent(ev)} className="p-1 hover:text-white cursor-pointer">
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await calendarApi.deleteEvent(ev.rawId);
                            await loadFeed();
                          }}
                          className="p-1 text-[#FFA3A3] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Custom Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#18211C]/30 backdrop-blur-[2px]" onClick={() => setEventModalOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-[28px] glass-modal p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                {editingEvent ? 'Edit Custom Event' : 'New Custom Event'}
              </h3>
              <button type="button" onClick={() => setEventModalOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4 text-white/76" />
              </button>
            </div>
            <form onSubmit={handleSaveEvent} className="space-y-3">
              <input
                required
                placeholder="Event title"
                value={eventForm.title}
                onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="date"
                  required
                  value={eventForm.date}
                  onChange={(e) => setEventForm((p) => ({ ...p, date: e.target.value }))}
                  className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                />
                <input
                  type="time"
                  value={eventForm.time}
                  onChange={(e) => setEventForm((p) => ({ ...p, time: e.target.value }))}
                  className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={eventForm.category}
                  onChange={(e) => setEventForm((p) => ({ ...p, category: e.target.value }))}
                  className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                >
                  <option value="Personal">Personal</option>
                  <option value="Fitness">Fitness</option>
                  <option value="Mental">Mental</option>
                  <option value="Academic">Academic</option>
                  <option value="AI_ML">AI/ML</option>
                </select>
                <select
                  value={eventForm.color}
                  onChange={(e) => setEventForm((p) => ({ ...p, color: e.target.value }))}
                  className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                >
                  <option value="sage">Green</option>
                  <option value="lavender">Lavender</option>
                  <option value="skysoft">Blue</option>
                  <option value="amber">Amber</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Notes (optional)"
                value={eventForm.description}
                onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="secondary" onClick={() => setEventModalOpen(false)}>Cancel</Button>
                <Button type="submit">{editingEvent ? 'Save Changes' : 'Create Event'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
