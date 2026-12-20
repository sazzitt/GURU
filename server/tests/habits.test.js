import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createMockPrisma } from './mockPrisma.js';
import {
  formatDateInTimezone,
  getMonthDates,
  isHabitScheduledOnDate,
} from '../src/utils/habitLogic.js';

function getCookie(res, name) {
  const match = (res.headers.getSetCookie?.() || []).find((c) => c.startsWith(`${name}=`));
  return match ? match.split(';')[0] : null;
}

async function setupAuthedServer() {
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
      email: 'habits@levelup2027.app',
      password: 'Password1234',
      fullName: 'Habit Tester',
      timezone: 'UTC',
    }),
  });
  const cookie = getCookie(regRes, env.COOKIE_NAME);
  const today = formatDateInTimezone(new Date(), 'UTC');

  return {
    baseUrl,
    cookie,
    prisma,
    today,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('date-boundary and schedule math helpers', () => {
  // Leap year vs non-leap year February
  assert.equal(getMonthDates('2024-02').length, 29);
  assert.equal(getMonthDates('2026-02').length, 28);

  const weeklyMonWedFri = {
    isArchived: false,
    archivedDate: null,
    schedule: { type: 'WEEKLY', daysOfWeek: [1, 3, 5], startDate: '2026-12-01' },
  };
  // 2026-12-07 is Monday (1), 2026-12-08 is Tuesday (2), 2026-11-30 is before startDate
  assert.equal(isHabitScheduledOnDate(weeklyMonWedFri, '2026-12-07'), true);
  assert.equal(isHabitScheduledOnDate(weeklyMonWedFri, '2026-12-08'), false);
  assert.equal(isHabitScheduledOnDate(weeklyMonWedFri, '2026-11-30'), false);

  const customEvery3Days = {
    isArchived: false,
    archivedDate: null,
    schedule: { type: 'CUSTOM', intervalDays: 3, daysOfWeek: [], startDate: '2026-12-01' },
  };
  assert.equal(isHabitScheduledOnDate(customEvery3Days, '2026-12-01'), true);
  assert.equal(isHabitScheduledOnDate(customEvery3Days, '2026-12-02'), false);
  assert.equal(isHabitScheduledOnDate(customEvery3Days, '2026-12-04'), true);

  // Archived habit preserves history <= archivedDate and excludes > archivedDate
  const archived = {
    isArchived: true,
    archivedDate: '2026-12-10',
    schedule: { type: 'DAILY', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startDate: '2026-12-01' },
  };
  assert.equal(isHabitScheduledOnDate(archived, '2026-12-10'), true);
  assert.equal(isHabitScheduledOnDate(archived, '2026-12-11'), false);
});

test('CRUD, schedules, rest days, idempotency, close-day locks, and audit trail', async () => {
  const ctx = await setupAuthedServer();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    // 1. Invalid calendar date rejected with 400
    const badDateRes = await fetch(`${ctx.baseUrl}/habits?date=2026-02-30`, { headers });
    assert.equal(badDateRes.status, 400);

    // 2. Create Fitness (daily), Academic (Mon/Wed/Fri), AI/ML (every 2 days from 2026-12-01)
    const fitnessRes = await fetch(`${ctx.baseUrl}/habits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        label: 'Strength Training',
        category: 'Fitness',
        timeLabel: '07:00 AM',
        schedule: { type: 'DAILY', startDate: '2026-12-01' },
      }),
    });
    assert.equal(fitnessRes.status, 201);
    const { habit: fitness } = await fitnessRes.json();
    assert.equal(fitness.isRestExempt, true);

    const academicRes = await fetch(`${ctx.baseUrl}/habits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        label: 'Linear Algebra Practice',
        category: 'Academic',
        timeLabel: '10:00 AM',
        schedule: { type: 'WEEKLY', daysOfWeek: [1, 3, 5], startDate: '2026-12-01' },
      }),
    });
    assert.equal(academicRes.status, 201);
    const { habit: academic } = await academicRes.json();

    const aimlRes = await fetch(`${ctx.baseUrl}/habits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        label: 'AI/ML Paper Summary',
        category: 'AI_ML',
        timeLabel: '03:00 PM',
        schedule: { type: 'CUSTOM', intervalDays: 2, startDate: '2026-12-01' },
      }),
    });
    assert.equal(aimlRes.status, 201);
    const { habit: aiml } = await aimlRes.json();

    // 3. Only scheduled habits count toward completion
    // 2026-12-07 is Monday: Fitness (daily) + Academic (Mon) + AI/ML (diff=6, 6%2=0) => 3 scheduled
    const monRes = await fetch(`${ctx.baseUrl}/habits?date=2026-12-07`, { headers });
    const monBody = await monRes.json();
    assert.equal(monBody.summary.scheduledCount, 3);
    assert.equal(monBody.summary.countedTotal, 3);
    assert.equal(monBody.summary.completionPct, 0);

    // 2026-12-08 is Tuesday: only Fitness (daily) => Academic (Tue) and AI/ML (diff=7) excluded!
    const tueRes = await fetch(`${ctx.baseUrl}/habits?date=2026-12-08`, { headers });
    const tueBody = await tueRes.json();
    assert.equal(tueBody.summary.scheduledCount, 1);
    assert.equal(tueBody.summary.countedTotal, 1);

    // 4. Rest day excuses Fitness habits so they NEVER count as missed workouts
    const restDayRes = await fetch(`${ctx.baseUrl}/check-ins/2026-12-08`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        mood: 'Steady',
        energy: 3,
        sleepHours: 8,
        waterLiters: 2.5,
        steps: 4500,
        notes: 'Active recovery walk',
        isRestDay: true,
      }),
    });
    assert.equal(restDayRes.status, 200);

    const tueRestRes = await fetch(`${ctx.baseUrl}/habits?date=2026-12-08`, { headers });
    const tueRestBody = await tueRestRes.json();
    assert.equal(tueRestBody.summary.isRestDay, true);
    assert.equal(tueRestBody.summary.excusedCount, 1);
    assert.equal(tueRestBody.summary.missedCount, 0);
    assert.equal(tueRestBody.summary.countedTotal, 0);
    assert.equal(tueRestBody.summary.completionPct, null);

    // 5. Idempotency: repeated clicks NEVER create duplicate logs or bump editCount
    const firstClick = await (
      await fetch(`${ctx.baseUrl}/habits/${academic.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: '2026-12-07', completed: true }),
      })
    ).json();
    assert.equal(firstClick.idempotentNoop, false);
    assert.equal(firstClick.log.editCount, 1);

    const duplicateClick = await (
      await fetch(`${ctx.baseUrl}/habits/${academic.id}/log`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ date: '2026-12-07', completed: true }),
      })
    ).json();
    assert.equal(duplicateClick.idempotentNoop, true);
    assert.equal(duplicateClick.log.editCount, 1);
    assert.equal(ctx.prisma._debug.habitLogs.size, 1);

    // 6. Close a past day (2026-12-07) and verify it locks against further mutations
    const closePast = await fetch(`${ctx.baseUrl}/check-ins/2026-12-07/close`, {
      method: 'POST',
      headers,
    });
    assert.equal(closePast.status, 200);
    const closePastBody = await closePast.json();
    assert.equal(closePastBody.summary.completedCount, 1);
    assert.equal(closePastBody.summary.missedCount, 2);
    assert.equal(closePastBody.summary.completionPct, 33);

    const editPastLog = await fetch(`${ctx.baseUrl}/habits/${fitness.id}/log`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ date: '2026-12-07', completed: true }),
    });
    assert.equal(editPastLog.status, 409);
    assert.equal((await editPastLog.json()).error.code, 'DAY_CLOSED');

    const reopenPast = await fetch(`${ctx.baseUrl}/check-ins/2026-12-07/reopen`, {
      method: 'POST',
      headers,
    });
    assert.equal(reopenPast.status, 409);
    assert.equal((await reopenPast.json()).error.code, 'PAST_DAY_LOCKED');

    // 7. Close TODAY, edit today with audit handling, and reopen today
    await fetch(`${ctx.baseUrl}/check-ins/${ctx.today}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ mood: 'Focused', energy: 4, notes: 'Morning log' }),
    });
    const closeToday = await fetch(`${ctx.baseUrl}/check-ins/${ctx.today}/close`, {
      method: 'POST',
      headers,
    });
    assert.equal(closeToday.status, 200);

    const editTodayAfterClose = await fetch(`${ctx.baseUrl}/habits/${fitness.id}/log`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ date: ctx.today, completed: true }),
    });
    assert.equal(editTodayAfterClose.status, 200);

    const reopenToday = await fetch(`${ctx.baseUrl}/check-ins/${ctx.today}/reopen`, {
      method: 'POST',
      headers,
    });
    assert.equal(reopenToday.status, 200);
    assert.equal((await reopenToday.json()).checkIn.reopenedCount, 1);

    const todayDetail = await (
      await fetch(`${ctx.baseUrl}/check-ins/${ctx.today}`, { headers })
    ).json();
    const actions = todayDetail.auditLogs.map((a) => a.action);
    assert.ok(actions.includes('CHECKIN_CLOSED'));
    assert.ok(actions.includes('HABIT_LOG_EDITED_AFTER_CLOSE'));
    assert.ok(actions.includes('CHECKIN_REOPENED'));

    // 8. Edit, archive, restore, and delete habit
    const editRes = await fetch(`${ctx.baseUrl}/habits/${aiml.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ label: 'AI/ML Paper Deep Dive' }),
    });
    assert.equal(editRes.status, 200);
    assert.equal((await editRes.json()).habit.label, 'AI/ML Paper Deep Dive');

    const archRes = await fetch(`${ctx.baseUrl}/habits/${aiml.id}/archive`, {
      method: 'POST',
      headers,
    });
    assert.equal(archRes.status, 200);
    assert.equal((await archRes.json()).habit.isArchived, true);

    const restRes = await fetch(`${ctx.baseUrl}/habits/${aiml.id}/restore`, {
      method: 'POST',
      headers,
    });
    assert.equal(restRes.status, 200);
    assert.equal((await restRes.json()).habit.isArchived, false);

    // 9. Calendar history endpoint reflects closed/rest/notes metadata
    const calRes = await fetch(`${ctx.baseUrl}/history/calendar?month=2026-12`, { headers });
    assert.equal(calRes.status, 200);
    const calBody = await calRes.json();
    assert.equal(calBody.days.length, 31);
    const dec07 = calBody.days.find((d) => d.date === '2026-12-07');
    const dec08 = calBody.days.find((d) => d.date === '2026-12-08');
    assert.equal(dec07.isClosed, true);
    assert.equal(dec07.completionPct, 33);
    assert.equal(dec08.isRestDay, true);
    assert.equal(dec08.hasNotes, true);

    const dayDetailRes = await fetch(`${ctx.baseUrl}/history/day/2026-12-07`, { headers });
    assert.equal(dayDetailRes.status, 200);
    assert.equal((await dayDetailRes.json()).summary.habits.length, 3);

    // Delete habit
    const delRes = await fetch(`${ctx.baseUrl}/habits/${aiml.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(delRes.status, 204);
  } finally {
    await ctx.close();
  }
});
