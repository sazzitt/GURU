import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  CheckCircle2,
  Dumbbell,
  Flame,
  Loader2,
  Lock,
  Moon,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { gamificationApi } from '../lib/gamificationApi.js';
import { getCategoryMeta } from '../lib/habitConstants.js';

const BADGE_ICON_STYLES = {
  sage: 'bg-[#E5F7EC]/30 border border-white/46 text-[#0F4222] backdrop-blur-md',
  lavender: 'bg-[#F0EBFE]/30 border border-white/46 text-[#34216F] backdrop-blur-md',
  skysoft: 'bg-[#E6F2FE]/30 border border-white/46 text-[#163D6B] backdrop-blur-md',
};

const XP_RULE_ROWS = [
  { label: 'Habit completion (Mental / Personal)', xp: 10, badge: 'neutral' },
  { label: 'Workout completion (Fitness)', xp: 20, badge: 'sage' },
  { label: 'Study session (Academic)', xp: 15, badge: 'lavender' },
  { label: 'AI/ML lesson (AI/ML)', xp: 20, badge: 'skysoft' },
  { label: 'Daily check-in', xp: 10, badge: 'sage' },
  { label: 'Weekly target (5 active days)', xp: 50, badge: 'lavender' },
];

export function StreaksAchievementsPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingSeen, setMarkingSeen] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await gamificationApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Could not load streaks and achievements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleMarkSeen = async () => {
    setMarkingSeen(true);
    try {
      await gamificationApi.markNotificationsSeen();
      await loadOverview();
    } finally {
      setMarkingSeen(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Momentum & Milestones"
          title="Streaks & Achievements"
          description="Server-verified XP ledger, Asia/Kolkata streaks, and unlocked achievements."
        />
        <Card className="flex items-center justify-center py-20 text-sm text-[#78877F]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3D8E66]" />
          Loading XP, streaks, and badges…
        </Card>
      </div>
    );
  }

  const xp = overview?.xp || {
    totalXp: 0,
    level: 1,
    xpIntoLevel: 0,
    xpForNextLevel: 250,
    progressPct: 0,
    weekKey: '',
    weekActiveDays: 0,
    weekTargetDays: 5,
    weekTargetMet: false,
  };
  const checkInStreak = overview?.streaks?.checkIn || { current: 0, longest: 0 };
  const workoutStreak = overview?.streaks?.workout || {
    current: 0,
    longest: 0,
    restDaysPreserved: 0,
  };
  const habitStreaks = overview?.streaks?.habits || [];
  const achievements = overview?.achievements || [];
  const unseenAchievements = overview?.unseenAchievements || [];
  const recentXp = overview?.recentXp || [];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Momentum & Milestones · ${overview?.timezone || 'Asia/Kolkata'}`}
        title="Streaks & Achievements"
        description="XP is awarded exclusively by the backend with unique DB constraints and auditable transaction logs."
        badge={<Badge variant="sage">Level {xp.level} · {xp.totalXp} XP</Badge>}
        actions={
          unseenAchievements.length > 0 && (
            <Button variant="lavender" size="sm" onClick={handleMarkSeen} disabled={markingSeen}>
              <Bell className="h-3.5 w-3.5" />
              Mark {unseenAchievements.length} Unlocked Read
            </Button>
          )
        }
      />

      {error && (
        <div className="rounded-xl border border-[#F3DADA] bg-[#FCF1F1] px-4 py-2.5 text-xs font-medium text-[#9A3A3A]">
          {error}
        </div>
      )}

      {/* Unseen achievement notification banner */}
      {unseenAchievements.length > 0 && (
        <Card className="border-[#D5CBF5] bg-[#F8F6FE]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAE4FA] text-[#6651AD]">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#2E2554]">
                  New Achievement{unseenAchievements.length > 1 ? 's' : ''} Unlocked!
                </p>
                <p className="mt-0.5 text-xs text-[#59449E]">
                  {unseenAchievements.map((a) => a.title).join(' · ')}
                </p>
              </div>
            </div>
            <Badge variant="lavender">New</Badge>
          </div>
        </Card>
      )}

      {/* Core Streak & XP Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Sparkles}
          label="Total XP"
          value={`${xp.totalXp} XP`}
          meta={`Level ${xp.level} (${xp.xpIntoLevel}/${xp.xpForNextLevel} to next)`}
          accent="sage"
        />
        <StatCard
          icon={Flame}
          label="Daily Check-in Streak"
          value={`${checkInStreak.current} days`}
          meta={`Longest: ${checkInStreak.longest} days (IST)`}
          accent="lavender"
        />
        <StatCard
          icon={Dumbbell}
          label="Workout Streak"
          value={`${workoutStreak.current} days`}
          meta={`Longest: ${workoutStreak.longest}d · ${workoutStreak.restDaysPreserved} rest day(s)`}
          accent="sage"
          badge={
            workoutStreak.restDaysPreserved > 0 ? (
              <Badge variant="lavender">
                <Moon className="h-3 w-3" /> Protected
              </Badge>
            ) : null
          }
        />
        <StatCard
          icon={Award}
          label="Achievements"
          value={`${unlockedCount} / ${achievements.length}`}
          meta={xp.weekTargetMet ? 'Weekly 50 XP bonus earned!' : `${xp.weekActiveDays}/${xp.weekTargetDays} days for +50 XP`}
          accent="skysoft"
        />
      </div>

      {/* Level Progress + Weekly Target + XP Rules */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-5">
          <div>
            <SectionHeader
              title={`Level ${xp.level} Progress`}
              subtitle="Every 250 XP advances your level"
              right={
                <span className="text-xs font-semibold text-[#2F7552] tabular-nums">
                  {xp.progressPct}%
                </span>
              }
            />
            <ProgressBar value={xp.progressPct} variant="sage" height="h-3" />
            <p className="mt-2 text-xs text-[#607067] tabular-nums">
              {xp.xpIntoLevel} / {xp.xpForNextLevel} XP toward Level {xp.level + 1}
            </p>
          </div>

          <div className="border-t border-[#EEF2EF] pt-4">
            <SectionHeader
              title={`Weekly Target (${xp.weekKey})`}
              subtitle="Earn a one-time +50 XP bonus for 5 active days in an ISO week"
              right={
                <Badge variant={xp.weekTargetMet ? 'sage' : 'lavender'}>
                  {xp.weekTargetMet ? 'Claimed +50 XP' : `${xp.weekActiveDays}/${xp.weekTargetDays} days`}
                </Badge>
              }
            />
            <ProgressBar
              value={Math.min(100, Math.round((xp.weekActiveDays / xp.weekTargetDays) * 100))}
              variant={xp.weekTargetMet ? 'sage' : 'lavender'}
            />
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <SectionHeader
            title="XP Reward Schedule"
            subtitle="Awarded once per unique activity by the backend"
            right={<Target className="h-4 w-4 text-[#3D8E66]" />}
          />
          <ul className="divide-y divide-[#EEF2EF] text-xs">
            {XP_RULE_ROWS.map((rule) => (
              <li key={rule.label} className="flex items-center justify-between gap-2 py-2.5">
                <span className="text-[#43524A]">{rule.label}</span>
                <Badge variant={rule.badge}>+{rule.xp} XP</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Achievements Grid */}
      <div>
        <SectionHeader
          title="Achievements"
          subtitle="All 6 milestone badges verified server-side"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {achievements.map((item) => (
            <Card
              key={item.code}
              hover
              className={`flex flex-col justify-between gap-4 ${
                item.unseen
                  ? 'border-[#C9BDE8]/65 bg-[#F0EBFE]/24'
                  : item.unlocked
                  ? ''
                  : 'opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    item.unlocked
                      ? BADGE_ICON_STYLES[item.accent]
                      : 'bg-white/16 border border-white/38 text-[#3E4F45]'
                  }`}
                >
                  {item.unlocked ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </div>
                <Badge variant={item.unseen ? 'lavender' : item.unlocked ? item.accent : 'neutral'}>
                  {item.unseen ? 'New!' : item.unlocked ? 'Unlocked' : 'Locked'}
                </Badge>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-[#18211C]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#607067]">{item.description}</p>
                {item.unlockedAt && (
                  <p className="mt-1.5 text-[11px] text-[#78877F]">
                    Unlocked {new Date(item.unlockedAt).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#78877F] tabular-nums">
                  <span>{item.category}</span>
                  <span>
                    {item.progress} / {item.target}
                  </span>
                </div>
                <ProgressBar
                  value={item.progressPct}
                  variant={item.unlocked ? item.accent : 'ink'}
                  height="h-1.5"
                />
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Individual Habit Streaks & XP Audit Ledger */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <SectionHeader
            title="Individual Habit Streaks"
            subtitle="Schedule-aware · Rest days bridge Fitness habits"
          />
          {habitStreaks.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#78877F]">
              Create active habits on the Dashboard to start tracking individual streaks.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[380px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EEF2EF] text-[11px] font-semibold uppercase tracking-wider text-[#8B9891]">
                    <th className="pb-2 pr-3">Habit</th>
                    <th className="pb-2 pr-3">Current</th>
                    <th className="pb-2 text-right">Longest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {habitStreaks.map((row) => {
                    const cat = getCategoryMeta(row.category);
                    return (
                      <tr key={row.habitId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-[#18211C]">{row.label}</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <Badge variant={cat.badge}>{cat.label}</Badge>
                            {row.isRestProtected && (
                              <Badge variant="lavender">Rest-safe</Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-display text-sm font-bold text-[#2F7552] tabular-nums">
                          {row.current}d
                        </td>
                        <td className="py-2.5 text-right font-semibold text-[#4E5D55] tabular-nums">
                          {row.longest}d
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6">
          <SectionHeader
            title="Auditable XP Ledger"
            subtitle="Unique rewards enforced by database constraints"
          />
          {recentXp.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#78877F]">
              Complete a habit or save today’s check-in to earn your first XP reward.
            </p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {recentXp.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/38 bg-white/12 backdrop-blur-md px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#18211C]">{tx.description}</p>
                    <p className="mt-0.5 text-[11px] text-[#78877F]">
                      {tx.date} · {tx.sourceType}
                    </p>
                  </div>
                  <Badge variant="sage" className="shrink-0">
                    +{tx.amount} XP
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
