import { z } from 'zod';
import { parseIsoDateUtc } from '../utils/habitLogic.js';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => parseIsoDateUtc(v) !== null, 'Invalid calendar date');

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm (24-hour)');

const optionalUrl = z
  .union([z.string().trim().url('Please enter a valid URL (https://...)').max(500), z.literal(''), z.null()])
  .transform((v) => (v === '' ? null : v ?? null))
  .optional();

export const hackathonStatusEnum = z.enum([
  'UPCOMING',
  'REGISTERED',
  'IN_PROGRESS',
  'WON',
  'FINALIST',
  'ELIMINATED',
  'WITHDRAWN',
]);

export const hackathonModeEnum = z.enum(['ONLINE', 'OFFLINE', 'HYBRID']);

export const roundItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1, 'Round name is required').max(120),
  date: isoDate.nullable().optional(),
  status: z.enum(['PENDING', 'CLEARED', 'OUT']).default('PENDING'),
  note: z.string().trim().max(255).nullable().optional(),
});

export const createHackathonSchema = z.object({
  name: z.string().trim().min(2, 'Hackathon name must be at least 2 characters').max(180),
  organizer: z.string().trim().max(140).nullable().optional(),
  mode: hackathonModeEnum.default('ONLINE'),
  location: z.string().trim().max(140).nullable().optional(),
  teamName: z.string().trim().max(120).nullable().optional(),
  registrationDeadline: isoDate,
  registrationTime: timeSchema.nullable().optional(),
  eventDate: isoDate.nullable().optional(),
  registrationUrl: optionalUrl,
  status: hackathonStatusEnum.default('UPCOMING'),
  resultRank: z.string().trim().max(80).nullable().optional(),
  eliminatedRound: z.string().trim().max(100).nullable().optional(),
  prize: z.string().trim().max(120).nullable().optional(),
  resultNote: z.string().trim().max(600).nullable().optional(),
  rounds: z.array(roundItemSchema).max(20).default([]),
  notes: z.string().trim().max(4000).nullable().optional(),
});

export const updateHackathonSchema = createHackathonSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'Provide at least one field to update' }
);

export const hackathonQuerySchema = z.object({
  status: hackathonStatusEnum.optional(),
});
