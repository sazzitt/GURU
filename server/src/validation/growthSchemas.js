import { z } from 'zod';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => parseIsoDateUtc(v) !== null, 'Date must be a valid calendar date');

const monthKey = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM');

const weekKey = z
  .string()
  .regex(/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/, 'Week must be YYYY-Www');

// ===========================================================
// Physical Glow-up Schemas
// ===========================================================

export const workoutPlanDaySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
});

export const upsertWorkoutPlanSchema = z.object({
  title: z.string().trim().min(1).max(120),
  focus: z.string().trim().max(200).default(''),
  targetDurationMins: z.number().int().min(0).max(240).default(45),
  isRestDay: z.boolean().default(false),
  exercises: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        sets: z.number().int().min(1).max(30).default(3),
        reps: z.string().trim().min(1).max(40).default('8-12'),
      })
    )
    .max(30)
    .default([]),
});

export const exerciseInputSchema = z.object({
  name: z.string().trim().min(1, 'Exercise name is required').max(120),
  sets: z.number().int().min(1).max(30).default(3),
  reps: z.string().trim().min(1, 'Reps required').max(40),
  weightKg: z.number().min(0).max(1000).nullable().optional(),
  notes: z.string().trim().max(255).nullable().optional(),
});

export const createWorkoutSessionSchema = z.object({
  date: isoDate,
  title: z.string().trim().min(2).max(120),
  durationMins: z.number().int().min(1).max(360).default(45),
  intensity: z.enum(['Light', 'Moderate', 'High']).default('Moderate'),
  notes: z.string().trim().max(2000).nullable().optional(),
  exercises: z.array(exerciseInputSchema).max(40).default([]),
});

export const updateWorkoutSessionSchema = createWorkoutSessionSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const upsertMeasurementSchema = z.object({
  date: isoDate,
  weightKg: z.number().min(20).max(400).nullable().optional(),
  chestCm: z.number().min(30).max(250).nullable().optional(),
  waistCm: z.number().min(30).max(250).nullable().optional(),
  hipsCm: z.number().min(30).max(250).nullable().optional(),
  armCm: z.number().min(10).max(100).nullable().optional(),
  thighCm: z.number().min(20).max(150).nullable().optional(),
  notes: z.string().trim().max(400).nullable().optional(),
});

export const upsertNutritionSchema = z.object({
  proteinGrams: z.number().int().min(0).max(600).default(0),
  proteinGoal: z.number().int().min(10).max(500).default(120),
  waterLiters: z.number().min(0).max(15).default(0),
  waterGoal: z.number().min(0.5).max(10).default(3.0),
  calories: z.number().int().min(0).max(12000).nullable().optional(),
  wholeFoods: z.boolean().default(false),
  veggiesFruits: z.boolean().default(false),
  lowSugar: z.boolean().default(false),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const createGroomingItemSchema = z.object({
  period: z.enum(['AM', 'PM', 'WEEKLY']).default('AM'),
  label: z.string().trim().min(2).max(140),
  category: z.string().trim().min(1).max(40).default('Skincare'),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const updateGroomingItemSchema = createGroomingItemSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const toggleGroomingLogSchema = z.object({
  date: isoDate,
  completed: z.boolean(),
});

export const photoMetaSchema = z.object({
  date: isoDate.optional(),
  pose: z.enum(['Front', 'Side', 'Back', 'Check-in']).default('Front'),
  caption: z.string().trim().max(255).nullable().optional(),
  weightKg: z.coerce.number().min(20).max(400).nullable().optional(),
});

export const updatePhotoSchema = z
  .object({
    date: isoDate.optional(),
    pose: z.enum(['Front', 'Side', 'Back', 'Check-in']).optional(),
    caption: z.string().trim().max(255).nullable().optional(),
    weightKg: z.number().min(20).max(400).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one photo field to update',
  });

export const comparisonQuerySchema = z.object({
  monthA: monthKey,
  monthB: monthKey,
});

// ===========================================================
// Mental Growth Schemas
// ===========================================================

export const upsertMoodSchema = z.object({
  mood: z.string().trim().min(1).max(40),
  score: z.number().int().min(1).max(10),
  triggers: z.string().trim().max(255).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const createMeditationSchema = z.object({
  date: isoDate,
  durationMins: z.number().int().min(1).max(240),
  style: z.string().trim().min(1).max(60).default('Breathwork'),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const updateMeditationSchema = createMeditationSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const createBookSchema = z.object({
  title: z.string().trim().min(1).max(160),
  author: z.string().trim().min(1).max(120),
  totalPages: z.number().int().min(1).max(5000),
  currentPage: z.number().int().min(0).max(5000).default(0),
  status: z.enum(['READING', 'COMPLETED', 'PAUSED']).default('READING'),
  category: z.string().trim().min(1).max(50).default('Non-fiction'),
  notes: z.string().trim().max(600).nullable().optional(),
});

export const updateBookSchema = createBookSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const createSpeakingSchema = z.object({
  date: isoDate,
  durationMins: z.number().int().min(1).max(240),
  topic: z.string().trim().min(2).max(160),
  confidence: z.number().int().min(1).max(5).default(3),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const updateSpeakingSchema = createSpeakingSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const createJournalSchema = z.object({
  date: isoDate,
  title: z.string().trim().min(1).max(160),
  content: z.string().trim().min(1, 'Journal content cannot be empty').max(10000),
  mood: z.string().trim().max(40).nullable().optional(),
  tags: z.string().trim().max(200).nullable().optional(),
});

export const updateJournalSchema = createJournalSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const upsertScreenTimeSchema = z.object({
  totalMinutes: z.number().int().min(0).max(1440),
  goalMinutes: z.number().int().min(15).max(1440).default(180),
  screenFreeMorning: z.boolean().default(false),
  screenFreeNight: z.boolean().default(false),
  notes: z.string().trim().max(400).nullable().optional(),
});

export const upsertReflectionSchema = z.object({
  wins: z.string().trim().max(4000).default(''),
  challenges: z.string().trim().max(4000).default(''),
  lessons: z.string().trim().max(4000).default(''),
  nextWeekFocus: z.string().trim().max(4000).default(''),
  rating: z.number().int().min(1).max(5).default(4),
});

export const weekParamSchema = z.object({
  weekKey,
});

export const monthOptQuerySchema = z.object({
  month: monthKey.optional(),
});

export const dateOptQuerySchema = z.object({
  date: isoDate.optional(),
});
