import { useCallback, useEffect, useState } from 'react';
import { extractApiError, reportsApi } from '../services/api';
import { getTodayDateString } from '../utils/glucose';
import DashboardLayout from '../components/layout/DashboardLayout';
import DateSelector from '../components/common/DateSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ReportSummary from '../components/reports/ReportSummary';
import GlucoseTrendChart from '../components/reports/GlucoseTrendChart';
import ReadingCard from '../components/readings/ReadingCard';

export default function Reports() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState({
    daily: null,
    monthToDate: null,
    monthly: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAllReports = useCallback(async (date) => {
    if (!date) return;
    setLoading(true);
    setError('');
    try {
      const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
        reportsApi.daily(date),
        reportsApi.monthToDate(date),
        reportsApi.monthly(date),
      ]);

      setReports({
        daily: dailyRes.data,
        monthToDate: mtdRes.data,
        monthly: monthlyRes.data,
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load glucose reports.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllReports(selectedDate);
  }, [selectedDate, fetchAllReports]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header & Date Selector */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Glucose Reports</h1>
            <p className="mt-1 text-sm text-slate-500">
              Analyze daily, month-to-date, and previous calendar month statistics.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <DateSelector
              id="report-reference-date"
              label="Reference Date"
              value={selectedDate}
              onChange={(nextDate) => {
                if (nextDate) setSelectedDate(nextDate);
              }}
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Calculating glucose reports..." />
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
            {error}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Daily Report */}
            <ReportSummary
              title="Daily Report"
              subtitle="Readings and summary statistics for the selected date"
              report={reports.daily}
            >
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">
                  Readings by Time Slot
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {reports.daily?.readings?.map((reading) => (
                    <ReadingCard key={reading.id || reading.slot} reading={reading} showDate={false} />
                  ))}
                </div>
              </div>
            </ReportSummary>

            {/* Month-to-Date Report */}
            <ReportSummary
              title="Month-to-Date Report"
              subtitle="Inclusive summary from the 1st of the selected month through the selected date"
              report={reports.monthToDate}
            >
              <GlucoseTrendChart
                readings={reports.monthToDate?.readings || []}
                title="Month-to-Date Glucose Trend"
              />
            </ReportSummary>

            {/* Previous Month Report */}
            <ReportSummary
              title="Previous Monthly Report"
              subtitle="Complete statistics for the entire previous calendar month"
              report={reports.monthly}
            >
              <GlucoseTrendChart
                readings={reports.monthly?.readings || []}
                title="Previous Month Glucose Trend"
              />
            </ReportSummary>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
