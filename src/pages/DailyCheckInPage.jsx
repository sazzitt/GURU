import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Brain,
  CheckCircle2,
  Droplets,
  Dumbbell,
  FileText,
  Footprints,
  GraduationCap,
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
import { CheckboxRow } from '../components/ui/CheckboxRow.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useGamificationToast } from '../context/GamificationToastContext.jsx';
import { checkInsApi, checkinSimpleApi } from '../lib/habitsApi.js';
import { mentalApi, physicalApi } from '../lib/growthApi.js';
import { collegeApi } from '../lib/learningApi.js';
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

function formatReadableKolkataDate(isoDate) {
  if (!isoDate) return '';
  const dt = new Date(`${isoDate}T12:00:00Z`);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export function DailyCheckInPage() {
  const { notifyGamification } = useGamificationToast();
  const fallbackToday = getLocalTodayIso('Asia/Kolkata');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [checkinState, setCheckinState] = useState(null);
  const [physicalState, setPhysicalState] = useState(null);
  const [mentalState, setMentalState] = useState(null);
  const [collegeState, setCollegeState] = useState(null);

  // Rest-day toggle (existing daily_check_ins field)
  const [isRestDay, setIsRestDay] = useState(false);

  // Unified live pillar ticks (synced to the exact same pillar tables!)
  const [physWorkoutDone, setPhysWorkoutDone] = useState(false);
  const [physProteinDone, setPhysProteinDone] = useState(false);
  const [physWaterDone, setPhysWaterDone] = useState(false);

  const [mentMoodDone, setMentMoodDone] = useState(false);
  const [mentMedDone, setMentMedDone] = useState(false);
  const [mentReadDone, setMentReadDone] = useState(false);
  const [mentSpeakDone, setMentSpeakDone] = useState(false);
  const [mentScreenFreeDone, setMentScreenFreeDone] = useState(false);
  const [mentScreenLimitKept, setMentScreenLimitKept] = useState(false);
  const [mentReflectionDone, setMentReflectionDone] = useState(false);

  const [colStudiedDone, setColStudiedDone] = useState(false);
  const [colLecturesDone, setColLecturesDone] = useState(false);
  const [colRevisionDone, setColRevisionDone] = useState(false);
  const [colAssignmentDone, setColAssignmentDone] = useState(false);

  const applyAll = useCallback((cData, pData, mData, colData) => {
    setCheckinState(cData);
    setPhysicalState(pData);
    setMentalState(mData);
    setCollegeState(colData);
    setIsRestDay(Boolean(cData?.is_rest_day));

    if (pData?.today_checks) {
      setPhysWorkoutDone(Boolean(pData.today_checks.workout_done));
      setPhysProteinDone(Boolean(pData.today_checks.protein_done));
      setPhysWaterDone(Boolean(pData.today_checks.water_done));
    }
    if (mData?.today_checks) {
      setMentMoodDone(Boolean(mData.today_checks.mood_done));
      setMentMedDone(Boolean(mData.today_checks.meditation_done));
      setMentReadDone(Boolean(mData.today_checks.reading_done));
      setMentSpeakDone(Boolean(mData.today_checks.speaking_done));
      setMentScreenFreeDone(Boolean(mData.today_checks.screen_free_done));
      setMentScreenLimitKept(Boolean(mData.today_checks.screen_limit_kept));
      setMentReflectionDone(Boolean(mData.today_checks.reflection_done));
    }
    if (colData?.today_checks) {
      setColStudiedDone(Boolean(colData.today_checks.studied_done));
      setColLecturesDone(Boolean(colData.today_checks.lectures_done));
      setColRevisionDone(Boolean(colData.today_checks.revision_done));
      setColAssignmentDone(Boolean(colData.today_checks.assignment_done));
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cData, pData, mData, colData] = await Promise.all([
        checkinSimpleApi.getState(),
        physicalApi.getState(),
        mentalApi.getState(),
        collegeApi.getState(),
      ]);
      applyAll(cData, pData, mData, colData);
    } catch (err) {
      setError(err.message || 'Could not load daily check-in.');
    } finally {
      setLoading(false);
    }
  }, [applyAll]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const buildLegacyPreservePayload = (nextRestDay) => {
    const existing = checkinState?.check_in;
    const p = Array.isArray(existing?.priorities) ? existing.priorities : [];
    return {
      mood: existing?.mood || 'Calm',
      energy: existing?.energy ?? 3,
      sleepHours: existing?.sleepHours ?? (checkinState?.sleep_goal_hours ?? 7),
      waterLiters: existing?.waterLiters ?? 2,
      steps: existing?.steps ?? 0,
      intention: existing?.intention || '',
      priorities: p,
      gratitude: existing?.gratitude || '',
      reflection: existing?.reflection || '',
      notes: existing?.notes || '',
      isRestDay: Boolean(nextRestDay),
    };
  };

  const persistAll = async () => {
    const todayDate = checkinState?.today?.date || fallbackToday;
    const tasks = [
      checkInsApi.saveDay(todayDate, buildLegacyPreservePayload(isRestDay)),
    ];
    if (physicalState?.setup_complete) {
      tasks.push(
        physicalApi.saveToday({
          workout_done: physWorkoutDone,
          protein_done: physProteinDone,
          water_done: physWaterDone,
        })
      );
    }
    if (mentalState?.setup_complete) {
      tasks.push(
        mentalApi.saveToday({
          mood_done: mentMoodDone,
          meditation_done: mentMedDone,
          reading_done: mentReadDone,
          speaking_done: mentSpeakDone,
          screen_free_done: mentScreenFreeDone,
          screen_limit_kept: mentScreenLimitKept,
          reflection_done: mentReflectionDone,
        })
      );
    }
    if (collegeState?.setup_complete) {
      tasks.push(
        collegeApi.saveToday({
          studied_done: colStudiedDone,
          lectures_done: colLecturesDone,
          revision_done: colRevisionDone,
          assignment_done: colAssignmentDone,
        })
      );
    }
    const results = await Promise.all(tasks);
    return { todayDate, legacySaveRes: results[0] };
  };

  const handleSaveToday = async (e) => {
    e?.preventDefault?.();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { legacySaveRes } = await persistAll();
      if (legacySaveRes?.gamification) notifyGamification(legacySaveRes.gamification);
      const [cData, pData, mData, colData] = await Promise.all([
        checkinSimpleApi.getState(),
        physicalApi.getState(),
        mentalApi.getState(),
        collegeApi.getState(),
      ]);
      applyAll(cData, pData, mData, colData);
      setMessage('All pillar ticks saved for today and synced to Calendar & Dashboard.');
    } catch (err) {
      setError(err.message || 'Could not save today’s check-in.');
    } finally {
      setSaving(false);
    }
  };

  const handleCloseDay = async () => {
    setClosing(true);
    setError('');
    setMessage('');
    try {
      const { todayDate, legacySaveRes } = await persistAll();
      const closeRes = await checkInsApi.closeDay(todayDate);
      if (legacySaveRes?.gamification) notifyGamification(legacySaveRes.gamification);
      if (closeRes?.gamification) notifyGamification(closeRes.gamification);
      const [cData, pData, mData, colData] = await Promise.all([
        checkinSimpleApi.getState(),
        physicalApi.getState(),
        mentalApi.getState(),
        collegeApi.getState(),
      ]);
      applyAll(cData, pData, mData, colData);
      setMessage(`Day ${todayDate} closed and locked in your Calendar & streak history.`);
    } catch (err) {
      setError(err.message || 'Could not close day.');
    } finally {
      setClosing(false);
    }
  };

  const todayDate = checkinState?.today?.date || fallbackToday;
  const todayDayName = checkinState?.today?.day_name || '';
  const isClosed = Boolean(checkinState?.is_closed);

  // Physical metadata
  const physReady = Boolean(physicalState?.setup_complete);
  const physTodayPlan =
    physicalState?.weekly_plan?.find((d) => d.day_of_week === physicalState?.today?.day_of_week) ||
    null;
  const physIsRest = isRestDay || Boolean(physTodayPlan?.is_rest);
  const physTotal = physReady ? (physIsRest ? 2 : 3) : 0;
  const physDone = physReady
    ? (physIsRest ? 0 : physWorkoutDone ? 1 : 0) +
      (physProteinDone ? 1 : 0) +
      (physWaterDone ? 1 : 0)
    : 0;

  // Mental metadata
  const mentReady = Boolean(mentalState?.setup_complete);
  const mentIsSunday = Boolean(mentalState?.today?.is_sunday);
  const mentGoals = mentalState?.goals || {
    screen_limit_min: 150,
    reading_target_min: 20,
    meditation_target_min: 10,
    speaking_target_min: 15,
  };
  const mentTotal = mentReady ? (mentIsSunday ? 7 : 6) : 0;
  const mentDone = mentReady
    ? (mentMoodDone ? 1 : 0) +
      (mentMedDone ? 1 : 0) +
      (mentReadDone ? 1 : 0) +
      (mentSpeakDone ? 1 : 0) +
      (mentScreenFreeDone ? 1 : 0) +
      (mentScreenLimitKept ? 1 : 0) +
      (mentIsSunday && mentReflectionDone ? 1 : 0)
    : 0;

  // College metadata
  const colReady = Boolean(collegeState?.setup_complete);
  const colTargetMin = collegeState?.daily_target_min ?? 60;
  const colTotal = colReady ? 4 : 0;
  const colDone = colReady
    ? (colStudiedDone ? 1 : 0) +
      (colLecturesDone ? 1 : 0) +
      (colRevisionDone ? 1 : 0) +
      (colAssignmentDone ? 1 : 0)
    : 0;

  const totalTicks = physTotal + mentTotal + colTotal;
  const doneTicks = physDone + mentDone + colDone;
  const ringPct = totalTicks > 0 ? Math.round((doneTicks / totalTicks) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Daily Ritual & Audit"
        title="Daily Check-in"
        description="Your single end-of-day review across all pillars — tick everything in one place, mark Rest Day if needed, and Close Day to lock today into your Calendar."
        badge={
          <Badge variant={isClosed ? 'lavender' : 'sage'} dot>
            {isClosed ? 'Closed (Editable Today)' : 'Open'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={todayDate}
              readOnly
              className="rounded-xl border border-white/34 bg-white/12 backdrop-blur-md px-3 py-2 text-xs font-medium text-white"
            />
          </div>
        }
      />

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" />
          Loading your daily review for {todayDate}…
        </Card>
      ) : (
        <form onSubmit={handleSaveToday} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: Rest Day + All 3 Pillars Synced */}
          <div className="space-y-4 lg:col-span-8">
            <Card tint="lavender" className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/60 bg-[#7C63D1]/26 backdrop-blur-sm text-[#DDD4FF]">
                  <Moon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Mark as Rest / Recovery Day
                  </h3>
                  <p className="mt-0.5 text-xs text-white/76">
                    Excuses today’s workout from your daily completion percentage and streak.
                  </p>
                  {isRestDay && (
                    <p className="mt-1 text-xs font-medium text-[#CFC2FF]">
                      Rest day — fitness items excused
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isRestDay}
                onClick={() => setIsRestDay((prev) => !prev)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                  isRestDay ? 'bg-[#7C67C4]/85' : 'bg-white/12 border border-white/34 backdrop-blur-sm'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    isRestDay ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </Card>

            {/* Physical Glow-up */}
            <Card tint="sage">
              <SectionHeader
                title="Physical Glow-up"
                subtitle={physReady ? `${physDone} / ${physTotal} done today` : 'Not set up yet'}
                right={<Dumbbell className="h-4 w-4 text-[#8CF5B2]" />}
              />
              {!physReady ? (
                <Link to="/physical" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8CF5B2] hover:underline">
                  Set up Physical Glow-up <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <div className="space-y-2">
                  {!physIsRest && (
                    <CheckboxRow
                      checked={physWorkoutDone}
                      onToggle={() => setPhysWorkoutDone((v) => !v)}
                      label={physTodayPlan?.title || "Today's workout"}
                    />
                  )}
                  <CheckboxRow
                    checked={physProteinDone}
                    onToggle={() => setPhysProteinDone((v) => !v)}
                    label={`Hit protein target (${physicalState?.profile?.protein_target_g ?? 120} g)`}
                  />
                  <CheckboxRow
                    checked={physWaterDone}
                    onToggle={() => setPhysWaterDone((v) => !v)}
                    label={`Hit water target (${physicalState?.profile?.water_target_l ?? 3} L)`}
                  />
                </div>
              )}
            </Card>

            {/* Mental Growth */}
            <Card tint="lavender">
              <SectionHeader
                title="Mental Growth"
                subtitle={mentReady ? `${mentDone} / ${mentTotal} done today` : 'Not set up yet'}
                right={<Brain className="h-4 w-4 text-[#CFC2FF]" />}
              />
              {!mentReady ? (
                <Link to="/mental" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CFC2FF] hover:underline">
                  Set up Mental Growth <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <div className="space-y-2">
                  <CheckboxRow
                    checked={mentMoodDone}
                    onToggle={() => setMentMoodDone((v) => !v)}
                    label="Checked in with my mood"
                  />
                  <CheckboxRow
                    checked={mentMedDone}
                    onToggle={() => setMentMedDone((v) => !v)}
                    label={`Meditated — ${mentGoals.meditation_target_min} min`}
                  />
                  <CheckboxRow
                    checked={mentReadDone}
                    onToggle={() => setMentReadDone((v) => !v)}
                    label={`Read — ${mentGoals.reading_target_min} min`}
                  />
                  <CheckboxRow
                    checked={mentSpeakDone}
                    onToggle={() => setMentSpeakDone((v) => !v)}
                    label={`English speaking practice — ${mentGoals.speaking_target_min} min`}
                  />
                  <CheckboxRow
                    checked={mentScreenFreeDone}
                    onToggle={() => setMentScreenFreeDone((v) => !v)}
                    label="Kept screen-free wind-down"
                  />
                  <CheckboxRow
                    checked={mentScreenLimitKept}
                    onToggle={() => setMentScreenLimitKept((v) => !v)}
                    label={`Stayed under screen-time limit (${mentGoals.screen_limit_min} min)`}
                  />
                  {mentIsSunday && (
                    <CheckboxRow
                      checked={mentReflectionDone}
                      onToggle={() => setMentReflectionDone((v) => !v)}
                      label="Weekly reflection written"
                    />
                  )}
                </div>
              )}
            </Card>

            {/* College & Semester */}
            <Card tint="skysoft">
              <SectionHeader
                title="College & Semester"
                subtitle={colReady ? `${colDone} / ${colTotal} done today` : 'Not set up yet'}
                right={<GraduationCap className="h-4 w-4 text-[#8CC8FF]" />}
              />
              {!colReady ? (
                <Link to="/college" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8CC8FF] hover:underline">
                  Set up College &amp; Semester <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <div className="space-y-2">
                  <CheckboxRow
                    checked={colStudiedDone}
                    onToggle={() => setColStudiedDone((v) => !v)}
                    label={`Studied today (${colTargetMin} min target)`}
                  />
                  <CheckboxRow
                    checked={colLecturesDone}
                    onToggle={() => setColLecturesDone((v) => !v)}
                    label="Attended all lectures today"
                  />
                  <CheckboxRow
                    checked={colRevisionDone}
                    onToggle={() => setColRevisionDone((v) => !v)}
                    label="Revised today"
                  />
                  <CheckboxRow
                    checked={colAssignmentDone}
                    onToggle={() => setColAssignmentDone((v) => !v)}
                    label="Worked on an assignment or exam prep"
                  />
                </div>
              )}
            </Card>
          </div>

          {/* Right Summary & Actions Column */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="flex flex-col items-center text-center lg:sticky lg:top-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#7CF0A6]">
                {todayDayName ? `${todayDayName} · ` : ''}{formatReadableKolkataDate(todayDate)}
              </p>
              <div className="my-4">
                <ProgressRing
                  value={ringPct}
                  label={`${ringPct}%`}
                  size={136}
                  strokeWidth={10}
                  color={isRestDay ? '#7C67C4' : '#3D8E66'}
                  trackColor={isRestDay ? 'rgba(230, 218, 255, 0.13)' : 'rgba(255, 255, 255, 0.18)'}
                  sublabel={totalTicks === 0 ? 'Setup' : doneTicks === 0 ? 'Scheduled' : 'Complete'}
                />
              </div>
              <p className="text-sm font-medium text-white">
                {doneTicks} / {totalTicks} ticks done today
              </p>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                Save updates Physical, Mental, College, Dashboard &amp; Calendar together. Close Day locks today in your history (+10 XP once/day).
              </p>

              <div className="mt-5 flex w-full flex-col gap-2.5">
                <Button type="submit" disabled={saving} className="w-full">
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving…' : 'Save Today'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={closing}
                  onClick={handleCloseDay}
                  className="w-full"
                >
                  <Lock className="h-4 w-4" />
                  {closing ? 'Closing…' : 'Close Day'}
                </Button>
              </div>
            </Card>
          </div>
        </form>
      )}
    </div>
  );
}

