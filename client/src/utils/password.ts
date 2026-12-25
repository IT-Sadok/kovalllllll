import { z } from 'zod';

export const PASSWORD_HINT = 'At least 6 characters, with an uppercase and a lowercase letter, a digit and a special character.';

export const passwordSchema = z
  .string()
  .min(6, 'Password must be at least 6 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a digit')
  .regex(/[^a-zA-Z0-9]/, 'Password must contain a special character');
