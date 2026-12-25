import { Router } from 'express';
import { AppError } from '../utils/appError.js';
import { validate } from '../middleware/validate.js';
import { computeDailySummary, getDayOfWeekUtc } from '../utils/habitLogic.js';
import {
  addDaysIso,
  getTodayKolkata,
  STREAK_TIMEZONE,
} from '../utils/gamificationLogic.js';
import { idParamSchema } from '../validation/schemas.js';
import {
  createCalendarEventSchema,
  dateRangeQuerySchema,
  updateCalendarEventSchema,
} from '../validation/phase7Schemas.js';
import { formatDateInTimezone } from '../utils/habitLogic.js';

function listDatesInRange(start, end, maxDays = 120) {
  const dates = [];
  let cursor = start;
  while (cursor && cursor <= end && dates.length < maxDays) {
    dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }
  return dates;
}

export function createCalendarRouter({ prisma, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // Unified Month/Week feed in Asia/Kolkata timezone (deduplicated per source)
  router.get('/feed', validate({ query: dateRangeQuerySchema }), async (req, res, next) => {
    try {
      const { start, end } = req.validatedQuery;
      const dates = listDatesInRange(start, end, 95);
      const todayIst = getTodayKolkata();

      const [
        workoutPlans,
        workoutSessions,
        exams,
        assignments,
        aimlChallenge,
        customEvents,
        reminders,
        habits,
        habitLogs,
        checkIns,
        hackathons,
        physicalChecks,
        mentalChecks,
        collegeChecks,
        studySessions,
      ] = await Promise.all([
        prisma.workoutPlan.findMany({ where: { userId: req.user.id } }),
        prisma.workoutSession.findMany({
          where: { userId: req.user.id, date: { gte: start, lte: end } },
        }),
        prisma.exam.findMany({
          where: { userId: req.user.id, examDate: { gte: start, lte: end } },
        }),
        prisma.assignment.findMany({
          where: { userId: req.user.id, dueDate: { gte: start, lte: end } },
        }),
        prisma.aiMlChallenge.findUnique({
          where: { userId: req.user.id },
          include: { days: true },
        }),
        prisma.calendarEvent.findMany({
          where: { userId: req.user.id, date: { gte: start, lte: end } },
        }),
        prisma.reminder.findMany({
          where: { userId: req.user.id, remindDate: { gte: start, lte: end } },
        }),
        prisma.habit.findMany({
          where: { userId: req.user.id },
          include: { schedule: true },
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, date: { gte: start, lte: end } },
        }),
        prisma.dailyCheckIn.findMany({
          where: { userId: req.user.id, date: { gte: start, lte: end } },
        }),
        prisma.hackathon.findMany({
          where: { userId: req.user.id },
        }),
        prisma.physicalDailyCheck?.findMany
          ? prisma.physicalDailyCheck.findMany({
              where: { userId: req.user.id, checkDate: { gte: start, lte: end } },
            })
          : [],
        prisma.dailyMentalCheck?.findMany
          ? prisma.dailyMentalCheck.findMany({
              where: { userId: req.user.id, checkDate: { gte: start, lte: end } },
            })
          : [],
        prisma.dailyCollegeCheck?.findMany
          ? prisma.dailyCollegeCheck.findMany({
              where: { userId: req.user.id, checkDate: { gte: start, lte: end } },
            })
          : [],
        prisma.studySession?.findMany
          ? prisma.studySession.findMany({
              where: { userId: req.user.id, date: { gte: start, lte: end } },
            })
          : [],
      ]);

      const events = [];
      const seenIds = new Set();
      const pushEvent = (ev) => {
        if (seenIds.has(ev.id)) return;
        seenIds.add(ev.id);
        events.push(ev);
      };

      // 1. Workout schedules (planned per weekday across range)
      for (const date of dates) {
        const dow = getDayOfWeekUtc(date);
        for (const plan of workoutPlans) {
          if (plan.dayOfWeek !== dow) continue;
          pushEvent({
            id: `plan:${plan.id}:${date}`,
            source: 'workout_plan',
            date,
            time: null,
            title: plan.isRestDay ? `Rest: ${plan.title}` : plan.title,
            category: 'Fitness',
            color: plan.isRestDay ? 'lavender' : 'sage',
            meta: plan.isRestDay ? 'Recovery day' : `${plan.targetDurationMins} min planned`,
            editable: false,
          });
        }
      }

      // 2. Completed workout sessions
      for (const ws of workoutSessions) {
        pushEvent({
          id: `workout:${ws.id}`,
          source: 'workout_session',
          date: ws.date,
          time: null,
          title: `Completed: ${ws.title}`,
          category: 'Fitness',
          color: 'sage',
          meta: `${ws.durationMins} min · ${ws.intensity}`,
          editable: false,
        });
      }

      // 3. College exams
      for (const ex of exams) {
        pushEvent({
          id: `exam:${ex.id}`,
          source: 'exam',
          date: ex.examDate,
          time: ex.examTime || null,
          title: `Exam: ${ex.title}`,
          category: 'Academic',
          color: 'lavender',
          meta: ex.room ? `Room ${ex.room}` : 'Scheduled exam',
          editable: false,
        });
      }

      // 4. Assignments
      for (const asg of assignments) {
        pushEvent({
          id: `assignment:${asg.id}`,
          source: 'assignment',
          date: asg.dueDate,
          time: null,
          title: `Due: ${asg.title}`,
          category: 'Academic',
          color: asg.status === 'SUBMITTED' ? 'sage' : 'amber',
          meta: `${asg.priority} priority · ${asg.status}`,
          editable: false,
        });
      }

      // 5. AI/ML learning sessions (completed or logged time, mapped in Asia/Kolkata)
      if (aimlChallenge?.days) {
        for (const day of aimlChallenge.days) {
          if (!day.completed && !(day.learningMins > 0)) continue;
          const dateIst = day.completedAt
            ? formatDateInTimezone(new Date(day.completedAt), STREAK_TIMEZONE)
            : addDaysIso(aimlChallenge.startDate, day.dayNumber - 1);
          if (!dateIst || dateIst < start || dateIst > end) continue;
          pushEvent({
            id: `aiml:${day.dayNumber}`,
            source: 'aiml',
            date: dateIst,
            time: null,
            title: `AI/ML Day ${day.dayNumber}: ${day.title}`,
            category: 'AI_ML',
            color: 'skysoft',
            meta: `${day.learningMins || 0} min · ${day.completed ? 'Completed' : 'In progress'}`,
            editable: false,
          });
        }
      }

      // 6. Custom events
      for (const ce of customEvents) {
        pushEvent({
          id: `event:${ce.id}`,
          rawId: ce.id,
          source: 'custom',
          date: ce.date,
          time: ce.time || null,
          title: ce.title,
          description: ce.description || null,
          category: ce.category,
          color: ce.color,
          meta: ce.description || 'Custom event',
          editable: true,
        });
      }

      // 7. Reminders
      for (const rem of reminders) {
        pushEvent({
          id: `reminder:${rem.id}`,
          rawId: rem.id,
          source: 'reminder',
          date: rem.remindDate,
          time: rem.remindTime,
          title: `Reminder: ${rem.title}`,
          category: rem.category,
          color: rem.status === 'COMPLETED' ? 'sage' : 'amber',
          meta: rem.status,
          editable: false,
        });
      }

      // 8. Hackathon registration deadlines & event dates
      for (const h of hackathons || []) {
        if (h.registrationDeadline && h.registrationDeadline >= start && h.registrationDeadline <= end) {
          pushEvent({
            id: `hackathon-reg:${h.id}`,
            rawId: h.id,
            source: 'hackathon',
            date: h.registrationDeadline,
            time: h.registrationTime || null,
            title: `Hackathon Reg: ${h.name}`,
            category: 'AI_ML',
            color: h.status === 'WON' ? 'sage' : h.status === 'ELIMINATED' ? 'lavender' : 'amber',
            meta: h.status === 'WON' && h.resultRank ? `Won · ${h.resultRank}` : h.status === 'ELIMINATED' && h.eliminatedRound ? `Out in ${h.eliminatedRound}` : `Deadline · ${h.status}`,
            editable: false,
          });
        }
        if (h.eventDate && h.eventDate >= start && h.eventDate <= end && h.eventDate !== h.registrationDeadline) {
          pushEvent({
            id: `hackathon-event:${h.id}`,
            rawId: h.id,
            source: 'hackathon',
            date: h.eventDate,
            time: null,
            title: `Hackathon: ${h.name}`,
            category: 'AI_ML',
            color: 'skysoft',
            meta: `${h.mode}${h.location ? ` · ${h.location}` : ''}`,
            editable: false,
          });
        }
      }

      // 9. Physical Glow-up daily checks
      const physicalCheckByDate = new Map(physicalChecks.map((r) => [r.checkDate, r]));
      const planByDow = new Map(workoutPlans.map((p) => [p.dayOfWeek, p]));
      for (const pc of physicalChecks) {
        const dow = getDayOfWeekUtc(pc.checkDate);
        const isRest = Boolean(planByDow.get(dow)?.isRestDay);
        const total = isRest ? 2 : 3;
        const done =
          (isRest ? 0 : pc.workoutDone ? 1 : 0) +
          (pc.proteinDone ? 1 : 0) +
          (pc.waterDone ? 1 : 0);
        const items = [
          !isRest && pc.workoutDone ? 'Workout' : null,
          pc.proteinDone ? 'Protein' : null,
          pc.waterDone ? 'Water' : null,
        ].filter(Boolean);
        pushEvent({
          id: `physical:${pc.checkDate}`,
          source: 'physical_check',
          date: pc.checkDate,
          time: null,
          title: `Physical: ${done}/${total} done`,
          category: 'Fitness',
          color: done === total ? 'sage' : 'amber',
          meta: items.length > 0 ? items.join(' · ') : 'No ticks saved yet',
          editable: false,
        });
      }

      // 10. Mental Growth daily checks
      const mentalCheckByDate = new Map(mentalChecks.map((r) => [r.checkDate, r]));
      for (const mc of mentalChecks) {
        const isSun = getDayOfWeekUtc(mc.checkDate) === 0;
        const total = isSun ? 7 : 6;
        const done =
          (mc.moodDone ? 1 : 0) +
          (mc.meditationDone ? 1 : 0) +
          (mc.readingDone ? 1 : 0) +
          (mc.speakingDone ? 1 : 0) +
          (mc.screenFreeDone ? 1 : 0) +
          (mc.screenLimitKept ? 1 : 0) +
          (isSun && mc.reflectionDone ? 1 : 0);
        pushEvent({
          id: `mental:${mc.checkDate}`,
          source: 'mental_check',
          date: mc.checkDate,
          time: null,
          title: `Mental: ${done}/${total} done`,
          category: 'Mental',
          color: done === total ? 'sage' : 'lavender',
          meta: done > 0 ? 'Self-reflection ticks saved' : 'No ticks saved yet',
          editable: false,
        });
      }

      // 11. College & Semester daily checks + study sessions
      const collegeCheckByDate = new Map(collegeChecks.map((r) => [r.checkDate, r]));
      for (const cc of collegeChecks) {
        const done =
          (cc.studiedDone ? 1 : 0) +
          (cc.lecturesDone ? 1 : 0) +
          (cc.revisionDone ? 1 : 0) +
          (cc.assignmentDone ? 1 : 0);
        const items = [
          cc.studiedDone ? 'Studied' : null,
          cc.lecturesDone ? 'Lectures' : null,
          cc.revisionDone ? 'Revised' : null,
          cc.assignmentDone ? 'Assignment' : null,
        ].filter(Boolean);
        pushEvent({
          id: `college:${cc.checkDate}`,
          source: 'college_check',
          date: cc.checkDate,
          time: null,
          title: `College: ${done}/4 done`,
          category: 'Academic',
          color: done === 4 ? 'sage' : 'skysoft',
          meta: items.length > 0 ? items.join(' · ') : 'No ticks saved yet',
          editable: false,
        });
      }
      for (const ss of studySessions) {
        pushEvent({
          id: `study:${ss.id}`,
          source: 'study_session',
          date: ss.date,
          time: null,
          title: `Study Session: ${ss.durationMins} min`,
          category: 'Academic',
          color: 'skysoft',
          meta: ss.notes || ss.mode || 'Study log',
          editable: false,
        });
      }

      // 12. Daily Check-in status markers (Rest Day / Closed Day)
      for (const ci of checkIns) {
        if (!ci.isRestDay && ci.status !== 'CLOSED') continue;
        pushEvent({
          id: `checkin:${ci.date}`,
          source: 'check_in',
          date: ci.date,
          time: null,
          title: ci.isRestDay && ci.status === 'CLOSED'
            ? 'Rest Day · Closed'
            : ci.isRestDay
            ? 'Rest / Recovery Day'
            : 'Day Closed',
          category: 'Personal',
          color: ci.isRestDay ? 'lavender' : 'sage',
          meta: ci.status === 'CLOSED' ? 'Locked in history' : 'Fitness excused',
          editable: false,
        });
      }

      // Daily habit + combined pillar completion summary per day
      const logsByDate = new Map();
      for (const l of habitLogs) {
        if (!logsByDate.has(l.date)) logsByDate.set(l.date, new Map());
        logsByDate.get(l.date).set(l.habitId, l);
      }
      const checkInByDate = new Map(checkIns.map((c) => [c.date, c]));

      const days = dates.map((isoDate) => {
        const ci = checkInByDate.get(isoDate) || null;
        const sum = computeDailySummary({
          habits,
          logsByHabitId: logsByDate.get(isoDate) || new Map(),
          checkIn: ci,
          isoDate,
        });

        // Fallback to combined pillar tick % when no legacy habits are counted on that date
        let completionPct = sum.completionPct;
        const pc = physicalCheckByDate.get(isoDate);
        const mc = mentalCheckByDate.get(isoDate);
        const cc = collegeCheckByDate.get(isoDate);
        if (pc || mc || cc) {
          const dow = getDayOfWeekUtc(isoDate);
          const isRest = Boolean(planByDow.get(dow)?.isRestDay);
          const isSun = dow === 0;
          let pDone = 0;
          let pTot = 0;
          if (pc) {
            pTot += isRest ? 2 : 3;
            pDone += (isRest ? 0 : pc.workoutDone ? 1 : 0) + (pc.proteinDone ? 1 : 0) + (pc.waterDone ? 1 : 0);
          }
          if (mc) {
            pTot += isSun ? 7 : 6;
            pDone +=
              (mc.moodDone ? 1 : 0) +
              (mc.meditationDone ? 1 : 0) +
              (mc.readingDone ? 1 : 0) +
              (mc.speakingDone ? 1 : 0) +
              (mc.screenFreeDone ? 1 : 0) +
              (mc.screenLimitKept ? 1 : 0) +
              (isSun && mc.reflectionDone ? 1 : 0);
          }
          if (cc) {
            pTot += 4;
            pDone +=
              (cc.studiedDone ? 1 : 0) +
              (cc.lecturesDone ? 1 : 0) +
              (cc.revisionDone ? 1 : 0) +
              (cc.assignmentDone ? 1 : 0);
          }
          if (pTot > 0 && completionPct === null) {
            completionPct = Math.round((pDone / pTot) * 100);
          }
        }

        return {
          date: isoDate,
          completionPct,
          completedCount: sum.completedCount,
          countedTotal: sum.countedTotal,
          isRestDay: sum.isRestDay,
          isClosed: sum.isClosed,
          eventCount: events.filter((e) => e.date === isoDate).length,
        };
      });

      events.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.time || '99:99').localeCompare(b.time || '99:99');
      });

      res.json({
        timezone: STREAK_TIMEZONE,
        today: todayIst,
        start,
        end,
        days,
        events,
      });
    } catch (err) {
      next(err);
    }
  });

  // Custom event CRUD
  router.post(
    '/events',
    validate({ body: createCalendarEventSchema }),
    async (req, res, next) => {
      try {
        const event = await prisma.calendarEvent.create({
          data: { userId: req.user.id, ...req.body },
        });
        res.status(201).json({ event });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/events/:id',
    validate({ params: idParamSchema, body: updateCalendarEventSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.calendarEvent.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Event not found', 'NOT_FOUND');
        const event = await prisma.calendarEvent.update({
          where: { id: existing.id },
          data: req.body,
        });
        res.json({ event });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/events/:id',
    validate({ params: idParamSchema }),
    async (req, res, next) => {
      try {
        const existing = await prisma.calendarEvent.findFirst({
          where: { id: req.params.id, userId: req.user.id },
        });
        if (!existing) throw new AppError(404, 'Event not found', 'NOT_FOUND');
        await prisma.calendarEvent.delete({ where: { id: existing.id } });
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
