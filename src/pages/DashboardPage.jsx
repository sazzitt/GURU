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
  Brain,
  CalendarDays,
  Cpu,
  Dumbbell,
  Flame,
  GraduationCap,
  SunMedium,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge, getPillarBadgeVariant } from '../components/ui/Badge.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { HabitManagerCard } from '../components/habits/HabitManagerCard.jsx';
import { HabitModal } from '../components/habits/HabitModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePreviewState } from '../context/PreviewStateContext.jsx';
import { useGamificationToast } from '../context/GamificationToastContext.jsx';
import { habitsApi } from '../lib/habitsApi.js';
import { gamificationApi } from '../lib/gamificationApi.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';
import {
  PILLAR_SUMMARY,
  USER_PREVIEW,
  WEEKLY_ACTIVITY_DATA,
} from '../data/mockData.js';

function getGreeting(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const QUICK_LINKS = [
  { to: '/check-in', title: 'Daily Check-in', desc: 'Notes, rest day & close day', icon: SunMedium, accent: 'sage' },
  { to: '/physical', title: 'Physical Glow-up', desc: 'Workouts & skincare', icon: Dumbbell, accent: 'sage' },
  { to: '/mental', title: 'Mental Growth', desc: 'Reading & mindfulness', icon: Brain, accent: 'lavender' },
  { to: '/college', title: 'College & Semester', desc: 'Courses & deadlines', icon: GraduationCap, accent: 'lavender' },
  { to: '/ai-ml', title: 'AI/ML Challenge', desc: 'Day 38 of 90 track', icon: Cpu, accent: 'skysoft' },
  { to: '/calendar', title: 'Calendar History', desc: 'Habit completion history', icon: CalendarDays, accent: 'skysoft' },
];

const QUICK_ICON_STYLES = {
  sage: 'bg-[#EFF8F3] text-[#2F7552]',
  lavender: 'bg-[#F5F3FD] text-[#6651AD]',
  skysoft: 'bg-[#F0F6FC] text-[#3467A3]',
};

export function DashboardPage() {
  const { reminders } = usePreviewState();
  const { user } = useAuth();
  const { notifyGamification } = useGamificationToast();
  const todayIso = getLocalTodayIso('Asia/Kolkata');
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || USER_PREVIEW.firstName;

  const [gamification, setGamification] = useState(null);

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

  const loadHabits = useCallback(async () => {
    setLoadingHabits(true);
    setHabitError('');
    try {
      const [data, gamRes] = await Promise.all([
        habitsApi.list({
          date: todayIso,
          includeArchived: showArchived,
        }),
        gamificationApi.getOverview().catch(() => null),
      ]);
      setHabits(data.habits || []);
      if (data.summary) setSummary(data.summary);
      if (gamRes) setGamification(gamRes);
    } catch (err) {
      setHabitError(err.message || 'Could not load habits from API.');
    } finally {
      setLoadingHabits(false);
    }
  }, [todayIso, showArchived]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const handleSaveHabit = async (payload) => {
    if (editingHabit) {
      await habitsApi.update(editingHabit.id, payload);
    } else {
      await habitsApi.create(payload);
    }
    setEditingHabit(null);
    await loadHabits();
  };

  const handleArchive = async (habit) => {
    setHabitError('');
    try {
      await habitsApi.archive(habit.id);
      await loadHabits();
    } catch (err) {
      setHabitError(err.message || 'Failed to archive habit.');
    }
  };

  const handleRestore = async (habit) => {
    setHabitError('');
    try {
      await habitsApi.restore(habit.id);
      await loadHabits();
    } catch (err) {
      setHabitError(err.message || 'Failed to restore habit.');
    }
  };

  const handleDelete = async (habit) => {
    setHabitError('');
    try {
      await habitsApi.remove(habit.id);
      await loadHabits();
    } catch (err) {
      setHabitError(err.message || 'Failed to delete habit.');
    }
  };

  const handleToggleComplete = async (habit, nextCompleted) => {
    setHabitError('');
    try {
      const res = await habitsApi.toggleLog(habit.id, {
        date: todayIso,
        completed: nextCompleted,
      });
      if (res?.gamification) {
        notifyGamification(res.gamification);
      }
      await loadHabits();
    } catch (err) {
      setHabitError(err.message || 'Could not update habit completion.');
    }
  };

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const aimlPct = Math.round(
    (PILLAR_SUMMARY.aiml.currentDay / PILLAR_SUMMARY.aiml.totalDays) * 100
  );
  const workoutPct = Math.round(
    (PILLAR_SUMMARY.workout.sessionsCompleted / PILLAR_SUMMARY.workout.sessionsTarget) * 100
  );

  const ringValue = summary.completionPct ?? (summary.isRestDay ? 100 : 0);
  const ringLabel = summary.completionPct === null ? (summary.isRestDay ? 'Rest' : '—') : `${summary.completionPct}%`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formattedDate}
        title={`${greeting}, ${firstName}`}
        description="Only scheduled habits count toward today’s completion. Rest days never count as missed workouts."
        badge={
          <Badge variant={summary.isClosed ? 'lavender' : 'sage'}>
            {summary.isClosed ? 'Day Closed' : 'Live Habits API'}
          </Badge>
        }
        actions={
          <>
            <Link
              to="/check-in"
              className="inline-flex items-center gap-2 rounded-xl border border-[#2F7552] bg-[#2F7552] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#265D42]"
            >
              <SunMedium className="h-4 w-4" />
              Daily Check-in
            </Link>
            <Link
              to="/calendar"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DCE3DF] bg-white px-4 py-2 text-sm font-medium text-[#18211C] transition-colors hover:bg-[#F4F7F5]"
            >
              Habit History
            </Link>
          </>
        }
      />

      {/* Top Hero Row: Today's Completion + Streaks */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center lg:col-span-6">
          <div className="min-w-0 flex-1 space-y-2">
            <Badge variant={summary.isRestDay ? 'lavender' : 'sage'} dot>
              {summary.isRestDay ? 'Rest Day Active' : 'Today’s Completion'}
            </Badge>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#18211C]">
              {summary.countedTotal === 0
                ? summary.isRestDay
                  ? 'No counted workouts today'
                  : 'No habits scheduled today'
                : `${summary.completedCount} of ${summary.countedTotal} scheduled complete`}
            </h2>
            <p className="text-sm leading-relaxed text-[#607067]">
              {summary.excusedCount > 0
                ? `${summary.excusedCount} Fitness habit(s) excused for your rest day.`
                : 'Completed items persist directly to MySQL with duplicate-click protection.'}
            </p>
            <div className="pt-1">
              <Link
                to="/check-in"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F7552] hover:text-[#265D42]"
              >
                Open check-in &amp; close day
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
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

        <Card hover className="flex flex-col justify-between gap-4 lg:col-span-3">
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF8F3] text-[#2F7552]">
              <Flame className="h-5 w-5" />
            </div>
            <Badge variant="sage">
              {gamification ? `Lv.${gamification.xp.level} · ${gamification.xp.totalXp} XP` : 'IST'}
            </Badge>
          </div>
          <div>
            <p className="text-xs font-medium text-[#78877F]">Current Streak</p>
            <p className="mt-1 font-display text-3xl font-bold tracking-tight text-[#18211C] tabular-nums">
              {gamification?.streaks?.checkIn?.current ?? 0}{' '}
              <span className="text-base font-medium text-[#78877F]">days</span>
            </p>
            <p className="mt-1.5 text-xs text-[#607067]">
              Workout streak: {gamification?.streaks?.workout?.current ?? 0}d (rest-safe)
            </p>
          </div>
        </Card>

        <Card hover className="flex flex-col justify-between gap-4 lg:col-span-3">
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F3FD] text-[#6651AD]">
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
            <p className="text-xs font-medium text-[#78877F]">Longest Streak</p>
            <p className="mt-1 font-display text-3xl font-bold tracking-tight text-[#18211C] tabular-nums">
              {gamification?.streaks?.checkIn?.longest ?? 0}{' '}
              <span className="text-base font-medium text-[#78877F]">days</span>
            </p>
            <p className="mt-1.5 text-xs text-[#607067]">
              Calculated in Asia/Kolkata dates.
            </p>
          </div>
        </Card>
      </div>

      {/* Main Content Grid: Real Habit CRUD Checklist + Weekly Activity Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Habits & Daily Checklist"
            subtitle={`Today (${todayIso}) · Create, edit, archive, and track with schedules`}
          />
          <HabitManagerCard
            habits={habits}
            loading={loadingHabits}
            error={habitError}
            showArchived={showArchived}
            onToggleShowArchived={() => setShowArchived((v) => !v)}
            onAdd={() => {
              setEditingHabit(null);
              setModalOpen(true);
            }}
            onEdit={(habit) => {
              setEditingHabit(habit);
              setModalOpen(true);
            }}
            onArchive={handleArchive}
            onRestore={handleRestore}
            onDelete={handleDelete}
            onToggleComplete={handleToggleComplete}
            isRestDay={summary.isRestDay}
          />
        </Card>

        <Card className="flex flex-col lg:col-span-5">
          <SectionHeader
            title="Weekly Activity"
            subtitle="Sample completion trend (%) preview"
            actionLabel="Full analytics"
            actionTo="/analytics"
          />
          <div className="h-[290px] w-full flex-1 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={WEEKLY_ACTIVITY_DATA}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="sageFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3D8E66" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3D8E66" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECF0ED" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    boxShadow: '0 8px 24px rgba(24,33,28,0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value}%`, 'Completion']}
                />
                <Area
                  type="monotone"
                  dataKey="completion"
                  stroke="#3D8E66"
                  strokeWidth={2.5}
                  fill="url(#sageFill)"
                  animationDuration={450}
                  activeDot={{ r: 5, fill: '#2F7552', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#EEF2EF] pt-4">
            <div>
              <p className="text-[11px] font-medium text-[#78877F]">Avg. Completion</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#18211C] tabular-nums">
                82%
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#78877F]">Best Day</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#2F7552]">
                Wednesday
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#78877F]">Active Time</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#18211C] tabular-nums">
                21.9 hrs
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Three Progress Pillar Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card hover className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF8F3] text-[#2F7552]">
                <Dumbbell className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold text-[#18211C]">
                  Workout Progress
                </h3>
                <p className="text-[11px] text-[#78877F]">Sample weekly preview</p>
              </div>
            </div>
            <Link
              to="/physical"
              className="shrink-0 text-xs font-medium text-[#2F7552] hover:underline"
            >
              Details
            </Link>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-bold text-[#18211C] tabular-nums">
                {PILLAR_SUMMARY.workout.sessionsCompleted}/{PILLAR_SUMMARY.workout.sessionsTarget}
                <span className="ml-1.5 text-xs font-medium text-[#78877F]">sessions</span>
              </span>
              <span className="text-xs font-semibold text-[#2F7552] tabular-nums">
                {workoutPct}%
              </span>
            </div>
            <ProgressBar value={workoutPct} variant="sage" />
            <p className="text-xs text-[#607067]">
              Next: {PILLAR_SUMMARY.workout.nextSession} · {PILLAR_SUMMARY.workout.weeklyMinutes} min logged
            </p>
          </div>
        </Card>

        <Card hover className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F3FD] text-[#6651AD]">
                <GraduationCap className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold text-[#18211C]">
                  Semester Study
                </h3>
                <p className="text-[11px] text-[#78877F]">{PILLAR_SUMMARY.semester.name}</p>
              </div>
            </div>
            <Link
              to="/college"
              className="shrink-0 text-xs font-medium text-[#6651AD] hover:underline"
            >
              Details
            </Link>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="font-display text-2xl font-bold text-[#18211C] tabular-nums">
                {PILLAR_SUMMARY.semester.progress}%
                <span className="ml-1.5 text-xs font-medium text-[#78877F]">syllabus</span>
              </span>
              <span className="text-xs font-semibold text-[#6651AD] tabular-nums whitespace-nowrap">
                Target {PILLAR_SUMMARY.semester.targetGpa} GPA
              </span>
            </div>
            <ProgressBar value={PILLAR_SUMMARY.semester.progress} variant="lavender" />
            <p className="text-xs text-[#607067]">
              {PILLAR_SUMMARY.semester.creditsCompleted}/{PILLAR_SUMMARY.semester.creditsTotal} credits · {PILLAR_SUMMARY.semester.upcomingExams} upcoming exams
            </p>
          </div>
        </Card>

        <Card hover className="flex flex-col justify-between gap-4 md:col-span-2 xl:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0F6FC] text-[#3467A3]">
                <Cpu className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold text-[#18211C]">
                  AI/ML 90-Day
                </h3>
                <p className="text-[11px] text-[#78877F]">Sample phase preview</p>
              </div>
            </div>
            <Link
              to="/ai-ml"
              className="shrink-0 text-xs font-medium text-[#3467A3] hover:underline"
            >
              Details
            </Link>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-bold text-[#18211C] tabular-nums">
                Day {PILLAR_SUMMARY.aiml.currentDay}
                <span className="ml-1.5 text-xs font-medium text-[#78877F]">
                  / {PILLAR_SUMMARY.aiml.totalDays}
                </span>
              </span>
              <span className="text-xs font-semibold text-[#3467A3] tabular-nums">
                {aimlPct}%
              </span>
            </div>
            <ProgressBar value={aimlPct} variant="skysoft" />
            <p className="text-xs text-[#607067]">
              {PILLAR_SUMMARY.aiml.hoursLogged} hrs logged · {PILLAR_SUMMARY.aiml.projectsDone}/{PILLAR_SUMMARY.aiml.projectsTotal} projects shipped
            </p>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Upcoming Reminders + Quick Navigation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <SectionHeader
            title="Upcoming Reminders"
            subtitle="Preview schedule across all pillars"
            actionLabel="Calendar"
            actionTo="/calendar"
          />
          <ul className="divide-y divide-[#EEF2EF]">
            {reminders.map((rem) => (
              <li
                key={rem.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#18211C]">
                    {rem.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#78877F]">{rem.due}</p>
                </div>
                <Badge variant={getPillarBadgeVariant(rem.category)}>
                  {rem.category}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-6">
          <SectionHeader
            title="Quick Navigation"
            subtitle="Jump straight into any transformation pillar"
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {QUICK_LINKS.map(({ to, title, desc, icon: Icon, accent }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-3 rounded-xl border border-[#E8ECEA] bg-[#FAFBF9] p-3 transition-all duration-150 hover:border-[#CFE0D5] hover:bg-white hover:shadow-sm"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    QUICK_ICON_STYLES[accent]
                  }`}
                >
                  <Icon className="h-[17px] w-[17px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#18211C] group-hover:text-[#265D42]">
                    {title}
                  </p>
                  <p className="truncate text-xs text-[#78877F]">{desc}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#98A49E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2F7552]" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <HabitModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingHabit(null);
        }}
        onSave={handleSaveHabit}
        initialHabit={editingHabit}
        defaultDate={todayIso}
      />
    </div>
  );
}
