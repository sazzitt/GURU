import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  Flame,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { aimlApi } from '../lib/learningApi.js';
import { useGamificationToast } from '../context/GamificationToastContext.jsx';

const PHASE_META = {
  1: {
    short: 'Phase 1 · Days 1–30',
    title: 'Python & Data Foundations',
    skills: 'Python, NumPy, Pandas, Matplotlib & EDA',
    variant: 'sage',
    activeTile: 'border-[#7CF0A6]/55 bg-[#289652]/24',
  },
  2: {
    short: 'Phase 2 · Days 31–60',
    title: 'Classical Machine Learning',
    skills: 'Regression, Classification, Random Forest, KNN & Evaluation',
    variant: 'lavender',
    activeTile: 'border-[#CFC2FF]/55 bg-[#7C63D1]/24',
  },
  3: {
    short: 'Phase 3 · Days 61–90',
    title: 'Pipelines, FastAPI & Finale',
    skills: 'Feature Engineering, Pipelines, Model Saving, FastAPI & Final Project',
    variant: 'skysoft',
    activeTile: 'border-[#8CC8FF]/55 bg-[#3C86CE]/24',
  },
};

export function AiMlChallengePage() {
  const { notifyGamification } = useGamificationToast();
  const [challenge, setChallenge] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [filterPhase, setFilterPhase] = useState(1); // 1 | 2 | 3 | 'missed' | 'milestones'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pauseReason, setPauseReason] = useState('Semester exams');
  const [newResource, setNewResource] = useState({ label: '', url: '' });

  const [dayNotes, setDayNotes] = useState('');
  const [dayMins, setDayMins] = useState(0);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await aimlApi.getChallenge();
      setChallenge(data.challenge);
      setMetrics(data.metrics);
      const activeDay =
        data.challenge.days.find((d) => d.dayNumber === selectedDayNum) ||
        data.challenge.days.find((d) => !d.completed) ||
        data.challenge.days[0];
      if (activeDay) {
        setSelectedDayNum(activeDay.dayNumber);
        setDayNotes(activeDay.notes || '');
        setDayMins(activeDay.learningMins || 0);
      }
    } catch (err) {
      setError(err.message || 'Could not load AI/ML 90-Day Challenge.');
    } finally {
      setLoading(false);
    }
  }, [selectedDayNum]);

  useEffect(() => {
    loadChallenge();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectDay = (day) => {
    setSelectedDayNum(day.dayNumber);
    setDayNotes(day.notes || '');
    setDayMins(day.learningMins || 0);
    setFilterPhase((prev) =>
      prev === 'missed' || prev === 'milestones' ? prev : day.phase
    );
  };

  const handleUpdateDay = async (dayNumber, payload, msg) => {
    setSaving(true);
    setError('');
    try {
      const res = await aimlApi.updateDay(dayNumber, payload);
      if (res.gamification) notifyGamification(res.gamification);
      setChallenge((prev) => ({
        ...prev,
        days: prev.days.map((d) => (d.dayNumber === dayNumber ? res.day : d)),
      }));
      setMetrics(res.metrics);
      if (msg) flash(msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const isPaused = challenge?.status === 'PAUSED';
  const days = useMemo(() => challenge?.days || [], [challenge]);
  const selectedDay = days.find((d) => d.dayNumber === selectedDayNum) || days[0];
  const missedSet = useMemo(
    () => new Set((metrics?.missedDays || []).map((m) => m.dayNumber)),
    [metrics]
  );

  const nextPendingDay = useMemo(
    () => days.find((d) => !d.completed) || null,
    [days]
  );

  const visibleDays = useMemo(() => {
    let list = days;
    if (filterPhase === 'missed') {
      list = days.filter((d) => missedSet.has(d.dayNumber));
    } else if (filterPhase === 'milestones') {
      list = days.filter((d) => d.isProjectMilestone);
    } else {
      list = days.filter((d) => d.phase === filterPhase);
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.summary?.toLowerCase().includes(q) ||
        `day ${d.dayNumber}`.includes(q)
    );
  }, [days, filterPhase, missedSet, searchQuery]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Pillar 04 · Deep Technical Track" title="AI/ML 90-Day Challenge" />
        <Card className="flex items-center justify-center py-20 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#8CC8FF]" />
          Loading 90-day curriculum…
        </Card>
      </div>
    );
  }

  const selectedTasks = selectedDay?.tasks || [];
  const selectedDoneTasks = selectedTasks.filter((t) => t.completed).length;
  const selectedTaskPct =
    selectedTasks.length > 0 ? Math.round((selectedDoneTasks / selectedTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 04 · Structured 90-Day Curriculum"
        title="AI/ML 90-Day Challenge"
        description="Task-based mastery roadmap from Python fundamentals to FastAPI deployment. Pause cleanly during exams without losing progress."
        badge={
          <Badge variant={isPaused ? 'amber' : 'skysoft'} dot>
            {isPaused ? 'Paused for Exams' : 'Active · +20 XP / Day'}
          </Badge>
        }
        actions={
          isPaused ? (
            <Button
              onClick={async () => {
                const res = await aimlApi.resume();
                setChallenge(res.challenge);
                setMetrics(res.metrics);
                flash('Challenge resumed.');
              }}
            >
              <Play className="h-4 w-4" /> Resume Challenge
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
                placeholder="Pause reason"
                className="hidden rounded-xl border border-white/34 bg-white/12 px-3 py-1.5 text-xs sm:block"
              />
              <Button
                variant="secondary"
                onClick={async () => {
                  const res = await aimlApi.pause(pauseReason);
                  setChallenge(res.challenge);
                  setMetrics(res.metrics);
                  flash('Challenge paused — all history preserved.');
                }}
              >
                <Pause className="h-4 w-4" /> Pause for Exams
              </Button>
            </div>
          )
        }
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#7CF0A6]/42 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#FFC9C9]">
          {error}
        </div>
      )}

      {isPaused && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#FFD28A]/42 bg-[#C48B2B]/26 backdrop-blur-sm px-4 py-3 text-xs text-[#FFE1A8]">
          <Pause className="h-4 w-4 shrink-0" />
          <span>
            Challenge is paused ({challenge.pauseReason || 'Exam break'}). Historical progress is preserved and catch-up counters are frozen.
          </span>
        </div>
      )}

      {/* Hero Progress Console */}
      <Card tint="skysoft" className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="skysoft" dot>Task-Based Mastery</Badge>
            <Badge variant="sage">{metrics?.completedDays ?? 0} / 90 days done</Badge>
            {metrics?.catchUpCount > 0 && (
              <Badge variant="amber">
                <AlertTriangle className="h-3 w-3" /> {metrics.catchUpCount} catch-up
              </Badge>
            )}
          </div>
          <h2 className="font-display text-2xl font-bold text-white tabular-nums">
            {metrics?.completedTasks ?? 0} / {metrics?.totalTasks ?? 270} tasks completed
          </h2>
          <div className="flex flex-wrap gap-4 text-xs text-white/78 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#8CC8FF]" />
              {((metrics?.totalLearningMins ?? 0) / 60).toFixed(1)} hrs logged
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flag className="h-3.5 w-3.5 text-[#CFC2FF]" />
              {(metrics?.milestones || []).filter((m) => m.completed).length} / {(metrics?.milestones || []).length} milestones
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#7CF0A6]" />
              +20 XP per completed day
            </span>
          </div>
          {nextPendingDay && (
            <Button
              size="sm"
              onClick={() => selectDay(nextPendingDay)}
            >
              <Flame className="h-3.5 w-3.5" />
              Jump to Day {nextPendingDay.dayNumber}: {nextPendingDay.title.slice(0, 28)}
              {nextPendingDay.title.length > 28 ? '…' : ''}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-center lg:pr-2">
          <ProgressRing
            value={metrics?.taskCompletionPct ?? 0}
            color="#5BA3EA"
            trackColor="rgba(208, 234, 255, 0.16)"
            size={134}
            strokeWidth={11}
            sublabel="Mastery"
          />
        </div>
      </Card>

      {/* Interactive 3-Phase Roadmap Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(metrics?.phases || []).map((ps) => {
          const meta = PHASE_META[ps.phase];
          const active = filterPhase === ps.phase;
          return (
            <button
              key={ps.phase}
              type="button"
              onClick={() => setFilterPhase(ps.phase)}
              className={`card-surface card-surface-hover rounded-2xl p-4 text-left space-y-2.5 cursor-pointer ${
                active ? meta.activeTile : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant={meta.variant}>{meta.short}</Badge>
                <span className="font-display text-sm font-bold text-white tabular-nums">
                  {ps.progressPct}%
                </span>
              </div>
              <div>
                <p className="font-display text-base font-bold text-white">{meta.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-white/70">{meta.skills}</p>
              </div>
              <ProgressBar value={ps.progressPct} variant={meta.variant} height="h-2" />
              <p className="text-[11px] text-white/72 tabular-nums">
                {ps.completedDays} / 30 days completed
              </p>
            </button>
          );
        })}
      </div>

      {/* 90-Day Visual Roadmap Grid */}
      <Card>
        <SectionHeader
          title="90-Day Visual Map"
          subtitle="Click any day (1–90) to jump straight into its tasks, resources, and notes"
          right={
            <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/72">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#34B861]/80" /> Done
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#C48B2B]/65" /> Catch-up
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs border border-[#CFC2FF] bg-[#7C63D1]/45" /> Milestone
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs border border-[#8CC8FF] bg-[#3C86CE]/45" /> Selected
              </span>
            </div>
          }
        />
        <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))]">
          {days.map((d) => {
            const isSel = d.dayNumber === selectedDayNum;
            const isMissed = missedSet.has(d.dayNumber);
            let cls = 'border-white/16 bg-white/6 text-white/70 hover:bg-white/18';
            if (d.completed) {
              cls = 'border-[#7CF0A6]/60 bg-[#34B861]/68 text-white font-bold';
            } else if (isMissed) {
              cls = 'border-[#FFD28A]/55 bg-[#C48B2B]/42 text-[#FFE1A8]';
            } else if (d.isProjectMilestone) {
              cls = 'border-[#CFC2FF]/55 bg-[#7C63D1]/34 text-[#DDD4FF]';
            }
            if (isSel) {
              cls += ' ring-2 ring-[#8CC8FF] ring-offset-1 ring-offset-transparent scale-105';
            }
            return (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => selectDay(d)}
                title={`Day ${d.dayNumber}: ${d.title}${d.completed ? ' (Done)' : isMissed ? ' (Catch-up)' : ''}`}
                className={`relative flex h-8 items-center justify-center rounded-lg border text-[10.5px] tabular-nums transition-all cursor-pointer ${cls}`}
              >
                {d.dayNumber}
                {d.isProjectMilestone && !d.completed && (
                  <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-[#FFE1A8]" />
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 1, label: 'Days 1–30 · Foundations' },
          { id: 2, label: 'Days 31–60 · Classical ML' },
          { id: 3, label: 'Days 61–90 · Pipelines & FastAPI' },
          { id: 'milestones', label: `Milestones (${(metrics?.milestones || []).length})` },
          { id: 'missed', label: `Catch-up (${metrics?.catchUpCount ?? 0})` },
        ].map((tab) => (
          <button
            key={String(tab.id)}
            type="button"
            onClick={() => setFilterPhase(tab.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filterPhase === tab.id
                ? 'border-[#467FC0]/60 bg-[#3C86CE]/28 text-[#C4E4FF] backdrop-blur-sm'
                : 'border-white/24 bg-white/10 text-white/85 backdrop-blur-sm hover:bg-white/18'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Day List + Day Detail Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col gap-3 max-h-[650px]">
          <SectionHeader
            title={
              filterPhase === 'missed'
                ? 'Catch-up Queue'
                : filterPhase === 'milestones'
                ? 'Project Milestones'
                : PHASE_META[filterPhase].title
            }
            subtitle={`${visibleDays.length} day(s) shown`}
          />

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/60" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic (e.g., Pandas, FastAPI)…"
              className="w-full rounded-xl border border-white/30 bg-white/10 py-1.5 pl-8 pr-3 text-xs"
            />
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            {visibleDays.length === 0 ? (
              <p className="py-10 text-center text-xs text-white/70">
                No days match this filter right now.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {visibleDays.map((d) => {
                  const active = d.dayNumber === selectedDayNum;
                  const missed = missedSet.has(d.dayNumber);
                  const dDone = (d.tasks || []).filter((t) => t.completed).length;
                  const dTot = (d.tasks || []).length;
                  return (
                    <li key={d.dayNumber}>
                      <button
                        type="button"
                        onClick={() => selectDay(d)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-all cursor-pointer ${
                          active
                            ? 'border-[#8CC8FF]/65 bg-[#3C86CE]/26 backdrop-blur-sm'
                            : d.completed
                            ? 'border-[#7CF0A6]/36 bg-[#289652]/18 backdrop-blur-sm'
                            : missed
                            ? 'border-[#FFD28A]/36 bg-[#C48B2B]/20 backdrop-blur-sm'
                            : 'border-white/20 bg-white/8 backdrop-blur-sm hover:bg-white/14'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">
                            Day {d.dayNumber}: {d.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] text-white/65 tabular-nums">
                            {dTot > 0 && <span>{dDone}/{dTot} tasks</span>}
                            {d.learningMins > 0 && <span>{d.learningMins}m</span>}
                            {d.isProjectMilestone && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#CFC2FF]">
                                <Flag className="h-2.5 w-2.5" /> {d.milestoneLabel}
                              </span>
                            )}
                          </div>
                        </div>
                        {d.completed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7CF0A6]" />
                        ) : missed ? (
                          <Badge variant="amber">Catch-up</Badge>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        {/* Selected Day Editor */}
        {selectedDay && (
          <Card className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={PHASE_META[selectedDay.phase].variant}>
                    Day {selectedDay.dayNumber} · Phase {selectedDay.phase}
                  </Badge>
                  {selectedDay.isProjectMilestone && (
                    <Badge variant="lavender">
                      <Flag className="h-3 w-3" /> Milestone
                    </Badge>
                  )}
                  {selectedDay.completed && (
                    <Badge variant="sage">Completed</Badge>
                  )}
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-white">
                  {selectedDay.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/76">{selectedDay.summary}</p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedDay.dayNumber <= 1}
                  onClick={() => {
                    const prev = days.find((d) => d.dayNumber === selectedDay.dayNumber - 1);
                    if (prev) selectDay(prev);
                  }}
                  aria-label="Previous day"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/28 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={selectedDay.dayNumber >= days.length}
                  onClick={() => {
                    const next = days.find((d) => d.dayNumber === selectedDay.dayNumber + 1);
                    if (next) selectDay(next);
                  }}
                  aria-label="Next day"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/28 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Day Task Progress + Complete Button */}
            <div className="glass-tile rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Day Tasks ({selectedDoneTasks} / {selectedTasks.length} done · {selectedTaskPct}%)
                </span>
                <Button
                  size="sm"
                  variant={selectedDay.completed ? 'soft' : 'primary'}
                  disabled={saving}
                  onClick={() =>
                    handleUpdateDay(
                      selectedDay.dayNumber,
                      { completed: !selectedDay.completed },
                      !selectedDay.completed ? `Day ${selectedDay.dayNumber} marked complete!` : `Day ${selectedDay.dayNumber} reopened.`
                    )
                  }
                >
                  {selectedDay.completed ? 'Completed (+20 XP)' : 'Mark Day Complete'}
                </Button>
              </div>
              <ProgressBar value={selectedTaskPct} variant={selectedDay.completed ? 'sage' : 'skysoft'} height="h-2" />
              <div className="space-y-2 pt-1">
                {selectedTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      const nextTasks = selectedTasks.map((t) =>
                        t.id === task.id ? { ...t, completed: !t.completed } : t
                      );
                      handleUpdateDay(selectedDay.dayNumber, { tasks: nextTasks });
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      task.completed
                        ? 'border-[#7CF0A6]/42 bg-[#289652]/22 text-white/70 line-through'
                        : 'border-white/24 bg-white/8 text-white hover:bg-white/14'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        task.completed ? 'border-[#3D8E66] bg-[#3D8E66] text-white' : 'border-white/45'
                      }`}
                    >
                      {task.completed && <Check className="h-3 w-3" />}
                    </span>
                    <span>{task.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Resource Links */}
            <div className="space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-white/88">
                <BookOpen className="h-3.5 w-3.5 text-[#8CC8FF]" /> Resource Links
              </p>
              <ul className="space-y-1.5">
                {(selectedDay.resourceLinks || []).map((res, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2 rounded-lg border border-white/18 bg-white/8 px-3 py-1.5">
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-[#8CC8FF] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" /> {res.label}
                    </a>
                    <button
                      type="button"
                      aria-label={`Remove ${res.label}`}
                      onClick={() => {
                        const nextLinks = selectedDay.resourceLinks.filter((_, i) => i !== idx);
                        handleUpdateDay(selectedDay.dayNumber, { resourceLinks: nextLinks });
                      }}
                      className="text-[#FFA3A3]/80 hover:text-[#FFA3A3] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newResource.label || !newResource.url) return;
                  const nextLinks = [...(selectedDay.resourceLinks || []), newResource];
                  setNewResource({ label: '', url: '' });
                  handleUpdateDay(selectedDay.dayNumber, { resourceLinks: nextLinks }, 'Resource link added.');
                }}
                className="flex flex-wrap gap-2 pt-1"
              >
                <input
                  placeholder="Link title"
                  value={newResource.label}
                  onChange={(e) => setNewResource((p) => ({ ...p, label: e.target.value }))}
                  className="rounded-lg border border-white/34 bg-white/12 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={newResource.url}
                  onChange={(e) => setNewResource((p) => ({ ...p, url: e.target.value }))}
                  className="flex-1 rounded-lg border border-white/34 bg-white/12 px-2.5 py-1.5 text-xs"
                />
                <Button size="sm" variant="secondary" type="submit">
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </form>
            </div>

            {/* Learning Time (with quick presets) & Notes */}
            <div className="space-y-3 border-t border-white/18 pt-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="font-semibold text-white/88">Learning minutes:</label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={dayMins}
                  onChange={(e) => setDayMins(e.target.value)}
                  className="w-20 rounded-lg border border-white/34 bg-white/12 px-2.5 py-1 text-xs tabular-nums"
                />
                {[15, 30, 60].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onClick={() => setDayMins((prev) => Math.min(600, (Number(prev) || 0) + inc))}
                    className="rounded-full border border-white/26 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#8CC8FF] hover:bg-white/20 cursor-pointer"
                  >
                    +{inc}m
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                value={dayNotes}
                onChange={(e) => setDayNotes(e.target.value)}
                placeholder="Write code takeaways, formulas, edge cases, or summary notes..."
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
              />
              <Button
                size="sm"
                disabled={saving}
                onClick={() =>
                  handleUpdateDay(
                    selectedDay.dayNumber,
                    {
                      notes: dayNotes,
                      learningMins: Number(dayMins) || 0,
                    },
                    `Saved notes & time for Day ${selectedDay.dayNumber}.`
                  )
                }
              >
                {saving ? 'Saving…' : 'Save Notes & Time'}
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Project Milestones Showcase */}
      <Card>
        <SectionHeader
          title="Project Milestones"
          subtitle="Key hands-on portfolio checkpoints across all 90 days"
        />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {(metrics?.milestones || []).map((m) => (
            <button
              key={m.dayNumber}
              type="button"
              onClick={() => {
                setFilterPhase(m.phase);
                setSelectedDayNum(m.dayNumber);
              }}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-xs transition-all hover:bg-white/16 cursor-pointer ${
                m.completed
                  ? 'border-[#7CF0A6]/42 bg-[#289652]/22 backdrop-blur-sm'
                  : 'border-white/26 bg-white/8 backdrop-blur-sm'
              }`}
            >
              <div>
                <p className="font-semibold text-white">{m.label}</p>
                <p className="text-white/70">Day {m.dayNumber} · Phase {m.phase}</p>
              </div>
              <Badge variant={m.completed ? 'sage' : 'neutral'}>
                {m.completed ? 'Done' : 'Pending'}
              </Badge>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
