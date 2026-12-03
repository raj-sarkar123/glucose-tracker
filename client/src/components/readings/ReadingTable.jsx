import { Pencil, Trash2 } from 'lucide-react';
import { formatReadableDate, getGlucoseLevelMeta, SLOT_LABEL_MAP } from '../../utils/glucose';

export default function ReadingTable({ readings, onEdit, onDelete }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">Date</th>
              <th scope="col" className="px-5 py-3.5">Time Slot</th>
              <th scope="col" className="px-5 py-3.5">Reading</th>
              <th scope="col" className="px-5 py-3.5">Status</th>
              <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {readings.map((reading) => {
              const level = getGlucoseLevelMeta(reading.value);
              return (
                <tr key={reading.id} className="transition hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">
                    {formatReadableDate(reading.readingDate)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                    {SLOT_LABEL_MAP[reading.slot] || reading.slot}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="font-bold text-slate-900">{reading.value}</span>
                    <span className="ml-1 text-xs text-slate-500">mg/dl</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${level.badgeClass}`}
                    >
                      {level.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(reading)}
                        aria-label={`Edit reading on ${reading.readingDate}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-sky-50 hover:text-sky-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(reading)}
                        aria-label={`Delete reading on ${reading.readingDate}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
