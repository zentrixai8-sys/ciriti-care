import React, { useEffect, useState } from 'react';
import { FileText, Plus, Pencil, Trash2, Check, X, Loader2, Save } from 'lucide-react';
import { erpApi, fmtDate, type TermItem } from './erpApi';

const GLASS = 'rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.05] backdrop-blur-xl';

export const TermsSettingsSection: React.FC<{ canEdit?: boolean }> = ({ canEdit = false }) => {
  const [rows, setRows] = useState<TermItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<TermItem | null>(null);
  const [busyId, setBusyId] = useState('');
  const [saving, setSaving] = useState(false);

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
    try {
      await erpApi.deleteTerm(row._id);
      setRows((prev) => prev.filter((r) => r._id !== row._id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete term.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className={`${GLASS} space-y-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Terms &amp; Conditions</h3>
          <p className="text-xs text-slate-500">
            Manage reusable terms for Quotations, Invoices, Shipping, Warranty, and Policies.
          </p>
        </div>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={() => setEditing({ title: '', description: '', isActive: true })}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#2b2b2b] px-4 text-xs font-bold text-white shadow-sm hover:bg-black"
          >
            <Plus className="h-4 w-4 text-amber-300" />
            Add Term
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {/* Add / Edit Inline Card */}
      {editing && canEdit && (
        <form onSubmit={saveForm} className="space-y-3 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {editing._id ? 'Edit Term' : 'New Term'}
            </p>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Cancel"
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
              className="min-h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description *</label>
            <textarea
              required
              rows={4}
              maxLength={5000}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Enter term points..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-slate-900"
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
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#2b2b2b] px-4 text-xs font-bold text-white hover:bg-black disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Term
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Terms List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-white/80 p-4" />
          ))}
        </div>
      ) : !rows.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-800">No terms configured yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div
              key={row._id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{row.title}</h4>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        row.isActive ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {row.isActive ? <Check className="h-2.5 w-2.5" /> : null}
                      {row.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {row.description}
                  </p>
                  {row.updatedAt && (
                    <p className="mt-2 text-[10px] text-slate-400">Updated {fmtDate(row.updatedAt)}</p>
                  )}
                </div>

                {canEdit && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === row._id}
                      onClick={() => toggleActive(row)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
                      onClick={() => remove(row)}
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
  );
};
