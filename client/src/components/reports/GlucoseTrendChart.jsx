import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatReadableDate, formatShortChartDate, SLOT_LABEL_MAP } from '../../utils/glucose';
import EmptyState from '../common/EmptyState';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg">
      <p className="text-xs font-semibold text-slate-900">
        {formatReadableDate(point.readingDate)}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">{SLOT_LABEL_MAP[point.slot] || point.slot}</p>
      <p className="mt-1 text-sm font-bold text-sky-700">{point.value} mg/dl</p>
    </div>
  );
}

export default function GlucoseTrendChart({ readings = [], title = 'Glucose Trend' }) {
  if (!readings || readings.length === 0) {
    return (
      <EmptyState
        title="No trend data yet"
        description="Log readings in this range to view your chronological glucose trend chart."
      />
    );
  }

  const chartData = readings.map((r, index) => ({
    ...r,
    index,
    label: formatShortChartDate(r.readingDate),
  }));

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">Chronological readings in mg/dl</p>
        </div>
        <span className="text-xs font-medium text-slate-500">{readings.length} data points</span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              unit=" "
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#0284c7"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 6, fill: '#06b6d4' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
