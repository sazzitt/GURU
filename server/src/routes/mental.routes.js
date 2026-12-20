import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { dateParamSchema, idParamSchema } from '../validation/schemas.js';
import {
  createBookSchema,
  createJournalSchema,
  createMeditationSchema,
  createSpeakingSchema,
  updateBookSchema,
  updateJournalSchema,
  updateMeditationSchema,
  updateSpeakingSchema,
  upsertMoodSchema,
  upsertReflectionSchema,
  upsertScreenTimeSchema,
  weekParamSchema,
} from '../validation/growthSchemas.js';

export function createMentalRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // Daily mood tracker
  router.get('/moods', async (req, res, next) => {
    try {
      const moods = await prisma.moodLog.findMany({
        where: { userId: req.user.id },
        orderBy: { date: 'desc' },
        take: 60,
      });
      res.json({ moods });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/moods/:date',
    validate({ params: dateParamSchema, body: upsertMoodSchema }),
    async (req, res, next) => {
      try {
        const mood = await prisma.moodLog.upsert({
          where: { userId_date: { userId: req.user.id, date: req.params.date } },
          update: req.body,
          create: { userId: req.user.id, date: req.params.date, ...req.body },
        });
        res.json({ mood });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/moods/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.moodLog.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Mood entry not found', 'NOT_FOUND');
      await prisma.moodLog.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Meditation tracker
  router.get('/meditations', async (req, res, next) => {
    try {
      const meditations = await prisma.meditationLog.findMany({
        where: { userId: req.user.id },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 60,
      });
      res.json({ meditations });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/meditations',
    validate({ body: createMeditationSchema }),
    async (req, res, next) => {
      try {
        const meditation = await prisma.meditationLog.create({
          data: { userId: req.user.id, ...req.body },
        });
        res.status(201).json({ meditation });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/meditations/:id',
    validate({ params: idParamSchema, body: updateMeditationSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.meditationLog.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Meditation session not found', 'NOT_FOUND');
        const meditation = await prisma.meditationLog.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ meditation });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/meditations/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.meditationLog.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Meditation session not found', 'NOT_FOUND');
        await prisma.meditationLog.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Reading tracker
  router.get('/books', async (req, res, next) => {
    try {
      const books = await prisma.readingBook.findMany({
        where: { userId: req.user.id },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      });
      res.json({ books });
    } catch (err) {
      next(err);
    }
  });

  router.post('/books', validate({ body: createBookSchema }), async (req, res, next) => {
    try {
      const currentPage = Math.min(req.body.currentPage, req.body.totalPages);
      const status = currentPage >= req.body.totalPages ? 'COMPLETED' : req.body.status;
      const book = await prisma.readingBook.create({
        data: { userId: req.user.id, ...req.body, currentPage, status },
      });
      res.status(201).json({ book });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/books/:id',
    validate({ params: idParamSchema, body: updateBookSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.readingBook.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Book not found', 'NOT_FOUND');
        const nextTotal = req.body.totalPages ?? existing.totalPages;
        const nextCurrent = Math.min(req.body.currentPage ?? existing.currentPage, nextTotal);
        const nextStatus =
          req.body.status ?? (nextCurrent >= nextTotal ? 'COMPLETED' : existing.status);

        const book = await prisma.readingBook.update({
          where: { id: existing.id },
          data: {
            ...req.body,
            totalPages: nextTotal,
            currentPage: nextCurrent,
            status: nextStatus,
          },
        });
        res.json({ book });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/books/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.readingBook.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Book not found', 'NOT_FOUND');
      await prisma.readingBook.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // English-speaking practice tracker
  router.get('/speaking', async (req, res, next) => {
    try {
      const sessions = await prisma.speakingLog.findMany({
        where: { userId: req.user.id },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 60,
      });
      res.json({ sessions });
    } catch (err) {
      next(err);
    }
  });

  router.post('/speaking', validate({ body: createSpeakingSchema }), async (req, res, next) => {
    try {
      const session = await prisma.speakingLog.create({
        data: { userId: req.user.id, ...req.body },
      });
      res.status(201).json({ session });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/speaking/:id',
    validate({ params: idParamSchema, body: updateSpeakingSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.speakingLog.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Speaking log not found', 'NOT_FOUND');
        const session = await prisma.speakingLog.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/speaking/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.speakingLog.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Speaking log not found', 'NOT_FOUND');
        await prisma.speakingLog.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Private journal entries
  router.get('/journal', async (req, res, next) => {
    try {
      const entries = await prisma.journalEntry.findMany({
        where: { userId: req.user.id },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 100,
      });
      res.json({ entries });
    } catch (err) {
      next(err);
    }
  });

  router.post('/journal', validate({ body: createJournalSchema }), async (req, res, next) => {
    try {
      const entry = await prisma.journalEntry.create({
        data: { userId: req.user.id, ...req.body },
      });
      res.status(201).json({ entry });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/journal/:id',
    validate({ params: idParamSchema, body: updateJournalSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.journalEntry.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Journal entry not found', 'NOT_FOUND');
        const entry = await prisma.journalEntry.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ entry });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/journal/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.journalEntry.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Journal entry not found', 'NOT_FOUND');
        await prisma.journalEntry.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Screen-time habit tracking
  router.get('/screen-time', async (req, res, next) => {
    try {
      const logs = await prisma.screenTimeLog.findMany({
        where: { userId: req.user.id },
        orderBy: { date: 'desc' },
        take: 30,
      });
      res.json({ logs });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/screen-time/:date',
    validate({ params: dateParamSchema, body: upsertScreenTimeSchema }),
    async (req, res, next) => {
      try {
        const log = await prisma.screenTimeLog.upsert({
          where: { userId_date: { userId: req.user.id, date: req.params.date } },
          update: req.body,
          create: { userId: req.user.id, date: req.params.date, ...req.body },
        });
        res.json({ log });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/screen-time/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.screenTimeLog.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Screen-time log not found', 'NOT_FOUND');
        await prisma.screenTimeLog.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Weekly reflections
  router.get('/reflections', async (req, res, next) => {
    try {
      const reflections = await prisma.weeklyReflection.findMany({
        where: { userId: req.user.id },
        orderBy: { weekKey: 'desc' },
        take: 24,
      });
      res.json({ reflections });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/reflections/:weekKey',
    validate({ params: weekParamSchema, body: upsertReflectionSchema }),
    async (req, res, next) => {
      try {
        const reflection = await prisma.weeklyReflection.upsert({
          where: { userId_weekKey: { userId: req.user.id, weekKey: req.params.weekKey } },
          update: req.body,
          create: { userId: req.user.id, weekKey: req.params.weekKey, ...req.body },
        });
        res.json({ reflection });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/reflections/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.weeklyReflection.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Weekly reflection not found', 'NOT_FOUND');
        await prisma.weeklyReflection.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
