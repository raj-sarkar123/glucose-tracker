import { Activity, ArrowDown, ArrowUp, Hash } from 'lucide-react';
import { formatReadableDate } from '../../utils/glucose';
import StatCard from '../common/StatCard';
import EmptyState from '../common/EmptyState';

export default function ReportSummary({ title, subtitle, report, children }) {
  if (!report) return null;

  const { startDate, endDate, statistics } = report;
  const hasReadings = statistics && statistics.totalReadings > 0;
  const dateRangeLabel =
    startDate === endDate
      ? formatReadableDate(startDate)
      : `${formatReadableDate(startDate)} – ${formatReadableDate(endDate)}`;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
          {dateRangeLabel}
        </span>
      </div>

      {!hasReadings ? (
        <div className="mt-5">
          <EmptyState
            title="No readings in this period"
            description={`There are no recorded glucose readings between ${dateRangeLabel}.`}
          />
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Highest Reading"
              value={statistics.highest}
              unit="mg/dl"
              icon={ArrowUp}
              accent="rose"
            />
            <StatCard
              title="Lowest Reading"
              value={statistics.lowest}
              unit="mg/dl"
              icon={ArrowDown}
              accent="cyan"
            />
            <StatCard
              title="Average Reading"
              value={statistics.average}
              unit="mg/dl"
              icon={Activity}
              accent="sky"
            />
            <StatCard
              title="Total Readings"
              value={statistics.totalReadings}
              icon={Hash}
              accent="blue"
            />
          </div>
          {children && <div className="mt-6">{children}</div>}
        </>
      )}
    </section>
  );
}