// Preserved legacy full check-in view (mood, priorities, vitals, notes, audit trail) — not rendered in default view
export function LegacyDailyCheckInView() {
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
              className="rounded-xl border border-white/34 bg-white/12 backdrop-blur-md px-3 py-2 text-xs font-medium text-white"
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
        <div className="flex items-center gap-2.5 rounded-xl border border-white/46 bg-[#7C63D1]/24 backdrop-blur-sm px-4 py-3 text-xs text-[#DDD4FF]">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            {selectedDate} is a past closed day and is locked read-only to preserve accurate history.
            Only today ({serverToday}) can be reopened or edited.
          </span>
        </div>
      )}

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" />
          Loading check-in for {selectedDate}…
        </Card>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Main Column */}
          <div className="space-y-4 lg:col-span-8">
            {/* Rest Day Toggle */}
            <Card tint="lavender" className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/48 bg-[#7C63D1]/26 backdrop-blur-sm text-[#DDD4FF]">
                  <Moon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Mark as Rest / Recovery Day
                  </h3>
                  <p className="mt-0.5 text-xs text-white/76">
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
                  form.isRestDay ? 'bg-[#7C67C4]/85' : 'bg-white/12 border border-white/34 backdrop-blur-sm'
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
                            ? 'border-[#34A85D]/50 bg-[#289652]/28 text-[#8CF5B2] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]'
                            : 'border-white/32 bg-white/12 text-white hover:bg-white/18'
                        }`}
                      >
                        {mood}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-white/76">
                      <Zap className="h-3.5 w-3.5 text-[#C4B5FF]" />
                      Energy level
                    </p>
                    <span className="text-xs font-semibold text-[#CFC2FF] tabular-nums">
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
                            ? 'border-[#CFC1F5]/50 bg-[#7C63D1]/28 text-[#DDD4FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]'
                            : 'border-white/30 bg-white/10 text-white/90 hover:bg-white/16'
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
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/88">
                    <SunMedium className="h-3.5 w-3.5 text-[#7CF0A6]" />
                    One-line intention
                  </label>
                  <input
                    type="text"
                    disabled={!isEditable}
                    value={form.intention}
                    onChange={(e) => setForm((prev) => ({ ...prev, intention: e.target.value }))}
                    placeholder="What matters most today?"
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3.5 py-2.5 text-sm text-white focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-white/88">Top 3 non-negotiables</p>
                  {form.priorities.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/46 bg-[#289652]/24 font-display text-xs font-bold text-[#8CF5B2] backdrop-blur-sm">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        disabled={!isEditable}
                        value={val}
                        onChange={(e) => updatePriority(idx, e.target.value)}
                        placeholder={`Priority ${idx + 1}`}
                        className="w-full rounded-xl border border-white/34 bg-white/12 px-3.5 py-2 text-sm text-white focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none disabled:opacity-70"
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
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/88">
                    <FileText className="h-3.5 w-3.5 text-[#7CF0A6]" />
                    Daily notes
                  </label>
                  <textarea
                    rows={3}
                    disabled={!isEditable}
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Free-form log for workouts, study progress, or blockers…"
                    className="w-full resize-none rounded-xl border border-white/34 bg-white/12 px-3.5 py-2.5 text-sm text-white focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/88">
                    <Heart className="h-3.5 w-3.5 text-[#C4B5FF]" />
                    Gratitude
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isEditable}
                    value={form.gratitude}
                    onChange={(e) => setForm((prev) => ({ ...prev, gratitude: e.target.value }))}
                    className="w-full resize-none rounded-xl border border-white/34 bg-white/12 px-3.5 py-2.5 text-sm text-white focus:border-[#7C67C4]/70 focus:bg-white/20 focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/88">
                    <Sparkles className="h-3.5 w-3.5 text-[#8CC8FF]" />
                    Evening reflection
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isEditable}
                    value={form.reflection}
                    onChange={(e) => setForm((prev) => ({ ...prev, reflection: e.target.value }))}
                    className="w-full resize-none rounded-xl border border-white/34 bg-white/12 px-3.5 py-2.5 text-sm text-white focus:border-[#467FC0]/70 focus:bg-white/20 focus:outline-none disabled:opacity-70"
                  />
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="flex flex-col items-center text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#7CF0A6]">
                {selectedDate} Summary
              </p>
              <div className="my-4">
                <ProgressRing
                  value={ringValue}
                  label={ringLabel}
                  size={130}
                  strokeWidth={10}
                  color={summary?.isRestDay ? '#7C67C4' : '#3D8E66'}
                  trackColor={summary?.isRestDay ? 'rgba(230, 218, 255, 0.13)' : 'rgba(255, 255, 255, 0.11)'}
                  sublabel="Scheduled"
                />
              </div>
              <p className="text-sm font-medium text-white">
                {summary?.completedCount ?? 0} / {summary?.countedTotal ?? 0} counted complete
              </p>
              {summary?.excusedCount > 0 && (
                <p className="mt-1 text-xs text-[#CFC2FF]">
                  {summary.excusedCount} Fitness habit(s) excused (Rest Day)
                </p>
              )}
              {checkInMeta && (
                <p className="mt-1.5 text-[11px] text-white/70">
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
                    <span className="inline-flex items-center gap-1.5 font-medium text-white/84">
                      <Moon className="h-3.5 w-3.5 text-[#C4B5FF]" /> Sleep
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
                    <span className="inline-flex items-center gap-1.5 font-medium text-white/84">
                      <Droplets className="h-3.5 w-3.5 text-[#8CC8FF]" /> Hydration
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
                    <span className="inline-flex items-center gap-1.5 font-medium text-white/84">
                      <Footprints className="h-3.5 w-3.5 text-[#7CF0A6]" /> Steps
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
                right={<History className="h-4 w-4 text-white/70" />}
              />
              {auditLogs.length === 0 ? (
                <p className="text-xs text-white/70">
                  No edits logged for this date yet.
                </p>
              ) : (
                <ul className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                  {auditLogs.map((log) => (
                    <li
                      key={log.id}
                      className="glass-tile rounded-xl px-3 py-2 text-xs"
                    >
                      <p className="font-medium text-white">{log.summary}</p>
                      <p className="mt-0.5 text-[11px] text-white/70">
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
