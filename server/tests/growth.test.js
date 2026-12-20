import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createMockPrisma } from './mockPrisma.js';

// Minimal valid 1x1 PNG binary
const VALID_PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function getCookie(res, name) {
  const match = (res.headers.getSetCookie?.() || []).find((c) => c.startsWith(`${name}=`));
  return match ? match.split(';')[0] : null;
}

async function setup() {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'levelup-photos-'));
  const prisma = createMockPrisma();
  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'mysql://test:test@127.0.0.1:3306/level_up_test',
    JWT_SECRET: 'test-only-secret-key-that-is-longer-than-32-chars!!',
    BCRYPT_ROUNDS: '4',
  });
  const app = createApp({ prisma, env, photoStorageRoot: tempRoot });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

  const reg = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'growth@levelup2027.app',
      password: 'Password1234',
      fullName: 'Growth Tester',
    }),
  });
  const cookie = getCookie(reg, env.COOKIE_NAME);

  return {
    baseUrl,
    cookie,
    prisma,
    tempRoot,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await fs.rm(tempRoot, { recursive: true, force: true });
    },
  };
}

test('Physical Glow-up CRUD, monthly comparison, and private photo upload security', async () => {
  const ctx = await setup();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    // Workout planner
    const planRes = await fetch(`${ctx.baseUrl}/physical/plans/1`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        title: 'Push Day',
        focus: 'Chest & Shoulders',
        targetDurationMins: 55,
        isRestDay: false,
      }),
    });
    assert.equal(planRes.status, 200);

    // Workout session with exercises (sets & reps)
    const sesRes = await fetch(`${ctx.baseUrl}/physical/sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: '2026-12-20',
        title: 'Upper Body',
        durationMins: 50,
        intensity: 'High',
        exercises: [
          { name: 'Bench Press', sets: 4, reps: '8', weightKg: 60 },
          { name: 'Overhead Press', sets: 3, reps: '10', weightKg: 35 },
        ],
      }),
    });
    assert.equal(sesRes.status, 201);
    const { session } = await sesRes.json();
    assert.equal(session.exercises.length, 2);

    // Measurements & Nutrition
    assert.equal(
      (
        await fetch(`${ctx.baseUrl}/physical/measurements`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ date: '2026-12-20', weightKg: 72.5, waistCm: 80.2 }),
        })
      ).status,
      200
    );
    assert.equal(
      (
        await fetch(`${ctx.baseUrl}/physical/nutrition/2026-12-20`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ proteinGrams: 125, waterLiters: 3.1, wholeFoods: true }),
        })
      ).status,
      200
    );

    // Skincare & grooming checklist
    const itemRes = await fetch(`${ctx.baseUrl}/physical/grooming/items`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ period: 'AM', label: 'SPF 50+', category: 'Skincare' }),
    });
    assert.equal(itemRes.status, 201);
    const { item } = await itemRes.json();
    assert.equal(
      (
        await fetch(`${ctx.baseUrl}/physical/grooming/items/${item.id}/log`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ date: '2026-12-20', completed: true }),
        })
      ).status,
      200
    );

    // 1. Reject spoofed non-image disguised as PNG
    const spoofFd = new FormData();
    spoofFd.append('photo', new Blob(['not an image at all'], { type: 'image/png' }), 'fake.png');
    const spoofRes = await fetch(`${ctx.baseUrl}/physical/photos`, {
      method: 'POST',
      headers: { Cookie: ctx.cookie },
      body: spoofFd,
    });
    assert.equal(spoofRes.status, 400);
    assert.equal((await spoofRes.json()).error.code, 'INVALID_IMAGE_SIGNATURE');

    // 2. Reject SVG MIME type
    const svgFd = new FormData();
    svgFd.append('photo', new Blob(['<svg></svg>'], { type: 'image/svg+xml' }), 'bad.svg');
    const svgRes = await fetch(`${ctx.baseUrl}/physical/photos`, {
      method: 'POST',
      headers: { Cookie: ctx.cookie },
      body: svgFd,
    });
    assert.equal(svgRes.status, 400);

    // 3. Reject oversized (>5MB) image
    const bigBuf = Buffer.concat([VALID_PNG_BYTES, Buffer.alloc(5 * 1024 * 1024 + 100)]);
    const bigFd = new FormData();
    bigFd.append('photo', new Blob([bigBuf], { type: 'image/png' }), 'big.png');
    const bigRes = await fetch(`${ctx.baseUrl}/physical/photos`, {
      method: 'POST',
      headers: { Cookie: ctx.cookie },
      body: bigFd,
    });
    assert.equal(bigRes.status, 413);

    // 4. Accept valid PNG, store privately, protect access with auth
    const goodFd = new FormData();
    goodFd.append('photo', new Blob([VALID_PNG_BYTES], { type: 'image/png' }), 'check.png');
    goodFd.append('date', '2026-12-20');
    goodFd.append('pose', 'Front');
    goodFd.append('caption', 'December baseline');
    const goodRes = await fetch(`${ctx.baseUrl}/physical/photos`, {
      method: 'POST',
      headers: { Cookie: ctx.cookie },
      body: goodFd,
    });
    assert.equal(goodRes.status, 201);
    const { photo } = await goodRes.json();
    assert.equal('storageKey' in photo, false, 'Must not leak server storage path');

    // Unauthenticated access blocked
    const unauthFile = await fetch(`${ctx.baseUrl}/physical/photos/${photo.id}/file`);
    assert.equal(unauthFile.status, 401);

    // Authenticated owner access works with strict headers
    const authFile = await fetch(`${ctx.baseUrl}/physical/photos/${photo.id}/file`, {
      headers: { Cookie: ctx.cookie },
    });
    assert.equal(authFile.status, 200);
    assert.equal(authFile.headers.get('content-type'), 'image/png');
    assert.equal(authFile.headers.get('x-content-type-options'), 'nosniff');
    assert.match(authFile.headers.get('cache-control') || '', /private/i);
    const received = Buffer.from(await authFile.arrayBuffer());
    assert.deepEqual(received, VALID_PNG_BYTES);

    // Edit photo metadata
    const editPhoto = await fetch(`${ctx.baseUrl}/physical/photos/${photo.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ caption: 'Updated caption' }),
    });
    assert.equal(editPhoto.status, 200);
    assert.equal((await editPhoto.json()).photo.caption, 'Updated caption');

    // Monthly comparison
    const compRes = await fetch(
      `${ctx.baseUrl}/physical/comparison?monthA=2026-11&monthB=2026-12`,
      { headers }
    );
    assert.equal(compRes.status, 200);
    const comp = await compRes.json();
    assert.equal(comp.monthB.workoutCount, 1);
    assert.equal(comp.monthB.avgWeightKg, 72.5);
    assert.equal(comp.monthB.photos.length, 1);

    // Delete photo removes DB record AND file from disk
    const delPhoto = await fetch(`${ctx.baseUrl}/physical/photos/${photo.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(delPhoto.status, 204);
    const afterDel = await fetch(`${ctx.baseUrl}/physical/photos/${photo.id}/file`, {
      headers: { Cookie: ctx.cookie },
    });
    assert.equal(afterDel.status, 404);
  } finally {
    await ctx.close();
  }
});

test('Mental Growth full CRUD across mood, meditation, reading, speaking, journal, screen time, and reflection', async () => {
  const ctx = await setup();
  const headers = { 'Content-Type': 'application/json', Cookie: ctx.cookie };
  try {
    // Mood
    const mood = await (
      await fetch(`${ctx.baseUrl}/mental/moods/2026-12-20`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ mood: 'Calm', score: 8, notes: 'Focused morning' }),
      })
    ).json();
    assert.equal(mood.mood.score, 8);

    // Meditation
    const med = await (
      await fetch(`${ctx.baseUrl}/mental/meditations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ date: '2026-12-20', durationMins: 15, style: 'Breathwork' }),
      })
    ).json();
    assert.equal(med.meditation.durationMins, 15);

    // Reading (auto-marks COMPLETED when currentPage reaches totalPages)
    const book = await (
      await fetch(`${ctx.baseUrl}/mental/books`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Deep Work', author: 'Cal Newport', totalPages: 200, currentPage: 50 }),
      })
    ).json();
    const bookDone = await (
      await fetch(`${ctx.baseUrl}/mental/books/${book.book.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ currentPage: 200 }),
      })
    ).json();
    assert.equal(bookDone.book.status, 'COMPLETED');

    // English-speaking practice
    const sp = await (
      await fetch(`${ctx.baseUrl}/mental/speaking`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ date: '2026-12-20', durationMins: 20, topic: 'AI Pitch', confidence: 4 }),
      })
    ).json();
    assert.equal(sp.session.confidence, 4);

    // Private journal
    const jr = await (
      await fetch(`${ctx.baseUrl}/mental/journal`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ date: '2026-12-20', title: 'Private note', content: 'Quiet reflection' }),
      })
    ).json();
    assert.equal(jr.entry.title, 'Private note');
    assert.equal(
      (await fetch(`${ctx.baseUrl}/mental/journal/${jr.entry.id}`, { method: 'DELETE', headers })).status,
      204
    );

    // Screen time
    const st = await (
      await fetch(`${ctx.baseUrl}/mental/screen-time/2026-12-20`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ totalMinutes: 140, goalMinutes: 180, screenFreeMorning: true }),
      })
    ).json();
    assert.equal(st.log.screenFreeMorning, true);

    // Weekly reflection
    const ref = await (
      await fetch(`${ctx.baseUrl}/mental/reflections/2026-W51`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          wins: 'Shipped Phase 5',
          challenges: 'Late night debugging',
          lessons: 'Plan earlier',
          nextWeekFocus: 'Consistency',
          rating: 5,
        }),
      })
    ).json();
    assert.equal(ref.reflection.rating, 5);
  } finally {
    await ctx.close();
  }
});
