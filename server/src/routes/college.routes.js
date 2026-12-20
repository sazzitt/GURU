import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validation/schemas.js';
import {
  createAssignmentSchema,
  createAttendanceSchema,
  createChapterSchema,
  createExamSchema,
  createSemesterSchema,
  createStudySessionSchema,
  createSubjectSchema,
  createTopicSchema,
  updateAssignmentSchema,
  updateSemesterSchema,
  updateSubjectSchema,
  updateTopicSchema,
} from '../validation/learningSchemas.js';
import { awardStudySessionXp, evaluateAndUnlock } from '../services/gamification.service.js';

function computeSubjectStats(subject, attendanceRecords, studySessions) {
  let totalTopics = 0;
  let completedTopics = 0;
  let revisionPending = 0;

  for (const ch of subject.chapters || []) {
    for (const t of ch.topics || []) {
      totalTopics += 1;
      if (t.completed) completedTopics += 1;
      if (t.needsRevision && !t.revised) revisionPending += 1;
    }
  }

  const countedAttendance = attendanceRecords.filter((a) => a.status !== 'CANCELLED');
  const presentCount = countedAttendance.filter((a) => a.status === 'PRESENT').length;
  const attendancePct =
    countedAttendance.length > 0
      ? Math.round((presentCount / countedAttendance.length) * 100)
      : null;

  const studyMinutes = studySessions.reduce((sum, s) => sum + s.durationMins, 0);

  return {
    totalTopics,
    completedTopics,
    progressPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
    revisionPending,
    presentCount,
    totalClasses: countedAttendance.length,
    attendancePct,
    studyMinutes,
  };
}

