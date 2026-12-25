import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Dumbbell,
  Flame,
  Loader2,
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
import { RankEmblem, BadgeMedallion } from '../components/ui/RankCrests.jsx';
import { SectionHeader } from '../components/ui/SectionHeader.jsx';
import { gamificationApi } from '../lib/gamificationApi.js';
import { getCategoryMeta } from '../lib/habitConstants.js';

const BADGE_ICON_STYLES = {
  sage: 'bg-[#289652]/28 border border-[#7CF0A6]/42 text-[#8CF5B2] backdrop-blur-sm',
  lavender: 'bg-[#7C63D1]/28 border border-[#CFC2FF]/42 text-[#DDD4FF] backdrop-blur-sm',
  skysoft: 'bg-[#3C86CE]/28 border border-[#8CC8FF]/42 text-[#A6D8FF] backdrop-blur-sm',
};

const RANK_TIERS = [
  { name: 'Bronze', minLevel: 1, maxLevel: 2, minXp: 0, badge: 'amber', perk: 'Starting your journey' },
  { name: 'Silver', minLevel: 3, maxLevel: 4, minXp: 500, badge: 'neutral', perk: 'Building steady habits' },
  { name: 'Gold', minLevel: 5, maxLevel: 7, minXp: 1000, badge: 'amber', perk: 'Consistent performer' },
  { name: 'Platinum', minLevel: 8, maxLevel: 10, minXp: 1750, badge: 'skysoft', perk: 'High-discipline builder' },
  { name: 'Diamond', minLevel: 11, maxLevel: 14, minXp: 2500, badge: 'lavender', perk: 'Elite daily execution' },
  { name: 'Mythic', minLevel: 15, maxLevel: null, minXp: 3500, badge: 'sage', perk: 'Top mastery tier' },
];

const BADGE_LEVEL_META = {
  FIRST_STEP: { tier: 'Starter', variant: 'neutral', howTo: 'Finish 1 habit or save 1 daily check-in' },
  WARRIOR_7: { tier: 'Silver', variant: 'skysoft', howTo: 'Keep a 7-day check-in streak in IST' },
  CONSISTENT_30: { tier: 'Gold', variant: 'amber', howTo: 'Keep a 30-day check-in streak in IST' },
  FITNESS_STARTER: { tier: 'Bronze', variant: 'sage', howTo: 'Complete 5 workouts or Fitness habits' },
  CODE_EXPLORER: { tier: 'Silver', variant: 'skysoft', howTo: 'Complete 5 AI/ML challenge lessons' },
  ACADEMIC_CHAMPION: { tier: 'Gold', variant: 'lavender', howTo: 'Log 10 academic study sessions' },
};

const XP_RULE_ROWS = [
  { label: 'Habit completion (Mental / Personal)', xp: 10, badge: 'neutral' },
  { label: 'Workout completion (Fitness)', xp: 20, badge: 'sage' },
  { label: 'Study session (Academic)', xp: 15, badge: 'lavender' },
  { label: 'AI/ML lesson (AI/ML)', xp: 20, badge: 'skysoft' },
  { label: 'Daily check-in', xp: 10, badge: 'sage' },
  { label: 'Weekly target (5 active days)', xp: 50, badge: 'lavender' },
];

