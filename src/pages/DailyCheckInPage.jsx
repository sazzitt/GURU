import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  FileText,
  Footprints,
  Heart,
  History,
  Loader2,
  Lock,
  Moon,
  RotateCcw,
  Save,
  Sparkles,
  SunMedium,
  Zap,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useGamificationToast } from '../context/GamificationToastContext.jsx';
import { checkInsApi } from '../lib/habitsApi.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';

const MOODS = ['Energized', 'Calm', 'Focused', 'Steady', 'Tired'];

const EMPTY_FORM = {
  mood: 'Calm',
  energy: 3,
  sleepHours: 7,
  waterLiters: 2,
  steps: 0,
  intention: '',
  priorities: ['', '', ''],
  gratitude: '',
  reflection: '',
  notes: '',
  isRestDay: false,
};

export function DailyCheckInPage() {
  const { user } = useAuth();
  const { notifyGamification } = useGamificationToast();
  const initialToday = getLocalTodayIso('Asia/Kolkata');

  const [selectedDate, setSelectedDate] = useState(initialToday);
  const [serverToday, setServerToday] = useState(initialToday);
  const [form, setForm] = useState(EMPTY_FORM);
  const [checkInMeta, setCheckInMeta] = useState(null);
  const [summary, setSummary] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [isEditable, setIsEditable] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadDay = useCallback(async (isoDate) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const data = await checkInsApi.getDay(isoDate);
      setServerToday(data.today || initialToday);
      setIsEditable(data.isEditable !== false);
      setSummary(data.summary || null);
      setAuditLogs(data.auditLogs || []);
      setCheckInMeta(data.checkIn || null);

      if (data.checkIn) {
        const p = Array.isArray(data.checkIn.priorities) ? data.checkIn.priorities : [];
        setForm({
          mood: data.checkIn.mood || 'Calm',
          energy: data.checkIn.energy ?? 3,
          sleepHours: data.checkIn.sleepHours ?? 7,
          waterLiters: data.checkIn.waterLiters ?? 2,
          steps: data.checkIn.steps ?? 0,
          intention: data.checkIn.intention || '',
          priorities: [p[0] || '', p[1] || '', p[2] || ''],
          gratitude: data.checkIn.gratitude || '',
          reflection: data.checkIn.reflection || '',
          notes: data.checkIn.notes || '',
          isRestDay: Boolean(data.checkIn.isRestDay),
        });
      } else {
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      setError(err.message || 'Could not load check-in for this date.');
    } finally {
      setLoading(false);
    }
  }, [initialToday]);

  useEffect(() => {
    loadDay(selectedDate);
  }, [selectedDate, loadDay]);

  const updatePriority = (idx, value) => {
    setForm((prev) => {
      const next = [...prev.priorities];
      next[idx] = value;
      return { ...prev, priorities: next };
    });
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saveRes = await checkInsApi.saveDay(selectedDate, {
        ...form,
        priorities: form.priorities.map((p) => p.trim()).filter(Boolean),
      });
      if (saveRes?.gamification) notifyGamification(saveRes.gamification);
      await loadDay(selectedDate);
      setMessage(
        checkInMeta?.status === 'CLOSED'
          ? 'Saved edit to today’s closed entry — audit log updated.'
          : 'Check-in saved.'
      );
    } catch (err) {
      setError(err.message || 'Could not save check-in.');
    } finally {
      setSaving(false);
    }
  };

  const handleCloseDay = async () => {
    setClosing(true);
    setError('');
    setMessage('');
    try {
      // Save latest form values before closing
      const saveRes = await checkInsApi.saveDay(selectedDate, {
        ...form,
        priorities: form.priorities.map((p) => p.trim()).filter(Boolean),
      });
      const closeRes = await checkInsApi.closeDay(selectedDate);
      if (saveRes?.gamification) notifyGamification(saveRes.gamification);
      if (closeRes?.gamification) notifyGamification(closeRes.gamification);
      await loadDay(selectedDate);
      setMessage(`Day ${selectedDate} closed and recorded in your history.`);
    } catch (err) {
      setError(err.message || 'Could not close day.');
    } finally {
      setClosing(false);
    }
  };

  const handleReopenDay = async () => {
    setClosing(true);
    setError('');
    setMessage('');
    try {
      await checkInsApi.reopenDay(selectedDate);
      await loadDay(selectedDate);
      setMessage('Reopened today for edits. Action logged in audit trail.');
    } catch (err) {
      setError(err.message || 'Could not reopen day.');
    } finally {
      setClosing(false);
    }
  };

  const isClosed = checkInMeta?.status === 'CLOSED';
  const isToday = selectedDate === serverToday;
  const lockedPastDay = isClosed && !isToday;

  const ringValue = summary?.completionPct ?? (summary?.isRestDay ? 100 : 0);
  const ringLabel =
    summary?.completionPct === null
      ? summary?.isRestDay
        ? 'Rest'
        : '—'
      : `${summary?.completionPct ?? 0}%`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Daily Ritual & Audit"
        title="Daily Check-in"
        description="Log mood, vitals, daily notes, rest-day status, and close the day to lock accurate historical records."
        badge={
          <Badge variant={isClosed ? 'lavender' : 'sage'} dot>
            {isClosed ? (isToday ? 'Closed (Editable Today)' : 'Closed & Locked') : 'Open'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-white/44 bg-white/14 backdrop-blur-md px-3 py-2 text-xs font-medium text-[#0E1812]"
            />
            {!isToday && (
              <Button size="sm" variant="secondary" onClick={() => setSelectedDate(serverToday)}>
                Jump to Today
              </Button>
            )}
          </div>
        }
      />

      {lockedPastDay && (
        <div className="flex items-center gap-2.5 rounded-xl border border-white/46 bg-[#F0EBFE]/26 backdrop-blur-md px-4 py-3 text-xs text-[#34216F]">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            {selectedDate} is a past closed day and is locked read-only to preserve accurate history.
            Only today ({serverToday}) can be reopened or edited.
          </span>
        </div>
      )}

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#E5F7EC]/28 backdrop-blur-md px-4 py-2.5 text-xs font-medium text-[#0F4222]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#F3DADA] bg-[#FCF1F1] px-4 py-2.5 text-xs font-medium text-[#9A3A3A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-[#78877F]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" />
          Loading check-in for {selectedDate}…
        </Card>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Main Column */}
          <div className="space-y-4 lg:col-span-8">
            {/* Rest Day Toggle */}
            <Card tint="lavender" className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/48 bg-[#EFEAFA]/30 backdrop-blur-md text-[#34216F]">
                  <Moon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#18211C]">
                    Mark as Rest / Recovery Day
                  </h3>
                  <p className="mt-0.5 text-xs text-[#607067]">
                    Fitness &amp; rest-exempt habits will be excused instead of counted as missed workouts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.isRestDay}
                disabled={!isEditable}
                onClick={() => setForm((prev) => ({ ...prev, isRestDay: !prev.isRestDay }))}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                  form.isRestDay ? 'bg-[#7C67C4]/85' : 'bg-white/24 border border-white/44 backdrop-blur-md'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    form.isRestDay ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </Card>

            {/* Mood & Energy */}
            <Card>
              <SectionHeader title="Mood & Energy" subtitle="How are you arriving today?" />
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  {MOODS.map((mood) => {
                    const active = form.mood === mood;
                    return (
                      <button
                        key={mood}
                        type="button"
                        disabled={!isEditable}
                        onClick={() => setForm((prev) => ({ ...prev, mood }))}
                        className={`rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-md transition-all cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'border-[#34A85D]/58 bg-[#E5F7EC]/34 text-[#0F4222] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]'
                            : 'border-white/42 bg-white/14 text-[#1A261F] hover:bg-white/30'
                        }`}
                      >
                        {mood}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#607067]">
                      <Zap className="h-3.5 w-3.5 text-[#7C67C4]" />
                      Energy level
                    </p>
                    <span className="text-xs font-semibold text-[#59449E] tabular-nums">
                      {form.energy} / 5
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <button
                        key={level}
                        type="button"
                        disabled={!isEditable}
                        onClick={() => setForm((prev) => ({ ...prev, energy: level }))}
                        className={`rounded-xl border py-2.5 text-sm font-semibold tabular-nums backdrop-blur-md transition-all cursor-pointer disabled:opacity-60 ${
                          form.energy >= level
                            ? 'border-[#CFC1F5]/60 bg-[#EDE6FE]/30 text-[#34216F] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]'
                            : 'border-white/40 bg-white/12 text-[#202E26] hover:bg-white/26'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            {/* Intention & Priorities */}
            <Card>
              <SectionHeader
                title="Morning Intention & Top 3 Priorities"
                subtitle="Keep the day narrow, clear, and winnable"
              />
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#3F4E46]">
                    <SunMedium className="h-3.5 w-3.5 text-[#3D8E66]" />
                    One-line intention
                  </label>
                  <input
                    type="text"
                    disabled={!isEditable}
                    value={form.intention}
                    onChange={(e) => setForm((prev) => ({ ...prev, intention: e.target.value }))}
                    placeholder="What matters most today?"
                    className="w-full rounded-xl border border-white/44 bg-white/14 px-3.5 py-2.5 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#3F4E46]">Top 3 non-negotiables</p>
                  {form.priorities.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/46 bg-[#E5F7EC]/28 font-display text-xs font-bold text-[#0F4222] backdrop-blur-sm">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        disabled={!isEditable}
                        value={val}
                        onChange={(e) => updatePriority(idx, e.target.value)}
                        placeholder={`Priority ${idx + 1}`}
                        className="w-full rounded-xl border border-white/44 bg-white/14 px-3.5 py-2 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none disabled:opacity-70"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Daily Notes, Gratitude & Reflection */}
            <Card>
              <SectionHeader
                title="Daily Notes & Reflection"
                subtitle="Capture context, wins, lessons, and recovery observations"
              />
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#3F4E46]">
                    <FileText className="h-3.5 w-3.5 text-[#3D8E66]" />
                    Daily notes
                  </label>
                  <textarea
                    rows={3}
                    disabled={!isEditable}
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Free-form log for workouts, study progress, or blockers…"
                    className="w-full resize-none rounded-xl border border-white/44 bg-white/14 px-3.5 py-2.5 text-sm text-[#0E1812] focus:border-[#34A85D]/70 focus:bg-white/34 focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#3F4E46]">
                    <Heart className="h-3.5 w-3.5 text-[#7C67C4]" />
                    Gratitude
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isEditable}
                    value={form.gratitude}
                    onChange={(e) => setForm((prev) => ({ ...prev, gratitude: e.target.value }))}
                    className="w-full resize-none rounded-xl border border-white/44 bg-white/14 px-3.5 py-2.5 text-sm text-[#0E1812] focus:border-[#7C67C4]/70 focus:bg-white/34 focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#3F4E46]">
                    <Sparkles className="h-3.5 w-3.5 text-[#467FC0]" />
                    Evening reflection
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isEditable}
                    value={form.reflection}
                    onChange={(e) => setForm((prev) => ({ ...prev, reflection: e.target.value }))}
                    className="w-full resize-none rounded-xl border border-white/44 bg-white/14 px-3.5 py-2.5 text-sm text-[#0E1812] focus:border-[#467FC0]/70 focus:bg-white/34 focus:outline-none disabled:opacity-70"
                  />
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="flex flex-col items-center text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#3D8E66]">
                {selectedDate} Summary
              </p>
              <div className="my-4">
                <ProgressRing
                  value={ringValue}
                  label={ringLabel}
                  size={130}
                  strokeWidth={10}
                  color={summary?.isRestDay ? '#7C67C4' : '#3D8E66'}
                  trackColor={summary?.isRestDay ? 'rgba(230, 218, 255, 0.24)' : 'rgba(255, 255, 255, 0.22)'}
                  sublabel="Scheduled"
                />
              </div>
              <p className="text-sm font-medium text-[#18211C]">
                {summary?.completedCount ?? 0} / {summary?.countedTotal ?? 0} counted complete
              </p>
              {summary?.excusedCount > 0 && (
                <p className="mt-1 text-xs text-[#6651AD]">
                  {summary.excusedCount} Fitness habit(s) excused (Rest Day)
                </p>
              )}
              {checkInMeta && (
                <p className="mt-1.5 text-[11px] text-[#78877F]">
                  Revision #{checkInMeta.revision}
                  {checkInMeta.reopenedCount > 0 ? ` · Reopened ${checkInMeta.reopenedCount}x` : ''}
                </p>
              )}
            </Card>

            {/* Quick Vitals */}
            <Card>
              <SectionHeader title="Quick Vitals" subtitle="Saved with this check-in" />
              <div className="space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#4E5D55]">
                      <Moon className="h-3.5 w-3.5 text-[#7C67C4]" /> Sleep
                    </span>
                    <span className="font-semibold tabular-nums">{form.sleepHours} hrs</span>
                  </div>
                  <input
                    type="range"
                    disabled={!isEditable}
                    min={0}
                    max={14}
                    step={0.5}
                    value={form.sleepHours}
                    onChange={(e) => setForm((p) => ({ ...p, sleepHours: Number(e.target.value) }))}
                    className="w-full accent-[#7C67C4]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#4E5D55]">
                      <Droplets className="h-3.5 w-3.5 text-[#467FC0]" /> Hydration
                    </span>
                    <span className="font-semibold tabular-nums">{form.waterLiters} L</span>
                  </div>
                  <input
                    type="range"
                    disabled={!isEditable}
                    min={0}
                    max={6}
                    step={0.1}
                    value={form.waterLiters}
                    onChange={(e) => setForm((p) => ({ ...p, waterLiters: Number(e.target.value) }))}
                    className="w-full accent-[#467FC0]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#4E5D55]">
                      <Footprints className="h-3.5 w-3.5 text-[#3D8E66]" /> Steps
                    </span>
                    <span className="font-semibold tabular-nums">{form.steps.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    disabled={!isEditable}
                    min={0}
                    max={25000}
                    step={500}
                    value={form.steps}
                    onChange={(e) => setForm((p) => ({ ...p, steps: Number(e.target.value) }))}
                    className="w-full accent-[#3D8E66]"
                  />
                </div>
              </div>
            </Card>

            {/* Save / Close Day Controls */}
            <Card className="space-y-2.5">
              <Button type="submit" className="w-full" disabled={saving || !isEditable}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isClosed && isToday ? 'Save Audited Edit' : 'Save Check-in'}
              </Button>

              {!isClosed ? (
                <Button
                  variant="lavender"
                  className="w-full"
                  disabled={closing || !isEditable}
                  onClick={handleCloseDay}
                >
                  {closing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  Close Day
                </Button>
              ) : isToday ? (
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={closing}
                  onClick={handleReopenDay}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reopen Today
                </Button>
              ) : null}
            </Card>

            {/* Audit Trail */}
            <Card>
              <SectionHeader
                title="Audit Trail"
                subtitle={`${auditLogs.length} recorded event(s)`}
                right={<History className="h-4 w-4 text-[#78877F]" />}
              />
              {auditLogs.length === 0 ? (
                <p className="text-xs text-[#78877F]">
                  No edits logged for this date yet.
                </p>
              ) : (
                <ul className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                  {auditLogs.map((log) => (
                    <li
                      key={log.id}
                      className="glass-tile rounded-xl px-3 py-2 text-xs"
                    >
                      <p className="font-medium text-[#18211C]">{log.summary}</p>
                      <p className="mt-0.5 text-[11px] text-[#78877F]">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {log.action}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </form>
      )}
    </div>
  );
}
