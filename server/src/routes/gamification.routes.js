import { Router } from 'express';
import { evaluateAndUnlock, getGamificationOverview } from '../services/gamification.service.js';

export function createGamificationRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/overview', async (req, res, next) => {
    try {
      const overview = await getGamificationOverview(prisma, { userId: req.user.id });
      res.json(overview);
    } catch (err) {
      next(err);
    }
  });

  router.get('/xp', async (req, res, next) => {
    try {
      const rawLimit = Number(req.query.limit);
      const take = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(200, Math.floor(rawLimit)) : 50;
      const transactions = await prisma.xpTransaction.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take,
      });
      res.json({ transactions });
    } catch (err) {
      next(err);
    }
  });

  router.post('/evaluate', async (req, res, next) => {
    try {
      const result = await evaluateAndUnlock(prisma, { userId: req.user.id });
      res.json({
        xpAwarded: result.awardedTransactions.reduce((sum, t) => sum + t.amount, 0),
        transactions: result.awardedTransactions,
        newlyUnlockedAchievements: result.newlyUnlocked,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/notifications/mark-seen', async (req, res, next) => {
    try {
      await prisma.userAchievement.updateMany({
        where: { userId: req.user.id, seenAt: null },
        data: { seenAt: new Date() },
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
