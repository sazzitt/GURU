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
      email: 'phase7@levelup2027.app',
      password: 'Password1234',
      fullName: 'Planner User',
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

test('Calendar unified feed, Reminders dueNow/notified flow, and Analytics deduplicated reporting', async () => {
  const ctx = await setup();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    const weekStart = addDaysIso(ctx.today, -6);

    // 1. Empty analytics dataset handled gracefully
    const emptyReport = await (
      await fetch(`${ctx.baseUrl}/analytics/report?start=${weekStart}&end=${ctx.today}`, { headers })
    ).json();
    assert.equal(emptyReport.timezone, 'Asia/Kolkata');
    assert.equal(emptyReport.summary.completionPct, null);
    assert.equal(emptyReport.summary.workouts, 0);
    assert.equal(emptyReport.summary.xpEarned, 0);
    assert.deepEqual(emptyReport.measurements, []);

    // 2. Seed custom event, workout plan, workout session, and semester exam
    const ceRes = await (
      await fetch(`${ctx.baseUrl}/calendar/events`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: 'Portfolio Review',
          date: ctx.today,
          time: '19:30',
          category: 'Personal',
          color: 'lavender',
        }),
      })
    ).json();
    assert.equal(ceRes.event.title, 'Portfolio Review');

    await fetch(`${ctx.baseUrl}/physical/plans/1`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ title: 'Push Day', focus: 'Chest', targetDurationMins: 45 }),
    });

    await fetch(`${ctx.baseUrl}/physical/sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: ctx.today,
        title: 'Strength Session',
        durationMins: 50,
        intensity: 'Moderate',
        exercises: [],
      }),
    });

    await fetch(`${ctx.baseUrl}/physical/measurements`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ date: ctx.today, weightKg: 71.8, waistCm: 79.5 }),
    });

    const { semester } = await (
      await fetch(`${ctx.baseUrl}/college/semesters`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Sem IV' }),
      })
    ).json();
    const { subject } = await (
      await fetch(`${ctx.baseUrl}/college/subjects`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ semesterId: semester.id, code: 'CS 204', title: 'DSA' }),
      })
    ).json();
    await fetch(`${ctx.baseUrl}/college/exams`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ subjectId: subject.id, title: 'DSA Final', examDate: ctx.today }),
    });
    await fetch(`${ctx.baseUrl}/college/study-sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ subjectId: subject.id, date: ctx.today, durationMins: 90, mode: 'TIMER' }),
    });

    // 3. Reminders CRUD + dueNow notification latch
    const pastDate = addDaysIso(ctx.today, -1);
    const { reminder } = await (
      await fetch(`${ctx.baseUrl}/reminders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: 'Submit Lab Report',
          remindDate: pastDate,
          remindTime: '08:00',
          category: 'Academic',
        }),
      })
    ).json();

    const remList1 = await (await fetch(`${ctx.baseUrl}/reminders?status=PENDING`, { headers })).json();
    assert.equal(remList1.dueNow.length, 1);
    assert.equal(remList1.dueNow[0].id, reminder.id);

    await fetch(`${ctx.baseUrl}/reminders/${reminder.id}/notified`, { method: 'POST', headers });
    const remList2 = await (await fetch(`${ctx.baseUrl}/reminders?status=PENDING`, { headers })).json();
    assert.equal(remList2.dueNow.length, 0);

    const remDone = await (
      await fetch(`${ctx.baseUrl}/reminders/${reminder.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'COMPLETED' }),
      })
    ).json();
    assert.equal(remDone.reminder.status, 'COMPLETED');
    assert.ok(remDone.reminder.completedAt);

    // 4. Unified calendar feed merges all sources without duplicate IDs
    const feed = await (
      await fetch(`${ctx.baseUrl}/calendar/feed?start=${weekStart}&end=${ctx.today}`, { headers })
    ).json();
    assert.equal(feed.timezone, 'Asia/Kolkata');
    const sources = new Set(feed.events.map((e) => e.source));
    assert.ok(sources.has('custom'));
    assert.ok(sources.has('workout_session'));
    assert.ok(sources.has('exam'));
    assert.ok(sources.has('reminder'));
    const ids = feed.events.map((e) => e.id);
    assert.equal(ids.length, new Set(ids).size, 'Calendar event IDs must be strictly unique');

    // 5. Analytics aggregates accurately without double counting
    const report = await (
      await fetch(`${ctx.baseUrl}/analytics/report?start=${weekStart}&end=${ctx.today}`, { headers })
    ).json();
    assert.equal(report.summary.workouts, 1);
    assert.equal(report.summary.studyMinutes, 90);
    assert.equal(report.summary.xpEarned, 15); // Study session awarded +15 XP
    assert.equal(report.comparison.workoutsDelta, 1);
    assert.equal(report.comparison.studyMinutesDelta, 90);
    assert.equal(report.measurements.length, 1);
    assert.equal(report.measurements[0].weightKg, 71.8);

    // Delete custom event & reminder
    assert.equal(
      (await fetch(`${ctx.baseUrl}/calendar/events/${ceRes.event.id}`, { method: 'DELETE', headers })).status,
      204
    );
    assert.equal(
      (await fetch(`${ctx.baseUrl}/reminders/${reminder.id}`, { method: 'DELETE', headers })).status,
      204
    );
  } finally {
    await ctx.close();
  }
});
