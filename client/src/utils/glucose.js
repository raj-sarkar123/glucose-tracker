export const APP_TIMEZONE = 'Asia/Kolkata';

export const SLOTS = [
  { value: 'morning', label: 'Morning (fasting)', shortLabel: 'Morning' },
  { value: 'after_breakfast', label: 'After breakfast', shortLabel: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch', shortLabel: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner', shortLabel: 'After dinner' },
];

export const SLOT_LABEL_MAP = Object.fromEntries(SLOTS.map((s) => [s.value, s.label]));

export function getTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(utcDate);
}

export function formatShortChartDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  }).format(utcDate);
}

export function getGlucoseLevelMeta(value) {
  if (value === null || value === undefined) {
    return { label: '—', badgeClass: 'bg-slate-100 text-slate-600' };
  }
  if (value < 70) {
    return { label: 'Low', badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200' };
  }
  if (value <= 140) {
    return { label: 'In Range', badgeClass: 'bg-cyan-50 text-cyan-800 border border-cyan-200' };
  }
  if (value <= 180) {
    return { label: 'Elevated', badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200' };
  }
  return { label: 'High', badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200' };
}

export function validateReadingForm({ readingDate, slot, value }) {
  const errors = {};
  const today = getTodayDateString();

  if (!readingDate) {
    errors.readingDate = 'Please select a date.';
  } else if (readingDate > today) {
    errors.readingDate = 'Date cannot be in the future.';
  }

  if (!slot || !SLOT_LABEL_MAP[slot]) {
    errors.slot = 'Please select a time slot.';
  }

  const raw = value === undefined || value === null ? '' : String(value).trim();
  if (!raw) {
    errors.value = 'Please enter a glucose value.';
  } else if (!/^\d+$/.test(raw)) {
    errors.value = 'Value must be between 40 and 600 mg/dl.';
  } else {
    const num = Number(raw);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
}
