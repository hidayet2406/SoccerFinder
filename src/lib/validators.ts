import { z } from 'zod';
import { canonicalizeAzerbaijanPhone } from './azerbaijan-phone';

export const createMatchSchema = z.object({
  venue: z.string().trim().min(2, 'Meydança adı ən az 2 simvol olmalıdır').max(100),
  district: z.string().trim().min(2, 'Rayon adı ən az 2 simvol olmalıdır').max(60),
  format: z.enum(['5v5', '6v6', '7v7']),
  required_skill_level: z.enum(['amateur', 'intermediate', 'professional']).default('amateur'),
  role: z.enum(['gk', 'def', 'fwd', 'player']),
  role_counts: z.object({
    gk: z.coerce.number().int().min(0).max(21),
    def: z.coerce.number().int().min(0).max(21),
    fwd: z.coerce.number().int().min(0).max(21),
    player: z.coerce.number().int().min(0).max(21),
  }).refine((counts) => Object.values(counts).some((count) => count > 0), 'Ən azı bir mövqe üçün oyunçu sayı seçin'),
  needed_count: z.coerce.number().int().min(1).max(21),
  match_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Düzgün tarix seçin')
    .refine((date) => {
      const parsed = new Date(`${date}T12:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
    }, 'Düzgün tarix seçin'),
  time: z
    .string()
    .trim()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, 'Saat formatı SS:DD olmalıdır (məs: 21:30)'),
  price: z.coerce.number().int().min(1, 'Qiymət müsbət olmalıdır').max(500),
  urgent: z.boolean().default(true),
  pitch_id: z.string().uuid().optional().nullable(),
});

export const joinMatchSchema = z.object({
  match_id: z.string().uuid('Yanlış oyun identifikatoru'),
  player_name: z.string().trim().min(2, 'Ad və soyad daxil edin').max(80),
  player_phone: z
    .string()
    .trim()
    .min(7, 'Düzgün telefon nömrəsi daxil edin')
    .max(25),
  role: z.enum(['gk', 'def', 'fwd', 'player']),
});

export const updateMatchRequestSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
});

export const createReservationSchema = z.object({
  pitch_id: z.string().uuid('Meydança seçin'),
  reservation_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tarix formatı İİİİ-AA-GG olmalıdır'),
  start_hour: z.coerce.number().int().min(0).max(23),
  duration_hours: z.coerce.number().int().min(1).max(3).default(1),
  player_count: z.coerce.number().int().min(4).max(22),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const createGoalkeeperListingSchema = z.object({
  display_name: z.string().trim().min(2, 'Ad daxil edin').max(80),
  district: z.string().trim().min(2, 'Rayon seçin').max(60),
  price_per_match: z.coerce.number().int().min(0).max(300),
  available_times: z.string().trim().min(3, 'Əlçatan vaxtları yazın').max(120),
  experience: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().min(7, 'Telefon nömrəsi daxil edin').max(25),
});

export const createGoalkeeperBookingSchema = z.object({
  listing_id: z.string().uuid('Qapıçı seçin'),
  match_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Düzgün tarix seçin'),
  start_time: z
    .string()
    .trim()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, 'Saat formatı SS:DD olmalıdır'),
  pitch_name: z.string().trim().min(2, 'Meydança adını daxil edin').max(100),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Ad ən az 2 simvol olmalıdır').max(80),
  phone: z.string().trim()
    .transform((phone, context) => {
      const canonicalPhone = canonicalizeAzerbaijanPhone(phone);
      if (!canonicalPhone) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'Telefon nömrəsi +994 ilə birlikdə 9 rəqəm olmalıdır.' });
        return z.NEVER;
      }
      return canonicalPhone;
    }),
  skill_level: z.enum(['amateur', 'intermediate', 'professional']).default('amateur'),
});
