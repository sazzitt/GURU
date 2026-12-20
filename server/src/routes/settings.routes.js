import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { updateSettingsSchema } from '../validation/schemas.js';

export function createSettingsRouter({ prisma, requireAuth }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const settings = await prisma.userSettings.upsert({
        where: { userId: req.user.id },
        update: {},
        create: { userId: req.user.id },
      });
      res.json({ settings });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/', validate({ body: updateSettingsSchema }), async (req, res, next) => {
    try {
      const settings = await prisma.userSettings.upsert({
        where: { userId: req.user.id },
        update: req.body,
        create: {
          userId: req.user.id,
          ...req.body,
        },
      });
      res.json({ settings });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
