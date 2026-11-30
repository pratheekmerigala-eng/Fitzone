import { z } from 'zod';

export const CATEGORIES = ['Strength', 'Cardio', 'Yoga', 'Zumba', 'HIIT', 'Pilates', 'Boxing', 'Cycling'];
export const LEVELS = ['all', 'beginner', 'intermediate', 'advanced'];

const text = (min, max) => z.string().trim().min(min, `Enter at least ${min} characters`).max(max, `Keep it under ${max} characters`);
const optText = (max = 2000) => z.string().trim().max(max).nullish().transform((v) => v || null);
const optUrl = z.string().trim().url('Enter a valid URL').nullish().or(z.literal('')).transform((v) => v || null);
const dateStr = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date and time').transform((v) => new Date(v).toISOString());
const lines = z.array(z.string().trim().min(1)).max(40);

export const contactSchema = z.object({
  name: text(2, 80),
  email: z.string().trim().email('Enter a valid email address').max(120),
  subject: text(3, 120),
  message: text(10, 2000),
});

export const profileSchema = z.object({
  full_name: text(2, 80),
  phone: z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, 'Enter a valid phone number').nullish().or(z.literal('')).transform((v) => v || null),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date').nullish().or(z.literal('')).transform((v) => v || null),
  height_cm: z.number().min(50, 'Between 50 and 260').max(260, 'Between 50 and 260').nullish(),
  weight_kg: z.number().min(20, 'Between 20 and 400').max(400, 'Between 20 and 400').nullish(),
  fitness_goal: optText(200),
});

export const progressSchema = z.object({
  log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date'),
  weight_kg: z.number().min(20).max(400).nullish(),
  workout_minutes: z.number().int().min(0).max(600).nullish(),
  calories_burned: z.number().int().min(0).max(10000).nullish(),
  notes: optText(300),
}).refine((v) => v.weight_kg != null || v.workout_minutes != null || v.calories_burned != null, {
  message: 'Add at least one measurement', path: ['_'],
});

export const bookingSchema = z.object({ class_id: z.string().uuid() });
export const selectPlanSchema = z.object({ membership_id: z.string().uuid() });

export const trainerSchema = z.object({
  name: text(2, 80),
  specialty: text(2, 80),
  bio: optText(1000),
  experience_years: z.number().int().min(0).max(60),
  photo_url: optUrl,
});

export const classSchema = z.object({
  title: text(2, 100),
  description: optText(1000),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Choose a category' }) }),
  level: z.enum(LEVELS),
  trainer_id: z.string().uuid().nullish().or(z.literal('')).transform((v) => v || null),
  schedule: dateStr,
  duration_minutes: z.number().int().min(10).max(240),
  capacity: z.number().int().min(1).max(500),
  location: text(2, 80),
  image_url: optUrl,
});

export const membershipSchema = z.object({
  name: text(2, 40),
  tier: z.number().int().min(1).max(3),
  price_inr: z.number().int().min(0),
  duration_days: z.number().int().min(1).max(3650),
  benefits: lines,
  badge: optText(40),
  is_active: z.boolean(),
});

export const programSchema = z.object({
  title: text(2, 100),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  description: optText(1000),
  duration_weeks: z.number().int().min(1).max(52),
  days_per_week: z.number().int().min(1).max(7),
  min_tier: z.number().int().min(1).max(3),
  exercises: lines,
  image_url: optUrl,
});

export const nutritionSchema = z.object({
  title: text(2, 100),
  goal: text(2, 60),
  description: optText(1000),
  calories: z.number().int().min(500).max(6000),
  protein_g: z.number().int().min(0).max(500),
  carbs_g: z.number().int().min(0).max(1000),
  fats_g: z.number().int().min(0).max(500),
  min_tier: z.number().int().min(1).max(3),
  meals: lines,
});

export const activateSchema = z.object({ payment_reference: text(3, 100) });
export const roleSchema = z.object({ role: z.enum(['user', 'admin']) });
export const statusSchema = (values) => z.object({ status: z.enum(values) });
