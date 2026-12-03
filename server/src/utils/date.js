import { env } from '../config/env.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns the number of days in a given 1-indexed calendar month and year.
 */
export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Validates that a string is strictly YYYY-MM-DD and represents a real calendar date.
 */
export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_PATTERN.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1) {
    return false;
  }
  return day <= getDaysInMonth(year, month);
}

/**
 * Converts a validated YYYY-MM-DD string into a UTC midnight Date object for PostgreSQL DATE columns.
 * Avoids local timezone shifts completely.
 */
export function parseDateOnlyToUtc(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

/**
 * Formats a UTC Date returned by Prisma @db.Date back to YYYY-MM-DD without timezone drift.
 */
export function formatUtcDateToString(dateObj) {
  if (!dateObj) return null;
  if (typeof dateObj === 'string') return dateObj.slice(0, 10);
  return dateObj.toISOString().slice(0, 10);
}

/**
 * Returns today's calendar date (YYYY-MM-DD) in the configured business timezone (default: Asia/Kolkata).
 */
export function getTodayDateString(timeZone = env.APP_TIMEZONE) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Checks whether a YYYY-MM-DD date string is strictly after today in the business timezone.
 */
export function isFutureDate(dateStr, timeZone = env.APP_TIMEZONE) {
  return dateStr > getTodayDateString(timeZone);
}

export function formatCalendarDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Computes inclusive Month-to-Date boundaries for a YYYY-MM-DD reference date.
 */
export function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  return {
    startDate: formatCalendarDate(year, month, 1),
    endDate: dateStr,
  };
}

/**
 * Computes inclusive full previous calendar month boundaries for a YYYY-MM-DD reference date.
 * Properly handles January -> previous year December and February leap years.
 */
export function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = getDaysInMonth(prevYear, prevMonth);

  return {
    startDate: formatCalendarDate(prevYear, prevMonth, 1),
    endDate: formatCalendarDate(prevYear, prevMonth, lastDay),
  };
}
