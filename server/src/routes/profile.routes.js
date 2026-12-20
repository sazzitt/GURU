import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema } from '../validation/schemas.js';

export function createProfileRouter({ prisma, requireAuth }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', (req, res) => {
    res.json({ profile: req.user });
  });

  router.patch('/', validate({ body: updateProfileSchema }), async (req, res, next) => {
    try {
      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data: req.body,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          timezone: true,
          vision: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      res.json({ profile: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
