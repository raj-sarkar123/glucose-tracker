import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, Calendar, Hash, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractApiError, readingsApi, reportsApi } from '../services/api';
import { formatReadableDate, getTodayDateString } from '../utils/glucose';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ReadingCard from '../components/readings/ReadingCard';
import ReadingForm from '../components/readings/ReadingForm';
import ConfirmationDialog from '../components/common/ConfirmationDialog';
import TodaySlotTracker from '../components/dashboard/TodaySlotTracker';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const today = getTodayDateString();

  const [dailyReport, setDailyReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingReading, setDeletingReading] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTodayReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await reportsApi.daily(today);
      setDailyReport(response.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load today’s glucose summary.'));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    fetchTodayReport();
  }, [fetchTodayReport]);

  const handleOpenCreate = () => {
    setEditingReading(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenEdit = (reading) => {
    setEditingReading(reading);
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveReading = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      if (editingReading) {
        await readingsApi.update(editingReading.id, payload);
        toast.success('Reading updated successfully.');
      } else {
        await readingsApi.create(payload);
        toast.success('Reading added successfully.');
      }
      setModalOpen(false);
      setEditingReading(null);
      await fetchTodayReport();
    } catch (err) {
      const message = extractApiError(err, 'Failed to save reading.');
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingReading) return;
    setDeleting(true);
    try {
      await readingsApi.remove(deletingReading.id);
      toast.success('Reading deleted successfully.');
      setDeletingReading(null);
      await fetchTodayReport();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete reading.'));
    } finally {
      setDeleting(false);
    }
  };

  const stats = dailyReport?.statistics || {
    highest: null,
    lowest: null,
    average: null,
    totalReadings: 0,
  };
  const todayReadings = dailyReport?.readings || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700">
              <Calendar className="h-3.5 w-3.5" />
              <span>{formatReadableDate(today)} (IST)</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              Welcome back, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Here is your blood glucose overview for today.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" />
            Add Reading
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading today's glucose summary..." />
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
            {error}
          </div>
        ) : (
          <>
            {/* Today's Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Today's Readings"
                value={stats.totalReadings}
                subtitle="Maximum 4 per day"
                icon={Hash}
                accent="blue"
              />
              <StatCard
                title="Highest Today"
                value={stats.highest}
                unit="mg/dl"
                icon={ArrowUp}
                accent="rose"
              />
              <StatCard
                title="Lowest Today"
                value={stats.lowest}
                unit="mg/dl"
                icon={ArrowDown}
                accent="cyan"
              />
              <StatCard
                title="Average Today"
                value={stats.average}
                unit="mg/dl"
                icon={Activity}
                accent="sky"
              />
            </div>

            {/* Today's Readings & Slot Progress */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <div className="space-y-4 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Today&apos;s Readings</h2>
                  <Link
                    to="/readings"
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                  >
                    View all readings →
                  </Link>
                </div>

                {todayReadings.length === 0 ? (
                  <EmptyState
                    title="No readings logged today"
                    description="Record your Morning, After breakfast, After lunch, or After dinner reading to track today's glucose levels."
                    action={
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
                      >
                        <Plus className="h-4 w-4" />
                        Add Today&apos;s First Reading
                      </button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {todayReadings.map((reading) => (
                      <ReadingCard
                        key={reading.id}
                        reading={reading}
                        showDate={false}
                        onEdit={handleOpenEdit}
                        onDelete={setDeletingReading}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-2">
                <TodaySlotTracker readings={todayReadings} />
              </div>
            </div>
          </>
        )}
      </div>

      <ReadingForm
        isOpen={modalOpen}
        initialReading={editingReading}
        defaultDate={today}
        submitting={submitting}
        serverError={formError}
        onSubmit={handleSaveReading}
        onClose={() => {
          setModalOpen(false);
          setEditingReading(null);
          setFormError('');
        }}
      />

      <ConfirmationDialog
        isOpen={Boolean(deletingReading)}
        title="Delete glucose reading?"
        message="This reading will be permanently removed and your daily and monthly reports will update automatically."
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingReading(null)}
      />
    </DashboardLayout>
  );
}
