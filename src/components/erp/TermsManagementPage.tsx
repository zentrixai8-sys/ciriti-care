import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText, Plus, Pencil, Trash2, Check, X, Loader2, Save, RotateCcw, Search,
} from 'lucide-react';
import { erpApi, fmtDate, type TermItem } from './erpApi';
import { CustomSelect } from './CustomSelect';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const emptyTerm = (): TermItem => ({ title: '', description: '', isActive: true });

export const TermsManagementPage: React.FC<{ canEdit?: boolean }> = ({ canEdit = false }) => {
  const [rows, setRows] = useState<TermItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [editing, setEditing] = useState<TermItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<TermItem | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    erpApi
      .terms()
      .then((res) => setRows(res.rows || []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load terms.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.title.toLowerCase().includes(q)) return false;
      if (statusFilter === 'active' && !r.isActive) return false;
      if (statusFilter === 'inactive' && r.isActive) return false;
      return true;
    });
  }, [rows, query, statusFilter]);

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('all');
  };

  const saveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    if (!editing.title.trim() || !editing.description.trim()) {
      setError('Title and description are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await erpApi.saveTerm({
        _id: editing._id,
        title: editing.title.trim(),
        description: editing.description.trim(),
        isActive: editing.isActive,
      });
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save term.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row: TermItem) => {
    if (!row._id || busyId) return;
    setBusyId(row._id);
    setError('');
    try {
      const res = await erpApi.saveTerm({ ...row, isActive: !row.isActive });
      setRows((prev) => prev.map((r) => (r._id === row._id ? res.row : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setBusyId('');
    }
  };

  const remove = async (row: TermItem) => {
    if (!row._id || busyId) return;
    setBusyId(row._id);
    setError('');
    try {
      await erpApi.deleteTerm(row._id);
      setRows((prev) => prev.filter((r) => r._id !== row._id));
      setConfirmDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete term.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Gradient header banner */}
      <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-blue-600 to-sky-400 px-6 py-7 shadow-lg shadow-blue-500/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Terms &amp; Conditions Management</h2>
            <p className="mt-1 text-xs font-medium text-blue-50/90">
              Reusable terms used across Quotations, Invoices, Shipping, Warranty and Policies.
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing(emptyTerm())}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white/95 px-4 text-xs font-bold text-blue-700 shadow-sm transition hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Add Term
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Title"
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500"
          />
        </div>
        <div className="w-44">
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            ariaLabel="Filter by status"
            triggerClassName="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
        {/* Header row (desktop) */}
        <div className="hidden grid-cols-[1.4fr_2fr_auto] gap-4 border-b border-slate-200 px-6 py-3 md:grid">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Title</span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Description</span>
          <span className="text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">Status</span>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-16 animate-pulse bg-slate-50" />
            ))}
          </div>
        ) : !filtered.length ? (
          <div className="px-6 py-14 text-center">
            <FileText className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">
              {rows.length ? 'No terms match your filters' : 'No terms configured yet'}
            </p>
            {!rows.length && canEdit && (
              <button
                type="button"
                onClick={() => setEditing(emptyTerm())}
                className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" /> Add your first term
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((row) => (
              <div
                key={row._id}
                className="grid grid-cols-1 gap-2 px-6 py-4 transition hover:bg-slate-50/70 md:grid-cols-[1.4fr_2fr_auto] md:items-center md:gap-4"
              >
                {/* Title + icon */}
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold text-slate-900">{row.title}</span>
                </div>

                {/* Description */}
                <p className="line-clamp-2 whitespace-pre-line text-xs leading-relaxed text-slate-500 md:text-[13px]">
                  {row.description}
                </p>

                {/* Status + actions */}
                <div className="flex items-center justify-between gap-2 md:justify-end">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                      row.isActive
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {row.isActive ? <Check className="h-2.5 w-2.5" /> : null}
                    {row.isActive ? 'Active' : 'Inactive'}
                  </span>

                  {canEdit && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === row._id}
                        onClick={() => toggleActive(row)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        {row.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing({ ...row })}
                        aria-label={`Edit ${row.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === row._id}
                        onClick={() => setConfirmDelete(row)}
                        aria-label={`Delete ${row.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!loading && filtered.length > 0 && (
        <p className="text-right text-[11px] text-slate-400">
          Showing {filtered.length} of {rows.length} term{rows.length === 1 ? '' : 's'}
        </p>
      )}

      {/* Add / Edit modal */}
      {editing && canEdit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={saveForm}
            className="w-full max-w-lg space-y-4 rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editing._id ? 'Edit Term' : 'New Term'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Title *</label>
              <input
                required
                maxLength={180}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g. Terms & Conditions, Warranty, Payment Terms"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description *</label>
              <textarea
                required
                rows={5}
                maxLength={5000}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Enter term points…"
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Active (show in Quotations / Invoices)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="min-h-9 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save Term
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete confirm */}
      {confirmDelete && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Trash2 className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Delete term?</h3>
                <p className="text-xs text-slate-500">
                  "{confirmDelete.title}" will be permanently removed.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-9 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete._id}
                onClick={() => remove(confirmDelete)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId === confirmDelete._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
