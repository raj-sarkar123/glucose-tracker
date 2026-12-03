import { CheckCircle2, CircleDashed } from 'lucide-react';
import { SLOTS } from '../../utils/glucose';

export default function TodaySlotTracker({ readings = [] }) {
  const readingBySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Today&apos;s Slot Progress</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {readings.length} of 4 daily slots recorded
          </p>
        </div>
        <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
          {readings.length}/4
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SLOTS.map((slot) => {
          const entry = readingBySlot[slot.value];
          return (
            <div
              key={slot.value}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                entry
                  ? 'border-cyan-200/80 bg-cyan-50/40'
                  : 'border-slate-200/80 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {entry ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-600" />
                ) : (
                  <CircleDashed className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className="text-xs font-medium text-slate-700">{slot.label}</span>
              </div>
              <span className="text-xs font-bold text-slate-900">
                {entry ? `${entry.value} mg/dl` : 'Pending'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
