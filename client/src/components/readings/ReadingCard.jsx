import { Clock, Pencil, Trash2 } from 'lucide-react';
import { formatReadableDate, getGlucoseLevelMeta, SLOT_LABEL_MAP } from '../../utils/glucose';

export default function ReadingCard({ reading, onEdit, onDelete, showDate = true }) {
  const level = getGlucoseLevelMeta(reading.value);

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-sky-200 hover:shadow-sm">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Clock className="h-3.5 w-3.5 text-sky-600" />
            {SLOT_LABEL_MAP[reading.slot] || reading.slot}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${level.badgeClass}`}>
            {level.label}
          </span>
        </div>
        {showDate && (
          <p className="mt-1 text-xs text-slate-500">{formatReadableDate(reading.readingDate)}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <span className="text-lg font-bold text-slate-900">{reading.value}</span>
          <span className="ml-1 text-xs font-medium text-slate-500">mg/dl</span>
        </div>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(reading)}
                aria-label={`Edit ${SLOT_LABEL_MAP[reading.slot]} reading`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(reading)}
                aria-label={`Delete ${SLOT_LABEL_MAP[reading.slot]} reading`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
