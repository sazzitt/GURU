import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { getTodayKolkata } from '../utils/gamificationLogic.js';
import {
  deletePrivatePhoto,
  photoUploadMiddleware,
  readPrivatePhoto,
  savePrivatePhoto,
} from '../utils/imageUpload.js';
import {
  dateParamSchema,
  idParamSchema,
} from '../validation/schemas.js';
import {
  comparisonQuerySchema,
  createGroomingItemSchema,
  createWorkoutSessionSchema,
  dateOptQuerySchema,
  monthOptQuerySchema,
  photoMetaSchema,
  toggleGroomingLogSchema,
  updateGroomingItemSchema,
  updatePhotoSchema,
  updateWorkoutSessionSchema,
  upsertMeasurementSchema,
  upsertNutritionSchema,
  upsertWorkoutPlanSchema,
} from '../validation/growthSchemas.js';
import { z } from 'zod';

const dayOfWeekParam = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
});

function sanitizePhotoResponse(photo) {
  return {
    id: photo.id,
    date: photo.date,
    monthKey: photo.monthKey,
    pose: photo.pose,
    caption: photo.caption,
    weightKg: photo.weightKg,
    mimeType: photo.mimeType,
    sizeBytes: photo.sizeBytes,
    originalName: photo.originalName,
    url: `/api/v1/physical/photos/${photo.id}/file`,
    createdAt: photo.createdAt,
    updatedAt: photo.updatedAt,
  };
}

function avgField(rows, key) {
  const vals = rows.map((r) => r[key]).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (vals.length === 0) return null;
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
}

