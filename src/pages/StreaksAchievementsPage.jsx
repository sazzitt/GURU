import { Award, CheckCircle2, Flame, Lock, Sparkles, Target } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { PreviewNotice } from '../components/ui/PreviewNotice.jsx';
import { ACHIEVEMENTS, HEATMAP_WEEKS } from '../data/mockData.js';

const HEATMAP_COLORS = [
  'bg-[#EEF2EF]',
  'bg-[#D9EFE2]',
  'bg-[#A8D9BE]',
  'bg-[#62B086]',
  'bg-[#2F7552]',
];

const BADGE_ICON_STYLES = {
  sage: 'bg-[#EFF8F3] text-[#2F7552]',
  lavender: 'bg-[#F5F3FD] text-[#6651AD]',
  skysoft: 'bg-[#F0F6FC] text-[#3467A3]',
};

export function StreaksAchievementsPage() {
  const earnedCount = ACHIEVEMENTS.filter((a) => a.earned).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Momentum & Milestones"
        title="Streaks & Achievements"
        description="Visualize consistency over time and celebrate disciplined milestones across every pillar."
        badge={<Badge variant="sage">Sample Placeholders</Badge>}
      />

      <PreviewNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Flame}
          label="Current Streak"
          value="12 days"
          meta="Placeholder metric"
          accent="sage"
        />
        <StatCard
          icon={Award}
          label="Longest Streak"
          value="27 days"
          meta="Sample personal best"
          accent="lavender"
        />
        <StatCard
          icon={Target}
          label="Consistency Rate"
          value="84%"
          meta="Across last 12 weeks"
          accent="skysoft"
        />
        <StatCard
          icon={Sparkles}
          label="Badges Earned"
          value={`${earnedCount} / ${ACHIEVEMENTS.length}`}
          meta="3 more in progress"
          accent="sage"
        />
      </div>

      {/* 12-Week Consistency Heatmap */}
      <Card>
        <SectionHeader
          title="12-Week Consistency Heatmap"
          subtitle="Daily habit completion intensity preview (mocked pattern)"
          right={
            <div className="hidden items-center gap-1.5 text-[11px] text-[#78877F] sm:flex">
              <span>Less</span>
              {HEATMAP_COLORS.map((cls, i) => (
                <span key={i} className={`h-3 w-3 rounded-[4px] ${cls}`} />
              ))}
              <span>More</span>
            </div>
          }
        />
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-2">
            {HEATMAP_WEEKS.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-2">
                {week.map((level, dIdx) => (
                  <div
                    key={dIdx}
                    title={`Week ${wIdx + 1}, Day ${dIdx + 1} · Level ${level}`}
                    className={`h-5 w-5 rounded-md transition-transform hover:scale-110 sm:h-6 sm:w-6 ${HEATMAP_COLORS[level]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-[#78877F]">
          Each column represents one week of sample activity. Hover squares to inspect intensity level.
        </p>
      </Card>

      {/* Achievement Badges Grid */}
      <div>
        <SectionHeader
          title="Milestone Badges"
          subtitle="Earned and upcoming transformation checkpoints"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((item) => (
            <Card
              key={item.id}
              hover
              className={`flex flex-col justify-between gap-4 ${
                item.earned ? '' : 'bg-[#FAFBF9]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    item.earned
                      ? BADGE_ICON_STYLES[item.accent]
                      : 'bg-[#ECEFED] text-[#8B9891]'
                  }`}
                >
                  {item.earned ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </div>
                <Badge variant={item.earned ? item.accent : 'neutral'}>
                  {item.earned ? 'Earned' : 'Locked'}
                </Badge>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-[#18211C]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#607067]">{item.desc}</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#78877F] tabular-nums">
                  <span>{item.category}</span>
                  <span>{item.progress}%</span>
                </div>
                <ProgressBar
                  value={item.progress}
                  variant={item.earned ? item.accent : 'ink'}
                  height="h-1.5"
                />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
