import { z } from 'zod';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => parseIsoDateUtc(v) !== null, 'Invalid calendar date');

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm (24-hour)');

export const dateRangeQuerySchema = z
  .object({
    start: isoDateSchema,
    end: isoDateSchema,
  })
  .refine((v) => v.end >= v.start, {
    message: 'End date must be on or after start date',
  });

export const createCalendarEventSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(160),
  description: z.string().trim().max(500).nullable().optional(),
  date: isoDateSchema,
  time: timeSchema.nullable().optional(),
  category: z.enum(['Personal', 'Fitness', 'Mental', 'Academic', 'AI_ML']).default('Personal'),
  color: z.enum(['sage', 'lavender', 'skysoft', 'amber']).default('sage'),
});

export const updateCalendarEventSchema = createCalendarEventSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const createReminderSchema = z.object({
  title: z.string().trim().min(1, 'Reminder title is required').max(160),
  description: z.string().trim().max(400).nullable().optional(),
  remindDate: isoDateSchema,
  remindTime: timeSchema.default('09:00'),
  category: z.enum(['Personal', 'Fitness', 'Mental', 'Academic', 'AI_ML']).default('Personal'),
});

export const updateReminderSchema = createReminderSchema
  .extend({
    status: z.enum(['PENDING', 'COMPLETED']).optional(),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one field to update',
  });

export const reminderQuerySchema = z.object({
  status: z.enum(['PENDING', 'COMPLETED']).optional(),
});
