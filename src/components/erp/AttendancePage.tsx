import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  LogIn, LogOut, CalendarDays, Loader2, RefreshCw, Inbox, MapPin, ExternalLink, Navigation,
} from 'lucide-react';
import { erpApi, fmtDate, type ErpUser } from './erpApi';
import { DataTable, type Column } from './DataTable';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const todayISO = () => new Date().toISOString().slice(0, 10);

const fmtDT = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const fmtTime = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

interface Att {
  _id?: string; employeeId?: string; employeeName?: string; salesPersonName?: string; empCode?: string;
  inDateTime?: string; outDateTime?: string | null; latitude?: number | ''; longitude?: number | '';
  mapLink?: string; address?: string; totalHours?: string; createdAt?: string;
}

// Capture browser geolocation + reverse-geocoded address (best-effort).
function getLocation(): Promise<{ latitude: number | ''; longitude: number | ''; address: string }> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ latitude: '', longitude: '', address: '' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let address = '';
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat=${latitude}&lon=${longitude}`, { headers: { Accept: 'application/json' } });
          const j = await r.json();
          address = j?.display_name || '';
        } catch { /* ignore */ }
        resolve({ latitude, longitude, address });
      },
      () => resolve({ latitude: '', longitude: '', address: '' }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

const MapCell: React.FC<{ r: Att }> = ({ r }) =>
  r.mapLink ? (
    <a href={r.mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-cyan-700 hover:border-cyan-300 hover:bg-cyan-50">
      <MapPin className="h-3 w-3" /> Map <ExternalLink className="h-2.5 w-2.5" />
    </a>
  ) : <span className="text-slate-300">—</span>;

// ── Employee self view ──
const SelfAttendance: React.FC<{ user: ErpUser }> = ({ user }) => {
  const still = useReducedMotion();
  const empId = user.id || '';
  const [today, setToday] = useState<Att | null>(null);
  const [history, setHistory] = useState<Att[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    const from = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    Promise.all([erpApi.attendance(todayISO(), empId), erpApi.attendanceRange(from, todayISO(), empId)])
      .then(([t, h]) => { setToday((t.rows[0] as Att) || null); setHistory((h.rows as Att[]) || []); })
      .catch(() => setMsg('Could not load attendance.'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [empId]);

  const checkIn = async () => {
    setBusy('Getting location…'); setMsg('');
    try {
      const loc = await getLocation();
      setBusy('Checking in…');
      await erpApi.checkIn({ employeeId: empId, ...loc });
      load();
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed'); } finally { setBusy(''); }
  };
  const checkOut = async () => {
    setBusy('Checking out…'); setMsg('');
    try { await erpApi.checkOut(empId); load(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed'); } finally { setBusy(''); }
  };

  const checkedIn = !!today?.inDateTime;
  const checkedOut = !!today?.outDateTime;
  const cols: Column[] = [
    { key: 'createdAt', label: 'Date', render: (v) => fmtDate(v) },
    { key: 'inDateTime', label: 'Check In', render: (v) => fmtTime(v) },
    { key: 'outDateTime', label: 'Check Out', render: (v) => (v ? fmtTime(v) : <span className="text-amber-500">—</span>) },
    { key: 'totalHours', label: 'Total', render: (v) => (v ? String(v) : '—') },
    { key: 'address', label: 'Location', render: (v) => (v ? <span className="line-clamp-1 max-w-[220px] text-xs text-slate-600">{String(v)}</span> : <span className="text-slate-300">—</span>) },
    { key: '_id', label: 'Map', render: (_v, r) => <MapCell r={r as Att} /> },
  ];

  return (
    <div className="space-y-5">
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
        className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1324] via-[#0d1b33] to-[#102347] p-6 text-white shadow-xl sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Today · {fmtDate(todayISO())}</p>
        <h2 className="mt-1 text-2xl font-black">Hi {(user.name || 'there').split(' ')[0]} 👋</h2>
        {loading ? <p className="mt-4 text-slate-300">Loading…</p> : (
          <div className="mt-5">
            {!checkedIn ? (
              <button onClick={checkIn} disabled={!!busy} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition-colors hover:bg-emerald-400 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />} {busy || 'Check In'}
              </button>
            ) : !checkedOut ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="rounded-xl bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15"><span className="text-slate-300">Checked in</span> <b>{fmtTime(today?.inDateTime)}</b></div>
                <button onClick={checkOut} disabled={!!busy} className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition-colors hover:bg-amber-400 disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} {busy || 'Check Out'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-xl bg-white/10 px-4 py-2 ring-1 ring-white/15"><span className="text-slate-300">In</span> <b>{fmtTime(today?.inDateTime)}</b></span>
                <span className="rounded-xl bg-white/10 px-4 py-2 ring-1 ring-white/15"><span className="text-slate-300">Out</span> <b>{fmtTime(today?.outDateTime)}</b></span>
                <span className="rounded-xl bg-emerald-500/20 px-4 py-2 font-bold text-emerald-200 ring-1 ring-emerald-400/30">Total {today?.totalHours}</span>
              </div>
            )}
            {checkedIn && today?.address && <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-300"><Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {today.address}</p>}
          </div>
        )}
        {msg && <p className="mt-3 rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-200">{msg}</p>}
      </motion.div>

      <div>
        <h3 className="mb-3 text-sm font-bold text-slate-800">My attendance (last 30 days)</h3>
        <DataTable columns={cols} rows={history as Record<string, unknown>[]} loading={loading} emptyText="No attendance records yet." hideToolbar />
      </div>
    </div>
  );
};

// ── Admin: full attendance log table ──
const AdminAttendance: React.FC = () => {
  const still = useReducedMotion();
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState<Att[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    erpApi.attendance(date).then((a) => setRows((a.rows as Att[]) || [])).finally(() => setLoading(false));
  };
  useEffect(load, [date]);

  const cols: Column[] = [
    { key: 'createdAt', label: 'Timestamp', render: (v) => fmtDT(v) },
    { key: 'salesPersonName', label: 'Sales Person', render: (v, r) => <span className="font-semibold text-slate-800">{String((r as Att).employeeName || v || '—')}</span> },
    { key: 'inDateTime', label: 'In Date & Time', render: (v) => fmtDT(v) },
    { key: 'outDateTime', label: 'Out Date & Time', render: (v) => (v ? fmtDT(v) : <span className="text-amber-500">In progress</span>) },
    { key: 'latitude', label: 'Latitude', mono: true, render: (v) => (v !== '' && v != null ? String(v) : '—') },
    { key: 'longitude', label: 'Longitude', mono: true, render: (v) => (v !== '' && v != null ? String(v) : '—') },
    { key: '_id', label: 'Map Link', render: (_v, r) => <MapCell r={r as Att} /> },
    { key: 'address', label: 'Address', render: (v) => (v ? <span className="line-clamp-2 max-w-[260px] text-xs text-slate-600">{String(v)}</span> : <span className="text-slate-300">—</span>) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm outline-none focus:border-cyan-400" />
        </div>
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-cyan-300 hover:text-cyan-700"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
        <motion.span initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="ml-auto text-xs text-slate-500">{rows.length} check-ins · {fmtDate(date)}</motion.span>
      </div>
      {rows.length === 0 && !loading ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm"><Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" /><p className="text-sm text-slate-400">No attendance logged for this day.</p></div>
      ) : (
        <DataTable columns={cols} rows={rows as Record<string, unknown>[]} loading={loading} emptyText="No attendance." hideToolbar />
      )}
    </div>
  );
};

export const AttendancePage: React.FC<{ user: ErpUser; admin: boolean }> = ({ user, admin }) => {
  if (admin) return <AdminAttendance />;
  return <SelfAttendance user={user} />;
};
