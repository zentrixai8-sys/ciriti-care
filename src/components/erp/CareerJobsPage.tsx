import { SearchableSelect } from './CustomSelect';
﻿import React, { useEffect, useState } from 'react';
import { erpApi, type CareerJob } from './erpApi';
const initial: CareerJob = { title: '', department: '', category: 'biomedical', location: '', experience: '', type: 'Full Time', description: '', responsibilities: [], qualifications: [], status: 'draft' };
const input = 'w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none focus:border-cyan-500';
export function CareerJobsPage() {
  const [rows, setRows] = useState<CareerJob[]>([]);
  const [form, setForm] = useState<CareerJob | null>(null);
  const [responsibilities, setResponsibilities] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => { let active = true; setLoading(true); setError(''); erpApi.careerJobs().then((r) => { if (active) setRows(r.rows); }).catch((err) => { if (active) setError(err.message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [revision]);
  const edit = (row: CareerJob) => { setError(''); setResponsibilities(row.responsibilities.join('\n')); setQualifications(row.qualifications.join('\n')); setForm({ ...row }); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form || busy) return; setBusy(true); setError('');
    try { await erpApi.saveCareerJob({ ...form, responsibilities: responsibilities.split('\n').map((s) => s.trim()).filter(Boolean), qualifications: qualifications.split('\n').map((s) => s.trim()).filter(Boolean) }); setForm(null); setRevision((v) => v + 1); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save job.'); } finally { setBusy(false); }
  };
  return <section className="space-y-5"><div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-6 text-white"><div><h2 className="text-xl font-bold">Career Jobs</h2><p className="mt-1 text-sm text-slate-300">Publish openings on the website Career page.</p></div><button disabled={busy} onClick={() => edit(initial)} className="rounded-xl bg-cyan-500 px-4 py-3 text-sm font-bold">Add Job</button></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}
    {form && <form onSubmit={save} className="erp-form-theme space-y-4 rounded-2xl border bg-white p-5"><h3 className="font-bold">{form._id ? 'Edit Job' : 'New Job'}</h3><fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
      {(['title', 'department', 'location', 'experience', 'type'] as const).map((key) => <label key={key} className="space-y-1 text-sm capitalize text-slate-600">{key}<input required maxLength={250} className={input} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>)}
      <label className="space-y-1 text-sm text-slate-600">Category<SearchableSelect className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e })}>{['biomedical', 'sales', 'operations', 'fresher'].map((v) => <option key={v}>{v}</option>)}</SearchableSelect></label>
      <label className="space-y-1 text-sm text-slate-600">Status<SearchableSelect className={input} value={form.status} onChange={(e) => setForm({ ...form, status: e })}>{['draft', 'published', 'closed'].map((v) => <option key={v}>{v}</option>)}</SearchableSelect></label>
      <label className="space-y-1 text-sm text-slate-600 sm:col-span-2">Description<textarea required maxLength={5000} rows={4} className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <label className="space-y-1 text-sm text-slate-600">Responsibilities (one per line)<textarea rows={5} className={input} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} /></label>
      <label className="space-y-1 text-sm text-slate-600">Qualifications (one per line)<textarea rows={5} className={input} value={qualifications} onChange={(e) => setQualifications(e.target.value)} /></label>
    </fieldset><p className="text-xs text-slate-500">Published jobs appear on the public Career page. Draft and closed jobs stay hidden.</p><div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={() => setForm(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={busy} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">{busy ? 'Saving…' : 'Save Job'}</button></div></form>}
    <div className="overflow-x-auto rounded-2xl border bg-white p-4">{loading ? <p role="status" className="p-8 text-center">Loading jobs…</p> : !rows.length ? <p className="p-8 text-center text-sm text-slate-500">No jobs yet. Add a job to get started.</p> : <table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-slate-500">{['Job', 'Department', 'Location', 'Status', 'Action'].map((s) => <th key={s} className="p-3">{s}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row._id} className="border-b last:border-0"><td className="p-3 font-semibold">{row.title}</td><td className="p-3">{row.department}</td><td className="p-3">{row.location}</td><td className="p-3 capitalize">{row.status}</td><td className="p-3"><button disabled={busy} onClick={() => edit(row)} className="font-semibold text-cyan-700">Edit / Close</button></td></tr>)}</tbody></table>}<button onClick={() => setRevision((v) => v + 1)} className="mt-4 text-xs font-semibold text-cyan-700">Refresh</button></div>
  </section>;
}