export function createCollegeRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // Full dashboard snapshot for College & Semester page
  router.get('/overview', async (req, res, next) => {
    try {
      const [semesters, subjects, attendance, studySessions, assignments, exams] =
        await Promise.all([
          prisma.semester.findMany({
            where: { userId: req.user.id },
            orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
          }),
          prisma.subject.findMany({
            where: { userId: req.user.id },
            include: {
              chapters: {
                orderBy: { sortOrder: 'asc' },
                include: { topics: { orderBy: { sortOrder: 'asc' } } },
              },
            },
            orderBy: { createdAt: 'asc' },
          }),
          prisma.attendanceRecord.findMany({
            where: { userId: req.user.id },
            orderBy: { date: 'desc' },
          }),
          prisma.studySession.findMany({
            where: { userId: req.user.id },
            orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
            take: 100,
          }),
          prisma.assignment.findMany({
            where: { userId: req.user.id },
            orderBy: { dueDate: 'asc' },
          }),
          prisma.exam.findMany({
            where: { userId: req.user.id },
            orderBy: { examDate: 'asc' },
          }),
        ]);

      const enrichedSubjects = subjects.map((subject) => ({
        ...subject,
        stats: computeSubjectStats(
          subject,
          attendance.filter((a) => a.subjectId === subject.id),
          studySessions.filter((s) => s.subjectId === subject.id)
        ),
      }));

      const totalTopics = enrichedSubjects.reduce((s, x) => s + x.stats.totalTopics, 0);
      const completedTopics = enrichedSubjects.reduce((s, x) => s + x.stats.completedTopics, 0);
      const totalStudyMins = studySessions.reduce((s, x) => s + x.durationMins, 0);

      res.json({
        semesters,
        subjects: enrichedSubjects,
        attendance,
        studySessions,
        assignments,
        exams,
        summary: {
          totalTopics,
          completedTopics,
          overallProgressPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
          totalStudyMins,
          upcomingExamsCount: exams.length,
          pendingAssignmentsCount: assignments.filter((a) => a.status !== 'SUBMITTED').length,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Semesters
  router.post('/semesters', validate({ body: createSemesterSchema }), async (req, res, next) => {
    try {
      const semester = await prisma.semester.create({
        data: { userId: req.user.id, ...req.body },
      });
      res.status(201).json({ semester });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/semesters/:id',
    validate({ params: idParamSchema, body: updateSemesterSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.semester.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Semester not found', 'NOT_FOUND');
        const semester = await prisma.semester.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ semester });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/semesters/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.semester.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Semester not found', 'NOT_FOUND');
      await prisma.semester.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Subjects
  router.post('/subjects', validate({ body: createSubjectSchema }), async (req, res, next) => {
    try {
      const sem = await prisma.semester.findFirst({
        where: { id: req.body.semesterId, userId: req.user.id },
      });
      if (!sem) throw new AppError(404, 'Semester not found', 'NOT_FOUND');
      const subject = await prisma.subject.create({
        data: { userId: req.user.id, ...req.body },
      });
      res.status(201).json({ subject });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/subjects/:id',
    validate({ params: idParamSchema, body: updateSubjectSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.subject.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
        const subject = await prisma.subject.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ subject });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/subjects/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.subject.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
      await prisma.subject.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Chapters & Topics
  router.post(
    '/subjects/:id/chapters',
    validate({ params: idParamSchema, body: createChapterSchema }),
    async (req, res, next) => {
      try {
        const subject = await prisma.subject.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!subject) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
        const chapter = await prisma.chapter.create({
          data: { subjectId: subject.id, ...req.body },
        });
        res.status(201).json({ chapter });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/chapters/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const chapter = await prisma.chapter.findFirst({
        where: { id: req.params.id },
        include: { subject: true },
      });
      if (!chapter || chapter.subject.userId !== req.user.id) {
        throw new AppError(404, 'Chapter not found', 'NOT_FOUND');
      }
      await prisma.chapter.delete({ where: { id: chapter.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/chapters/:id/topics',
    validate({ params: idParamSchema, body: createTopicSchema }),
    async (req, res, next) => {
      try {
        const chapter = await prisma.chapter.findFirst({
          where: { id: req.params.id },
          include: { subject: true },
        });
        if (!chapter || chapter.subject.userId !== req.user.id) {
          throw new AppError(404, 'Chapter not found', 'NOT_FOUND');
        }
        const topic = await prisma.topic.create({
          data: { chapterId: chapter.id, ...req.body },
        });
        res.status(201).json({ topic });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/topics/:id',
    validate({ params: idParamSchema, body: updateTopicSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.topic.findFirst({
          where: { id: req.params.id },
          include: { chapter: { include: { subject: true } } },
        });
        if (!existing || existing.chapter.subject.userId !== req.user.id) {
          throw new AppError(404, 'Topic not found', 'NOT_FOUND');
        }
        const data = { ...req.body };
        if (data.completed !== undefined) {
          data.completedAt = data.completed ? new Date() : null;
        }
        const topic = await prisma.topic.update({ where: { id: existing.id }, data });
        res.json({ topic });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/topics/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.topic.findFirst({
        where: { id: req.params.id },
        include: { chapter: { include: { subject: true } } },
      });
      if (!existing || existing.chapter.subject.userId !== req.user.id) {
        throw new AppError(404, 'Topic not found', 'NOT_FOUND');
      }
      await prisma.topic.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Lecture attendance
  router.post(
    '/attendance',
    validate({ body: createAttendanceSchema }),
    async (req, res, next) => {
      try {
        const subject = await prisma.subject.findFirst({
          where: { id: req.body.subjectId, userId: req.user.id },
        });
        if (!subject) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
        const record = await prisma.attendanceRecord.create({
          data: { userId: req.user.id, ...req.body },
        });
        res.status(201).json({ record });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/attendance/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.attendanceRecord.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Attendance record not found', 'NOT_FOUND');
      await prisma.attendanceRecord.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Study sessions (connected to XP engine: +15 XP per completed study session!)
  router.post(
    '/study-sessions',
    validate({ body: createStudySessionSchema }),
    async (req, res, next) => {
      try {
        const subject = await prisma.subject.findFirst({
          where: { id: req.body.subjectId, userId: req.user.id },
        });
        if (!subject) throw new AppError(404, 'Subject not found', 'NOT_FOUND');

        const session = await prisma.studySession.create({
          data: { userId: req.user.id, ...req.body },
        });

        const xpTx = await awardStudySessionXp(prisma, {
          userId: req.user.id,
          sessionId: session.id,
          subjectTitle: subject.title,
          date: session.date,
          durationMins: session.durationMins,
        });
        const evaluated = await evaluateAndUnlock(prisma, { userId: req.user.id });
        const transactions = [...(xpTx ? [xpTx] : []), ...evaluated.awardedTransactions];

        res.status(201).json({
          session,
          gamification: {
            xpAwarded: transactions.reduce((s, t) => s + t.amount, 0),
            transactions,
            newlyUnlockedAchievements: evaluated.newlyUnlocked,
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/study-sessions/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.studySession.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Study session not found', 'NOT_FOUND');
        await prisma.studySession.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  // Assignments
  router.post(
    '/assignments',
    validate({ body: createAssignmentSchema }),
    async (req, res, next) => {
      try {
        const subject = await prisma.subject.findFirst({
          where: { id: req.body.subjectId, userId: req.user.id },
        });
        if (!subject) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
        const assignment = await prisma.assignment.create({
          data: { userId: req.user.id, ...req.body },
        });
        res.status(201).json({ assignment });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/assignments/:id',
    validate({ params: idParamSchema, body: updateAssignmentSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.assignment.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Assignment not found', 'NOT_FOUND');
        const assignment = await prisma.assignment.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ assignment });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/assignments/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.assignment.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Assignment not found', 'NOT_FOUND');
      await prisma.assignment.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Exams
  router.post('/exams', validate({ body: createExamSchema }), async (req, res, next) => {
    try {
      const subject = await prisma.subject.findFirst({
        where: { id: req.body.subjectId, userId: req.user.id },
      });
      if (!subject) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
      const exam = await prisma.exam.create({
        data: { userId: req.user.id, ...req.body },
      });
      res.status(201).json({ exam });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/exams/:id', validate({ params: idParamSchema }), async (req, res, next) => {
    try {
      const existing = await prisma.exam.findFirst({
        where: { id: req.params.id, userId: req.user.id },
      });
      if (!existing) throw new AppError(404, 'Exam not found', 'NOT_FOUND');
      await prisma.exam.delete({ where: { id: existing.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
