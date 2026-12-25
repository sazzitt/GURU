import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, CheckCircle2, Flame, Loader2, Sparkles, TrendingUp } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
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

function getScoreHeadline(pct) {
  if (pct === null || pct === undefined) return 'Ready when you are';
  if (pct >= 80) return 'High consistency — strong upward trend';
  if (pct >= 55) return 'Solid momentum — keep compounding';
  if (pct >= 25) return 'Building momentum, day by day';
  return 'Fresh baseline — start with one win today';
}

function getHeatColor(pct) {
  if (pct >= 100) return 'bg-[#3BE075]/85 border-[#9CF4BA]/65 text-[#062411]';
  if (pct >= 67) return 'bg-[#2FB861]/65 border-[#7CF0A6]/50 text-white';
  if (pct >= 34) return 'bg-[#268B4C]/45 border-[#7CF0A6]/32 text-white';
  if (pct > 0) return 'bg-[#1D6338]/38 border-white/24 text-white/90';
  return 'bg-white/6 border-white/14 text-white/45';
}

const DONUT_COLORS = ['#4BD37B', '#B29BFF', '#6CB8FF', '#FFD28A'];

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
  const overallPct = report?.summary?.overallScorePct ?? report?.summary?.completionPct ?? null;
  const activeDays = report?.summary?.activeDays ?? 0;
  const totalRangeDays = report?.summary?.totalRangeDays ?? report?.range?.days ?? 7;
  const pb = report?.pillarBreakdown || {};
  const insights = report?.insights || [];
  const hackathons = report?.hackathonsSummary || { total: 0, upcoming: 0, won: 0, eliminated: 0 };

  const radarData = [
    { pillar: 'Physical', score: pb.physical?.pct ?? 0 },
    { pillar: 'Mental', score: pb.mental?.pct ?? 0 },
    { pillar: 'College', score: pb.college?.pct ?? 0 },
    { pillar: 'AI/ML', score: report?.learningChallengeProgress?.progressPct ?? 0 },
    {
      pillar: 'Hackathons',
      score:
        hackathons.total > 0
          ? Math.round(((hackathons.total - hackathons.upcoming) / hackathons.total) * 100)
          : 0,
    },
  ];

  const streakByDate = new Map((report?.streakHistory || []).map((s) => [s.date, s.streak]));
  const combinedSeries = series.map((d) => ({
    ...d,
    streak: streakByDate.get(d.date) ?? 0,
    physicalTicks: d.physicalTicks ?? 0,
    mentalTicks: d.mentalTicks ?? 0,
    collegeTicks: d.collegeTicks ?? 0,
  }));

  const effortDonutData = [
    { name: 'Physical', value: pb.physical?.doneTicks ?? 0 },
    { name: 'Mental', value: pb.mental?.doneTicks ?? 0 },
    { name: 'College', value: pb.college?.doneTicks ?? 0 },
    { name: 'AI/ML', value: report?.summary?.aimlSessions ?? 0 },
  ].filter((x) => x.value > 0);
  const totalEffortUnits = effortDonutData.reduce((s, x) => s + x.value, 0);

  const avgDailyPct =
    series.length > 0
      ? Math.round(series.reduce((s, d) => s + (d.dailyCompletionPct ?? 0), 0) / series.length)
      : 0;

  const latestWeight =
    report?.measurements?.length > 0
      ? report.measurements[report.measurements.length - 1].weightKg
      : null;

  const hasAnyActivity =
    activeDays > 0 ||
    series.some(
      (d) => d.hasScheduledHabits || d.hasPillarChecks || d.studyMinutes > 0 || d.workoutCount > 0 || d.aimlSessions > 0 || d.xpEarned > 0
    );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personal Data Lab · Asia/Kolkata"
        title="Analytics"
        description="Executive overview, heatmaps, pillar balance, stacked activity, and day-by-day drilldowns powered by real MySQL records."
        badge={<Badge variant="sage">Live Analytics</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/34 bg-white/12 backdrop-blur-md p-1">
              {['7D', '30D', '90D'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => applyPreset(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    preset === r ? 'bg-[#289652]/32 text-[#8CF5B2]' : 'text-white/90 hover:text-white'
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
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" /> Crunching your analytics…
        </Card>
      ) : (
        <>
          {/* Executive Summary Banner */}
          <Card tint="sage" className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="sage" dot>
                  {preset === 'CUSTOM' ? `${start} → ${end}` : `Last ${totalRangeDays} days`}
                </Badge>
                <Badge variant="neutral">Avg {avgDailyPct}% / day</Badge>
                {report?.comparison?.overallScoreDelta !== null &&
                  report?.comparison?.overallScoreDelta !== undefined && (
                    <Badge variant={report.comparison.overallScoreDelta >= 0 ? 'sage' : 'amber'}>
                      {formatDelta(report.comparison.overallScoreDelta, '%')} vs previous
                    </Badge>
                  )}
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                {getScoreHeadline(overallPct)}
              </h2>
              <ul className="space-y-1.5 text-sm text-white/86">
                {(insights.length > 0
                  ? insights
                  : ['Complete today’s check-in to start seeing clear insights here.']
                ).map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Sparkles className="mt-1 h-3.5 w-3.5 shrink-0 text-[#7CF0A6]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex shrink-0 items-center justify-center md:pr-2">
              <ProgressRing
                value={overallPct ?? 0}
                label={overallPct !== null ? `${overallPct}%` : '—'}
                size={138}
                strokeWidth={11}
                color="#4BD37B"
                trackColor="rgba(255, 255, 255, 0.16)"
                sublabel="Overall"
              />
            </div>
          </Card>

          {/* 4 Key Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card hover padding="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white/70">Active Days</p>
                <Badge variant="sage">{Math.round((activeDays / Math.max(1, totalRangeDays)) * 100)}%</Badge>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {activeDays} / {totalRangeDays}
              </p>
              <ProgressBar value={Math.round((activeDays / Math.max(1, totalRangeDays)) * 100)} variant="sage" height="h-1.5" className="mt-2.5" />
            </Card>

            <Card hover padding="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white/70">Current Streak</p>
                <Badge variant="lavender">Best {report?.summary?.longestStreak ?? 0}d</Badge>
              </div>
              <p className="mt-2 flex items-baseline gap-1.5 font-display text-2xl font-bold text-white tabular-nums">
                <Flame className="h-5 w-5 text-[#C4B5FF]" />
                {report?.summary?.currentStreak ?? 0} days
              </p>
              <p className="mt-1.5 text-[11px] text-white/65">Unbroken IST daily run</p>
            </Card>

            <Card hover padding="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white/70">Total Effort</p>
                <Badge variant="skysoft">{report?.summary?.workouts ?? 0} workouts</Badge>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {totalEffortUnits} ticks
              </p>
              <p className="mt-1.5 text-[11px] text-white/65">
                {((report?.summary?.studyMinutes ?? 0) / 60).toFixed(1)}h study logged
              </p>
            </Card>

            <Card hover padding="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white/70">XP Earned</p>
                <Badge variant="sage">{formatDelta(report?.comparison?.xpEarnedDelta, ' XP')}</Badge>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {report?.summary?.xpEarned ?? 0}
              </p>
              <p className="mt-1.5 text-[11px] text-white/65">
                vs {report?.comparison?.previous?.xpEarned ?? 0} XP previous period
              </p>
            </Card>
          </div>

          {/* Consistency Heatmap */}
          <Card>
            <SectionHeader
              title="Consistency Heatmap"
              subtitle={`Intensity of daily completion across ${totalRangeDays} day(s) — hover any tile for exact details`}
              right={
                <div className="flex items-center gap-1.5 text-[10px] text-white/70">
                  <span>Less</span>
                  <span className="h-3 w-3 rounded-sm bg-white/6 border border-white/14" />
                  <span className="h-3 w-3 rounded-sm bg-[#1D6338]/38 border border-white/24" />
                  <span className="h-3 w-3 rounded-sm bg-[#268B4C]/45 border border-[#7CF0A6]/32" />
                  <span className="h-3 w-3 rounded-sm bg-[#2FB861]/65 border border-[#7CF0A6]/50" />
                  <span className="h-3 w-3 rounded-sm bg-[#3BE075]/85 border border-[#9CF4BA]/65" />
                  <span>More</span>
                </div>
              }
            />
            <div className="flex flex-wrap gap-1.5">
              {combinedSeries.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.dailyCompletionPct}% · P:${d.physicalTicks} M:${d.mentalTicks} C:${d.collegeTicks} · +${d.xpEarned} XP`}
                  className={`flex flex-col items-center justify-center rounded-lg border text-[10px] font-semibold tabular-nums transition-transform hover:scale-105 ${
                    totalRangeDays <= 14 ? 'h-12 w-14 sm:w-16' : 'h-8 w-8'
                  } ${getHeatColor(d.dailyCompletionPct)}`}
                >
                  {totalRangeDays <= 14 ? (
                    <>
                      <span className="text-[9px] opacity-80">{d.label}</span>
                      <span>{d.dailyCompletionPct}%</span>
                    </>
                  ) : (
                    <span>{d.date.slice(8)}</span>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {!hasAnyActivity && (
            <Card className="py-8 text-center text-sm text-white/76">
              No activity saved in <strong>{start}</strong> → <strong>{end}</strong> yet.
              Tick today’s pillars in <strong>Daily Check-in</strong> to watch every graph populate live.
            </Card>
          )}

          {/* High-Level Trio: Pillar Radar + Effort Share Donut + Pillar Bars */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <SectionHeader
                title="5-Pillar Balance"
                subtitle="Full shape = balanced growth"
                right={<Activity className="h-4 w-4 text-[#7CF0A6]" />}
              />
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                    <PolarGrid stroke="rgba(255,255,255,0.18)" />
                    <PolarAngleAxis
                      dataKey="pillar"
                      tick={{ fill: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: 600 }}
                    />
                    <PolarRadiusAxis
                      angle={90}
                      domain={[0, 100]}
                      tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 9 }}
                      axisLine={false}
                    />
                    <Tooltip formatter={(val) => [`${val}%`, 'Score']} />
                    <Radar
                      name="Score %"
                      dataKey="score"
                      stroke="#5CE68E"
                      strokeWidth={2.5}
                      fill="#34B861"
                      fillOpacity={0.34}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-4">
              <SectionHeader
                title="Effort Distribution"
                subtitle="Share of completed ticks by pillar"
                right={<BarChart3 className="h-4 w-4 text-[#CFC2FF]" />}
              />
              {effortDonutData.length === 0 ? (
                <div className="flex h-[270px] items-center justify-center text-xs text-white/68">
                  Log checks to visualize your effort split.
                </div>
              ) : (
                <div className="relative h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={effortDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={56}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="rgba(16,28,22,0.5)"
                        strokeWidth={2}
                      >
                        {effortDonutData.map((entry, idx) => (
                          <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val, name) => [`${val} ticks`, name]} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-x-0 top-[46%] -translate-y-1/2 text-center">
                    <p className="font-display text-xl font-bold text-white tabular-nums">{totalEffortUnits}</p>
                    <p className="text-[10px] uppercase tracking-wider text-white/65">Ticks</p>
                  </div>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-4 space-y-3">
              <SectionHeader
                title="Pillar Scoreboard"
                subtitle="Exact totals for this range"
                right={<TrendingUp className="h-4 w-4 text-[#8CC8FF]" />}
              />
              {[
                { label: 'Physical Glow-up', pct: pb.physical?.pct, variant: 'sage', meta: `${pb.physical?.workoutsDone ?? 0} workouts · ${pb.physical?.proteinDays ?? 0}P · ${pb.physical?.waterDays ?? 0}W` },
                { label: 'Mental Growth', pct: pb.mental?.pct, variant: 'lavender', meta: `${pb.mental?.moodDays ?? 0} mood · ${pb.mental?.meditationDays ?? 0} med · ${pb.mental?.readingDays ?? 0} read` },
                { label: 'College & Semester', pct: pb.college?.pct, variant: 'skysoft', meta: `${pb.college?.studiedDays ?? 0} study · ${pb.college?.lectureDays ?? 0} lec · ${pb.college?.revisionDays ?? 0} rev` },
                { label: 'AI/ML 90-Day', pct: report?.learningChallengeProgress?.progressPct ?? 0, variant: 'skysoft', meta: `${report?.learningChallengeProgress?.completedDays ?? 0}/90 days completed` },
                { label: 'Hackathons', pct: hackathons.total > 0 ? Math.round(((hackathons.total - hackathons.upcoming) / hackathons.total) * 100) : 0, variant: 'sage', meta: `${hackathons.total} tracked · ${hackathons.won} won` },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{row.label}</span>
                    <span className="tabular-nums text-white/80">
                      {row.pct !== null && row.pct !== undefined ? `${row.pct}%` : '—'}
                    </span>
                  </div>
                  <ProgressBar value={row.pct ?? 0} variant={row.variant} height="h-1.5" />
                  <p className="text-[10.5px] text-white/62">{row.meta}</p>
                </div>
              ))}
            </Card>
          </div>

          {/* Stacked Activity & Completion vs Streak */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <SectionHeader
                title="Daily Pillar Activity (Stacked)"
                subtitle="Exact breakdown of completed ticks per day"
              />
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={combinedSeries} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="physicalTicks" stackId="a" name="Physical" fill="#4BD37B" />
                    <Bar dataKey="mentalTicks" stackId="a" name="Mental" fill="#B29BFF" />
                    <Bar dataKey="collegeTicks" stackId="a" name="College" fill="#6CB8FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-6">
              <SectionHeader
                title="Completion % vs Streak Growth"
                subtitle="Dual-axis correlation between daily effort & streak"
              />
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={combinedSeries} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="anaSage" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4BD37B" stopOpacity={0.34} />
                        <stop offset="95%" stopColor="#4BD37B" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis yAxisId="left" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                    <YAxis yAxisId="right" orientation="right" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'rgba(207,194,255,0.85)', fontSize: 11 }} tickFormatter={(v) => `${v}d`} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Area yAxisId="left" type="monotone" dataKey="dailyCompletionPct" name="Completion %" stroke="#5CE68E" strokeWidth={2.5} fill="url(#anaSage)" />
                    <Line yAxisId="right" type="monotone" dataKey="streak" name="Streak (days)" stroke="#CFC2FF" strokeWidth={2.5} dot={{ r: 3, fill: '#CFC2FF' }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* XP Earned & Weight/Waist Trend */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <SectionHeader title="XP Earned per Day" subtitle="Reward points from completed actions" />
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={combinedSeries} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="xpBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#B8A3FF" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#7C63D1" stopOpacity={0.7} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="xpEarned" name="XP" fill="url(#xpBarGrad)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-6">
              <SectionHeader
                title="Weight & Waist Trend"
                subtitle={
                  latestWeight !== null
                    ? `Latest: ${latestWeight} kg (${report.measurements.length} log${report.measurements.length > 1 ? 's' : ''})`
                    : 'Updates as you log body measurements'
                }
              />
              {!report?.measurements?.length ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-white/70">
                  <CheckCircle2 className="h-5 w-5 text-[#7CF0A6] opacity-70" />
                  <span>No body measurements logged in this range yet.</span>
                </div>
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.measurements} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.14)" vertical={false} />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                      <YAxis domain={['auto', 'auto']} axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.74)', fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {latestWeight !== null && (
                        <ReferenceLine y={latestWeight} stroke="rgba(124,240,166,0.3)" strokeDasharray="4 4" />
                      )}
                      <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#5CE68E" strokeWidth={2.5} dot={{ r: 5, fill: '#5CE68E' }} />
                      <Line type="monotone" dataKey="waistCm" name="Waist (cm)" stroke="#B8A3FF" strokeWidth={2} dot={{ r: 4, fill: '#B8A3FF' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              {report?.measurements?.length === 1 && (
                <p className="mt-1 text-center text-[11px] text-white/62">
                  Log one more entry to draw a trend line.
                </p>
              )}
            </Card>
          </div>

          {/* Analyst Day-by-Day Data Table */}
          <Card>
            <SectionHeader
              title="Daily Breakdown Table"
              subtitle={`Raw per-day metrics (${totalRangeDays <= 14 ? 'all days' : 'most recent 14 days'})`}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/18 text-[11px] font-semibold uppercase tracking-wider text-white/68">
                    <th className="pb-2.5 pr-3">Date</th>
                    <th className="pb-2.5 pr-3">Completion</th>
                    <th className="pb-2.5 pr-3">Physical</th>
                    <th className="pb-2.5 pr-3">Mental</th>
                    <th className="pb-2.5 pr-3">College</th>
                    <th className="pb-2.5 pr-3">XP</th>
                    <th className="pb-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/12 tabular-nums">
                  {[...combinedSeries]
                    .reverse()
                    .slice(0, 14)
                    .map((row) => (
                      <tr key={row.date} className="hover:bg-white/6 transition-colors">
                        <td className="py-2.5 pr-3 font-medium text-white">{row.date}</td>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16">
                              <ProgressBar value={row.dailyCompletionPct} variant="sage" height="h-1.5" />
                            </div>
                            <span className="font-semibold text-[#8CF5B2]">{row.dailyCompletionPct}%</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 text-white/82">{row.physicalTicks} ticks</td>
                        <td className="py-2.5 pr-3 text-white/82">{row.mentalTicks} ticks</td>
                        <td className="py-2.5 pr-3 text-white/82">{row.collegeTicks} ticks</td>
                        <td className="py-2.5 pr-3 text-[#DDD4FF]">+{row.xpEarned}</td>
                        <td className="py-2.5 text-right">
                          <Badge variant={row.dailyCompletionPct >= 80 ? 'sage' : row.checkedIn ? 'skysoft' : 'neutral'}>
                            {row.dailyCompletionPct >= 80 ? 'Strong' : row.checkedIn ? 'Active' : 'Idle'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
