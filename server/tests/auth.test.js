import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createMockPrisma } from './mockPrisma.js';

function extractCookiePair(res, cookieName) {
  const raw = res.headers.getSetCookie?.() || [];
  const match = raw.find((c) => c.startsWith(`${cookieName}=`));
  if (!match) return { header: null, pair: null };
  return {
    header: match,
    pair: match.split(';')[0],
  };
}

async function startTestServer(envOverrides = {}) {
  const prisma = createMockPrisma();
  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'mysql://test:test@127.0.0.1:3306/level_up_test',
    JWT_SECRET: 'test-only-secret-key-that-is-longer-than-32-chars!!',
    BCRYPT_ROUNDS: '4',
    AUTH_RATE_LIMIT_MAX: '20',
    ...envOverrides,
  });
  const app = createApp({ prisma, env });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  return {
    baseUrl,
    env,
    prisma,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('full single-user auth lifecycle, bcrypt hashing, HTTP-only cookies, and user scoping', async () => {
  const ctx = await startTestServer();
  try {
    const healthRes = await fetch(`${ctx.baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, 'ok');
    assert.equal(healthBody.database, 'connected');

    const statusBefore = await (await fetch(`${ctx.baseUrl}/auth/status`)).json();
    assert.deepEqual(statusBefore, { hasUser: false, registrationOpen: true });

    for (const path of ['/auth/me', '/profile', '/settings', '/habits', '/check-ins', '/history/calendar?month=2026-12']) {
      const res = await fetch(`${ctx.baseUrl}${path}`);
      assert.equal(res.status, 401, `${path} must return 401 when unauthenticated`);
    }

    const badReg = await fetch(`${ctx.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: 'short', fullName: 'A' }),
    });
    assert.equal(badReg.status, 400);
    assert.equal((await badReg.json()).error.code, 'VALIDATION_ERROR');

    const regRes = await fetch(`${ctx.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'Owner@LevelUp2027.app',
        password: 'StrongPassword99',
        fullName: 'Aarav Sharma',
        timezone: 'UTC',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.user.email, 'owner@levelup2027.app');
    assert.equal('passwordHash' in regBody.user, false);

    const regCookie = extractCookiePair(regRes, ctx.env.COOKIE_NAME);
    assert.ok(regCookie.header);
    assert.match(regCookie.header, /HttpOnly/i);
    assert.match(regCookie.header, /SameSite=Lax/i);

    const storedUser = [...ctx.prisma._debug.users.values()][0];
    assert.match(storedUser.passwordHash, /^\$2[aby]\$/);
    assert.equal(await bcrypt.compare('StrongPassword99', storedUser.passwordHash), true);

    const secondReg = await fetch(`${ctx.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'intruder@example.com',
        password: 'AnotherPassword99',
        fullName: 'Intruder',
      }),
    });
    assert.equal(secondReg.status, 409);
    assert.equal((await secondReg.json()).error.code, 'REGISTRATION_CLOSED');

    const wrongPass = await fetch(`${ctx.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@levelup2027.app', password: 'WrongPassword1' }),
    });
    assert.equal(wrongPass.status, 401);

    const loginRes = await fetch(`${ctx.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@levelup2027.app', password: 'StrongPassword99' }),
    });
    assert.equal(loginRes.status, 200);
    const loginCookie = extractCookiePair(loginRes, ctx.env.COOKIE_NAME);

    // Cross-user isolation check
    ctx.prisma._debug.habits.set('foreign-habit-id', {
      id: 'foreign-habit-id',
      userId: 'other-user-id',
      label: 'Secret habit',
      category: 'Mental',
      timeLabel: '09:00 PM',
      sortOrder: 0,
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const foreignPatch = await fetch(`${ctx.baseUrl}/habits/foreign-habit-id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: loginCookie.pair },
      body: JSON.stringify({ label: 'Hijacked' }),
    });
    assert.equal(foreignPatch.status, 404);

    const logoutRes = await fetch(`${ctx.baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: loginCookie.pair },
    });
    assert.equal(logoutRes.status, 200);
    assert.match(extractCookiePair(logoutRes, ctx.env.COOKIE_NAME).header, /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  } finally {
    await ctx.close();
  }
});

test('auth endpoints enforce rate limiting and return 429', async () => {
  const ctx = await startTestServer({ AUTH_RATE_LIMIT_MAX: '2' });
  try {
    for (let i = 0; i < 2; i++) {
      const res = await fetch(`${ctx.baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com', password: 'wrong' }),
      });
      assert.equal(res.status, 401);
    }
    const limited = await fetch(`${ctx.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.com', password: 'wrong' }),
    });
    assert.equal(limited.status, 429);
  } finally {
    await ctx.close();
  }
});

test('malformed JSON returns clean 400 error', async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'INVALID_JSON');
  } finally {
    await ctx.close();
  }
});
