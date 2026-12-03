import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayDateString, SLOTS, validateReadingForm } from '../../utils/glucose';

export default function ReadingForm({
  isOpen,
  initialReading = null,
  defaultDate = getTodayDateString(),
  submitting = false,
  serverError = '',
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(initialReading);
  const today = getTodayDateString();

  const [readingDate, setReadingDate] = useState(defaultDate);
  const [slot, setSlot] = useState('morning');
  const [value, setValue] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialReading) {
        setReadingDate(initialReading.readingDate);
        setSlot(initialReading.slot);
        setValue(String(initialReading.value));
      } else {
        setReadingDate(defaultDate || today);
        setSlot('morning');
        setValue('');
      }
      setFieldErrors({});
    }
  }, [isOpen, initialReading, defaultDate, today]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = validateReadingForm({ readingDate, slot, value });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    onSubmit({
      readingDate,
      slot,
      value: Number(String(value).trim()),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 id="reading-modal-title" className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Recorded in mg/dl · Max 4 readings per day
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {serverError && (
            <div
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
              role="alert"
            >
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="reading-date" className="block text-sm font-medium text-slate-700">
              Date
            </label>
            <input
              id="reading-date"
              type="date"
              max={today}
              value={readingDate}
              onChange={(e) => {
                setReadingDate(e.target.value);
                setFieldErrors((prev) => ({ ...prev, readingDate: undefined }));
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {fieldErrors.readingDate && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.readingDate}</p>
            )}
          </div>

          <div>
            <label htmlFor="reading-slot" className="block text-sm font-medium text-slate-700">
              Time Slot
            </label>
            <select
              id="reading-slot"
              value={slot}
              onChange={(e) => {
                setSlot(e.target.value);
                setFieldErrors((prev) => ({ ...prev, slot: undefined }));
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              {SLOTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            {fieldErrors.slot && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.slot}</p>
            )}
          </div>

          <div>
            <label htmlFor="reading-value" className="block text-sm font-medium text-slate-700">
              Glucose Value (mg/dl)
            </label>
            <div className="relative mt-1.5">
              <input
                id="reading-value"
                type="text"
                inputMode="numeric"
                placeholder="e.g., 115"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, value: undefined }));
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-16 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                mg/dl
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Whole numbers between 40 and 600 inclusive.</p>
            {fieldErrors.value && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.value}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