function getRankInfo(level, totalXp) {
  let currentIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (level >= RANK_TIERS[i].minLevel || totalXp >= RANK_TIERS[i].minXp) {
      currentIdx = i;
    }
  }
  const current = RANK_TIERS[currentIdx];
  const next = RANK_TIERS[currentIdx + 1] || null;
  const xpIntoRank = Math.max(0, totalXp - current.minXp);
  const xpNeeded = next ? Math.max(1, next.minXp - current.minXp) : 1;
  const pct = next ? Math.min(100, Math.round((xpIntoRank / xpNeeded) * 100)) : 100;
  return { current, next, currentIdx, pct, xpToNextRank: next ? Math.max(0, next.minXp - totalXp) : 0 };
}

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
          eyebrow="Ranks, Streaks & Badges"
          title="Streaks & Achievements"
          description="Understand your rank ladder, XP rules, badge tiers, and Asia/Kolkata streaks."
        />
        <Card className="flex items-center justify-center py-20 text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7CF0A6]" />
          Loading XP, ranks, streaks, and badges…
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

  const rank = getRankInfo(xp.level, xp.totalXp);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Ranking System & Badges · ${overview?.timezone || 'Asia/Kolkata'}`}
        title="Streaks & Achievements"
        description="Earn XP from daily actions, level up every 250 XP, climb 6 ranks from Bronze to Mythic, and unlock tiered badges."
        badge={<Badge variant="sage">{rank.current.name} · Lv.{xp.level} · {xp.totalXp} XP</Badge>}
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
        <div className="rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 px-4 py-2.5 text-xs font-medium text-[#FFA3A3]">
          {error}
        </div>
      )}

      {/* Unseen achievement notification banner */}
      {unseenAchievements.length > 0 && (
        <Card tint="lavender">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#CFC2FF]/42 bg-[#7C63D1]/30 text-[#DDD4FF]">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#DDD4FF]">
                  New Badge{unseenAchievements.length > 1 ? 's' : ''} Unlocked!
                </p>
                <p className="mt-0.5 text-xs text-[#CFC2FF]">
                  {unseenAchievements.map((a) => a.title).join(' · ')}
                </p>
              </div>
            </div>
            <Badge variant="lavender">New</Badge>
          </div>
        </Card>
      )}

      {/* Rank Ladder Hero Card — crystal clear ranking system */}
      <Card tint="sage" className="space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <RankEmblem rank={rank.current.name} size={74} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={rank.current.badge}>Current Rank: {rank.current.name}</Badge>
                <Badge variant="neutral">Level {xp.level}</Badge>
              </div>
              <h2 className="mt-1.5 font-display text-xl font-bold text-white">
                {rank.next
                  ? `${rank.xpToNextRank} XP to reach ${rank.next.name}`
                  : 'You reached the highest rank — Mythic!'}
              </h2>
              <p className="mt-0.5 text-xs text-white/76">
                {rank.current.perk} · Every 250 XP = +1 Level · Total XP: <strong className="text-white">{xp.totalXp} XP</strong>
              </p>
            </div>
          </div>
          <div className="w-full md:w-64 space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-white/82 tabular-nums">
              <span>{rank.current.name}</span>
              <span>{rank.next ? `${rank.next.name} (${rank.next.minXp} XP)` : 'Max Rank'}</span>
            </div>
            <ProgressBar value={rank.pct} variant="sage" height="h-3" />
            <p className="text-right text-[11px] text-white/68 tabular-nums">{rank.pct}% to next rank</p>
          </div>
        </div>

        {/* 6-Rank Roadmap */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {RANK_TIERS.map((tier, idx) => {
            const isCurrent = idx === rank.currentIdx;
            const isReached = idx < rank.currentIdx;
            return (
              <div
                key={tier.name}
                className={`rounded-xl border p-3 text-xs backdrop-blur-sm transition-all ${
                  isCurrent
                    ? 'border-[#7CF0A6]/65 bg-[#289652]/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                    : isReached
                    ? 'border-white/30 bg-white/12'
                    : 'border-white/18 bg-white/6 opacity-75'
                }`}
              >
                <div className="flex flex-col items-center text-center gap-1">
                  <RankEmblem rank={tier.name} size={46} locked={!isCurrent && !isReached} />
                  <span className="mt-1 font-display font-bold text-white">{tier.name}</span>
                </div>
                <p className="mt-1 text-center text-[11px] text-white/78 tabular-nums">
                  Lv.{tier.minLevel}{tier.maxLevel ? `–${tier.maxLevel}` : '+'}
                </p>
                <p className="text-center text-[10.5px] text-white/62 tabular-nums">
                  {tier.minXp.toLocaleString()}+ XP
                </p>
                <p className="mt-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[#8CF5B2]">
                  {isCurrent ? 'You are here' : isReached ? 'Reached' : 'Locked'}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Core Streak & XP Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Sparkles}
          label="Total XP"
          value={`${xp.totalXp} XP`}
          meta={`Level ${xp.level} (${xp.xpIntoLevel}/${xp.xpForNextLevel} to Lv.${xp.level + 1})`}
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
          label="Badges Unlocked"
          value={`${unlockedCount} / ${achievements.length}`}
          meta={xp.weekTargetMet ? 'Weekly +50 XP bonus earned!' : `${xp.weekActiveDays}/${xp.weekTargetDays} days for +50 XP`}
          accent="skysoft"
        />
      </div>

      {/* How XP & Ranking Work + Level Progress + XP Rules */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-5">
          <div>
            <SectionHeader
              title="How Ranking Works (Simple)"
              subtitle="4 quick steps — everything is verified automatically"
            />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              {[
                { step: '1. Complete actions', desc: 'Tick habits, workouts, study sessions, or check-ins to earn XP.' },
                { step: '2. Level up', desc: 'Every 250 XP raises your Level by +1 automatically.' },
                { step: '3. Climb Ranks', desc: 'Reach higher Levels to promote from Bronze → Silver → Gold → Platinum → Diamond → Mythic.' },
                { step: '4. Unlock Badges', desc: 'Badges have tiers (Starter, Bronze, Silver, Gold) based on streaks & milestones.' },
              ].map((s) => (
                <div key={s.step} className="glass-tile rounded-xl p-3 space-y-1">
                  <p className="font-semibold text-[#8CF5B2]">{s.step}</p>
                  <p className="text-white/78 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/18 pt-4 space-y-3">
            <SectionHeader
              title={`Level ${xp.level} Progress`}
              subtitle={`${xp.xpIntoLevel} / ${xp.xpForNextLevel} XP toward Level ${xp.level + 1}`}
              right={<span className="text-xs font-semibold text-[#7CF0A6] tabular-nums">{xp.progressPct}%</span>}
            />
            <ProgressBar value={xp.progressPct} variant="sage" height="h-2.5" />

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
            subtitle="Exact points earned per completed action"
            right={<Target className="h-4 w-4 text-[#7CF0A6]" />}
          />
          <ul className="divide-y divide-white/14 text-xs">
            {XP_RULE_ROWS.map((rule) => (
              <li key={rule.label} className="flex items-center justify-between gap-2 py-2.5">
                <span className="text-white/86">{rule.label}</span>
                <Badge variant={rule.badge}>+{rule.xp} XP</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Tiered Badge Gallery */}
      <div>
        <SectionHeader
          title="Milestone Badges & Tiers"
          subtitle="Clear badge levels: Starter → Bronze → Silver → Gold"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {achievements.map((item) => {
            const tierMeta = BADGE_LEVEL_META[item.code] || {
              tier: 'Milestone',
              variant: 'neutral',
              howTo: item.description,
            };
            const remaining = Math.max(0, (item.target ?? 0) - (item.progress ?? 0));
            return (
              <Card
                key={item.code}
                hover
                className={`flex flex-col justify-between gap-4 ${
                  item.unseen
                    ? 'border-[#CFC2FF]/60 bg-[#7C63D1]/26'
                    : item.unlocked
                    ? 'border-[#7CF0A6]/40'
                    : 'opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <BadgeMedallion
                    code={item.code}
                    tier={tierMeta.tier}
                    unlocked={item.unlocked}
                    size={68}
                  />
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge variant={tierMeta.variant}>{tierMeta.tier} Tier</Badge>
                    <Badge variant={item.unseen ? 'lavender' : item.unlocked ? 'sage' : 'neutral'}>
                      {item.unseen ? 'New!' : item.unlocked ? 'Unlocked' : 'Locked'}
                    </Badge>
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/78">
                    How to unlock: {tierMeta.howTo}
                  </p>
                  {item.unlockedAt ? (
                    <p className="mt-1.5 text-[11px] font-medium text-[#8CF5B2]">
                      Unlocked {new Date(item.unlockedAt).toLocaleDateString()}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-white/68">
                      {remaining} more needed to unlock
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-white/72 tabular-nums">
                    <span>{item.category}</span>
                    <span>
                      {item.progress} / {item.target} ({item.progressPct}%)
                    </span>
                  </div>
                  <ProgressBar
                    value={item.progressPct}
                    variant={item.unlocked ? item.accent : 'ink'}
                    height="h-2"
                  />
                </div>
              </Card>
            );
          })}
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
            <p className="py-6 text-center text-xs text-white/70">
              No active habit streaks yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[380px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/18 text-[11px] font-semibold uppercase tracking-wider text-white/68">
                    <th className="pb-2 pr-3">Habit</th>
                    <th className="pb-2 pr-3">Current</th>
                    <th className="pb-2 text-right">Longest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/14">
                  {habitStreaks.map((row) => {
                    const cat = getCategoryMeta(row.category);
                    return (
                      <tr key={row.habitId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-white">{row.label}</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <Badge variant={cat.badge}>{cat.label}</Badge>
                            {row.isRestProtected && (
                              <Badge variant="lavender">Rest-safe</Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-display text-sm font-bold text-[#7CF0A6] tabular-nums">
                          {row.current}d
                        </td>
                        <td className="py-2.5 text-right font-semibold text-white/84 tabular-nums">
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
            subtitle="Every XP reward recorded with unique DB protection"
          />
          {recentXp.length === 0 ? (
            <p className="py-6 text-center text-xs text-white/70">
              Save today’s check-in or complete a workout to earn your first XP reward.
            </p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {recentXp.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/28 bg-white/10 backdrop-blur-sm px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-white">{tx.description}</p>
                    <p className="mt-0.5 text-[11px] text-white/70">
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
