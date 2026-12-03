import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { extractApiError, readingsApi } from '../services/api';
import { getTodayDateString, SLOTS } from '../utils/glucose';
import DashboardLayout from '../components/layout/DashboardLayout';
import DateSelector from '../components/common/DateSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ReadingTable from '../components/readings/ReadingTable';
import ReadingCard from '../components/readings/ReadingCard';
import ReadingForm from '../components/readings/ReadingForm';
import ConfirmationDialog from '../components/common/ConfirmationDialog';

const PAGE_SIZE = 12;

export default function Readings() {
  const toast = useToast();
  const today = getTodayDateString();

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dateFilter, setDateFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingReading, setDeletingReading] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PAGE_SIZE };
      if (dateFilter) params.date = dateFilter;
      if (slotFilter) params.slot = slotFilter;

      const response = await readingsApi.list(params);
      setReadings(response.data?.readings || []);
      setPagination(response.data?.pagination || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, [dateFilter, slotFilter, page]);

  useEffect(() => {
    fetchReadings();
  }, [fetchReadings]);

  const handleDateChange = (nextDate) => {
    setDateFilter(nextDate);
    setPage(1);
  };

  const handleSlotChange = (e) => {
    setSlotFilter(e.target.value);
    setPage(1);
  };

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
      await fetchReadings();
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
      await fetchReadings();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete reading.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Glucose Readings</h1>
            <p className="mt-1 text-sm text-slate-500">
              View, filter, add, edit, and manage all your recorded readings in mg/dl.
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

        {/* Filters */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
          <DateSelector
            id="readings-date-filter"
            label="Filter by Date"
            value={dateFilter}
            onChange={handleDateChange}
            allowClear
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="readings-slot-filter"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Filter by Time Slot
            </label>
            <select
              id="readings-slot-filter"
              value={slotFilter}
              onChange={handleSlotChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-xs transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">All slots</option>
              {SLOTS.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            {(dateFilter || slotFilter) && (
              <button
                type="button"
                onClick={() => {
                  setDateFilter('');
                  setSlotFilter('');
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSpinner label="Loading your glucose readings..." />
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
            {error}
          </div>
        ) : readings.length === 0 ? (
          <EmptyState
            title={dateFilter || slotFilter ? 'No readings match your filters' : 'No readings yet'}
            description={
              dateFilter || slotFilter
                ? 'Try clearing your date or slot filter to view other recorded readings.'
                : 'Add your first blood glucose reading to start tracking your levels.'
            }
            action={
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
              >
                <Plus className="h-4 w-4" />
                Add Reading
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <ReadingTable
                readings={readings}
                onEdit={handleOpenEdit}
                onDelete={setDeletingReading}
              />
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {readings.map((reading) => (
                <ReadingCard
                  key={reading.id}
                  reading={reading}
                  onEdit={handleOpenEdit}
                  onDelete={setDeletingReading}
                />
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs">
                <p className="text-xs font-medium text-slate-500">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ReadingForm
        isOpen={modalOpen}
        initialReading={editingReading}
        defaultDate={dateFilter || today}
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
        message="Are you sure you want to delete this reading? This action cannot be undone."
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingReading(null)}
      />
    </DashboardLayout>
  );
}
