import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Feather,
  Loader2,
  Mic,
  ShieldCheck,
  Smile,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { CheckboxRow } from '../components/ui/CheckboxRow.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { mentalApi } from '../lib/growthApi.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';

function getIsoWeekKeyClient(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt - yearStart) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

const TABS = [
  { id: 'mood', label: 'Mood & Screen Time' },
  { id: 'practice', label: 'Meditation & Speaking' },
  { id: 'reading', label: 'Reading Tracker' },
  { id: 'journal', label: 'Private Journal' },
  { id: 'reflection', label: 'Weekly Reflection' },
];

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

function isPositiveWholeNumber(raw) {
  const str = String(raw ?? '').trim();
  if (!/^\d+$/.test(str)) return false;
  const n = Number(str);
  return Number.isSafeInteger(n) && n > 0;
}

export function MentalGrowthPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingGoals, setEditingGoals] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [stateData, setStateData] = useState(null);

  // Setup goal inputs
  const [screenLimitMin, setScreenLimitMin] = useState('150');
  const [readingTargetMin, setReadingTargetMin] = useState('20');
  const [meditationTargetMin, setMeditationTargetMin] = useState('10');
  const [speakingTargetMin, setSpeakingTargetMin] = useState('15');

  // Today checklist states
  const [moodDone, setMoodDone] = useState(false);
  const [meditationDone, setMeditationDone] = useState(false);
  const [readingDone, setReadingDone] = useState(false);
  const [speakingDone, setSpeakingDone] = useState(false);
  const [screenFreeDone, setScreenFreeDone] = useState(false);
  const [screenLimitKept, setScreenLimitKept] = useState(false);
  const [reflectionDone, setReflectionDone] = useState(false);

  const applyServerState = useCallback((data) => {
    setStateData(data);
    if (data.goals) {
      setScreenLimitMin(String(data.goals.screen_limit_min ?? 150));
      setReadingTargetMin(String(data.goals.reading_target_min ?? 20));
      setMeditationTargetMin(String(data.goals.meditation_target_min ?? 10));
      setSpeakingTargetMin(String(data.goals.speaking_target_min ?? 15));
    }
    if (data.today_checks) {
      setMoodDone(Boolean(data.today_checks.mood_done));
      setMeditationDone(Boolean(data.today_checks.meditation_done));
      setReadingDone(Boolean(data.today_checks.reading_done));
      setSpeakingDone(Boolean(data.today_checks.speaking_done));
      setScreenFreeDone(Boolean(data.today_checks.screen_free_done));
      setScreenLimitKept(Boolean(data.today_checks.screen_limit_kept));
      setReflectionDone(Boolean(data.today_checks.reflection_done));
    }
  }, []);

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await mentalApi.getState();
      applyServerState(data);
    } catch (err) {
      setError(err.message || 'Could not load Mental Growth state.');
    } finally {
      setLoading(false);
    }
  }, [applyServerState]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const handleSaveGoals = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!isPositiveWholeNumber(screenLimitMin)) {
      setError('Daily screen-time limit must be a positive whole number.');
      return;
    }
    if (!isPositiveWholeNumber(readingTargetMin)) {
      setError('Reading minutes per day must be a positive whole number.');
      return;
    }
    if (!isPositiveWholeNumber(meditationTargetMin)) {
      setError('Meditation minutes per day must be a positive whole number.');
      return;
    }
    if (!isPositiveWholeNumber(speakingTargetMin)) {
      setError('English speaking practice minutes per day must be a positive whole number.');
      return;
    }

    setSaving(true);
    try {
      const updated = await mentalApi.saveSetup({
        screen_limit_min: Number(screenLimitMin),
        reading_target_min: Number(readingTargetMin),
        meditation_target_min: Number(meditationTargetMin),
        speaking_target_min: Number(speakingTargetMin),
      });
      applyServerState(updated);
      setEditingGoals(false);
    } catch (err) {
      setError(err.message || 'Could not save your goals.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveToday = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const updated = await mentalApi.saveToday({
        mood_done: moodDone,
        meditation_done: meditationDone,
        reading_done: readingDone,
        speaking_done: speakingDone,
        screen_free_done: screenFreeDone,
        screen_limit_kept: screenLimitKept,
        reflection_done: reflectionDone,
      });
      applyServerState(updated);
      setNotice('Saved for today.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err.message || 'Could not save today’s checklist.');
    } finally {
      setSaving(false);
    }
  };

  const showSetup = !stateData?.setup_complete || editingGoals;
  const todayInfo = stateData?.today;
  const isSunday = Boolean(todayInfo?.is_sunday);
  const goals = stateData?.goals || {
    screen_limit_min: 150,
    reading_target_min: 20,
    meditation_target_min: 10,
    speaking_target_min: 15,
  };
  const streak = stateData?.streak ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 02 · Clarity, Practice & Reflection"
        title="Mental Growth"
        description="A simple self-reflection checklist for daily clarity and practice (self-reflection tool, not a clinical tool)."
        badge={<Badge variant="lavender">MySQL Connected</Badge>}
      />

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C4B5FF]" /> Loading Mental Growth…
        </Card>
      ) : showSetup ? (
        <Card>
          <SectionHeader
            title="Set Up Your Goals"
            subtitle="Choose simple daily targets for self-reflection — not a clinical tool."
          />

          <form onSubmit={handleSaveGoals} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-semibold text-white/88">
              <span>Daily screen-time limit (minutes)</span>
              <input
                type="number"
                step="1"
                min="1"
                value={screenLimitMin}
                onChange={(e) => setScreenLimitMin(e.target.value)}
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-white/88">
              <span>Reading (minutes per day)</span>
              <input
                type="number"
                step="1"
                min="1"
                value={readingTargetMin}
                onChange={(e) => setReadingTargetMin(e.target.value)}
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-white/88">
              <span>Meditation (minutes per day)</span>
              <input
                type="number"
                step="1"
                min="1"
                value={meditationTargetMin}
                onChange={(e) => setMeditationTargetMin(e.target.value)}
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-white/88">
              <span>English speaking practice (minutes per day)</span>
              <input
                type="number"
                step="1"
                min="1"
                value={speakingTargetMin}
                onChange={(e) => setSpeakingTargetMin(e.target.value)}
                className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm tabular-nums"
              />
            </label>

            {error && (
              <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
                {error}
              </div>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save My Goals'}
            </Button>
          </form>
        </Card>
      ) : (
        <Card>
          <SectionHeader
            title="Today"
            subtitle={
              todayInfo
                ? `${todayInfo.day_name} · ${formatReadableKolkataDate(todayInfo.date)}`
                : ''
            }
            right={
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setEditingGoals(true);
                }}
                className="text-xs font-semibold text-[#8CF5B2] hover:underline cursor-pointer"
              >
                Edit goals
              </button>
            }
          />

          <form onSubmit={handleSaveToday} className="space-y-4">
            <div className="space-y-2.5">
              <CheckboxRow
                checked={moodDone}
                onToggle={() => setMoodDone((prev) => !prev)}
                label="Checked in with my mood"
              />
              <CheckboxRow
                checked={meditationDone}
                onToggle={() => setMeditationDone((prev) => !prev)}
                label={`Meditated — ${goals.meditation_target_min} min`}
              />
              <CheckboxRow
                checked={readingDone}
                onToggle={() => setReadingDone((prev) => !prev)}
                label={`Read — ${goals.reading_target_min} min`}
              />
              <CheckboxRow
                checked={speakingDone}
                onToggle={() => setSpeakingDone((prev) => !prev)}
                label={`English speaking practice — ${goals.speaking_target_min} min`}
              />
              <CheckboxRow
                checked={screenFreeDone}
                onToggle={() => setScreenFreeDone((prev) => !prev)}
                label="Kept screen-free wind-down"
              />
              <CheckboxRow
                checked={screenLimitKept}
                onToggle={() => setScreenLimitKept((prev) => !prev)}
                label={`Stayed under screen-time limit (${goals.screen_limit_min} min)`}
              />
              {isSunday && (
                <CheckboxRow
                  checked={reflectionDone}
                  onToggle={() => setReflectionDone((prev) => !prev)}
                  label="Weekly reflection written"
                />
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
                {error}
              </div>
            )}

            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Today'}
            </Button>

            <p className="text-xs text-white/76">
              Streak: {streak} {streak === 1 ? 'day' : 'days'}
            </p>
            <p className="text-xs text-white/65">
              Self-reflection tool only — not a clinical tool.
            </p>
          </form>
        </Card>
      )}
    </div>
  );
}

