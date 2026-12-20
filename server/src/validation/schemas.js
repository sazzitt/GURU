import { z } from 'zod';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => parseIsoDateUtc(v) !== null, 'Date must be a valid calendar date');

const yearMonthString = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM');

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please provide a valid email address')
    .max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password is too long')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120),
  role: z.string().trim().max(120).optional(),
  timezone: z.string().trim().max(64).optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please provide a valid email address')
    .max(255),
  password: z.string().min(1, 'Password is required').max(128),
});

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    role: z.string().trim().min(1).max(120).optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
    vision: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one profile field to update',
  });

export const updateSettingsSchema = z
  .object({
    dailyWorkoutMins: z.number().int().min(10).max(240).optional(),
    dailyStudyHours: z.number().min(0.5).max(16).optional(),
    dailyAimlMins: z.number().int().min(15).max(360).optional(),
    dailyWaterLiters: z.number().min(0.5).max(10).optional(),
    remindersEnabled: z.boolean().optional(),
    weeklyDigest: z.boolean().optional(),
    focusMode: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one setting to update',
  });

export const habitCategoryEnum = z.enum([
  'Fitness',
  'Mental',
  'Academic',
  'AI_ML',
  'Personal',
]);

export const scheduleTypeEnum = z.enum(['DAILY', 'WEEKLY', 'CUSTOM']);

export const scheduleSchema = z
  .object({
    type: scheduleTypeEnum.default('DAILY'),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    intervalDays: z.number().int().min(1).max(90).nullable().optional(),
    startDate: isoDateString.optional(),
    endDate: isoDateString.nullable().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.type === 'WEEKLY' && (!val.daysOfWeek || val.daysOfWeek.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['daysOfWeek'],
        message: 'Select at least one day of the week for a weekly schedule',
      });
    }
    if (
      val.type === 'CUSTOM' &&
      !val.intervalDays &&
      (!val.daysOfWeek || val.daysOfWeek.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['intervalDays'],
        message: 'Provide either an interval (every N days) or specific weekdays',
      });
    }
    if (val.startDate && val.endDate && val.endDate < val.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date cannot be earlier than start date',
      });
    }
  });

export const createHabitSchema = z.object({
  label: z.string().trim().min(2, 'Habit label must be at least 2 characters').max(160),
  description: z.string().trim().max(400).nullable().optional(),
  category: habitCategoryEnum.default('Personal'),
  timeLabel: z.string().trim().min(1).max(40).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isRestExempt: z.boolean().optional(),
  schedule: scheduleSchema.optional(),
});

export const updateHabitSchema = z
  .object({
    label: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(400).nullable().optional(),
    category: habitCategoryEnum.optional(),
    timeLabel: z.string().trim().min(1).max(40).optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    isRestExempt: z.boolean().optional(),
    schedule: scheduleSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one habit field to update',
  });

export const habitQuerySchema = z.object({
  date: isoDateString.optional(),
  includeArchived: z.enum(['true', 'false']).optional(),
  category: habitCategoryEnum.optional(),
});

export const habitLogBodySchema = z.object({
  date: isoDateString,
  completed: z.boolean(),
  note: z.string().trim().max(300).nullable().optional(),
});

export const idParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

export const dateParamSchema = z.object({
  date: isoDateString,
});

export const monthQuerySchema = z.object({
  month: yearMonthString,
});

export const upsertCheckInSchema = z.object({
  mood: z.string().trim().min(1).max(40).default('Calm'),
  energy: z.number().int().min(1).max(5).default(3),
  sleepHours: z.number().min(0).max(24).default(7),
  waterLiters: z.number().min(0).max(15).default(2),
  steps: z.number().int().min(0).max(200000).default(0),
  intention: z.string().trim().max(300).default(''),
  priorities: z.array(z.string().trim().max(200)).max(5).default([]),
  gratitude: z.string().trim().max(2000).default(''),
  reflection: z.string().trim().max(4000).default(''),
  notes: z.string().trim().max(4000).default(''),
  isRestDay: z.boolean().default(false),
});
