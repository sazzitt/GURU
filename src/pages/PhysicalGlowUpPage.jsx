import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Droplets, Dumbbell, Flame, Moon, Sparkles } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { CheckboxRow } from '../components/ui/CheckboxRow.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { PreviewNotice } from '../components/ui/PreviewNotice.jsx';
import { usePreviewState } from '../context/PreviewStateContext.jsx';
import { PHYSICAL_TREND, WORKOUT_SPLIT } from '../data/mockData.js';

export function PhysicalGlowUpPage() {
  const { skincare, toggleSkincare } = usePreviewState();
  const amRoutine = skincare.filter((item) => item.period === 'AM');
  const pmRoutine = skincare.filter((item) => item.period === 'PM');
  const routineDone = skincare.filter((item) => item.completed).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 01 · Body & Energy"
        title="Physical Glow-up"
        description="Training consistency, recovery metrics, hydration, and AM/PM skincare in one calm workspace."
        badge={<Badge variant="sage">Sample Metrics</Badge>}
      />

      <PreviewNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Dumbbell}
          label="Weekly Workouts"
          value="5 / 6"
          meta="235 active mins logged"
          accent="sage"
          badge={<Badge variant="sage">83%</Badge>}
        />
        <StatCard
          icon={Droplets}
          label="Avg. Hydration"
          value="2.8 L"
          meta="Goal: 3.0 L per day"
          accent="skysoft"
        />
        <StatCard
          icon={Moon}
          label="Avg. Sleep"
          value="7.5 hrs"
          meta="+0.4h vs last month"
          accent="lavender"
        />
        <StatCard
          icon={Flame}
          label="Est. Active Burn"
          value="2,315"
          meta="kcal this week (sample)"
          accent="sage"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Weekly Workout Split */}
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Weekly Workout Split"
            subtitle="Structured push, pull, legs, and recovery rhythm"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#EEF2EF] text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                  <th className="pb-2.5 pr-4">Day</th>
                  <th className="pb-2.5 pr-4">Session Focus</th>
                  <th className="pb-2.5 pr-4">Duration</th>
                  <th className="pb-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {WORKOUT_SPLIT.map((row) => (
                  <tr key={row.day} className="hover:bg-[#FAFBF9]">
                    <td className="py-3 pr-4 font-display font-semibold text-[#18211C]">
                      {row.day}
                    </td>
                    <td className="py-3 pr-4 text-[#43524A]">{row.focus}</td>
                    <td className="py-3 pr-4 text-[#607067] tabular-nums">{row.duration}</td>
                    <td className="py-3 text-right">
                      <Badge
                        variant={
                          row.status === 'Completed'
                            ? 'sage'
                            : row.status === 'Scheduled'
                            ? 'skysoft'
                            : 'neutral'
                        }
                      >
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Sleep & Recovery Chart */}
        <Card className="lg:col-span-5">
          <SectionHeader
            title="Sleep Trend (6 Weeks)"
            subtitle="Average nightly hours (sample data)"
          />
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={PHYSICAL_TREND} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECF0ED" vertical={false} />
                <XAxis
                  dataKey="week"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 9]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                  tickFormatter={(v) => `${v}h`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v} hrs`, 'Sleep']}
                />
                <Bar dataKey="sleep" fill="#3D8E66" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Skincare & Nutrition Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Skincare Routine Checklist"
            subtitle="Toggle AM / PM steps in preview mode"
            right={
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F7552] tabular-nums">
                <Sparkles className="h-3.5 w-3.5" />
                {routineDone}/{skincare.length}
              </span>
            }
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                Morning (AM)
              </p>
              {amRoutine.map((item) => (
                <CheckboxRow
                  key={item.id}
                  checked={item.completed}
                  onToggle={() => toggleSkincare(item.id)}
                  label={item.label}
                />
              ))}
            </div>
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                Evening (PM)
              </p>
              {pmRoutine.map((item) => (
                <CheckboxRow
                  key={item.id}
                  checked={item.completed}
                  onToggle={() => toggleSkincare(item.id)}
                  label={item.label}
                />
              ))}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <SectionHeader
            title="Nutrition & Daily Targets"
            subtitle="Placeholder reference targets"
          />
          <div className="space-y-4">
            {[
              { label: 'Protein Intake', value: '108 / 130 g', pct: 83, variant: 'sage' },
              { label: 'Daily Water', value: '2.2 / 3.0 L', pct: 73, variant: 'skysoft' },
              { label: 'Step Count', value: '6,400 / 10,000', pct: 64, variant: 'lavender' },
              { label: 'Mobility & Stretch', value: '15 / 20 min', pct: 75, variant: 'sage' },
            ].map((target) => (
              <div key={target.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3F4E46]">{target.label}</span>
                  <span className="font-semibold text-[#18211C] tabular-nums">{target.value}</span>
                </div>
                <ProgressBar value={target.pct} variant={target.variant} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
