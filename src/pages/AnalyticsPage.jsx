import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { analyticsApi } from '../lib/phase7Api.js';
import { getLocalTodayIso } from '../lib/habitConstants.js';

function shiftDays(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function formatDelta(val, suffix = '') {
  if (val === null || val === undefined) return '—';
  if (val > 0) return `+${val}${suffix}`;
  return `${val}${suffix}`;
}

export function AnalyticsPage() {
  const todayIst = getLocalTodayIso('Asia/Kolkata');
  const [preset, setPreset] = useState('7D');
  const [start, setStart] = useState(shiftDays(todayIst, -6));
  const [end, setEnd] = useState(todayIst);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const applyPreset = (p) => {
    setPreset(p);
    const days = p === '7D' ? 6 : p === '30D' ? 29 : 89;
    setEnd(todayIst);
    setStart(shiftDays(todayIst, -days));
  };

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await analyticsApi.getReport(start, end);
      setReport(data);
    } catch (err) {
      setError(err.message || 'Could not load analytics report.');
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const series = report?.series || [];
  const hasAnyActivity = series.some(
    (d) => d.hasScheduledHabits || d.studyMinutes > 0 || d.workoutCount > 0 || d.aimlSessions > 0 || d.xpEarned > 0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Deduplicated Real-Time Reports · Asia/Kolkata"
        title="Analytics"
        description="Real aggregated metrics from MySQL with date-range filters and period-over-period comparisons."
        badge={<Badge variant="sage">Live API</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/34 bg-white/12 backdrop-blur-md p-1">
              {['7D', '30D', '90D'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => applyPreset(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    preset === r ? 'bg-[#289652]/28 text-[#8CF5B2]' : 'text-white/90'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={start}
              onChange={(e) => { setPreset('CUSTOM'); setStart(e.target.value); }}
              className="rounded-xl border border-white/34 bg-white/12 px-2.5 py-1.5 text-xs"
            />
            <span className="text-xs text-white/70">→</span>
            <input
              type="date"
              value={end}
              onChange={(e) => { setPreset('CUSTOM'); setEnd(e.target.value); }}
              className="rounded-xl border border-white/34 bg-white/12 px-2.5 py-1.5 text-xs"
            />
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 backdrop-blur-sm px-4 py-2.5 text-xs text-[#FFC9C9]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center py-20 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" /> Aggregating analytics…
        </Card>
      ) : (
        <>
          {/* Summary KPI Strip with Comparison Deltas */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                label: 'Habit Completion',
                value: report?.summary?.completionPct !== null ? `${report.summary.completionPct}%` : '—',
                delta: formatDelta(report?.comparison?.completionPctDelta, '%'),
              },
              {
                label: 'Study Time',
                value: `${((report?.summary?.studyMinutes ?? 0) / 60).toFixed(1)}h`,
                delta: formatDelta(report?.comparison?.studyMinutesDelta, 'm'),
              },
              {
                label: 'Workouts',
                value: report?.summary?.workouts ?? 0,
                delta: formatDelta(report?.comparison?.workoutsDelta),
              },
              {
                label: 'AI/ML Sessions',
                value: report?.summary?.aimlSessions ?? 0,
                delta: formatDelta(report?.comparison?.aimlSessionsDelta),
              },
              {
                label: 'XP Earned',
                value: `${report?.summary?.xpEarned ?? 0}`,
                delta: formatDelta(report?.comparison?.xpEarnedDelta, ' XP'),
              },
            ].map((kpi) => (
              <Card key={kpi.label} hover padding="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-white/70">{kpi.label}</p>
                  <Badge variant="sage">{kpi.delta}</Badge>
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                  {kpi.value}
                </p>
              </Card>
            ))}
          </div>

          {!hasAnyActivity && (
            <Card className="py-10 text-center text-sm text-white/76">
              No activity recorded in <strong>{start}</strong> → <strong>{end}</strong> yet.
              Complete habits, workouts, study sessions, or AI/ML lessons to see live charts populate here.
            </Card>
          )}

          {/* Habit Completion & XP Trend */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <SectionHeader title="Habit Completion (%)" subtitle={`${start} → ${end}`} />
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="anaSage" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3D8E66" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#3D8E66" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                    <Tooltip />
                    <Area type="monotone" dataKey="habitCompletionPct" name="Completion %" stroke="#5CE68E" strokeWidth={2.5} fill="url(#anaSage)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <SectionHeader title="XP Earned per Day" subtitle="Audited backend XP ledger" />
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="xpEarned" name="XP" fill="#7C67C4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Study Time, Workouts & AI/ML + Streak History */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <SectionHeader title="Study Minutes & Workouts" subtitle="Deduplicated daily session records" />
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="studyMinutes" name="Study min" fill="#467FC0" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-6">
              <SectionHeader
                title="Streak History"
                subtitle={`Current: ${report?.summary?.currentStreak ?? 0}d · Longest: ${report?.summary?.longestStreak ?? 0}d`}
              />
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report?.streakHistory || []} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="streak" name="Streak (days)" stroke="#5CE68E" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Weight & Measurement Trends + Semester & AI/ML Progress */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <SectionHeader title="Weight & Measurement Trend" subtitle="Logged inside selected date range" />
              {!report?.measurements?.length ? (
                <div className="py-12 text-center text-xs text-white/70">
                  No body measurements logged in this range yet. Add entries under Physical Glow-up.
                </div>
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.measurements} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#5CE68E" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="waistCm" name="Waist (cm)" stroke="#B8A3FF" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5 space-y-5">
              <SectionHeader title="Long-Term Milestones" subtitle="Task-based real progress" />
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span>College Semester Progress</span>
                  <span className="font-semibold text-[#CFC2FF] tabular-nums">
                    {report?.semesterProgress?.progressPct ?? 0}%
                  </span>
                </div>
                <ProgressBar value={report?.semesterProgress?.progressPct ?? 0} variant="lavender" />
                <p className="text-[11px] text-white/70">
                  {report?.semesterProgress?.completedTopics ?? 0}/{report?.semesterProgress?.totalTopics ?? 0} topics across {report?.semesterProgress?.subjectsCount ?? 0} subject(s)
                </p>
              </div>

              <div className="space-y-2 border-t border-white/18 pt-4">
                <div className="flex justify-between text-xs font-medium">
                  <span>AI/ML 90-Day Challenge</span>
                  <span className="font-semibold text-[#8CC8FF] tabular-nums">
                    {report?.learningChallengeProgress?.progressPct ?? 0}%
                  </span>
                </div>
                <ProgressBar value={report?.learningChallengeProgress?.progressPct ?? 0} variant="skysoft" />
                <p className="text-[11px] text-white/70">
                  {report?.learningChallengeProgress?.completedTasks ?? 0}/{report?.learningChallengeProgress?.totalTasks ?? 0} tasks · {report?.learningChallengeProgress?.completedDays ?? 0}/90 days · {report?.learningChallengeProgress?.status}
                </p>
              </div>

              <div className="rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm p-3 text-xs text-white/90">
                <strong>vs previous {report?.range?.days ?? 0} day(s):</strong>{' '}
                {report?.comparison?.previous?.workouts ?? 0} workouts,{' '}
                {report?.comparison?.previous?.studyMinutes ?? 0} study min,{' '}
                {report?.comparison?.previous?.xpEarned ?? 0} XP.
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