// Preserved legacy 5-tab view (intentionally not rendered in the simplified two-state flow)
export function LegacyMentalGrowthTabs() {
  const today = getLocalTodayIso('Asia/Kolkata');
  const currentWeek = getIsoWeekKeyClient(today);

  const [tab, setTab] = useState('mood');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [moods, setMoods] = useState([]);
  const [moodForm, setMoodForm] = useState({ date: today, mood: 'Calm', score: 7, triggers: '', notes: '' });

  const [screenLogs, setScreenLogs] = useState([]);
  const [screenForm, setScreenForm] = useState({
    date: today,
    totalMinutes: 150,
    goalMinutes: 180,
    screenFreeMorning: false,
    screenFreeNight: false,
    notes: '',
  });

  const [meditations, setMeditations] = useState([]);
  const [medForm, setMedForm] = useState({ date: today, durationMins: 10, style: 'Breathwork', notes: '' });

  const [speaking, setSpeaking] = useState([]);
  const [speakForm, setSpeakForm] = useState({ date: today, durationMins: 15, topic: '', confidence: 3, notes: '' });

  const [books, setBooks] = useState([]);
  const [bookForm, setBookForm] = useState({ title: '', author: '', totalPages: 250, currentPage: 0, category: 'Non-fiction' });

  const [journal, setJournal] = useState([]);
  const [journalForm, setJournalForm] = useState({ date: today, title: '', content: '', mood: 'Calm', tags: '' });

  const [reflections, setReflections] = useState([]);
  const [refForm, setRefForm] = useState({
    weekKey: currentWeek,
    wins: '',
    challenges: '',
    lessons: '',
    nextWeekFocus: '',
    rating: 4,
  });

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, stRes, medRes, spRes, bRes, jRes, rRes] = await Promise.all([
        mentalApi.getMoods(),
        mentalApi.getScreenTime(),
        mentalApi.getMeditations(),
        mentalApi.getSpeaking(),
        mentalApi.getBooks(),
        mentalApi.getJournal(),
        mentalApi.getReflections(),
      ]);
      setMoods(mRes.moods || []);
      setScreenLogs(stRes.logs || []);
      setMeditations(medRes.meditations || []);
      setSpeaking(spRes.sessions || []);
      setBooks(bRes.books || []);
      setJournal(jRes.entries || []);
      setReflections(rRes.reflections || []);
    } catch (err) {
      setError(err.message || 'Could not load Mental Growth records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 02 · Clarity, Practice & Reflection"
        title="Mental Growth"
        description="Private personal logs for mood, meditation, reading, English-speaking practice, journaling, screen time, and weekly reflections."
        badge={<Badge variant="lavender">MySQL Connected</Badge>}
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-[#6651AD]/50 bg-[#7C63D1]/26 text-[#DDD4FF] backdrop-blur-sm'
                : 'border-white/32 bg-white/12 text-white backdrop-blur-sm hover:bg-white/18'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-white/46 bg-[#289652]/24 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#8CF5B2]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-[#FFC9C9]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C4B5FF]" /> Loading Mental Growth…
        </Card>
      ) : (
        <>
          {/* TAB 1: Mood & Screen Time */}
          {tab === 'mood' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-6 space-y-4">
                <SectionHeader
                  title="Daily Mood Tracker"
                  subtitle="Self-reflection log (not a clinical assessment)"
                  right={<Smile className="h-4 w-4 text-[#C4B5FF]" />}
                />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.saveMood(moodForm.date, {
                      mood: moodForm.mood,
                      score: Number(moodForm.score),
                      triggers: moodForm.triggers || null,
                      notes: moodForm.notes || null,
                    });
                    flash('Mood logged.');
                    const res = await mentalApi.getMoods();
                    setMoods(res.moods || []);
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      value={moodForm.date}
                      onChange={(e) => setMoodForm((p) => ({ ...p, date: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                    <select
                      value={moodForm.mood}
                      onChange={(e) => setMoodForm((p) => ({ ...p, mood: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    >
                      {['Calm', 'Focused', 'Energized', 'Steady', 'Stressed', 'Tired'].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span>Score: <strong>{moodForm.score}/10</strong></span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={moodForm.score}
                      onChange={(e) => setMoodForm((p) => ({ ...p, score: e.target.value }))}
                      className="flex-1 accent-[#7C67C4]"
                    />
                  </div>
                  <input
                    placeholder="Context / note (optional)"
                    value={moodForm.notes}
                    onChange={(e) => setMoodForm((p) => ({ ...p, notes: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                  />
                  <Button type="submit" className="w-full">Save Mood</Button>
                </form>

                <ul className="space-y-2 pt-2">
                  {moods.slice(0, 6).map((m) => (
                    <li key={m.id} className="flex items-center justify-between rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3 py-2 text-xs">
                      <span><strong>{m.date}</strong> · {m.mood} ({m.score}/10){m.notes ? ` — ${m.notes}` : ''}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await mentalApi.deleteMood(m.id);
                          setMoods((prev) => prev.filter((x) => x.id !== m.id));
                        }}
                        className="text-[#FFA3A3] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="lg:col-span-6 space-y-4">
                <SectionHeader
                  title="Screen-Time Habit Tracker"
                  subtitle="Track daily minutes and phone-free boundaries"
                  right={<ShieldCheck className="h-4 w-4 text-[#7CF0A6]" />}
                />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.saveScreenTime(screenForm.date, {
                      totalMinutes: Number(screenForm.totalMinutes),
                      goalMinutes: Number(screenForm.goalMinutes),
                      screenFreeMorning: screenForm.screenFreeMorning,
                      screenFreeNight: screenForm.screenFreeNight,
                      notes: screenForm.notes || null,
                    });
                    flash('Screen-time log saved.');
                    const res = await mentalApi.getScreenTime();
                    setScreenLogs(res.logs || []);
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="date"
                      value={screenForm.date}
                      onChange={(e) => setScreenForm((p) => ({ ...p, date: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-2.5 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Mins used"
                      value={screenForm.totalMinutes}
                      onChange={(e) => setScreenForm((p) => ({ ...p, totalMinutes: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-2.5 py-2 text-xs tabular-nums"
                    />
                    <input
                      type="number"
                      min={15}
                      placeholder="Goal mins"
                      value={screenForm.goalMinutes}
                      onChange={(e) => setScreenForm((p) => ({ ...p, goalMinutes: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-white/86">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={screenForm.screenFreeMorning}
                        onChange={(e) => setScreenForm((p) => ({ ...p, screenFreeMorning: e.target.checked }))}
                        className="accent-[#3D8E66]"
                      />
                      Screen-free morning
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={screenForm.screenFreeNight}
                        onChange={(e) => setScreenForm((p) => ({ ...p, screenFreeNight: e.target.checked }))}
                        className="accent-[#3D8E66]"
                      />
                      Screen-free wind-down
                    </label>
                  </div>
                  <Button type="submit" className="w-full">Save Screen-Time Log</Button>
                </form>

                <ul className="space-y-2 pt-2">
                  {screenLogs.slice(0, 6).map((s) => (
                    <li key={s.id} className="flex items-center justify-between rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3 py-2 text-xs">
                      <span className="tabular-nums">
                        <strong>{s.date}</strong> · {s.totalMinutes}/{s.goalMinutes} min
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await mentalApi.deleteScreenTime(s.id);
                          setScreenLogs((prev) => prev.filter((x) => x.id !== s.id));
                        }}
                        className="text-[#FFA3A3] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}

          {/* TAB 2: Meditation & English-Speaking Practice */}
          {tab === 'practice' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-6 space-y-4">
                <SectionHeader
                  title="Meditation Tracker"
                  subtitle="Mindfulness, breathwork, and focus sessions"
                  right={<Brain className="h-4 w-4 text-[#C4B5FF]" />}
                />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.createMeditation({
                      date: medForm.date,
                      durationMins: Number(medForm.durationMins),
                      style: medForm.style,
                      notes: medForm.notes || null,
                    });
                    flash('Meditation logged.');
                    const res = await mentalApi.getMeditations();
                    setMeditations(res.meditations || []);
                  }}
                  className="grid grid-cols-2 gap-2.5"
                >
                  <input
                    type="date"
                    value={medForm.date}
                    onChange={(e) => setMedForm((p) => ({ ...p, date: e.target.value }))}
                    className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Minutes"
                    value={medForm.durationMins}
                    onChange={(e) => setMedForm((p) => ({ ...p, durationMins: e.target.value }))}
                    className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs tabular-nums"
                  />
                  <input
                    placeholder="Style (e.g., Breathwork)"
                    value={medForm.style}
                    onChange={(e) => setMedForm((p) => ({ ...p, style: e.target.value }))}
                    className="col-span-2 rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                  />
                  <Button type="submit" className="col-span-2">Log Session</Button>
                </form>

                <ul className="space-y-2">
                  {meditations.slice(0, 6).map((m) => (
                    <li key={m.id} className="flex items-center justify-between rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3 py-2 text-xs">
                      <span><strong>{m.date}</strong> · {m.durationMins} min ({m.style})</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await mentalApi.deleteMeditation(m.id);
                          setMeditations((prev) => prev.filter((x) => x.id !== m.id));
                        }}
                        className="text-[#FFA3A3] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="lg:col-span-6 space-y-4">
                <SectionHeader
                  title="English-Speaking Practice"
                  subtitle="Track fluency reps, topics, and self-rated confidence"
                  right={<Mic className="h-4 w-4 text-[#8CC8FF]" />}
                />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.createSpeaking({
                      date: speakForm.date,
                      durationMins: Number(speakForm.durationMins),
                      topic: speakForm.topic,
                      confidence: Number(speakForm.confidence),
                      notes: speakForm.notes || null,
                    });
                    setSpeakForm({ ...speakForm, topic: '', notes: '' });
                    flash('Speaking practice logged.');
                    const res = await mentalApi.getSpeaking();
                    setSpeaking(res.sessions || []);
                  }}
                  className="space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      value={speakForm.date}
                      onChange={(e) => setSpeakForm((p) => ({ ...p, date: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Minutes"
                      value={speakForm.durationMins}
                      onChange={(e) => setSpeakForm((p) => ({ ...p, durationMins: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <input
                    required
                    placeholder="Topic practiced (e.g., System design walkthrough)"
                    value={speakForm.topic}
                    onChange={(e) => setSpeakForm((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                  />
                  <div className="flex items-center gap-3 text-xs">
                    <span>Confidence: <strong>{speakForm.confidence}/5</strong></span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={speakForm.confidence}
                      onChange={(e) => setSpeakForm((p) => ({ ...p, confidence: e.target.value }))}
                      className="flex-1 accent-[#467FC0]"
                    />
                  </div>
                  <Button type="submit" className="w-full">Log Speaking Practice</Button>
                </form>

                <ul className="space-y-2">
                  {speaking.slice(0, 6).map((s) => (
                    <li key={s.id} className="flex items-center justify-between rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3 py-2 text-xs">
                      <span><strong>{s.topic}</strong> · {s.durationMins}m · {s.confidence}/5 ({s.date})</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await mentalApi.deleteSpeaking(s.id);
                          setSpeaking((prev) => prev.filter((x) => x.id !== s.id));
                        }}
                        className="text-[#FFA3A3] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}

          {/* TAB 3: Reading Tracker */}
          {tab === 'reading' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-4">
                <SectionHeader title="Add Book" subtitle="Track reading progress" />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.createBook({
                      title: bookForm.title,
                      author: bookForm.author,
                      totalPages: Number(bookForm.totalPages),
                      currentPage: Number(bookForm.currentPage),
                      category: bookForm.category,
                    });
                    setBookForm({ title: '', author: '', totalPages: 250, currentPage: 0, category: 'Non-fiction' });
                    flash('Book added.');
                    const res = await mentalApi.getBooks();
                    setBooks(res.books || []);
                  }}
                  className="space-y-3"
                >
                  <input
                    required
                    placeholder="Title"
                    value={bookForm.title}
                    onChange={(e) => setBookForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Author"
                    value={bookForm.author}
                    onChange={(e) => setBookForm((p) => ({ ...p, author: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      placeholder="Total pages"
                      value={bookForm.totalPages}
                      onChange={(e) => setBookForm((p) => ({ ...p, totalPages: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Current page"
                      value={bookForm.currentPage}
                      onChange={(e) => setBookForm((p) => ({ ...p, currentPage: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <Button type="submit" className="w-full">Add Book</Button>
                </form>
              </Card>

              <Card className="lg:col-span-8">
                <SectionHeader
                  title="Your Library"
                  subtitle={`${books.length} tracked book(s)`}
                  right={<BookOpen className="h-4 w-4 text-[#C4B5FF]" />}
                />
                {books.length === 0 ? (
                  <p className="py-8 text-center text-xs text-white/70">No books added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {books.map((book) => {
                      const pct = Math.min(100, Math.round((book.currentPage / book.totalPages) * 100));
                      return (
                        <div key={book.id} className="rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-sm font-bold text-white">{book.title}</p>
                              <p className="text-xs text-white/70">{book.author}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={book.status === 'COMPLETED' ? 'sage' : 'lavender'}>
                                {book.status}
                              </Badge>
                              <button
                                type="button"
                                onClick={async () => {
                                  await mentalApi.deleteBook(book.id);
                                  setBooks((prev) => prev.filter((x) => x.id !== book.id));
                                }}
                                className="text-[#FFA3A3] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <ProgressBar value={pct} variant="lavender" height="h-1.5" />
                          <div className="flex items-center justify-between text-xs text-white/76 tabular-nums">
                            <span>{book.currentPage} / {book.totalPages} pages ({pct}%)</span>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextPage = Math.min(book.totalPages, book.currentPage + 15);
                                const res = await mentalApi.updateBook(book.id, { currentPage: nextPage });
                                setBooks((prev) => prev.map((x) => (x.id === book.id ? res.book : x)));
                              }}
                              className="font-semibold text-[#CFC2FF] hover:underline cursor-pointer"
                            >
                              +15 pages
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 4: Private Journal */}
          {tab === 'journal' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <SectionHeader
                  title="New Private Entry"
                  subtitle="Stored strictly for your authenticated account"
                  right={<Feather className="h-4 w-4 text-[#C4B5FF]" />}
                />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.createJournal({
                      date: journalForm.date,
                      title: journalForm.title,
                      content: journalForm.content,
                      mood: journalForm.mood || null,
                      tags: journalForm.tags || null,
                    });
                    setJournalForm({ date: today, title: '', content: '', mood: 'Calm', tags: '' });
                    flash('Journal entry saved privately.');
                    const res = await mentalApi.getJournal();
                    setJournal(res.entries || []);
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={journalForm.date}
                      onChange={(e) => setJournalForm((p) => ({ ...p, date: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                    <input
                      placeholder="Tags (optional)"
                      value={journalForm.tags}
                      onChange={(e) => setJournalForm((p) => ({ ...p, tags: e.target.value }))}
                      className="rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    required
                    placeholder="Entry title"
                    value={journalForm.title}
                    onChange={(e) => setJournalForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={5}
                    placeholder="Write freely…"
                    value={journalForm.content}
                    onChange={(e) => setJournalForm((p) => ({ ...p, content: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-sm"
                  />
                  <Button type="submit" className="w-full">Save Entry</Button>
                </form>
              </Card>

              <Card className="lg:col-span-7">
                <SectionHeader title="Private Entries" subtitle={`${journal.length} entry(s)`} />
                {journal.length === 0 ? (
                  <p className="py-10 text-center text-xs text-white/70">No journal entries yet.</p>
                ) : (
                  <div className="space-y-3">
                    {journal.map((entry) => (
                      <div key={entry.id} className="rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-4 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-bold text-white">{entry.title}</p>
                            <p className="text-[11px] text-white/70">{entry.date}{entry.tags ? ` · ${entry.tags}` : ''}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await mentalApi.deleteJournal(entry.id);
                              setJournal((prev) => prev.filter((x) => x.id !== entry.id));
                            }}
                            className="text-[#FFA3A3] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-white/86">{entry.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 5: Weekly Reflection */}
          {tab === 'reflection' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-6">
                <SectionHeader title={`Weekly Reflection (${refForm.weekKey})`} subtitle="One structured reset per ISO week" />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mentalApi.saveReflection(refForm.weekKey, {
                      wins: refForm.wins,
                      challenges: refForm.challenges,
                      lessons: refForm.lessons,
                      nextWeekFocus: refForm.nextWeekFocus,
                      rating: Number(refForm.rating),
                    });
                    flash('Weekly reflection saved.');
                    const res = await mentalApi.getReflections();
                    setReflections(res.reflections || []);
                  }}
                  className="space-y-3"
                >
                  <input
                    placeholder="Week key (e.g., 2026-W51)"
                    value={refForm.weekKey}
                    onChange={(e) => setRefForm((p) => ({ ...p, weekKey: e.target.value }))}
                    className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                  />
                  {[
                    ['wins', 'Key wins this week'],
                    ['challenges', 'Challenges encountered'],
                    ['lessons', 'Lessons learned'],
                    ['nextWeekFocus', 'Focus for next week'],
                  ].map(([k, label]) => (
                    <textarea
                      key={k}
                      rows={2}
                      placeholder={label}
                      value={refForm[k]}
                      onChange={(e) => setRefForm((p) => ({ ...p, [k]: e.target.value }))}
                      className="w-full rounded-xl border border-white/34 bg-white/12 px-3 py-2 text-xs"
                    />
                  ))}
                  <Button type="submit" className="w-full">Save Weekly Reflection</Button>
                </form>
              </Card>

              <Card className="lg:col-span-6">
                <SectionHeader title="Past Reflections" subtitle={`${reflections.length} saved`} />
                {reflections.length === 0 ? (
                  <p className="py-10 text-center text-xs text-white/70">No weekly reflections saved yet.</p>
                ) : (
                  <div className="space-y-3">
                    {reflections.map((r) => (
                      <div key={r.id} className="rounded-xl border border-white/34 bg-[#7C63D1]/22 backdrop-blur-sm p-4 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold text-[#DDD4FF]">{r.weekKey}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await mentalApi.deleteReflection(r.id);
                              setReflections((prev) => prev.filter((x) => x.id !== r.id));
                            }}
                            className="text-[#FFA3A3] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {r.wins && <p><strong>Wins:</strong> {r.wins}</p>}
                        {r.challenges && <p><strong>Challenges:</strong> {r.challenges}</p>}
                        {r.lessons && <p><strong>Lessons:</strong> {r.lessons}</p>}
                        {r.nextWeekFocus && <p><strong>Next focus:</strong> {r.nextWeekFocus}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
