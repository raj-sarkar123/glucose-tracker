import { BadRequestError } from '../utils/errors.js';
import { getTodayDateString, isValidDateString } from '../utils/date.js';

export function validateReportDateQuery(query) {
  const rawDate = query?.date;
  if (rawDate === undefined || rawDate === null || String(rawDate).trim() === '') {
    return getTodayDateString();
  }

  const trimmed = String(rawDate).trim();
  if (!isValidDateString(trimmed)) {
    throw new BadRequestError('Date must be a valid YYYY-MM-DD date.', [
      { field: 'date', message: 'Date must be a valid YYYY-MM-DD date.' },
    ]);
  }

  return trimmed;
}
