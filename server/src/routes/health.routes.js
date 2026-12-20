import { Router } from 'express';

export function createHealthRouter({ prisma }) {
  const router = Router();

  router.get('/', async (req, res) => {
    let database = 'unknown';
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    res.json({
      status: 'ok',
      service: 'level-up-2027-api',
      database,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
