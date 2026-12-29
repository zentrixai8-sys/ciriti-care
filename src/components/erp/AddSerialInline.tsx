import React, { useState } from 'react';
import { Check, Loader2, Plus, X } from 'lucide-react';

export function AddSerialInline({
  onSave,
  label = 'Add Serial No.',
}: {
  onSave: (serialNumber: string) => Promise<void>;
  label?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setEditing(true);
          setError('');
        }}
        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
      >
        <Plus className="h-3 w-3" /> {label}
      </button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sn = value.trim();
    if (!sn) {
      setError('Enter serial number');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(sn);
      setEditing(false);
      setValue('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save serial number');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-1.5 space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          maxLength={160}
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter S/N"
          disabled={saving}
          className="min-h-9 min-w-[140px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 outline-none focus:border-amber-600"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-black disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          Save
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setEditing(false);
            setError('');
          }}
          aria-label="Cancel"
          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-slate-600 hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {error && <p className="text-[11px] font-semibold text-rose-700">{error}</p>}
    </form>
  );
}
