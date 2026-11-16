import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
export const moduleField = 'mt-1 min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-600 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100 sm:text-sm';
export function ModuleDialog({ title, busy = false, onClose, children }: { title: string; busy?: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; const opener = document.activeElement as HTMLElement; dialog?.showModal(); return () => { dialog?.close(); if (opener?.isConnected) opener.focus(); }; }, []);
  return createPortal(<dialog ref={ref} onCancel={e => { e.preventDefault(); if (!busy) onClose(); }} aria-label={title} className="erp-form-theme fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-2xl overflow-y-auto rounded-3xl border border-slate-300 p-0 shadow-2xl backdrop:bg-slate-950/60"><header className="erp-form-header flex items-center justify-between gap-3 p-5"><h2 className="text-lg font-bold text-slate-950">{title}</h2><button type="button" onClick={onClose} disabled={busy} aria-label="Close dialog" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-50"><X className="h-5 w-5" /></button></header><div className="p-4 sm:p-5">{children}</div></dialog>, document.body);
}
