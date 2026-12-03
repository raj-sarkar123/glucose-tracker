import { z } from 'zod';
import { BadRequestError } from '../utils/errors.js';

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required.', invalid_type_error: 'Name must be a string.' })
    .trim()
    .min(1, 'Name is required.')
    .max(100, 'Name must not exceed 100 characters.'),
  email: z
    .string({ required_error: 'Email is required.', invalid_type_error: 'Email must be a string.' })
    .trim()
    .min(1, 'Email is required.')
    .max(255, 'Email must not exceed 255 characters.')
    .email('Please provide a valid email address.')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({
      required_error: 'Password is required.',
      invalid_type_error: 'Password must be a string.',
    })
    .min(8, 'Password must be at least 8 characters long.')
    .max(128, 'Password must not exceed 128 characters.'),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required.', invalid_type_error: 'Email must be a string.' })
    .trim()
    .min(1, 'Email is required.')
    .email('Please provide a valid email address.')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({
      required_error: 'Password is required.',
      invalid_type_error: 'Password must be a string.',
    })
    .min(1, 'Password is required.'),
});

function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function validateRegister(payload) {
  const result = registerSchema.safeParse(payload ?? {});
  if (!result.success) {
    const errors = formatZodIssues(result.error);
    throw new BadRequestError(errors[0].message, errors);
  }
  return result.data;
}

export function validateLogin(payload) {
  const result = loginSchema.safeParse(payload ?? {});
  if (!result.success) {
    const errors = formatZodIssues(result.error);
    throw new BadRequestError(errors[0].message, errors);
  }
  return result.data;
}
