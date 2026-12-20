import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createMockPrisma } from './mockPrisma.js';
import { addDaysIso, getTodayKolkata } from '../src/utils/gamificationLogic.js';

function getCookie(res, name) {
  const match = (res.headers.getSetCookie?.() || []).find((c) => c.startsWith(`${name}=`));
  return match ? match.split(';')[0] : null;
}

async function setup() {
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

  const reg = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'learn@levelup2027.app',
      password: 'Password1234',
      fullName: 'Learner',
    }),
  });
  const cookie = getCookie(reg, env.COOKIE_NAME);
  const today = getTodayKolkata();

  return {
    baseUrl,
    cookie,
    prisma,
    today,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('College & Semester CRUD, attendance math, topic-based progress, and +15 XP study sessions', async () => {
  const ctx = await setup();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    const { semester } = await (
      await fetch(`${ctx.baseUrl}/college/semesters`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Semester IV', targetGpa: 9.2 }),
      })
    ).json();

    const { subject } = await (
      await fetch(`${ctx.baseUrl}/college/subjects`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ semesterId: semester.id, code: 'CS 204', title: 'Algorithms', credits: 4 }),
      })
    ).json();

    const { chapter } = await (
      await fetch(`${ctx.baseUrl}/college/subjects/${subject.id}/chapters`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Dynamic Programming' }),
      })
    ).json();

    const { topic: t1 } = await (
      await fetch(`${ctx.baseUrl}/college/chapters/${chapter.id}/topics`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Memoization' }),
      })
    ).json();
    await fetch(`${ctx.baseUrl}/college/chapters/${chapter.id}/topics`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Tabulation' }),
    });

    // Complete 1 of 2 topics => strictly 50%
    await fetch(`${ctx.baseUrl}/college/topics/${t1.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ completed: true, needsRevision: true }),
    });

    // Attendance: 1 Present, 1 Absent, 1 Cancelled => 50% (Cancelled excluded!)
    for (const status of ['PRESENT', 'ABSENT', 'CANCELLED']) {
      await fetch(`${ctx.baseUrl}/college/attendance`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ subjectId: subject.id, date: ctx.today, status }),
      });
    }

    // Study session awards +15 XP via XP engine
    const studyRes = await (
      await fetch(`${ctx.baseUrl}/college/study-sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          subjectId: subject.id,
          date: ctx.today,
          durationMins: 60,
          mode: 'TIMER',
        }),
      })
    ).json();
    assert.equal(studyRes.gamification.xpAwarded, 15);

    // Assignment & Exam
    await fetch(`${ctx.baseUrl}/college/assignments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ subjectId: subject.id, title: 'DP Lab', dueDate: ctx.today }),
    });
    await fetch(`${ctx.baseUrl}/college/exams`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ subjectId: subject.id, title: 'Midterm', examDate: ctx.today }),
    });

    const overview = await (await fetch(`${ctx.baseUrl}/college/overview`, { headers })).json();
    assert.equal(overview.summary.overallProgressPct, 50);
    assert.equal(overview.subjects[0].stats.attendancePct, 50);
    assert.equal(overview.subjects[0].stats.revisionPending, 1);
    assert.equal(overview.summary.upcomingExamsCount, 1);
  } finally {
    await ctx.close();
  }
});

test('AI/ML 90-day challenge seeds 90 days, computes task-based progress, pauses for exams, and awards +20 XP once', async () => {
  const ctx = await setup();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    // 1. Auto-seeds structured 90-day curriculum (30 per phase)
    const initial = await (await fetch(`${ctx.baseUrl}/aiml`, { headers })).json();
    assert.equal(initial.challenge.days.length, 90);
    assert.equal(initial.metrics.phases[0].totalDays, 30);
    assert.equal(initial.metrics.phases[1].totalDays, 30);
    assert.equal(initial.metrics.phases[2].totalDays, 30);
    assert.equal(initial.metrics.taskCompletionPct, 0);

    // 2. Backdate startDate by 10 days => progress MUST stay 0% (task-based, NOT elapsed days!)
    const challengeRow = [...ctx.prisma.aiMlChallenge._map.values()][0];
    challengeRow.startDate = addDaysIso(ctx.today, -10);

    const afterElapsed = await (await fetch(`${ctx.baseUrl}/aiml`, { headers })).json();
    assert.equal(afterElapsed.metrics.taskCompletionPct, 0);
    assert.equal(afterElapsed.metrics.dayCompletionPct, 0);
    assert.equal(afterElapsed.metrics.expectedDayNumber, 11);
    assert.equal(afterElapsed.metrics.missedDays.length, 10);

    // 3. Complete all tasks of Day 1 => auto-completes Day 1 & awards +20 XP ONCE
    const day1 = afterElapsed.challenge.days[0];
    const allDoneTasks = day1.tasks.map((t) => ({ ...t, completed: true }));
    const update1 = await (
      await fetch(`${ctx.baseUrl}/aiml/days/1`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ tasks: allDoneTasks, learningMins: 55, notes: 'Installed Python & Jupyter' }),
      })
    ).json();
    assert.equal(update1.day.completed, true);
    assert.equal(update1.gamification.xpAwarded, 20);
    assert.equal(update1.metrics.completedDays, 1);
    assert.equal(update1.metrics.completedTasks, 3);
    assert.equal(update1.metrics.missedDays.length, 9);

    // Unchecking & re-completing Day 1 must NOT award duplicate XP
    await fetch(`${ctx.baseUrl}/aiml/days/1`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ completed: false }),
    });
    const reComplete = await (
      await fetch(`${ctx.baseUrl}/aiml/days/1`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ completed: true }),
      })
    ).json();
    assert.equal(reComplete.gamification.xpAwarded, 0);

    // 4. Pause during exams freezes missed-day tracking & preserves all progress
    const paused = await (
      await fetch(`${ctx.baseUrl}/aiml/pause`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ reason: 'Semester finals' }),
      })
    ).json();
    assert.equal(paused.challenge.status, 'PAUSED');
    assert.equal(paused.metrics.missedDays.length, 0);
    assert.equal(paused.metrics.completedDays, 1);
    assert.equal(paused.metrics.completedTasks, 3);

    // 5. Resume keeps all historical progress intact and logs pause history
    const resumed = await (
      await fetch(`${ctx.baseUrl}/aiml/resume`, {
        method: 'POST',
        headers,
      })
    ).json();
    assert.equal(resumed.challenge.status, 'ACTIVE');
    assert.equal(resumed.metrics.completedDays, 1);
    assert.equal(resumed.challenge.pauseHistory.length, 1);
    assert.ok(resumed.challenge.pauseHistory[0].resumedAt);
  } finally {
    await ctx.close();
  }
});
