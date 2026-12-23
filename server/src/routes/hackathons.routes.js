import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { getTodayKolkata, STREAK_TIMEZONE } from '../utils/gamificationLogic.js';
import { idParamSchema } from '../validation/schemas.js';
import {
  createHackathonSchema,
  hackathonQuerySchema,
  updateHackathonSchema,
} from '../validation/hackathonSchemas.js';

export function createHackathonsRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // List all user hackathons + summary stats
  router.get('/', validate({ query: hackathonQuerySchema }), async (req, res, next) => {
    try {
      const statusFilter = req.validatedQuery?.status;
      const [allHackathons, filtered] = await Promise.all([
        prisma.hackathon.findMany({
          where: { userId: req.user.id },
          orderBy: [{ registrationDeadline: 'asc' }, { createdAt: 'desc' }],
        }),
        statusFilter
          ? prisma.hackathon.findMany({
              where: { userId: req.user.id, status: statusFilter },
              orderBy: [{ registrationDeadline: 'asc' }, { createdAt: 'desc' }],
            })
          : null,
      ]);

      const todayIst = getTodayKolkata();
      const summary = {
        total: allHackathons.length,
        upcoming: allHackathons.filter((h) => h.status === 'UPCOMING').length,
        registered: allHackathons.filter(
          (h) => h.status === 'REGISTERED' || h.status === 'IN_PROGRESS'
        ).length,
        won: allHackathons.filter((h) => h.status === 'WON').length,
        finalist: allHackathons.filter((h) => h.status === 'FINALIST').length,
        eliminated: allHackathons.filter((h) => h.status === 'ELIMINATED').length,
        openDeadlines: allHackathons.filter(
          (h) =>
            (h.status === 'UPCOMING' || h.status === 'REGISTERED') &&
            h.registrationDeadline >= todayIst
        ).length,
      };

      res.json({
        timezone: STREAK_TIMEZONE,
        today: todayIst,
        summary,
        hackathons: filtered ?? allHackathons,
      });
    } catch (err) {
      next(err);
    }
  });

  // Create hackathon
  router.post(
    '/',
    validate({ body: createHackathonSchema }),
    async (req, res, next) => {
      try {
        const hackathon = await prisma.hackathon.create({
          data: {
            userId: req.user.id,
            ...req.body,
          },
        });
        res.status(201).json({ hackathon });
      } catch (err) {
        next(err);
      }
    }
  );

  // Update hackathon (including final status, rank, eliminated round, rounds list)
  router.patch(
    '/:id',
    validate({ params: idParamSchema, body: updateHackathonSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.hackathon.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) {
          throw new AppError(404, 'Hackathon not found', 'NOT_FOUND');
        }
        const hackathon = await prisma.hackathon.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ hackathon });
      } catch (err) {
        next(err);
      }
    }
  );

  // Delete hackathon
  router.delete(
    '/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.hackathon.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) {
          throw new AppError(404, 'Hackathon not found', 'NOT_FOUND');
        }
        await prisma.hackathon.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