export function createPhysicalRouter({ prisma, requireAuth, storageRoot }) {
  const router = Router();
  router.use(requireAuth);

  // Weekly workout planner
  router.get('/plans', async (req, res, next) => {
    try {
      const plans = await prisma.workoutPlan.findMany({
        where: { userId: req.user.id },
        orderBy: { dayOfWeek: 'asc' },
      });
      res.json({ plans });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/plans/:dayOfWeek',
    validate({ params: dayOfWeekParam, body: upsertWorkoutPlanSchema }),
    async (req, res, next) => {
      try {
        const plan = await prisma.workoutPlan.upsert({
          where: {
            userId_dayOfWeek: {
              userId: req.user.id,
              dayOfWeek: req.params.dayOfWeek,
            },
          },
          update: req.body,
          create: {
            userId: req.user.id,
            dayOfWeek: req.params.dayOfWeek,
            ...req.body,
          },
        });
        res.json({ plan });
      } catch (err) {
        next(err);
      }
    }
  );

  // Workout sessions & exercise sets/reps
  router.get('/sessions', async (req, res, next) => {
    try {
      const sessions = await prisma.workoutSession.findMany({
        where: { userId: req.user.id },
        include: { exercises: { orderBy: { sortOrder: 'asc' } } },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 50,
      });
      res.json({ sessions });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/sessions',
    validate({ body: createWorkoutSessionSchema }),
    async (req, res, next) => {
      try {
        const { exercises, ...sessionData } = req.body;
        const session = await prisma.workoutSession.create({
          data: {
            userId: req.user.id,
            ...sessionData,
            exercises: {
              create: exercises.map((ex, idx) => ({
                name: ex.name,
                sets: ex.sets,
                reps: ex.reps,
                weightKg: ex.weightKg ?? null,
                notes: ex.notes ?? null,
                sortOrder: idx,
              })),
            },
          },
          include: { exercises: { orderBy: { sortOrder: 'asc' } } },
        });
        res.status(201).json({ session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/sessions/:id',
    validate({ params: idParamSchema, body: updateWorkoutSessionSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.workoutSession.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Workout session not found', 'NOT_FOUND');

        const { exercises, ...sessionFields } = req.body;
        const session = await prisma.$transaction(async (tx) => {
          if (exercises !== undefined) {
            await tx.workoutExercise.deleteMany({ where: { sessionId: existing.id } });
          }
          return tx.workoutSession.update({
            where: { id: existing.id },
            data: {
              ...sessionFields,
              ...(exercises !== undefined
                ? {
                    exercises: {
                      create: exercises.map((ex, idx) => ({
                        name: ex.name,
                        sets: ex.sets,
                        reps: ex.reps,
                        weightKg: ex.weightKg ?? null,
                        notes: ex.notes ?? null,
                        sortOrder: idx,
                      })),
                    },
                  }
                : {}),
            },
            include: { exercises: { orderBy: { sortOrder: 'asc' } } },
          });
        });

        res.json({ session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/sessions/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.workoutSession.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Workout session not found', 'NOT_FOUND');
      await prisma.workoutSession.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Body weight & measurements
  router.get('/measurements', async (req, res, next) => {
    try {
      const measurements = await prisma.bodyMeasurement.findMany({
        where: { userId: req.user.id },
        orderBy: { date: 'desc' },
        take: 90,
      });
      res.json({ measurements });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/measurements',
    validate({ body: upsertMeasurementSchema }),
    async (req, res, next) => {
      try {
        const { date, ...fields } = req.body;
        const measurement = await prisma.bodyMeasurement.upsert({
          where: { userId_date: { userId: req.user.id, date } },
          update: fields,
          create: { userId: req.user.id, date, ...fields },
        });
        res.json({ measurement });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/measurements/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.bodyMeasurement.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Measurement not found', 'NOT_FOUND');
        await prisma.bodyMeasurement.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Nutrition, protein & water daily log
  router.get('/nutrition', validate({ query: dateOptQuerySchema }), async (req, res, next) => {
    try {
      const date = req.validatedQuery?.date || getTodayKolkata();
      const [todayLog, recentLogs] = await Promise.all([
        prisma.nutritionLog.findUnique({
          where: { userId_date: { userId: req.user.id, date } },
        }),
        prisma.nutritionLog.findMany({
          where: { userId: req.user.id },
          orderBy: { date: 'desc' },
          take: 14,
        }),
      ]);
      res.json({ date, log: todayLog, recentLogs });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/nutrition/:date',
    validate({ params: dateParamSchema, body: upsertNutritionSchema }),
    async (req, res, next) => {
      try {
        const log = await prisma.nutritionLog.upsert({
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

  // Skincare & grooming routine CRUD + daily completion
  router.get('/grooming', validate({ query: dateOptQuerySchema }), async (req, res, next) => {
    try {
      const date = req.validatedQuery?.date || getTodayKolkata();
      const [items, logs] = await Promise.all([
        prisma.groomingItem.findMany({
          where: { userId: req.user.id },
          orderBy: [{ period: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.groomingLog.findMany({
          where: { userId: req.user.id, date },
        }),
      ]);
      const logMap = new Map(logs.map((l) => [l.itemId, l]));
      res.json({
        date,
        items: items.map((item) => ({
          ...item,
          completed: Boolean(logMap.get(item.id)?.completed),
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/grooming/items',
    validate({ body: createGroomingItemSchema }),
    async (req, res, next) => {
      try {
        const item = await prisma.groomingItem.create({
          data: { userId: req.user.id, ...req.body },
        });
        res.status(201).json({ item });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/grooming/items/:id',
    validate({ params: idParamSchema, body: updateGroomingItemSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.groomingItem.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Routine item not found', 'NOT_FOUND');
        const item = await prisma.groomingItem.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ item });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/grooming/items/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.groomingItem.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Routine item not found', 'NOT_FOUND');
        await prisma.groomingItem.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  router.put(
    '/grooming/items/:id/log',
    validate({ params: idParamSchema, body: toggleGroomingLogSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.groomingItem.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Routine item not found', 'NOT_FOUND');
        const log = await prisma.groomingLog.upsert({
          where: { itemId_date: { itemId: existing.id, date: req.body.date } },
          update: { completed: req.body.completed },
          create: {
            userId: req.user.id,
            itemId: existing.id,
            date: req.body.date,
            completed: req.body.completed,
          },
        });
        res.json({ log });
      } catch (err) {
        next(err);
      }
    }
  );

  // Private progress photo gallery (strictly authenticated + validated)
  router.get('/photos', validate({ query: monthOptQuerySchema }), async (req, res, next) => {
    try {
      const month = req.validatedQuery?.month;
      const photos = await prisma.progressPhoto.findMany({
        where: {
          userId: req.user.id,
          ...(month ? { monthKey: month } : {}),
        },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: 100,
      });
      res.json({ photos: photos.map(sanitizePhotoResponse) });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/photos',
    photoUploadMiddleware.single('photo'),
    async (req, res, next) => {
      try {
        if (!req.file) {
          throw new AppError(400, 'Please attach an image file in the "photo" field.', 'MISSING_FILE');
        }
        const metaParsed = photoMetaSchema.safeParse(req.body || {});
        if (!metaParsed.success) {
          throw new AppError(
            400,
            'Invalid photo metadata',
            'VALIDATION_ERROR',
            metaParsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
          );
        }

        const savedFile = await savePrivatePhoto({
          userId: req.user.id,
          buffer: req.file.buffer,
          declaredMime: req.file.mimetype,
          ...(storageRoot ? { rootDir: storageRoot } : {}),
        });

        const photoDate = metaParsed.data.date || getTodayKolkata();
        const photoMonth = photoDate.slice(0, 7);

        let created;
        try {
          created = await prisma.progressPhoto.create({
            data: {
              userId: req.user.id,
              date: photoDate,
              monthKey: photoMonth,
              pose: metaParsed.data.pose,
              caption: metaParsed.data.caption ?? null,
              weightKg: metaParsed.data.weightKg ?? null,
              mimeType: savedFile.mimeType,
              sizeBytes: savedFile.sizeBytes,
              storageKey: savedFile.storageKey,
              originalName: String(req.file.originalname || 'photo').slice(0, 255),
            },
          });
        } catch (dbErr) {
          // Clean up orphaned file if DB write fails
          await deletePrivatePhoto(savedFile.storageKey, storageRoot);
          throw dbErr;
        }

        res.status(201).json({ photo: sanitizePhotoResponse(created) });
      } catch (err) {
        next(err);
      }
    }
  );

  // Authenticated private image stream
  router.get(
    '/photos/:id/file',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const photo = await prisma.progressPhoto.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!photo) throw new AppError(404, 'Photo not found', 'NOT_FOUND');

        const bytes = await readPrivatePhoto(photo.storageKey, storageRoot);
        res.setHeader('Content-Type', photo.mimeType);
        res.setHeader('Content-Length', String(bytes.length));
        res.setHeader('Cache-Control', 'private, max-age=300');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.send(bytes);
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/photos/:id',
    validate({ params: idParamSchema, body: updatePhotoSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.progressPhoto.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Photo not found', 'NOT_FOUND');

        const data = { ...req.body };
        if (data.date) data.monthKey = data.date.slice(0, 7);

        const updated = await prisma.progressPhoto.update({
          where: { id: existing.id },
          data,
        });
        res.json({ photo: sanitizePhotoResponse(updated) });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/photos/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.progressPhoto.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Photo not found', 'NOT_FOUND');

        await prisma.progressPhoto.delete({ where: { id: existing.id } });
        await deletePrivatePhoto(existing.storageKey, storageRoot);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Monthly progress comparison
  router.get(
    '/comparison',
    validate({ query: comparisonQuerySchema }),
    async (req, res, next) => {
      try {
        const { monthA, monthB } = req.validatedQuery;

        const summarizeMonth = async (month) => {
          const gte = `${month}-01`;
          const lte = `${month}-31`;
          const [sessions, measurements, nutrition, photos] = await Promise.all([
            prisma.workoutSession.findMany({
              where: { userId: req.user.id, date: { gte, lte } },
            }),
            prisma.bodyMeasurement.findMany({
              where: { userId: req.user.id, date: { gte, lte } },
            }),
            prisma.nutritionLog.findMany({
              where: { userId: req.user.id, date: { gte, lte } },
            }),
            prisma.progressPhoto.findMany({
              where: { userId: req.user.id, monthKey: month },
              orderBy: { date: 'desc' },
            }),
          ]);

          return {
            month,
            workoutCount: sessions.length,
            totalWorkoutMins: sessions.reduce((s, r) => s + r.durationMins, 0),
            avgWeightKg: avgField(measurements, 'weightKg'),
            avgWaistCm: avgField(measurements, 'waistCm'),
            avgChestCm: avgField(measurements, 'chestCm'),
            avgArmCm: avgField(measurements, 'armCm'),
            avgProteinGrams: avgField(nutrition, 'proteinGrams'),
            avgWaterLiters: avgField(nutrition, 'waterLiters'),
            photos: photos.map(sanitizePhotoResponse),
          };
        };

        const [a, b] = await Promise.all([summarizeMonth(monthA), summarizeMonth(monthB)]);
        res.json({
          monthA: a,
          monthB: b,
          deltas: {
            workoutCount: b.workoutCount - a.workoutCount,
            avgWeightKg:
              a.avgWeightKg !== null && b.avgWeightKg !== null
                ? Number((b.avgWeightKg - a.avgWeightKg).toFixed(1))
                : null,
            avgWaistCm:
              a.avgWaistCm !== null && b.avgWaistCm !== null
                ? Number((b.avgWaistCm - a.avgWaistCm).toFixed(1))
                : null,
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
