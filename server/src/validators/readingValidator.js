import { z } from 'zod';
import { BadRequestError } from '../utils/errors.js';
import { isFutureDate, isValidDateString } from '../utils/date.js';
import { SLOTS } from '../utils/slots.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseAndValidateGlucoseValue(rawValue) {
  if (rawValue === undefined || rawValue === null || (typeof rawValue === 'string' && rawValue.trim() === '')) {
    return { error: 'Please enter a glucose value.' };
  }

  let numericValue;
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!/^\d+$/.test(trimmed)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = Number(trimmed);
  } else {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  return { value: numericValue };
}

export function validateReadingPayload(payload) {
  const body = payload && typeof payload === 'object' ? payload : {};
  const errors = [];

  // 1. Validate readingDate
  let readingDate = typeof body.readingDate === 'string' ? body.readingDate.trim() : '';
  if (!readingDate) {
    errors.push({ field: 'readingDate', message: 'Reading date is required.' });
  } else if (!isValidDateString(readingDate)) {
    errors.push({ field: 'readingDate', message: 'Reading date must be a valid YYYY-MM-DD date.' });
  } else if (isFutureDate(readingDate)) {
    errors.push({ field: 'readingDate', message: 'Date cannot be in the future.' });
  }

  // 2. Validate slot
  const slot = typeof body.slot === 'string' ? body.slot.trim() : '';
  if (!slot) {
    errors.push({ field: 'slot', message: 'Time slot is required.' });
  } else if (!SLOTS.includes(slot)) {
    errors.push({
      field: 'slot',
      message: `Slot must be one of: ${SLOTS.join(', ')}.`,
    });
  }

  // 3. Validate glucose value
  const parsedValue = parseAndValidateGlucoseValue(body.value);
  if (parsedValue.error) {
    errors.push({ field: 'value', message: parsedValue.error });
  }

  if (errors.length > 0) {
    throw new BadRequestError(errors[0].message, errors);
  }

  return {
    readingDate,
    slot,
    value: parsedValue.value,
  };
}

export function validateUuidParam(id, paramName = 'id') {
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    throw new BadRequestError(`Invalid ${paramName} format.`, [
      { field: paramName, message: `Invalid ${paramName} format.` },
    ]);
  }
  return id;
}

const readingFilterSchema = z.object({
  date: z.string().trim().optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  slot: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export function validateReadingFilters(query) {
  const parsed = readingFilterSchema.safeParse(query ?? {});
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'query',
      message: issue.message,
    }));
    throw new BadRequestError(errors[0].message, errors);
  }

  const { date, startDate, endDate, slot, page, limit } = parsed.data;
  const errors = [];

  if (date && !isValidDateString(date)) {
    errors.push({ field: 'date', message: 'Filter date must be a valid YYYY-MM-DD date.' });
  }
  if (startDate && !isValidDateString(startDate)) {
    errors.push({ field: 'startDate', message: 'Start date must be a valid YYYY-MM-DD date.' });
  }
  if (endDate && !isValidDateString(endDate)) {
    errors.push({ field: 'endDate', message: 'End date must be a valid YYYY-MM-DD date.' });
  }
  if (startDate && endDate && startDate > endDate) {
    errors.push({ field: 'startDate', message: 'Start date cannot be after end date.' });
  }
  if (slot && !SLOTS.includes(slot)) {
    errors.push({ field: 'slot', message: `Slot must be one of: ${SLOTS.join(', ')}.` });
  }

  if (errors.length > 0) {
    throw new BadRequestError(errors[0].message, errors);
  }

  return {
    date: date || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    slot: slot || undefined,
    page,
    limit,
  };
}
