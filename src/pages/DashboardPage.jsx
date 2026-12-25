import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Award,
  Bell,
  Brain,
  CalendarDays,
  Check,
  Cpu,
  Dumbbell,
  Flame,
  GraduationCap,
  Plus,
  Rocket,
  SunMedium,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { HabitManagerCard } from '../components/habits/HabitManagerCard.jsx';
import { HabitModal } from '../components/habits/HabitModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useGamificationToast } from '../context/GamificationToastContext.jsx';
import { habitsApi } from '../lib/habitsApi.js';
import { gamificationApi } from '../lib/gamificationApi.js';
import { dashboardApi } from '../lib/dashboardApi.js';
import { analyticsApi, remindersApi } from '../lib/phase7Api.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';
import { USER_PREVIEW } from '../data/mockData.js';

function getGreeting(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function shiftDays(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

const QUICK_LINKS = [
  { to: '/check-in', title: 'Daily Check-in', desc: 'Notes, rest day & close day', icon: SunMedium, accent: 'sage' },
  { to: '/physical', title: 'Physical Glow-up', desc: 'Workouts & private photos', icon: Dumbbell, accent: 'sage' },
  { to: '/mental', title: 'Mental Growth', desc: 'Mood, reading & journal', icon: Brain, accent: 'lavender' },
  { to: '/college', title: 'College & Semester', desc: 'Syllabus, timer & exams', icon: GraduationCap, accent: 'lavender' },
  { to: '/ai-ml', title: 'AI/ML Challenge', desc: '90-day structured track', icon: Cpu, accent: 'skysoft' },
  { to: '/hackathons', title: 'Hackathons', desc: 'Deadlines, rounds & ranks', icon: Rocket, accent: 'sage' },
  { to: '/calendar', title: 'Calendar & Events', desc: 'Month & week IST schedule', icon: CalendarDays, accent: 'skysoft' },
];

const QUICK_ICON_STYLES = {
  sage: 'bg-[#289652]/26 border border-white/36 text-[#8CF5B2] backdrop-blur-sm',
  lavender: 'bg-[#7C63D1]/26 border border-white/36 text-[#DDD4FF] backdrop-blur-sm',
  skysoft: 'bg-[#3C86CE]/26 border border-white/36 text-[#A6D8FF] backdrop-blur-sm',
};

const PILLAR_QUICK_LINKS = [
  { to: '/physical', title: 'Physical Glow-up', desc: 'Workouts, protein & water', icon: Dumbbell, accent: 'sage' },
  { to: '/mental', title: 'Mental Growth', desc: 'Mood, practice & reading', icon: Brain, accent: 'lavender' },
  { to: '/college', title: 'College & Semester', desc: 'Study, lectures & exams', icon: GraduationCap, accent: 'lavender' },
  { to: '/ai-ml', title: 'AI/ML 90-Day', desc: 'Structured daily ML track', icon: Cpu, accent: 'skysoft' },
  { to: '/hackathons', title: 'Hackathons', desc: 'Deadlines, rounds & ranks', icon: Rocket, accent: 'sage' },
  { to: '/calendar', title: 'Calendar', desc: 'All pillars in one view', icon: CalendarDays, accent: 'skysoft' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || USER_PREVIEW.firstName;

  const [dashSummary, setDashSummary] = useState(null);
  const [gamification, setGamification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [dRes, gRes] = await Promise.all([
          dashboardApi.getSummary(),
          gamificationApi.getOverview().catch(() => null),
        ]);
        if (!active) return;
        setDashSummary(dRes);
        if (gRes) setGamification(gRes);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Could not load dashboard summary.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const allSetupComplete = Boolean(dashSummary?.all_setup_complete);
  const setupFlags = dashSummary?.setup || { physical: false, mental: false, college: false };
  const pillars = dashSummary?.pillars;
  const ringPct = dashSummary?.ring_pct ?? 0;

  // Link to first pillar with unticked items, or Daily Check-in if all done
  let nextCheckInTo = '/check-in';
  if (pillars) {
    if (pillars.physical.done < pillars.physical.total) nextCheckInTo = '/physical';
    else if (pillars.mental.done < pillars.mental.total) nextCheckInTo = '/mental';
    else if (pillars.college.done < pillars.college.total) nextCheckInTo = '/college';
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${formattedDate} · IST`}
        title={`${greeting}, ${firstName}`}
        description="Your daily transformation overview across Physical Glow-up, Mental Growth, and College & Semester."
        badge={<Badge variant="sage">Live Synced</Badge>}
        actions={
          <>
            <Link
              to="/check-in"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#34B861]/82 to-[#228246]/82 border border-[#9CF4BA]/48 backdrop-blur-md px-4 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(30,130,68,0.52),inset_0_1px_0_rgba(255,255,255,0.36)] hover:from-[#3BC96B]/92 hover:to-[#27944F]/92"
            >
              <SunMedium className="h-4 w-4" /> Daily Check-in
            </Link>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 rounded-full border border-white/38 bg-[#101E17]/38 backdrop-blur-md px-4 py-2 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-white/22 hover:border-white/58"
            >
              Analytics
            </Link>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-16 text-sm text-white/70">
          Loading dashboard…
        </Card>
      ) : !allSetupComplete ? (
        <Card tint="sage" className="space-y-4">
          <SectionHeader
            title="Get started"
            subtitle="Set up these three areas once. After that you only tick things off each day."
          />
          <div className="space-y-2.5">
            {[
              {
                key: 'physical',
                done: setupFlags.physical,
                to: '/physical',
                label: 'Physical Glow-up — Height, weight, protein, water, 7-day plan',
                icon: Dumbbell,
                accent: 'sage',
              },
              {
                key: 'mental',
                done: setupFlags.mental,
                to: '/mental',
                label: 'Mental Growth — Daily goals',
                icon: Brain,
                accent: 'lavender',
              },
              {
                key: 'college',
                done: setupFlags.college,
                to: '/college',
                label: 'College & Semester — Semester and subjects',
                icon: GraduationCap,
                accent: 'lavender',
              },
            ].map(({ key, done, to, label, icon: Icon, accent }) => (
              <Link
                key={key}
                to={to}
                className="glass-tile group flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition-all hover:bg-white/16 hover:-translate-y-0.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${QUICK_ICON_STYLES[accent]}`}>
                    <Icon className="h-[17px] w-[17px]" />
                  </div>
                  <span className="text-sm font-medium text-white">{label}</span>
                </div>
                <Badge variant={done ? 'sage' : 'neutral'} className="shrink-0">
                  {done ? 'Done' : 'Set up'}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      ) : (
        <>
          {/* Top Hero Row */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card tint="sage" className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center lg:col-span-6">
              <div className="min-w-0 flex-1 space-y-2.5">
                <Badge variant="sage" dot>
                  Today’s Completion
                </Badge>
                <div className="space-y-1 text-sm text-white/86">
                  <p>
                    <span className="font-semibold text-white">Physical Glow-up:</span>{' '}
                    {pillars.physical.done} of {pillars.physical.total} done
                  </p>
                  <p>
                    <span className="font-semibold text-white">Mental Growth:</span>{' '}
                    {pillars.mental.done} of {pillars.mental.total} done
                  </p>
                  <p>
                    <span className="font-semibold text-white">College &amp; Semester:</span>{' '}
                    {pillars.college.done} of {pillars.college.total} done
                  </p>
                </div>
                <Link
                  to={nextCheckInTo}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CF0A6]"
                >
                  Open today’s check-in <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="flex shrink-0 items-center justify-center sm:pr-2">
                <ProgressRing
                  value={ringPct}
                  label={`${ringPct}%`}
                  size={124}
                  strokeWidth={10}
                  color="#3D8E66"
                  trackColor="rgba(255, 255, 255, 0.18)"
                  sublabel="Complete"
                />
              </div>
            </Card>

            <Card hover tint="sage" className="flex flex-col justify-between gap-4 lg:col-span-3">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#289652]/28 text-[#8CF5B2] border border-[#7CF0A6]/42">
                  <Flame className="h-5 w-5" />
                </div>
                <Badge variant="sage">
                  {gamification ? `Lv.${gamification.xp.level} · ${gamification.xp.totalXp} XP` : 'IST'}
                </Badge>
              </div>
              <div>
                <p className="text-xs font-medium text-white/70">Current Streak</p>
                <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                  {dashSummary?.current_streak ?? 0}{' '}
                  <span className="text-base font-medium text-white/70">days</span>
                </p>
              </div>
            </Card>

            <Card hover tint="lavender" className="flex flex-col justify-between gap-4 lg:col-span-3">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7C63D1]/28 text-[#DDD4FF] border border-[#CFC2FF]/42">
                  <Award className="h-5 w-5" />
                </div>
                <Link to="/achievements">
                  <Badge variant="lavender">
                    {gamification
                      ? `${gamification.achievements.filter((a) => a.unlocked).length}/${gamification.achievements.length} badges`
                      : 'Badges'}
                  </Badge>
                </Link>
              </div>
              <div>
                <p className="text-xs font-medium text-white/70">Longest Streak</p>
                <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                  {dashSummary?.longest_streak ?? 0}{' '}
                  <span className="text-base font-medium text-white/70">days</span>
                </p>
                <p className="mt-1.5 text-xs text-white/76">Asia/Kolkata local dates.</p>
              </div>
            </Card>
          </div>

          {/* All Pillars Completion */}
          <Card>
            <SectionHeader
              title="All Pillars Completion"
              subtitle="Live progress across every active area"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Link
                to="/physical"
                className="glass-tile space-y-2 rounded-2xl p-4 transition-all hover:bg-white/16 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">Physical Glow-up</span>
                  <Badge variant="sage">{pillars.physical.pct ?? 0}%</Badge>
                </div>
                <ProgressBar value={pillars.physical.pct ?? 0} variant="sage" />
                <p className="text-xs text-white/72">
                  {pillars.physical.done} of {pillars.physical.total} done today
                  {pillars.physical.is_rest_day ? ' (Rest day)' : ''}
                </p>
              </Link>

              <Link
                to="/mental"
                className="glass-tile space-y-2 rounded-2xl p-4 transition-all hover:bg-white/16 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">Mental Growth</span>
                  <Badge variant="lavender">{pillars.mental.pct ?? 0}%</Badge>
                </div>
                <ProgressBar value={pillars.mental.pct ?? 0} variant="lavender" />
                <p className="text-xs text-white/72">
                  {pillars.mental.done} of {pillars.mental.total} done today
                </p>
              </Link>

              <Link
                to="/college"
                className="glass-tile space-y-2 rounded-2xl p-4 transition-all hover:bg-white/16 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">College &amp; Semester</span>
                  <Badge variant="skysoft">{pillars.college.pct ?? 0}%</Badge>
                </div>
                <ProgressBar value={pillars.college.pct ?? 0} variant="skysoft" />
                <p className="text-xs text-white/72">
                  {pillars.college.done} of {pillars.college.total} done today
                </p>
              </Link>

              {pillars.aiml && (
                <Link
                  to="/ai-ml"
                  className="glass-tile space-y-2 rounded-2xl p-4 transition-all hover:bg-white/16 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">AI/ML 90-Day</span>
                    <Badge variant="skysoft">{pillars.aiml.pct}%</Badge>
                  </div>
                  <ProgressBar value={pillars.aiml.pct} variant="skysoft" />
                  <p className="text-xs text-white/72">
                    {pillars.aiml.started
                      ? `${pillars.aiml.completed_days} / ${pillars.aiml.total_days} days · ${pillars.aiml.completed_tasks}/${pillars.aiml.total_tasks} tasks`
                      : 'Not started yet'}
                  </p>
                </Link>
              )}

              {pillars.hackathons && (
                <Link
                  to="/hackathons"
                  className="glass-tile space-y-2 rounded-2xl p-4 transition-all hover:bg-white/16 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">Hackathons</span>
                    <Badge variant="sage">{pillars.hackathons.won} won</Badge>
                  </div>
                  <ProgressBar value={pillars.hackathons.pct} variant="sage" />
                  <p className="text-xs text-white/72">
                    {pillars.hackathons.total} tracked · {pillars.hackathons.upcoming} upcoming
                  </p>
                </Link>
              )}
            </div>
          </Card>

          {/* Quick Navigation */}
          <Card>
            <SectionHeader title="Quick Navigation" subtitle="Jump straight into any pillar or calendar" />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {PILLAR_QUICK_LINKS.map(({ to, title, desc, icon: Icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="glass-tile group flex items-center gap-3 rounded-2xl p-3 transition-all hover:bg-white/16 hover:-translate-y-0.5"
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${QUICK_ICON_STYLES[accent]}`}>
                    <Icon className="h-[17px] w-[17px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{title}</p>
                    <p className="truncate text-xs text-white/70">{desc}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-white/65" />
                </Link>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

// Preserved legacy dashboard (habits, weekly activity, reminders, summary cards) — not rendered in default view
export function LegacyDashboardView() {
  const { user } = useAuth();
  const { notifyGamification } = useGamificationToast();
  const todayIso = getLocalTodayIso('Asia/Kolkata');
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || USER_PREVIEW.firstName;

  const [gamification, setGamification] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [remForm, setRemForm] = useState({ title: '', remindDate: todayIso, remindTime: '18:00' });
  const [notifPerm, setNotifPerm] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const [habits, setHabits] = useState([]);
  const [summary, setSummary] = useState({
    date: todayIso,
    isRestDay: false,
    isClosed: false,
    scheduledCount: 0,
    countedTotal: 0,
    completedCount: 0,
    excusedCount: 0,
    missedCount: 0,
    completionPct: null,
  });
  const [showArchived, setShowArchived] = useState(false);
  const [loadingHabits, setLoadingHabits] = useState(true);
  const [habitError, setHabitError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);

  const loadAll = useCallback(async () => {
    setLoadingHabits(true);
    setHabitError('');
    try {
      const [hRes, gRes, aRes, rRes] = await Promise.all([
        habitsApi.list({ date: todayIso, includeArchived: showArchived }),
        gamificationApi.getOverview().catch(() => null),
        analyticsApi.getReport(shiftDays(todayIso, -6), todayIso).catch(() => null),
        remindersApi.list().catch(() => null),
      ]);
      setHabits(hRes.habits || []);
      if (hRes.summary) setSummary(hRes.summary);
      if (gRes) setGamification(gRes);
      if (aRes) setAnalytics(aRes);
      if (rRes) setReminders(rRes.reminders || []);
    } catch (err) {
      setHabitError(err.message || 'Could not load dashboard data.');
    } finally {
      setLoadingHabits(false);
    }
  }, [todayIso, showArchived]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveHabit = async (payload) => {
    if (editingHabit) await habitsApi.update(editingHabit.id, payload);
    else await habitsApi.create(payload);
    setEditingHabit(null);
    await loadAll();
  };

  const handleToggleComplete = async (habit, nextCompleted) => {
    setHabitError('');
    try {
      const res = await habitsApi.toggleLog(habit.id, { date: todayIso, completed: nextCompleted });
      if (res?.gamification) notifyGamification(res.gamification);
      await loadAll();
    } catch (err) {
      setHabitError(err.message || 'Could not update habit.');
    }
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  };

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const ringValue = summary.completionPct ?? (summary.isRestDay ? 100 : 0);
  const ringLabel =
    summary.completionPct === null ? (summary.isRestDay ? 'Rest' : '—') : `${summary.completionPct}%`;

  const weeklySeries = analytics?.series || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${formattedDate} · IST`}
        title={`${greeting}, ${firstName}`}
        description="Everything below reflects your real authenticated MySQL data — habits, streaks, XP, reminders, and progress."
        badge={
          <Badge variant={summary.isClosed ? 'lavender' : 'sage'}>
            {summary.isClosed ? 'Day Closed' : 'Live Synced'}
          </Badge>
        }
        actions={
          <>
              <Link
                to="/check-in"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#34B861]/82 to-[#228246]/82 border border-[#9CF4BA]/48 backdrop-blur-md px-4 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(30,130,68,0.52),inset_0_1px_0_rgba(255,255,255,0.36)] hover:from-[#3BC96B]/92 hover:to-[#27944F]/92"
              >
                <SunMedium className="h-4 w-4" /> Daily Check-in
              </Link>
              <Link
                to="/analytics"
                className="inline-flex items-center gap-2 rounded-full border border-white/38 bg-[#101E17]/38 backdrop-blur-md px-4 py-2 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-white/22 hover:border-white/58"
              >
                Analytics
              </Link>
          </>
        }
      />

      {/* Top Hero Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card tint="sage" className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center lg:col-span-6">
          <div className="min-w-0 flex-1 space-y-2">
            <Badge variant={summary.isRestDay ? 'lavender' : 'sage'} dot>
              {summary.isRestDay ? 'Rest Day Active' : 'Today’s Completion'}
            </Badge>
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              {summary.countedTotal === 0
                ? summary.isRestDay
                  ? 'No counted workouts today'
                  : 'No habits scheduled today'
                : `${summary.completedCount} of ${summary.countedTotal} scheduled complete`}
            </h2>
            <p className="text-sm leading-relaxed text-white/76">
              Only scheduled habits count toward today’s completion. Rest days excuse Fitness habits.
            </p>
            <Link to="/check-in" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CF0A6]">
              Open check-in &amp; close day <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="flex shrink-0 items-center justify-center sm:pr-2">
            <ProgressRing
              value={ringValue}
              label={ringLabel}
              size={124}
              strokeWidth={10}
              color={summary.isRestDay ? '#7C67C4' : '#3D8E66'}
              trackColor={summary.isRestDay ? '#F0ECFB' : '#E8F2EC'}
              sublabel={summary.isRestDay && summary.completionPct === null ? 'Recovery' : 'Complete'}
            />
          </div>
        </Card>

        <Card hover tint="sage" className="flex flex-col justify-between gap-4 lg:col-span-3">
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#289652]/28 text-[#8CF5B2] border border-[#7CF0A6]/42">
              <Flame className="h-5 w-5" />
            </div>
            <Badge variant="sage">
              {gamification ? `Lv.${gamification.xp.level} · ${gamification.xp.totalXp} XP` : 'IST'}
            </Badge>
          </div>
          <div>
            <p className="text-xs font-medium text-white/70">Current Streak</p>
            <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
              {gamification?.streaks?.checkIn?.current ?? 0}{' '}
              <span className="text-base font-medium text-white/70">days</span>
            </p>
            <p className="mt-1.5 text-xs text-white/76">
              Workout streak: {gamification?.streaks?.workout?.current ?? 0}d (rest-safe)
            </p>
          </div>
        </Card>

        <Card hover tint="lavender" className="flex flex-col justify-between gap-4 lg:col-span-3">
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7C63D1]/28 text-[#DDD4FF] border border-[#CFC2FF]/42">
              <Award className="h-5 w-5" />
            </div>
            <Link to="/achievements">
              <Badge variant="lavender">
                {gamification
                  ? `${gamification.achievements.filter((a) => a.unlocked).length}/${gamification.achievements.length} badges`
                  : 'Badges'}
              </Badge>
            </Link>
          </div>
          <div>
            <p className="text-xs font-medium text-white/70">Longest Streak</p>
            <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
              {gamification?.streaks?.checkIn?.longest ?? 0}{' '}
              <span className="text-base font-medium text-white/70">days</span>
            </p>
            <p className="mt-1.5 text-xs text-white/76">Asia/Kolkata local dates.</p>
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Habits & Daily Checklist"
            subtitle={`Today (${todayIso}) · Real MySQL CRUD`}
          />
          <HabitManagerCard
            habits={habits}
            loading={loadingHabits}
            error={habitError}
            showArchived={showArchived}
            onToggleShowArchived={() => setShowArchived((v) => !v)}
            onAdd={() => { setEditingHabit(null); setModalOpen(true); }}
            onEdit={(h) => { setEditingHabit(h); setModalOpen(true); }}
            onArchive={async (h) => { await habitsApi.archive(h.id); await loadAll(); }}
            onRestore={async (h) => { await habitsApi.restore(h.id); await loadAll(); }}
            onDelete={async (h) => { await habitsApi.remove(h.id); await loadAll(); }}
            onToggleComplete={handleToggleComplete}
            isRestDay={summary.isRestDay}
          />
        </Card>

        <Card className="flex flex-col lg:col-span-5">
          <SectionHeader
            title="Weekly Activity (7D)"
            subtitle="Real backend habit completion %"
            actionLabel="Analytics"
            actionTo="/analytics"
          />
          <div className="h-[260px] w-full flex-1 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklySeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashSageFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3D8E66" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3D8E66" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip />
                <Area type="monotone" dataKey="habitCompletionPct" name="Completion %" stroke="#5CE68E" strokeWidth={2.5} fill="url(#dashSageFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/18 pt-4">
            <div>
              <p className="text-[11px] font-medium text-white/70">Avg. Completion</p>
              <p className="mt-0.5 font-display text-lg font-bold text-white tabular-nums">
                {analytics?.summary?.completionPct !== null && analytics?.summary?.completionPct !== undefined
                  ? `${analytics.summary.completionPct}%`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-white/70">Study Time</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#CFC2FF] tabular-nums">
                {((analytics?.summary?.studyMinutes ?? 0) / 60).toFixed(1)}h
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-white/70">7D XP</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#7CF0A6] tabular-nums">
                +{analytics?.summary?.xpEarned ?? 0}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Live Pillar Progress Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card hover tint="sage" className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#289652]/28 text-[#8CF5B2] border border-[#7CF0A6]/42">
                <Dumbbell className="h-[18px] w-[18px]" />
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-white">Workouts (7D)</h3>
                <p className="text-[11px] text-white/70">Real logged sessions</p>
              </div>
            </div>
            <Link to="/physical" className="text-xs font-medium text-[#7CF0A6] hover:underline">Open</Link>
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {analytics?.summary?.workouts ?? 0} <span className="text-xs font-medium text-white/70">sessions</span>
          </p>
        </Card>

        <Card hover tint="lavender" className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C63D1]/28 text-[#DDD4FF] border border-[#CFC2FF]/42">
                <GraduationCap className="h-[18px] w-[18px]" />
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-white">Semester Progress</h3>
                <p className="text-[11px] text-white/70">Topic-based completion</p>
              </div>
            </div>
            <Link to="/college" className="text-xs font-medium text-[#CFC2FF] hover:underline">Open</Link>
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-2xl font-bold text-white tabular-nums">
              {analytics?.semesterProgress?.progressPct ?? 0}%
            </p>
            <ProgressBar value={analytics?.semesterProgress?.progressPct ?? 0} variant="lavender" />
          </div>
        </Card>

        <Card hover tint="skysoft" className="flex flex-col justify-between gap-4 md:col-span-2 xl:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3C86CE]/28 text-[#A6D8FF] border border-[#8CC8FF]/42">
                <Cpu className="h-[18px] w-[18px]" />
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-white">AI/ML 90-Day</h3>
                <p className="text-[11px] text-white/70">Task-based progress</p>
              </div>
            </div>
            <Link to="/ai-ml" className="text-xs font-medium text-[#8CC8FF] hover:underline">Open</Link>
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-2xl font-bold text-white tabular-nums">
              {analytics?.learningChallengeProgress?.progressPct ?? 0}%{' '}
              <span className="text-xs font-medium text-white/70">
                ({analytics?.learningChallengeProgress?.completedDays ?? 0}/90 days)
              </span>
            </p>
            <ProgressBar value={analytics?.learningChallengeProgress?.progressPct ?? 0} variant="skysoft" />
          </div>
        </Card>
      </div>

      {/* Live Reminders CRUD + Quick Navigation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6 space-y-4">
          <SectionHeader
            title="Reminders"
            subtitle="Pending & completed with in-app + browser alerts"
            right={
              notifPerm === 'default' ? (
                <Button size="sm" variant="soft" onClick={handleRequestNotifications}>
                  <Bell className="h-3.5 w-3.5" /> Enable Alerts
                </Button>
              ) : notifPerm === 'granted' ? (
                <Badge variant="sage">Alerts On</Badge>
              ) : null
            }
          />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!remForm.title.trim()) return;
              await remindersApi.create({
                title: remForm.title.trim(),
                remindDate: remForm.remindDate,
                remindTime: remForm.remindTime,
              });
              setRemForm({ title: '', remindDate: todayIso, remindTime: '18:00' });
              const res = await remindersApi.list();
              setReminders(res.reminders || []);
            }}
            className="grid grid-cols-12 gap-2"
          >
            <input
              required
              placeholder="New reminder..."
              value={remForm.title}
              onChange={(e) => setRemForm((p) => ({ ...p, title: e.target.value }))}
              className="col-span-12 rounded-xl border border-white/34 bg-white/12 px-3 py-1.5 text-xs sm:col-span-5"
            />
            <input
              type="date"
              value={remForm.remindDate}
              onChange={(e) => setRemForm((p) => ({ ...p, remindDate: e.target.value }))}
              className="col-span-5 rounded-xl border border-white/34 bg-white/12 px-2 py-1.5 text-xs sm:col-span-3"
            />
            <input
              type="time"
              value={remForm.remindTime}
              onChange={(e) => setRemForm((p) => ({ ...p, remindTime: e.target.value }))}
              className="col-span-4 rounded-xl border border-white/34 bg-white/12 px-2 py-1.5 text-xs sm:col-span-2"
            />
            <Button type="submit" size="sm" className="col-span-3 sm:col-span-2">
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>

          {reminders.length === 0 ? (
            <p className="py-4 text-center text-xs text-white/70">No reminders yet — add one above.</p>
          ) : (
            <ul className="space-y-2">
              {reminders.slice(0, 6).map((rem) => {
                const done = rem.status === 'COMPLETED';
                return (
                  <li key={rem.id} className="glass-tile flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        await remindersApi.update(rem.id, { status: done ? 'PENDING' : 'COMPLETED' });
                        const res = await remindersApi.list();
                        setReminders(res.reminders || []);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${done ? 'border-[#3D8E66] bg-[#3D8E66] text-white' : 'border-white/30 bg-white/10'}`}>
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <p className={`truncate font-medium ${done ? 'text-white/70 line-through' : 'text-white'}`}>
                          {rem.title}
                        </p>
                        <p className="text-[11px] text-white/70 tabular-nums">
                          {rem.remindDate} · {rem.remindTime} IST
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await remindersApi.remove(rem.id);
                        setReminders((prev) => prev.filter((x) => x.id !== rem.id));
                      }}
                      className="text-[#FFA3A3] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-6">
          <SectionHeader title="Quick Navigation" subtitle="Jump straight into any transformation pillar" />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {QUICK_LINKS.map(({ to, title, desc, icon: Icon, accent }) => (
              <Link
                key={to}
                to={to}
                className="glass-tile group flex items-center gap-3 rounded-2xl p-3 transition-all hover:bg-white/16 hover:-translate-y-0.5"
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${QUICK_ICON_STYLES[accent]}`}>
                  <Icon className="h-[17px] w-[17px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{title}</p>
                  <p className="truncate text-xs text-white/70">{desc}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-white/65" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <HabitModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingHabit(null); }}
        onSave={handleSaveHabit}
        initialHabit={editingHabit}
        defaultDate={todayIso}
      />
    </div>
  );
}
