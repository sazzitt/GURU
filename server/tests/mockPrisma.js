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
      findMany: async ({ where = {} }) => {
        const list = [];
        for (const log of habitLogs.values()) {
          if (where.userId && log.userId !== where.userId) continue;
          if (typeof where.date === 'string' && log.date !== where.date) continue;
          if (typeof where.date === 'object' && where.date !== null) {
            if (where.date.gte && log.date < where.date.gte) continue;
            if (where.date.lte && log.date > where.date.lte) continue;
          }
          list.push({ ...log });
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

    _debug: { users, habits, schedules, habitLogs, checkIns, auditLogs },
  };

  return api;
}
