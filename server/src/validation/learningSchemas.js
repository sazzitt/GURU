import { z } from 'zod';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => parseIsoDateUtc(v) !== null, 'Invalid calendar date');

// College & Semester
export const createSemesterSchema = z.object({
  name: z.string().trim().min(2).max(120),
  startDate: isoDate.nullable().optional(),
  endDate: isoDate.nullable().optional(),
  targetGpa: z.number().min(0).max(10).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updateSemesterSchema = createSemesterSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field' }
);

export const createSubjectSchema = z.object({
  semesterId: z.string().trim().min(1),
  code: z.string().trim().min(1).max(32),
  title: z.string().trim().min(2).max(140),
  credits: z.number().min(0.5).max(12).default(4),
  instructor: z.string().trim().max(120).nullable().optional(),
  accent: z.enum(['sage', 'lavender', 'skysoft']).default('sage'),
});

export const updateSubjectSchema = createSubjectSchema
  .omit({ semesterId: true })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field' });

export const createChapterSchema = z.object({
  title: z.string().trim().min(2).max(160),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const createTopicSchema = z.object({
  title: z.string().trim().min(2).max(160),
  needsRevision: z.boolean().default(false),
  notes: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const updateTopicSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    completed: z.boolean().optional(),
    needsRevision: z.boolean().optional(),
    revised: z.boolean().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field' });

export const createAttendanceSchema = z.object({
  subjectId: z.string().trim().min(1),
  date: isoDate,
  status: z.enum(['PRESENT', 'ABSENT', 'CANCELLED']),
  notes: z.string().trim().max(255).nullable().optional(),
});

export const createStudySessionSchema = z.object({
  subjectId: z.string().trim().min(1),
  date: isoDate,
  durationMins: z.number().int().min(1).max(600),
  mode: z.enum(['MANUAL', 'TIMER']).default('MANUAL'),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const createAssignmentSchema = z.object({
  subjectId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(160),
  dueDate: isoDate,
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'SUBMITTED']).default('PENDING'),
  notes: z.string().trim().max(400).nullable().optional(),
});

export const updateAssignmentSchema = createAssignmentSchema
  .omit({ subjectId: true })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field' });

export const createExamSchema = z.object({
  subjectId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(160),
  examDate: isoDate,
  examTime: z.string().trim().max(32).nullable().optional(),
  room: z.string().trim().max(60).nullable().optional(),
  syllabusNotes: z.string().trim().max(500).nullable().optional(),
});

// AI/ML 90-Day Challenge
export const dayNumberParamSchema = z.object({
  dayNumber: z.coerce.number().int().min(1).max(90),
});

export const updateAiMlDaySchema = z
  .object({
    tasks: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          label: z.string().trim().min(1).max(200),
          completed: z.boolean(),
        })
      )
      .max(20)
      .optional(),
    resourceLinks: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(120),
          url: z.string().trim().url('Resource link must be a valid URL'),
        })
      )
      .max(15)
      .optional(),
    notes: z.string().max(5000).optional(),
    learningMins: z.number().int().min(0).max(600).optional(),
    completed: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field' });

export const pauseChallengeSchema = z.object({
  reason: z.string().trim().max(255).optional(),
});
