import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, Brain, Feather, ShieldCheck, Smile } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { PreviewNotice } from '../components/ui/PreviewNotice.jsx';
import { JOURNAL_PROMPTS, MENTAL_MOOD_DATA, READING_LIST } from '../data/mockData.js';

export function MentalGrowthPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pillar 02 · Clarity & Focus"
        title="Mental Growth"
        description="Cultivate calm attention through mindfulness, deliberate reading, journaling, and digital boundaries."
        badge={<Badge variant="lavender">Sample Preview</Badge>}
      />

      <PreviewNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Smile}
          label="Avg. Mood Score"
          value="8.1 / 10"
          meta="+0.4 vs last week"
          accent="lavender"
        />
        <StatCard
          icon={Brain}
          label="Mindfulness"
          value="104 min"
          meta="7-day breathing & focus"
          accent="sage"
        />
        <StatCard
          icon={BookOpen}
          label="Pages Read"
          value="168"
          meta="Across 3 active books"
          accent="skysoft"
        />
        <StatCard
          icon={ShieldCheck}
          label="Screen-Free Mornings"
          value="5 / 7"
          meta="First 45 mins phone-free"
          accent="lavender"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Mood & Mindfulness Chart */}
        <Card className="lg:col-span-7">
          <SectionHeader
            title="Mood Baseline Trend"
            subtitle="Self-rated daily clarity & calm (sample 1–10 scale)"
          />
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MENTAL_MOOD_DATA} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="lavenderFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C67C4" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#7C67C4" stopOpacity={0.01} />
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
                  domain={[5, 10]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#78877F', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5EAE7',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v} / 10`, 'Mood']}
                />
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="#7C67C4"
                  strokeWidth={2.5}
                  fill="url(#lavenderFill)"
                  activeDot={{ r: 5, fill: '#6651AD', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Reading Log */}
        <Card className="lg:col-span-5">
          <SectionHeader
            title="Active Reading List"
            subtitle="Progress placeholders for current titles"
          />
          <div className="space-y-4">
            {READING_LIST.map((book) => (
              <div
                key={book.id}
                className="rounded-xl border border-[#ECEFEC] bg-[#FAFBF9] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#18211C]">
                      {book.title}
                    </p>
                    <p className="text-xs text-[#78877F]">{book.author}</p>
                  </div>
                  <Badge variant="lavender">{book.tag}</Badge>
                </div>
                <div className="mt-3 space-y-1.5">
                  <ProgressBar value={book.progress} variant="lavender" height="h-1.5" />
                  <div className="flex items-center justify-between text-[11px] text-[#607067] tabular-nums">
                    <span>{book.pages}</span>
                    <span className="font-semibold text-[#59449E]">{book.progress}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Journaling Prompts */}
      <Card>
        <SectionHeader
          title="Guided Reflection Prompts"
          subtitle="Use these during your morning reset or Sunday review"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {JOURNAL_PROMPTS.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7E2F7] bg-[#F8F6FE] p-4"
            >
              <div className="flex items-center justify-between">
                <Badge variant="lavender">{item.category}</Badge>
                <Feather className="h-4 w-4 text-[#7C67C4]" />
              </div>
              <p className="text-sm leading-relaxed text-[#382F5E]">{item.prompt}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
