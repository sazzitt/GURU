import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createMockPrisma } from './mockPrisma.js';
import {
  addDaysIso,
  computeCheckInStreak,
  computeHabitStreak,
  computeLevel,
  computeWorkoutStreak,
  getTodayKolkata,
} from '../src/utils/gamificationLogic.js';

function getCookie(res, name) {
  const match = (res.headers.getSetCookie?.() || []).find((c) => c.startsWith(`${name}=`));
  return match ? match.split(';')[0] : null;
}

async function setupServer() {
  const prisma = createMockPrisma();
  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'mysql://test:test@127.0.0.1:3306/level_up_test',
    JWT_SECRET: 'test-only-secret-key-that-is-longer-than-32-chars!!',
    BCRYPT_ROUNDS: '4',
  });
  const app = createApp({ prisma, env });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'xp@levelup2027.app',
      password: 'Password1234',
      fullName: 'XP Tester',
      timezone: 'Asia/Kolkata',
    }),
  });
  const cookie = getCookie(regRes, env.COOKIE_NAME);
  const userId = [...prisma._debug.users.values()][0].id;
  const todayIst = getTodayKolkata();

  return {
    baseUrl,
    cookie,
    prisma,
    userId,
    todayIst,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('Asia/Kolkata local date boundary and streak calculations', () => {
  // 2026-12-20 19:00 UTC == 2026-12-21 00:30 IST!
  const istBoundary = new Date('2026-12-20T19:00:00Z');
  assert.equal(getTodayKolkata(istBoundary), '2026-12-21');

  // Check-in streak: forgiving yesterday boundary
  const checkInStreak = computeCheckInStreak(
    ['2026-12-16', '2026-12-18', '2026-12-19', '2026-12-20'],
    '2026-12-21'
  );
  assert.equal(checkInStreak.current, 3);
  assert.equal(checkInStreak.longest, 3);

  // Missed day resets current streak to 0 while keeping longest
  const broken = computeCheckInStreak(
    ['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    '2026-12-21'
  );
  assert.equal(broken.current, 0);
  assert.equal(broken.longest, 5);

  // Rest-day-aware workout streak: Mon workout + Tue rest + Wed workout => current 2, restDaysPreserved 1
  const workout = computeWorkoutStreak({
    fitnessCompletedDates: ['2026-12-14', '2026-12-16', '2026-12-18'],
    restDates: ['2026-12-15', '2026-12-17'],
    todayIst: '2026-12-18',
  });
  assert.equal(workout.current, 3);
  assert.equal(workout.longest, 3);
  assert.equal(workout.restDaysPreserved, 2);

  // Missed non-rest workout day breaks streak
  const brokenWorkout = computeWorkoutStreak({
    fitnessCompletedDates: ['2026-12-14', '2026-12-15', '2026-12-18'],
    restDates: ['2026-12-16'], // 2026-12-17 missed!
    todayIst: '2026-12-18',
  });
  assert.equal(brokenWorkout.current, 1);
  assert.equal(brokenWorkout.longest, 2);

  // Schedule-aware individual habit streak (Mon/Wed/Fri skips Tue/Thu cleanly!)
  const mwfHabit = {
    id: 'h-mwf',
    label: 'DSA Study',
    category: 'Academic',
    isRestExempt: false,
    isArchived: false,
    archivedDate: null,
    schedule: { type: 'WEEKLY', daysOfWeek: [1, 3, 5], startDate: '2026-12-07' },
  };
  const hStreak = computeHabitStreak({
    habit: mwfHabit,
    completedDatesSet: new Set(['2026-12-07', '2026-12-09', '2026-12-11']), // Mon, Wed, Fri
    restDatesSet: new Set(),
    todayIst: '2026-12-12', // Saturday (unscheduled)
  });
  assert.equal(hStreak.current, 3);
  assert.equal(hStreak.longest, 3);

  // Level calculation (250 XP per level)
  assert.deepEqual(computeLevel(275), {
    totalXp: 275,
    level: 2,
    xpIntoLevel: 25,
    xpForNextLevel: 250,
    progressPct: 10,
  });
});

test('backend XP rewards, duplicate prevention, weekly bonus, and all 6 achievements', async () => {
  const ctx = await setupServer();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    // Create one habit per XP category
    const createHabit = async (label, category) => {
      const res = await fetch(`${ctx.baseUrl}/habits`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          label,
          category,
          schedule: { type: 'DAILY', startDate: addDaysIso(ctx.todayIst, -40) },
        }),
      });
      return (await res.json()).habit;
    };

    const mentalHabit = await createHabit('Meditation', 'Mental'); // 10 XP
    const fitnessHabit = await createHabit('Strength Session', 'Fitness'); // 20 XP
    const academicHabit = await createHabit('Math Study', 'Academic'); // 15 XP
    const aimlHabit = await createHabit('PyTorch Lesson', 'AI_ML'); // 20 XP

    // Complete each once on todayIst => 10 + 20 + 15 + 20 = 65 XP
    const r1 = await (
      await fetch(`${ctx.baseUrl}/habits/${mentalHabit.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: ctx.todayIst, completed: true }),
      })
    ).json();
    assert.equal(r1.gamification.xpAwarded, 10);
    // First Step achievement should unlock immediately!
    assert.ok(r1.gamification.newlyUnlockedAchievements.some((a) => a.code === 'FIRST_STEP'));

    const r2 = await (
      await fetch(`${ctx.baseUrl}/habits/${fitnessHabit.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: ctx.todayIst, completed: true }),
      })
    ).json();
    assert.equal(r2.gamification.xpAwarded, 20);

    const r3 = await (
      await fetch(`${ctx.baseUrl}/habits/${academicHabit.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: ctx.todayIst, completed: true }),
      })
    ).json();
    assert.equal(r3.gamification.xpAwarded, 15);

    const r4 = await (
      await fetch(`${ctx.baseUrl}/habits/${aimlHabit.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: ctx.todayIst, completed: true }),
      })
    ).json();
    assert.equal(r4.gamification.xpAwarded, 20);

    // Uncheck & re-check fitness habit on same day => MUST award 0 duplicate XP!
    await fetch(`${ctx.baseUrl}/habits/${fitnessHabit.id}/log`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ date: ctx.todayIst, completed: false }),
    });
    const recheck = await (
      await fetch(`${ctx.baseUrl}/habits/${fitnessHabit.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: ctx.todayIst, completed: true }),
      })
    ).json();
    assert.equal(recheck.gamification.xpAwarded, 0);

    // Daily check-in awards +10 XP once (saving again or closing awards 0 duplicate XP)
    const ci1 = await (
      await fetch(`${ctx.baseUrl}/check-ins/${ctx.todayIst}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ mood: 'Focused', energy: 4 }),
      })
    ).json();
    assert.equal(ci1.gamification.xpAwarded, 10);

    const ciClose = await (
      await fetch(`${ctx.baseUrl}/check-ins/${ctx.todayIst}/close`, {
        method: 'POST',
        headers,
      })
    ).json();
    assert.equal(ciClose.gamification.xpAwarded, 0);

    // Seed 30 consecutive check-in days ending todayIst (includes 5+ days this ISO week => Weekly Target +50 XP!)
    for (let i = 1; i <= 29; i++) {
      const d = addDaysIso(ctx.todayIst, -i);
      await ctx.prisma.dailyCheckIn.upsert({
        where: { userId_date: { userId: ctx.userId, date: d } },
        update: {},
        create: { userId: ctx.userId, date: d, mood: 'Calm', energy: 4, priorities: [] },
      });
    }

    // Seed enough category completions to unlock Fitness Starter (5), Code Explorer (5), Academic Champion (10)
    for (let i = 1; i <= 4; i++) {
      const d = addDaysIso(ctx.todayIst, -i);
      await ctx.prisma.habitLog.upsert({
        where: { habitId_date: { habitId: fitnessHabit.id, date: d } },
        update: {},
        create: { userId: ctx.userId, habitId: fitnessHabit.id, date: d, completed: true },
      });
      await ctx.prisma.habitLog.upsert({
        where: { habitId_date: { habitId: aimlHabit.id, date: d } },
        update: {},
        create: { userId: ctx.userId, habitId: aimlHabit.id, date: d, completed: true },
      });
    }
    for (let i = 1; i <= 9; i++) {
      const d = addDaysIso(ctx.todayIst, -i);
      await ctx.prisma.habitLog.upsert({
        where: { habitId_date: { habitId: academicHabit.id, date: d } },
        update: {},
        create: { userId: ctx.userId, habitId: academicHabit.id, date: d, completed: true },
      });
    }

    // Evaluate overview
    const overview = await (await fetch(`${ctx.baseUrl}/gamification/overview`, { headers })).json();
    assert.equal(overview.timezone, 'Asia/Kolkata');
    assert.equal(overview.streaks.checkIn.current, 30);
    assert.equal(overview.streaks.checkIn.longest, 30);

    // Wait: if todayIst is Monday..Thursday, the 30-day window may cover >= 5 days of THIS ISO week?
    // If today is Sunday (dayNum=7), Mon-Sun has 7 days so weekly bonus awarded.
    // Let's explicitly check totalXp matches 65 + 10 + (50 if weekTargetMet else 0).
    const expectedXp = 65 + 10 + (overview.xp.weekTargetMet ? 50 : 0);
    assert.equal(overview.xp.totalXp, expectedXp);

    // Calling evaluate again must NOT award duplicate weekly XP!
    const evalAgain = await (
      await fetch(`${ctx.baseUrl}/gamification/evaluate`, { method: 'POST', headers })
    ).json();
    assert.equal(evalAgain.xpAwarded, 0);

    // All 6 achievements unlocked!
    const unlockedCodes = overview.achievements.filter((a) => a.unlocked).map((a) => a.code);
    for (const code of [
      'FIRST_STEP',
      'WARRIOR_7',
      'CONSISTENT_30',
      'FITNESS_STARTER',
      'CODE_EXPLORER',
      'ACADEMIC_CHAMPION',
    ]) {
      assert.ok(unlockedCodes.includes(code), `Expected ${code} to be unlocked`);
    }

    // Unseen notifications populated, then cleared by mark-seen
    assert.ok(overview.unseenAchievements.length > 0);
    await fetch(`${ctx.baseUrl}/gamification/notifications/mark-seen`, {
      method: 'POST',
      headers,
    });
    const afterSeen = await (await fetch(`${ctx.baseUrl}/gamification/overview`, { headers })).json();
    assert.equal(afterSeen.unseenAchievements.length, 0);

    // XP ledger is auditable
    const ledger = await (await fetch(`${ctx.baseUrl}/gamification/xp`, { headers })).json();
    assert.ok(ledger.transactions.length >= 5);
  } finally {
    await ctx.close();
  }
});
