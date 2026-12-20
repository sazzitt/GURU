import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge, getPillarBadgeVariant } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { PreviewNotice } from '../components/ui/PreviewNotice.jsx';
import {
  ANALYTICS_SERIES,
  HABIT_BREAKDOWN,
  PILLAR_RADAR_DATA,
} from '../data/mockData.js';

const RANGES = ['7D', '30D', '90D'];

export function AnalyticsPage() {
  const [range, setRange] = useState('30D');
  const dataset = ANALYTICS_SERIES[range];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Cross-Pillar Insights"
        title="Analytics"
        description="Inspect long-term trends across habits, study blocks, physical training, and mental clarity."
        badge={<Badge variant="sage">Sample Metrics</Badge>}
        actions={
          <div className="inline-flex rounded-xl border border-[#E3E9E5] bg-white p-1">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-[#EFF8F3] text-[#265D42]'
                    : 'text-[#607067] hover:text-[#18211C]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      <PreviewNotice />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dataset.summary.map((kpi) => (
          <Card key={kpi.label} hover padding="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#78877F]">{kpi.label}</p>
              <Badge variant="sage">{kpi.delta}</Badge>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#18211C] tabular-nums">
              {kpi.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Main Trend + Radar Balance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <SectionHeader
            title={`Consistency Trend (${range})`}
            subtitle="Overall completion vs target baseline (%)"
          />
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataset.trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendSage" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3D8E66" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3D8E66" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECF0ED" vertical={false} />
                <XAxis
                  dataKey="period"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                />
                <YAxis
                  domain={[50, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="overall"
                  name="Completion %"
                  stroke="#3D8E66"
                  strokeWidth={2.5}
                  fill="url(#trendSage)"
                />
                <Area
                  type="monotone"
                  dataKey="baseline"
                  name="Baseline %"
                  stroke="#7C67C4"
                  strokeDasharray="4 4"
                  strokeWidth={1.8}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <SectionHeader
            title="Life Pillar Balance"
            subtitle="Current score vs target benchmark"
          />
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={PILLAR_RADAR_DATA} outerRadius="72%">
                <PolarGrid stroke="#E2E9E4" />
                <PolarAngleAxis
                  dataKey="pillar"
                  tick={{ fill: '#4E5D55', fontSize: 11, fontWeight: 500 }}
                />
                <Radar
                  name="Target"
                  dataKey="target"
                  stroke="#7C67C4"
                  fill="#7C67C4"
                  fillOpacity={0.08}
                  strokeDasharray="3 3"
                />
                <Radar
                  name="Current"
                  dataKey="score"
                  stroke="#3D8E66"
                  fill="#3D8E66"
                  fillOpacity={0.22}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Focused Hours Bar + Habit Breakdown Table */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <SectionHeader
            title="Time by Pillar"
            subtitle={`Estimated focused hours (${range})`}
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dataset.hours}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#ECF0ED" horizontal={false} />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                  tickFormatter={(v) => `${v}h`}
                />
                <YAxis
                  type="category"
                  dataKey="pillar"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#43524A', fontSize: 12, fontWeight: 500 }}
                  width={68}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v} hrs`, 'Focused Time']}
                />
                <Bar dataKey="hours" fill="#467FC0" radius={[0, 8, 8, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <SectionHeader
            title="Habit Consistency Breakdown"
            subtitle="Sample 30-day completion rate per routine"
          />
          <div className="space-y-4">
            {HABIT_BREAKDOWN.map((habit) => (
              <div key={habit.name} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#18211C]">{habit.name}</span>
                    <Badge variant={getPillarBadgeVariant(habit.pillar)}>
                      {habit.pillar}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-[#78877F]">{habit.streak}</span>
                    <span className="w-9 text-right font-semibold text-[#18211C]">
                      {habit.rate}%
                    </span>
                  </div>
                </div>
                <ProgressBar
                  value={habit.rate}
                  variant={
                    habit.pillar === 'Mental'
                      ? 'lavender'
                      : habit.pillar === 'AI/ML'
                      ? 'skysoft'
                      : 'sage'
                  }
                  height="h-2"
                />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
