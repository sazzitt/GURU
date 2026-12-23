import crypto from 'node:crypto';

/**
 * Realistic in-memory Prisma adapter matching our MySQL schema for automated
 * Node integration testing (enforces unique constraints, relations, cascades,
 * and date range filters).
 */
export function createMockPrisma() {
  const users = new Map();
  const settings = new Map();
  const habits = new Map();
  const schedules = new Map(); // keyed by habitId
  const habitLogs = new Map(); // keyed by `${habitId}:${date}`
  const checkIns = new Map(); // keyed by `${userId}:${date}`
  const auditLogs = [];
  const xpTransactions = new Map(); // keyed by `${userId}:${sourceType}:${sourceKey}`
  const userAchievements = new Map(); // keyed by `${userId}:${code}`

  // Phase 5 generic collection helper
  const makeCollection = (uniqueKeyFn = null) => {
    const map = new Map();
    const matchWhere = (row, where = {}) => {
      for (const [k, v] of Object.entries(where)) {
        if (v === undefined) continue;
        if (v && typeof v === 'object' && !Array.isArray(v) && ('gte' in v || 'lte' in v)) {
          if (v.gte !== undefined && row[k] < v.gte) return false;
          if (v.lte !== undefined && row[k] > v.lte) return false;
        } else if (row[k] !== v) {
          return false;
        }
      }
      return true;
    };
    return {
      _map: map,
      findMany: async ({ where = {}, take } = {}) => {
        let list = [...map.values()].filter((r) => matchWhere(r, where)).map((r) => ({ ...r }));
        if (take) list = list.slice(0, take);
        return list;
      },
      findFirst: async ({ where = {} } = {}) => {
        for (const r of map.values()) {
          if (matchWhere(r, where)) return { ...r };
        }
        return null;
      },
      findUnique: async ({ where = {} } = {}) => {
        if (uniqueKeyFn && where) {
          const compound = Object.values(where)[0];
          if (compound && typeof compound === 'object') {
            const key = uniqueKeyFn(compound);
            const found = map.get(key);
            return found ? { ...found } : null;
          }
        }
        return map.get(where.id) ? { ...map.get(where.id) } : null;
      },
      create: async ({ data }) => {
        const now = new Date();
        const row = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...data };
        const key = uniqueKeyFn ? uniqueKeyFn(row) : row.id;
        map.set(key, row);
        return { ...row };
      },
      update: async ({ where, data }) => {
        for (const r of map.values()) {
          if (r.id === where.id) {
            Object.assign(r, data, { updatedAt: new Date() });
            return { ...r };
          }
        }
        const err = new Error('Not found');
        err.code = 'P2025';
        throw err;
      },
      upsert: async ({ where, update, create }) => {
        const compound = Object.values(where)[0];
        const key = uniqueKeyFn ? uniqueKeyFn(compound) : where.id;
        const existing = map.get(key);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const now = new Date();
        const row = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...create };
        map.set(key, row);
        return { ...row };
      },
      delete: async ({ where }) => {
        for (const [k, r] of map.entries()) {
          if (r.id === where.id) {
            map.delete(k);
            return {};
          }
        }
        return {};
      },
    };
  };

  const workoutSessionsMap = new Map();
  const workoutExercisesMap = new Map();

  const pickFields = (obj, select) => {
    if (!select) return { ...obj };
    const out = {};
    for (const [k, v] of Object.entries(select)) {
      if (v) out[k] = obj[k];
    }
    return out;
  };

  const attachSchedule = (habit, include) => {
    const out = { ...habit };
    if (include?.schedule) {
      out.schedule = schedules.get(habit.id) ? { ...schedules.get(habit.id) } : null;
    }
    return out;
  };

  const api = {
    $queryRaw: async () => [{ 1: 1 }],
    $transaction: async (fn) => fn(api),

    user: {
      count: async () => users.size,
      findUnique: async ({ where, select }) => {
        let found = null;
        if (where.id) found = users.get(where.id) || null;
        else if (where.email) {
          for (const u of users.values()) {
            if (u.email === where.email) {
              found = u;
              break;
            }
          }
        }
        return found ? pickFields(found, select) : null;
      },
      create: async ({ data, include }) => {
        for (const u of users.values()) {
          if (u.email === data.email) {
            const err = new Error('Unique constraint');
            err.code = 'P2002';
            throw err;
          }
        }
        const now = new Date();
        const user = {
          id: crypto.randomUUID(),
          email: data.email,
          passwordHash: data.passwordHash,
          fullName: data.fullName,
          role: data.role ?? 'Personal Transformation Member',
          timezone: data.timezone ?? 'UTC',
          vision: data.vision ?? null,
          createdAt: now,
          updatedAt: now,
        };
        users.set(user.id, user);
        let userSettings = null;
        if (data.settings?.create) {
          userSettings = {
            id: crypto.randomUUID(),
            userId: user.id,
            dailyWorkoutMins: 45,
            dailyStudyHours: 3.5,
            dailyAimlMins: 60,
            dailyWaterLiters: 3.0,
            remindersEnabled: true,
            weeklyDigest: true,
            focusMode: false,
            updatedAt: now,
            ...data.settings.create,
          };
          settings.set(user.id, userSettings);
        }
        return include?.settings ? { ...user, settings: userSettings } : { ...user };
      },
      update: async ({ where, data, select }) => {
        const user = users.get(where.id);
        if (!user) {
          const err = new Error('Not found');
          err.code = 'P2025';
          throw err;
        }
        Object.assign(user, data, { updatedAt: new Date() });
        return pickFields(user, select);
      },
    },

    userSettings: {
      findUnique: async ({ where }) => (settings.get(where.userId) ? { ...settings.get(where.userId) } : null),
      upsert: async ({ where, update, create }) => {
        const existing = settings.get(where.userId);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const created = {
          id: crypto.randomUUID(),
          dailyWorkoutMins: 45,
          dailyStudyHours: 3.5,
          dailyAimlMins: 60,
          dailyWaterLiters: 3.0,
          remindersEnabled: true,
          weeklyDigest: true,
          focusMode: false,
          updatedAt: new Date(),
          ...create,
        };
        settings.set(where.userId, created);
        return { ...created };
      },
    },

    habit: {
      findMany: async ({ where = {}, include }) => {
        const list = [];
        for (const h of habits.values()) {
          if (where.userId && h.userId !== where.userId) continue;
          if (where.category && h.category !== where.category) continue;
          if (where.isArchived !== undefined && h.isArchived !== where.isArchived) continue;
          list.push(attachSchedule(h, include));
        }
        return list.sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
      },
      findFirst: async ({ where = {}, include }) => {
        const h = habits.get(where.id);
        if (!h) return null;
        if (where.userId && h.userId !== where.userId) return null;
        return attachSchedule(h, include);
      },
      create: async ({ data, include }) => {
        const now = new Date();
        const { schedule, ...rest } = data;
        const habit = {
          id: crypto.randomUUID(),
          description: null,
          category: 'Personal',
          timeLabel: 'Anytime',
          sortOrder: 0,
          isRestExempt: false,
          isArchived: false,
          archivedAt: null,
          archivedDate: null,
          createdAt: now,
          updatedAt: now,
          ...rest,
        };
        habits.set(habit.id, habit);

        if (schedule?.create) {
          schedules.set(habit.id, {
            id: crypto.randomUUID(),
            habitId: habit.id,
            type: 'DAILY',
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            intervalDays: null,
            endDate: null,
            updatedAt: now,
            ...schedule.create,
          });
        }
        return attachSchedule(habit, include);
      },
      update: async ({ where, data, include }) => {
        const h = habits.get(where.id);
        if (!h) {
          const err = new Error('Not found');
          err.code = 'P2025';
          throw err;
        }
        const { schedule, ...rest } = data;
        Object.assign(h, rest, { updatedAt: new Date() });

        if (schedule?.upsert) {
          const existingSched = schedules.get(h.id);
          if (existingSched) {
            Object.assign(existingSched, schedule.upsert.update, { updatedAt: new Date() });
          } else {
            schedules.set(h.id, {
              id: crypto.randomUUID(),
              habitId: h.id,
              updatedAt: new Date(),
              ...schedule.upsert.create,
            });
          }
        }
        return attachSchedule(h, include);
      },
      delete: async ({ where }) => {
        habits.delete(where.id);
        schedules.delete(where.id);
        for (const key of [...habitLogs.keys()]) {
          if (key.startsWith(`${where.id}:`)) habitLogs.delete(key);
        }
        return {};
      },
    },

    habitLog: {
      findMany: async ({ where = {}, select }) => {
        const list = [];
        for (const log of habitLogs.values()) {
          if (where.userId && log.userId !== where.userId) continue;
          if (where.completed !== undefined && log.completed !== where.completed) continue;
          if (typeof where.date === 'string' && log.date !== where.date) continue;
          if (typeof where.date === 'object' && where.date !== null) {
            if (where.date.gte && log.date < where.date.gte) continue;
            if (where.date.lte && log.date > where.date.lte) continue;
          }
          list.push(pickFields(log, select));
        }
        return list;
      },
      findUnique: async ({ where }) => {
        const key = `${where.habitId_date.habitId}:${where.habitId_date.date}`;
        const log = habitLogs.get(key);
        return log ? { ...log } : null;
      },
      upsert: async ({ where, update, create }) => {
        const key = `${where.habitId_date.habitId}:${where.habitId_date.date}`;
        const existing = habitLogs.get(key);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const now = new Date();
        const created = {
          id: crypto.randomUUID(),
          completedAt: null,
          note: null,
          editCount: 1,
          createdAt: now,
          updatedAt: now,
          ...create,
        };
        habitLogs.set(key, created);
        return { ...created };
      },
    },

    dailyCheckIn: {
      findMany: async ({ where = {} }) => {
        const list = [];
        for (const c of checkIns.values()) {
          if (where.userId && c.userId !== where.userId) continue;
          if (typeof where.date === 'object' && where.date !== null) {
            if (where.date.gte && c.date < where.date.gte) continue;
            if (where.date.lte && c.date > where.date.lte) continue;
          }
          list.push({ ...c });
        }
        return list.sort((a, b) => (a.date < b.date ? 1 : -1));
      },
      findUnique: async ({ where }) => {
        const key = `${where.userId_date.userId}:${where.userId_date.date}`;
        const found = checkIns.get(key);
        return found ? { ...found } : null;
      },
      upsert: async ({ where, update, create }) => {
        const key = `${where.userId_date.userId}:${where.userId_date.date}`;
        const existing = checkIns.get(key);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const now = new Date();
        const created = {
          id: crypto.randomUUID(),
          mood: 'Calm',
          energy: 3,
          sleepHours: 7,
          waterLiters: 2,
          steps: 0,
          intention: '',
          priorities: [],
          gratitude: '',
          reflection: '',
          notes: '',
          isRestDay: false,
          status: 'OPEN',
          closedAt: null,
          reopenedCount: 0,
          revision: 1,
          createdAt: now,
          updatedAt: now,
          ...create,
        };
        checkIns.set(key, created);
        return { ...created };
      },
      update: async ({ where, data }) => {
        for (const c of checkIns.values()) {
          if (c.id === where.id) {
            Object.assign(c, data, { updatedAt: new Date() });
            return { ...c };
          }
        }
        const err = new Error('Not found');
        err.code = 'P2025';
        throw err;
      },
    },

    auditLog: {
      create: async ({ data }) => {
        const entry = {
          id: crypto.randomUUID(),
          createdAt: new Date(),
          ...data,
        };
        auditLogs.push(entry);
        return { ...entry };
      },
      findMany: async ({ where = {}, take = 40 }) => {
        return auditLogs
          .filter((entry) => {
            if (where.userId && entry.userId !== where.userId) return false;
            if (where.date && entry.date !== where.date) return false;
            return true;
          })
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, take)
          .map((e) => ({ ...e }));
      },
    },

    xpTransaction: {
      findUnique: async ({ where }) => {
        const { userId, sourceType, sourceKey } = where.userId_sourceType_sourceKey;
        const found = xpTransactions.get(`${userId}:${sourceType}:${sourceKey}`);
        return found ? { ...found } : null;
      },
      create: async ({ data }) => {
        const key = `${data.userId}:${data.sourceType}:${data.sourceKey}`;
        if (xpTransactions.has(key)) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          throw err;
        }
        const entry = {
          id: crypto.randomUUID(),
          createdAt: new Date(),
          ...data,
        };
        xpTransactions.set(key, entry);
        return { ...entry };
      },
      findMany: async ({ where = {}, select, take }) => {
        let list = [...xpTransactions.values()].filter((row) => {
          if (where.userId && row.userId !== where.userId) return false;
          return true;
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        if (take) list = list.slice(0, take);
        return list.map((row) => pickFields(row, select));
      },
    },

    userAchievement: {
      findMany: async ({ where = {} }) => {
        return [...userAchievements.values()]
          .filter((row) => (!where.userId || row.userId === where.userId))
          .map((row) => ({ ...row }));
      },
      create: async ({ data }) => {
        const key = `${data.userId}:${data.code}`;
        if (userAchievements.has(key)) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          throw err;
        }
        const entry = {
          id: crypto.randomUUID(),
          unlockedAt: new Date(),
          seenAt: null,
          ...data,
        };
        userAchievements.set(key, entry);
        return { ...entry };
      },
      updateMany: async ({ where = {}, data = {} }) => {
        let count = 0;
        for (const row of userAchievements.values()) {
          if (where.userId && row.userId !== where.userId) continue;
          if (where.seenAt === null && row.seenAt !== null) continue;
          Object.assign(row, data);
          count += 1;
        }
        return { count };
      },
    },

    workoutPlan: makeCollection((c) => `${c.userId}:${c.dayOfWeek}`),
    workoutSession: {
      findMany: async ({ where = {}, include }) => {
        const list = [];
        for (const s of workoutSessionsMap.values()) {
          if (where.userId && s.userId !== where.userId) continue;
          if (where.date && typeof where.date === 'object') {
            if (where.date.gte && s.date < where.date.gte) continue;
            if (where.date.lte && s.date > where.date.lte) continue;
          }
          const copy = { ...s };
          if (include?.exercises) {
            copy.exercises = [...workoutExercisesMap.values()]
              .filter((e) => e.sessionId === s.id)
              .sort((a, b) => a.sortOrder - b.sortOrder);
          }
          list.push(copy);
        }
        return list;
      },
      findFirst: async ({ where = {} }) => {
        const s = workoutSessionsMap.get(where.id);
        if (!s || (where.userId && s.userId !== where.userId)) return null;
        return { ...s };
      },
      create: async ({ data }) => {
        const { exercises, ...rest } = data;
        const now = new Date();
        const session = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...rest };
        workoutSessionsMap.set(session.id, session);
        const createdEx = [];
        for (const ex of exercises?.create || []) {
          const row = { id: crypto.randomUUID(), sessionId: session.id, ...ex };
          workoutExercisesMap.set(row.id, row);
          createdEx.push(row);
        }
        return { ...session, exercises: createdEx };
      },
      update: async ({ where, data }) => {
        const s = workoutSessionsMap.get(where.id);
        const { exercises, ...rest } = data;
        Object.assign(s, rest, { updatedAt: new Date() });
        if (exercises?.create) {
          for (const ex of exercises.create) {
            const row = { id: crypto.randomUUID(), sessionId: s.id, ...ex };
            workoutExercisesMap.set(row.id, row);
          }
        }
        const exList = [...workoutExercisesMap.values()].filter((e) => e.sessionId === s.id);
        return { ...s, exercises: exList };
      },
      delete: async ({ where }) => {
        workoutSessionsMap.delete(where.id);
        for (const [k, ex] of workoutExercisesMap.entries()) {
          if (ex.sessionId === where.id) workoutExercisesMap.delete(k);
        }
        return {};
      },
    },
    workoutExercise: {
      deleteMany: async ({ where }) => {
        for (const [k, ex] of workoutExercisesMap.entries()) {
          if (ex.sessionId === where.sessionId) workoutExercisesMap.delete(k);
        }
        return {};
      },
    },
    bodyMeasurement: makeCollection((c) => `${c.userId}:${c.date}`),
    nutritionLog: makeCollection((c) => `${c.userId}:${c.date}`),
    groomingItem: makeCollection(),
    groomingLog: makeCollection((c) => `${c.itemId}:${c.date}`),
    progressPhoto: makeCollection(),
    moodLog: makeCollection((c) => `${c.userId}:${c.date}`),
    meditationLog: makeCollection(),
    readingBook: makeCollection(),
    speakingLog: makeCollection(),
    journalEntry: makeCollection(),
    screenTimeLog: makeCollection((c) => `${c.userId}:${c.date}`),
    weeklyReflection: makeCollection((c) => `${c.userId}:${c.weekKey}`),

    // Phase 6: College & AI/ML Challenge
    semester: makeCollection(),
    subject: (() => {
      const col = makeCollection();
      const origFindMany = col.findMany;
      col.findMany = async (args = {}) => {
        const list = await origFindMany(args);
        if (args.include?.chapters) {
          return list.map((s) => ({
            ...s,
            chapters: [...api.chapter._map.values()]
              .filter((c) => c.subjectId === s.id)
              .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
              .map((c) => ({
                ...c,
                topics: [...api.topic._map.values()]
                  .filter((t) => t.chapterId === c.id)
                  .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
              })),
          }));
        }
        return list;
      };
      return col;
    })(),
    chapter: (() => {
      const col = makeCollection();
      const origFindFirst = col.findFirst;
      col.findFirst = async (args = {}) => {
        const row = await origFindFirst(args);
        if (row && args.include?.subject) {
          row.subject = api.subject._map.get(row.subjectId) || null;
        }
        return row;
      };
      return col;
    })(),
    topic: (() => {
      const col = makeCollection();
      const origFindFirst = col.findFirst;
      col.findFirst = async (args = {}) => {
        const row = await origFindFirst(args);
        if (row && args.include?.chapter) {
          const ch = api.chapter._map.get(row.chapterId);
          row.chapter = ch
            ? { ...ch, subject: api.subject._map.get(ch.subjectId) || null }
            : null;
        }
        return row;
      };
      return col;
    })(),
    attendanceRecord: makeCollection(),
    studySession: makeCollection(),
    assignment: makeCollection(),
    exam: makeCollection(),
    aiMlChallenge: (() => {
      const map = new Map();
      const attach = (row, include) => {
        if (!row) return null;
        const copy = { ...row };
        if (include?.days) {
          copy.days = [...api.aiMlDay._map.values()]
            .filter((d) => d.challengeId === row.id)
            .sort((a, b) => a.dayNumber - b.dayNumber);
        }
        return copy;
      };
      return {
        _map: map,
        findUnique: async ({ where, include }) => {
          let found = null;
          if (where.id) found = map.get(where.id) || null;
          else if (where.userId) {
            for (const c of map.values()) {
              if (c.userId === where.userId) {
                found = c;
                break;
              }
            }
          }
          return attach(found, include);
        },
        create: async ({ data }) => {
          const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
          map.set(row.id, row);
          return { ...row };
        },
        update: async ({ where, data, include }) => {
          const row = map.get(where.id);
          Object.assign(row, data, { updatedAt: new Date() });
          return attach(row, include);
        },
      };
    })(),
    aiMlDay: makeCollection((c) => `${c.challengeId}:${c.dayNumber}`),

    // Phase 7: Calendar custom events & Reminders
    calendarEvent: makeCollection(),
    reminder: makeCollection(),
    hackathon: makeCollection(),

    _debug: { users, habits, schedules, habitLogs, checkIns, auditLogs, xpTransactions, userAchievements },
  };

  return api;
}
