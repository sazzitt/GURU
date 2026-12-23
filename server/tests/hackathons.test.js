import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createMockPrisma } from './mockPrisma.js';
import { getTodayKolkata } from '../src/utils/gamificationLogic.js';

function getCookie(res, name) {
  const match = (res.headers.getSetCookie?.() || []).find((c) => c.startsWith(`${name}=`));
  return match ? match.split(';')[0] : null;
}

test('Hackathons CRUD tracks registration deadline, final win rank, Round 1 exit, and syncs to Calendar', async () => {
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
  const today = getTodayKolkata();

  try {
    const reg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'hack@levelup2027.app',
        password: 'Password1234',
        fullName: 'Hacker',
      }),
    });
    const cookie = getCookie(reg, env.COOKIE_NAME);
    const headers = { 'Content-Type': 'application/json', Cookie: cookie };

    // 1. Create upcoming hackathon with registration deadline & rounds
    const create1 = await fetch(`${baseUrl}/hackathons`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Smart India Hackathon',
        organizer: 'SIH',
        mode: 'HYBRID',
        registrationDeadline: today,
        registrationTime: '23:59',
        status: 'REGISTERED',
        rounds: [
          { id: 'r1', name: 'Round 1: Idea PPT', status: 'CLEARED' },
          { id: 'r2', name: 'Grand Finale', status: 'PENDING' },
        ],
      }),
    });
    assert.equal(create1.status, 201);
    const { hackathon: h1 } = await create1.json();

    // 2. Create second hackathon and mark eliminated in Round 1
    const create2 = await fetch(`${baseUrl}/hackathons`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'EY Techathon',
        registrationDeadline: today,
        status: 'ELIMINATED',
        eliminatedRound: 'Round 1',
        resultNote: 'Round 1 me bahar — improve deck storytelling',
      }),
    });
    assert.equal(create2.status, 201);
    const { hackathon: h2 } = await create2.json();

    // 3. Update first hackathon to WON with 1st Place rank
    const winRes = await fetch(`${baseUrl}/hackathons/${h1.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        status: 'WON',
        resultRank: '1st Place',
        prize: '₹1,00,000',
        resultNote: 'Won Best AI Track',
      }),
    });
    assert.equal(winRes.status, 200);
    const { hackathon: updated } = await winRes.json();
    assert.equal(updated.status, 'WON');
    assert.equal(updated.resultRank, '1st Place');

    // 4. Verify summary stats & filtering
    const listAll = await (await fetch(`${baseUrl}/hackathons`, { headers })).json();
    assert.equal(listAll.summary.total, 2);
    assert.equal(listAll.summary.won, 1);
    assert.equal(listAll.summary.eliminated, 1);

    const listWon = await (await fetch(`${baseUrl}/hackathons?status=WON`, { headers })).json();
    assert.equal(listWon.hackathons.length, 1);
    assert.equal(listWon.hackathons[0].resultRank, '1st Place');

    // 5. Verify hackathon deadlines appear in unified Calendar feed
    const cal = await (
      await fetch(`${baseUrl}/calendar/feed?start=${today}&end=${today}`, { headers })
    ).json();
    const hackEvents = cal.events.filter((e) => e.source === 'hackathon');
    assert.equal(hackEvents.length, 2);

    // 6. Delete hackathon
    assert.equal(
      (await fetch(`${baseUrl}/hackathons/${h2.id}`, { method: 'DELETE', headers })).status,
      204
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
