import {
  getMonthToDateRange,
  getPreviousMonthRange,
  getTodayDateString,
  isFutureDate,
  isValidDateString,
} from '../src/utils/date.js';
import { getDuplicateSlotMessage } from '../src/utils/slots.js';
import { parseAndValidateGlucoseValue, validateReadingPayload } from '../src/validators/readingValidator.js';

describe('Date & Business Timezone Utilities', () => {
  test('validates calendar dates strictly', () => {
    expect(isValidDateString('2026-10-15')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true); // leap year
    expect(isValidDateString('2025-02-29')).toBe(false); // non-leap year
    expect(isValidDateString('2026-04-31')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('15-10-2026')).toBe(false);
  });

  test('computes month-to-date range inclusively', () => {
    expect(getMonthToDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
    expect(getMonthToDateRange('2026-01-01')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-01-01',
    });
  });

  test('computes previous month range across standard, leap year, and Jan->Dec boundaries', () => {
    expect(getPreviousMonthRange('2026-10-15')).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
    });
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
    expect(getPreviousMonthRange('2024-03-10')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
    expect(getPreviousMonthRange('2025-03-10')).toEqual({
      startDate: '2025-02-01',
      endDate: '2025-02-28',
    });
  });

  test('detects future dates in Asia/Kolkata', () => {
    const today = getTodayDateString('Asia/Kolkata');
    expect(isFutureDate(today, 'Asia/Kolkata')).toBe(false);
    expect(isFutureDate('2099-12-31', 'Asia/Kolkata')).toBe(true);
    expect(isFutureDate('2020-01-01', 'Asia/Kolkata')).toBe(false);
  });
});

describe('Glucose Reading Validators', () => {
  test('enforces missing value rule', () => {
    expect(parseAndValidateGlucoseValue(undefined)).toEqual({ error: 'Please enter a glucose value.' });
    expect(parseAndValidateGlucoseValue(null)).toEqual({ error: 'Please enter a glucose value.' });
    expect(parseAndValidateGlucoseValue('')).toEqual({ error: 'Please enter a glucose value.' });
    expect(parseAndValidateGlucoseValue('   ')).toEqual({ error: 'Please enter a glucose value.' });
  });

  test('enforces integer range 40..600 mg/dl and rejects decimals/negatives/invalid strings', () => {
    expect(parseAndValidateGlucoseValue(40)).toEqual({ value: 40 });
    expect(parseAndValidateGlucoseValue(600)).toEqual({ value: 600 });
    expect(parseAndValidateGlucoseValue('110')).toEqual({ value: 110 });

    expect(parseAndValidateGlucoseValue(39)).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });
    expect(parseAndValidateGlucoseValue(601)).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });
    expect(parseAndValidateGlucoseValue(110.5)).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });
    expect(parseAndValidateGlucoseValue('110.5')).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });
    expect(parseAndValidateGlucoseValue(-50)).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });
    expect(parseAndValidateGlucoseValue('110mg')).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });
  });

  test('rejects future dates in reading payload', () => {
    expect(() =>
      validateReadingPayload({
        readingDate: '2099-01-01',
        slot: 'morning',
        value: 110,
      })
    ).toThrow('Date cannot be in the future.');
  });

  test('formats duplicate slot error messages accurately', () => {
    expect(getDuplicateSlotMessage('after_lunch')).toBe(
      'You already have an After lunch reading for this date.'
    );
    expect(getDuplicateSlotMessage('morning')).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });
});
