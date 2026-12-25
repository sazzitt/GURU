import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  Pause,
  Play,
  Plus,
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

const PHASE_TITLES = {
  1: 'Days 1–30: Python, NumPy, Pandas, Matplotlib & EDA',
  2: 'Days 31–60: ML Fundamentals, Regression, Classification, RF, KNN & Evaluation',
  3: 'Days 61–90: Feature Engineering, Pipelines, Model Saving, FastAPI & Final Project',
};

export function AiMlChallengePage() {
  const { notifyGamification } = useGamificationToast();
  const [challenge, setChallenge] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [filterPhase, setFilterPhase] = useState(1); // 1 | 2 | 3 | 'missed'
  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pauseReason, setPauseReason] = useState('Semester exams');
  const [newResource, setNewResource] = useState({ label: '', url: '' });

  const [dayNotes, setDayNotes] = useState('');
  const [dayMins, setDayMins] = useState(0);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await aimlApi.getChallenge();
      setChallenge(data.challenge);
      setMetrics(data.metrics);
      const activeDay = data.challenge.days.find((d) => d.dayNumber === selectedDayNum) || data.challenge.days[0];
      if (activeDay) {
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
  }, [loadChallenge]);

  const selectDay = (day) => {
    setSelectedDayNum(day.dayNumber);
    setDayNotes(day.notes || '');
    setDayMins(day.learningMins || 0);
  };

  const handleUpdateDay = async (dayNumber, payload) => {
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
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Pillar 04 · Deep Technical Track" title="AI/ML 90-Day Challenge" />
        <Card className="flex items-center justify-center py-20 text-sm text-[#78877F]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#467FC0]" />
          Loading 90-day curriculum…
        </Card>
      </div>
    );
  }

  const isPaused = challenge?.status === 'PAUSED';
  const days = challenge?.days || [];
  const selectedDay = days.find((d) => d.dayNumber === selectedDayNum) || days[0];
  const missedSet = new Set((metrics?.missedDays || []).map((m) => m.dayNumber));

  const visibleDays =
    filterPhase === 'missed'
      ? days.filter((d) => missedSet.has(d.dayNumber))
      : days.filter((d) => d.phase === filterPhase);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 04 · Structured 90-Day Curriculum"
        title="AI/ML 90-Day Challenge"
        description="Progress depends strictly on completed tasks — never elapsed calendar days. Pause cleanly during exams without losing history."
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
                className="hidden rounded-xl border border-white/44 bg-white/14 px-3 py-1.5 text-xs sm:block"
              />
              <Button
                variant="secondary"
                onClick={async () => {
                  const res = await aimlApi.pause(pauseReason);
                  setChallenge(res.challenge);
                  setMetrics(res.metrics);
                }}
              >
                <Pause className="h-4 w-4" /> Pause for Exams
              </Button>
            </div>
          )
        }
      />

      {error && (
        <div className="rounded-xl border border-[#F3DADA]/65 bg-[#FCF1F1]/42 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-[#6D1B1B]">
          {error}
        </div>
      )}

      {isPaused && (
        <div className="flex items-center gap-2.5 rounded-xl border border-white/46 bg-[#FDF6EB]/32 backdrop-blur-md px-4 py-3 text-xs text-[#603507]">
          <Pause className="h-4 w-4 shrink-0" />
          <span>
            Challenge is paused ({challenge.pauseReason || 'Exam break'}). Historical progress is preserved and missed-day counters are frozen.
          </span>
        </div>
      )}

      {/* Summary Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center lg:col-span-6">
          <div className="space-y-1.5">
            <Badge variant="skysoft">Task-Based Progress</Badge>
            <h2 className="font-display text-2xl font-bold text-[#18211C] tabular-nums">
              {metrics?.completedTasks ?? 0} / {metrics?.totalTasks ?? 270} tasks
            </h2>
            <p className="text-xs text-[#607067]">
              {metrics?.completedDays ?? 0} / 90 days completed ·{' '}
              {((metrics?.totalLearningMins ?? 0) / 60).toFixed(1)} hrs logged
            </p>
            {metrics?.catchUpCount > 0 && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8E5A16]">
                <AlertTriangle className="h-3.5 w-3.5" />
                {metrics.catchUpCount} catch-up day(s) behind schedule
              </p>
            )}
          </div>
          <ProgressRing
            value={metrics?.taskCompletionPct ?? 0}
            color="#467FC0"
            trackColor="rgba(208, 234, 255, 0.24)"
            size={120}
            sublabel="Completed"
          />
        </Card>

        <Card className="space-y-3 lg:col-span-6">
          <SectionHeader title="Phase Progress" subtitle="Based purely on completed tasks" />
          {(metrics?.phases || []).map((ps) => (
            <div key={ps.phase} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-[#43524A]">Phase {ps.phase} (Days {(ps.phase - 1) * 30 + 1}–{ps.phase * 30})</span>
                <span className="font-semibold text-[#3467A3] tabular-nums">{ps.progressPct}% ({ps.completedDays}/30d)</span>
              </div>
              <ProgressBar value={ps.progressPct} variant={ps.phase === 1 ? 'sage' : ps.phase === 2 ? 'lavender' : 'skysoft'} />
            </div>
          ))}
        </Card>
      </div>

      {/* Phase Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 1, label: 'Days 1–30 · Foundations' },
          { id: 2, label: 'Days 31–60 · Classical ML' },
          { id: 3, label: 'Days 61–90 · Pipelines & FastAPI' },
          { id: 'missed', label: `Catch-up (${metrics?.catchUpCount ?? 0})` },
        ].map((tab) => (
          <button
            key={String(tab.id)}
            type="button"
            onClick={() => setFilterPhase(tab.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filterPhase === tab.id
                ? 'border-[#467FC0]/58 bg-[#E6F2FE]/32 text-[#163D6B] backdrop-blur-md'
                : 'border-white/42 bg-white/14 text-[#1A261F] backdrop-blur-md hover:bg-white/28'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Day List + Day Detail Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5 max-h-[600px] overflow-y-auto">
          <SectionHeader
            title={filterPhase === 'missed' ? 'Catch-up Queue' : `Phase ${filterPhase}`}
            subtitle={filterPhase === 'missed' ? 'Unfinished days behind schedule' : PHASE_TITLES[filterPhase]}
          />
          {visibleDays.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#78877F]">No catch-up days pending — nice work!</p>
          ) : (
            <ul className="space-y-1.5">
              {visibleDays.map((d) => {
                const active = d.dayNumber === selectedDayNum;
                const missed = missedSet.has(d.dayNumber);
                return (
                  <li key={d.dayNumber}>
                    <button
                      type="button"
                      onClick={() => selectDay(d)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#467FC0]/58 bg-[#E6F2FE]/28 backdrop-blur-md'
                          : d.completed
                          ? 'border-white/44 bg-[#E5F7EC]/24 backdrop-blur-md'
                          : missed
                          ? 'border-white/44 bg-[#FDF6EB]/28 backdrop-blur-md'
                          : 'border-white/38 bg-white/12 backdrop-blur-md hover:bg-white/24'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#18211C]">
                          Day {d.dayNumber}: {d.title}
                        </p>
                        {d.isProjectMilestone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#6651AD]">
                            <Flag className="h-2.5 w-2.5" /> {d.milestoneLabel}
                          </span>
                        )}
                      </div>
                      {d.completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F7552]" />
                      ) : missed ? (
                        <Badge variant="amber">Catch-up</Badge>
                      ) : (
                        <span className="text-[10px] text-[#8B9891] tabular-nums">{d.learningMins}m</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Selected Day Editor */}
        {selectedDay && (
          <Card className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="skysoft">Day {selectedDay.dayNumber} · Phase {selectedDay.phase}</Badge>
                  {selectedDay.isProjectMilestone && (
                    <Badge variant="lavender">Milestone</Badge>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#18211C]">
                  {selectedDay.title}
                </h3>
                <p className="mt-1 text-xs text-[#607067]">{selectedDay.summary}</p>
              </div>
              <Button
                size="sm"
                variant={selectedDay.completed ? 'soft' : 'primary'}
                disabled={saving}
                onClick={() =>
                  handleUpdateDay(selectedDay.dayNumber, { completed: !selectedDay.completed })
                }
              >
                {selectedDay.completed ? 'Completed (+20 XP)' : 'Mark Day Complete'}
              </Button>
            </div>

            {/* Day Tasks */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#3F4E46]">Day-wise Tasks</p>
              {(selectedDay.tasks || []).map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    const nextTasks = selectedDay.tasks.map((t) =>
                      t.id === task.id ? { ...t, completed: !t.completed } : t
                    );
                    handleUpdateDay(selectedDay.dayNumber, { tasks: nextTasks });
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    task.completed
                      ? 'border-white/44 bg-[#E5F7EC]/22 text-[#324D3F] line-through'
                      : 'border-white/38 bg-white/12 text-[#0E1812]'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      task.completed ? 'border-[#3D8E66] bg-[#3D8E66] text-white' : 'border-[#CBD5CF]'
                    }`}
                  >
                    {task.completed && <Check className="h-3 w-3" />}
                  </span>
                  <span>{task.label}</span>
                </button>
              ))}
            </div>

            {/* Resource Links */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#3F4E46]">Resource Links</p>
              <ul className="space-y-1.5">
                {(selectedDay.resourceLinks || []).map((res, idx) => (
                  <li key={idx}>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3467A3] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" /> {res.label}
                    </a>
                  </li>
                ))}
              </ul>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newResource.label || !newResource.url) return;
                  const nextLinks = [...(selectedDay.resourceLinks || []), newResource];
                  setNewResource({ label: '', url: '' });
                  handleUpdateDay(selectedDay.dayNumber, { resourceLinks: nextLinks });
                }}
                className="flex flex-wrap gap-2 pt-1"
              >
                <input
                  placeholder="Link title"
                  value={newResource.label}
                  onChange={(e) => setNewResource((p) => ({ ...p, label: e.target.value }))}
                  className="rounded-lg border border-white/44 bg-white/14 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={newResource.url}
                  onChange={(e) => setNewResource((p) => ({ ...p, url: e.target.value }))}
                  className="flex-1 rounded-lg border border-white/44 bg-white/14 px-2.5 py-1.5 text-xs"
                />
                <Button size="sm" variant="secondary" type="submit">
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </form>
            </div>

            {/* Learning time & Notes */}
            <div className="space-y-3 border-t border-[#EEF2EF] pt-4">
              <div className="flex items-center gap-3 text-xs">
                <label className="font-semibold text-[#3F4E46]">Learning minutes:</label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={dayMins}
                  onChange={(e) => setDayMins(e.target.value)}
                  className="w-20 rounded-lg border border-white/44 bg-white/14 px-2.5 py-1 text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={4}
                value={dayNotes}
                onChange={(e) => setDayNotes(e.target.value)}
                placeholder="Write code takeaways, edge cases, or summary notes..."
                className="w-full rounded-xl border border-white/44 bg-white/14 px-3 py-2 text-xs"
              />
              <Button
                size="sm"
                disabled={saving}
                onClick={() =>
                  handleUpdateDay(selectedDay.dayNumber, {
                    notes: dayNotes,
                    learningMins: Number(dayMins) || 0,
                  })
                }
              >
                {saving ? 'Saving…' : 'Save Notes & Time'}
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Project Milestones */}
      <Card>
        <SectionHeader title="Project Milestones" subtitle="Key hands-on checkpoints across 90 days" />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {(metrics?.milestones || []).map((m) => (
            <button
              key={m.dayNumber}
              type="button"
              onClick={() => {
                setFilterPhase(m.phase);
                setSelectedDayNum(m.dayNumber);
              }}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs cursor-pointer ${
                m.completed ? 'border-white/46 bg-[#E5F7EC]/24 backdrop-blur-md' : 'border-white/38 bg-white/12 backdrop-blur-md'
              }`}
            >
              <div>
                <p className="font-semibold text-[#18211C]">{m.label}</p>
                <p className="text-[#78877F]">Day {m.dayNumber} · Phase {m.phase}</p>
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
