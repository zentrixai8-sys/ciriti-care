import { LoadingSkeleton } from './LoadingSkeleton';
import { ClientHistoryButton } from './ClientVisitHistory';
import { VisitNameInput } from './VisitNameInput';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Sun, Moon, Plus, Search, Calendar, LayoutGrid, List as ListIcon, Users, Building2,
  ChevronRight, MapPin, ExternalLink, Navigation, Flag, CheckCircle2, Loader2, X,
  Clock, Trash2, Inbox, Map as MapIcon, Radio, Download, XCircle as XCircleIcon, Eye, Phone, User,
} from 'lucide-react';
import { erpApi, fmtDate, type ErpUser, type EmployeeOption } from './erpApi';
import { exportSheets } from './xlsxExport';
import { SalesLeadsPanel } from './SalesLeadsPanel';
import { TrackMap, type MapPoint } from './TrackMap';
import { CustomSelect } from './CustomSelect';
import { PaginationBar } from './PaginationBar';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmtTime = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

type Shift = 'morning' | 'evening';

interface Visit {
  _id?: string; employeeId?: string; employeeName?: string; salesPersonName?: string; empCode?: string;
  shift?: string; customerName?: string; doctorName?: string; city?: string; address?: string; purpose?: string; remark?: string; status?: string;
  departDateTime?: string | null; departMapLink?: string; departAddress?: string; departLatitude?: number | ''; departLongitude?: number | '';
  arriveDateTime?: string | null; arriveMapLink?: string; arriveAddress?: string; arriveLatitude?: number | ''; arriveLongitude?: number | '';
  outDateTime?: string | null; outMapLink?: string; outAddress?: string; outLatitude?: number | ''; outLongitude?: number | '';
  track?: { lat: number; lon: number; at?: string }[];
  travelDuration?: string; stayDuration?: string; createdAt?: string; date?: string;
  visitId?: string; personName?: string; contactNumber?: string; interested?: string; discussionPoint?: string; nextMeetingDate?: string; checkoutDateTime?: string | null;
  latitude?: number | ''; longitude?: number | '';
}

// "1h 5m" between two timestamps (used when a stored duration is missing).
const durBetween = (from?: string | null, to?: string | null): string => {
  if (!from || !to) return '';
  const m = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};
const LiveVisitDuration: React.FC<{ from: string }> = ({ from }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [from]);
  return <span className="tabular-nums">{durBetween(from, new Date(now).toISOString())}</span>;
};
const gmap = (lat?: number | '', lon?: number | ''): string =>
  lat !== '' && lon !== '' && lat != null && lon != null ? `https://www.google.com/maps?q=${lat},${lon}` : '';

interface Person { key: string; employeeId: string; name: string; visits: Visit[] }

// Capture browser geolocation + reverse-geocoded address.
// When required=true, rejects with a clear error if GPS is OFF or permission is denied.
function getLocation(required = false): Promise<{ latitude: number | ''; longitude: number | ''; address: string }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      if (required) return reject(new Error('GPS/Location is not supported on this device.'));
      return resolve({ latitude: '', longitude: '', address: '' });
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        if (required && (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0))) {
          return reject(new Error('Valid GPS location is required. Please turn ON GPS/Location and try again.'));
        }
        let address = '';
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat=${latitude}&lon=${longitude}`, { headers: { Accept: 'application/json' } });
          const j = await r.json();
          address = j?.display_name || '';
        } catch { /* ignore */ }
        resolve({ latitude, longitude, address });
      },
      (err) => {
        if (required) {
          const msg = err?.code === 1
            ? 'Location permission is required. Please turn ON GPS/Location and allow access to Check In / Check Out.'
            : 'Unable to fetch GPS location. Please turn ON location and try again.';
          return reject(new Error(msg));
        }
        resolve({ latitude: '', longitude: '', address: '' });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: required ? 0 : 60000 }
    );
  });
}

const initialsOf = (s: string) => (s || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

const STATUS_STYLE: Record<string, string> = {
  planned: 'bg-slate-100 text-slate-600',
  started: 'bg-sky-100 text-sky-700',
  arrived: 'bg-violet-100 text-violet-700',
  completed: 'bg-emerald-100 text-emerald-700',
};
const StatusChip: React.FC<{ s?: string }> = ({ s }) => (
  <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${STATUS_STYLE[s || ''] || 'bg-slate-100 text-slate-600'}`}>{s || 'planned'}</span>
);

const MapLink: React.FC<{ href?: string; label?: string }> = ({ href, label = 'Map' }) =>
  href ? (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-cyan-700 hover:border-cyan-300 hover:bg-cyan-50">
      <MapPin className="h-3 w-3" /> {label} <ExternalLink className="h-2.5 w-2.5" />
    </a>
  ) : <span className="text-slate-300 text-xs">—</span>;

// ───────────────────────── New Plan modal ─────────────────────────
const NewPlanModal: React.FC<{
  user: ErpUser; admin: boolean; shift: Shift; date: string; onClose: () => void; onSaved: () => void;
}> = ({ user, admin, shift: initialShift, date, onClose, onSaved }) => {
  const still = useReducedMotion();
  const [shift, setShift] = useState<Shift>(initialShift);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [employeeId, setEmployeeId] = useState(user.id || 'self');
  const [companies, setCompanies] = useState<{ name: string; address: string; doctorName: string }[]>([{ name: '', address: '', doctorName: '' }]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [markAsDone, setMarkAsDone] = useState(false);

  useEffect(() => {
    if (admin) erpApi.employees().then((r) => setEmployees(r.rows || [])).catch(() => { /* ignore */ });
  }, [admin]);

  const setRow = (i: number, patch: Partial<{ name: string; address: string; doctorName: string }>) =>
    setCompanies((p) => p.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  const addRow = () => setCompanies((p) => [...p, { name: '', address: '', doctorName: '' }]);
  const removeRow = (i: number) => setCompanies((p) => (p.length > 1 ? p.filter((_, idx) => idx !== i) : p));

  const save = async () => {
    const list = companies.map((c) => ({ name: c.name.trim(), doctorName: c.doctorName.trim(), city: c.address.trim(), address: c.address.trim() })).filter((c) => c.name);
    if (list.length === 0) { setMsg('Add at least one company.'); return; }
    setSaving(true); setMsg('');
    try {
      const selectedEmp = employees.find((e) => e._id === employeeId);
      const sName = selectedEmp ? selectedEmp.name : (user.name || user.email || 'Admin');
      const empIdToSend = (employeeId && employeeId !== 'self') ? employeeId : (user.id || '');
      await erpApi.createVisitPlan({
        employeeId: empIdToSend,
        shift,
        salesPersonName: sName,
        date,
        companies: list,
      });
      onSaved();
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed to save'); } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label="New Visit Plan"
        className="erp-form-theme flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[88vh]">
        <div className="erp-form-header flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${shift === 'morning' ? 'bg-amber-500' : 'bg-indigo-500'}`}>
              {shift === 'morning' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </span>
            <h3 className="text-lg font-bold text-slate-900">Visit Plan</h3>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>

        <div data-lenis-prevent className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* shift */}
          <div className="flex gap-2">
            {(['morning'] as const).map((s) => (
              <button key={s} onClick={() => setShift(s)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${shift === s ? (s === 'morning' ? 'bg-amber-500 text-white' : 'bg-indigo-500 text-white') : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {s === 'morning' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {s === 'morning' ? 'Morning' : 'Evening'}
              </button>
            ))}
          </div>

          {/* sales person */}
          {admin ? (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Sales Person</label>
                <span className="text-[11px] text-slate-500">Auto: <b className="text-slate-800">{user.name || user.email || 'You'}</b></span>
              </div>
              <CustomSelect value={employeeId} onChange={setEmployeeId}
                options={[
                  { value: user.id || 'self', label: `${user.name || user.email || 'Admin'} (Self)` },
                  ...employees.filter((e) => e._id !== user.id).map((e) => ({ value: e._id, label: `${e.name}${e.empCode ? ` (${e.empCode})` : ''}` })),
                ]} />
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">Sales person: <b className="text-slate-900">{user.name || user.email}</b></div>
          )}

          {/* companies */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Planned company visits</label>
              <span className="text-[11px] text-slate-400">{companies.filter((c) => c.name.trim()).length} added</span>
            </div>
            <div className="space-y-2">
              {companies.map((c, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-slate-50 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                  <VisitNameInput kind="company" value={c.name} onChange={(name) => setRow(i, { name })} onSelect={(match) => setRow(i, { name: match.name, ...(match.address ? { address: match.address } : {}), ...(match.doctorName ? { doctorName: match.doctorName } : {}) })} className="col-start-1 row-start-1" />
                  <VisitNameInput kind="doctor" value={c.doctorName} company={c.name} onChange={(doctorName) => setRow(i, { doctorName })} onSelect={(match) => setRow(i, { doctorName: match.doctorName, ...(!c.name && match.name ? { name: match.name } : {}), ...(!c.address && match.address ? { address: match.address } : {}) })} className="col-start-1 row-start-2 sm:col-start-2 sm:row-start-1" />
                  <input value={c.address} onChange={(e) => setRow(i, { address: e.target.value })} placeholder="Address"
                    className="col-start-1 row-start-3 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base outline-none focus:border-cyan-400 sm:col-span-2 sm:row-start-2 sm:text-sm" />
                  <button onClick={() => removeRow(i)} aria-label="Remove company" className="col-start-2 row-start-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 sm:col-start-3"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <button onClick={addRow} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-cyan-400 hover:text-cyan-700"><Plus className="h-3.5 w-3.5" /> Add company</button>
          </div>

          {/* mark as done */}
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <input type="checkbox" checked={markAsDone} onChange={(e) => setMarkAsDone(e.target.checked)} className="h-4 w-4 cursor-pointer accent-amber-500" />
            <span className="text-sm font-semibold text-slate-700">Mark plan as done</span>
          </label>

          {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{msg}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4">
          <button onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={save} disabled={saving}
            className="erp-form-primary inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-colors hover:from-amber-400 hover:to-orange-400 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {markAsDone ? 'Save & Mark Done' : 'Save plan'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Build map markers + route path (depart → track pings → reached → finished) for a visit.
const toNum = (v: unknown): number | null => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : null; };
function pointsOf(v: Visit): { markers: MapPoint[]; path: MapPoint[] } {
  const mk = (lat: unknown, lon: unknown, label: string, color: string): MapPoint | null => {
    const la = toNum(lat), lo = toNum(lon);
    return la != null && lo != null && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lon: lo, label, color } : null;
  };
  const d = mk(v.departLatitude, v.departLongitude, 'Departed', '#0ea5e9');
  const a = mk(v.arriveLatitude, v.arriveLongitude, 'Reached', '#8b5cf6');
  const o = mk(v.outLatitude, v.outLongitude, 'Finished', '#10b981');
  const markers = [d, a, o].filter(Boolean) as MapPoint[];
  const track = (v.track || [])
    .map((t) => ({ lat: Number(t.lat), lon: Number(t.lon) }))
    .filter((t) => isFinite(t.lat) && isFinite(t.lon)) as MapPoint[];
  const path = [d, ...track, a, o].filter(Boolean) as MapPoint[];
  return { markers, path };
}

// ───────────────────────── Person detail modal (GPS execution) ─────────────────────────
const DetailModal: React.FC<{ person: Person; shift: Shift; onClose: () => void; onChanged: () => void }> = ({ person, shift, onClose, onChanged }) => {
  const still = useReducedMotion();
  const [busyId, setBusyId] = useState('');
  const [msg, setMsg] = useState('');
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const [liveId, setLiveId] = useState('');
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [checkoutSaving, setCheckoutSaving] = useState(false);
  const [checkoutData, setCheckoutData] = useState({ personName: '', contactNumber: '', purpose: '', interested: '', discussionPoint: '', nextMeetingDate: '' });
  const watchRef = useRef<number | null>(null);
  const lastPingRef = useRef(0);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id); setMsg('');
    try { await fn(); onChanged(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed'); } finally { setBusyId(''); }
  };
  const depart = (id: string) => act(id, async () => {
    const loc = await getLocation(true);
    return erpApi.departVisitPlan(id, loc);
  });
  const openCheckout = (id: string) => {
    setCheckoutId(id);
    setMsg('');
    setCheckoutData({ personName: '', contactNumber: '', purpose: '', interested: '', discussionPoint: '', nextMeetingDate: '' });
  };
  const finishVisit = async (id: string, data: typeof checkoutData) => {
    setCheckoutSaving(true);
    setBusyId(id); setMsg('');
    try {
      const location = await getLocation(true);
      await erpApi.saveVisitCheckout({
        visitId: id,
        personName: data.personName,
        contactNumber: data.contactNumber,
        purpose: data.purpose,
        interested: data.interested,
        discussionPoint: data.discussionPoint,
        nextMeetingDate: data.nextMeetingDate,
        latitude: location.latitude,
        longitude: location.longitude,
        address: location.address,
      });
      setCheckoutId(null);
      onClose();
      onChanged();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed');
    } finally {
      setCheckoutSaving(false);
      setBusyId('');
    }
  };

  // Keep GPS updates at most once per minute to limit transfer and reloads.
  const stopLive = () => {
    if (watchRef.current != null && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null; setLiveId('');
  };
  const startLive = (id: string) => {
    if (!('geolocation' in navigator)) { setMsg('Geolocation is not supported on this device.'); return; }
    stopLive();
    setLiveId(id);
    setOpenMap((p) => ({ ...p, [id]: true }));
    lastPingRef.current = 0;
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastPingRef.current < 60000) return;
        lastPingRef.current = now;
        erpApi.pingTrack(id, { latitude: pos.coords.latitude, longitude: pos.coords.longitude }).then(onChanged).catch(() => { /* ignore */ });
      },
      () => { /* ignore position errors */ },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
  };
  useEffect(() => () => stopLive(), []); // eslint-disable-line react-hooks/exhaustive-deps

  if (checkoutSaving) return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div role="status" aria-live="polite" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-700 shadow-xl">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" /> Completing checkout…
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label="Visit details"
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#f5f6f8] shadow-[0_32px_100px_-20px_rgba(15,23,42,0.6)] sm:max-h-[88vh]">
        <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#20242c] via-[#292d35] to-[#4b4531] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f6d55c] text-base font-bold text-[#292d35] shadow-sm shadow-black/20 ring-2 ring-white/5">{initialsOf(person.name)}</span>
            <div>
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#f6d55c]">Field visits / {shift}</p>
              <h3 className="break-words text-base font-semibold tracking-tight text-white sm:text-lg">{person.name}</h3>
              <p className="mt-0.5 text-[11px] text-slate-300">{person.visits.length} visit{person.visits.length > 1 ? 's' : ''} on this plan</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close visit details" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white transition-colors hover:bg-white/20"><X className="h-5 w-5" /></button>
        </div>

        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4">
          {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{msg}</p>}

          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold text-slate-700">Company visits</h3>
            <span className="flex h-6 min-w-6 items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-700">{person.visits.length}</span>
          </div>

          <div className="space-y-2">
            {person.visits.map((v, idx) => (
              <div key={v._id} className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-slate-50/80 p-3 shadow-[0_2px_4px_rgba(15,23,42,0.02),0_8px_24px_-18px_rgba(15,23,42,0.25)] sm:p-3.5">
                <div aria-hidden="true" className={`absolute inset-y-4 left-0 w-[2px] rounded-r-full ${v.status === 'completed' ? 'bg-emerald-500/70' : v.status === 'planned' ? 'bg-amber-400/80' : 'bg-sky-500/70'}`} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-slate-100 text-xs font-semibold tabular-nums text-slate-500 shadow-[inset_0_1px_0_white]">{String(idx + 1).padStart(2, '0')}</span>
                      <div className="min-w-0">
                        <h4 className="break-words text-sm font-semibold tracking-tight text-slate-900">{v.customerName}</h4><div className="mt-2"><ClientHistoryButton visitId={v._id} clientName={v.customerName} /></div>{v.doctorName && <p className="mt-1 break-words text-xs text-slate-600">Doctor: {v.doctorName}</p>}
                        {(v.address || v.city) && (
                          <div className="mt-0.5 flex items-start gap-1 text-xs leading-5 text-slate-500">
                            <MapPin className="mt-1 h-3 w-3 shrink-0 text-slate-400" /> <span className="break-words">{v.address || v.city}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {(() => {
                      const gpsUrl =
                        v.arriveMapLink ||
                        v.outMapLink ||
                        v.departMapLink ||
                        gmap(v.arriveLatitude, v.arriveLongitude) ||
                        gmap(v.departLatitude, v.departLongitude) ||
                        gmap(v.outLatitude, v.outLongitude);
                      return gpsUrl ? (
                        <a href={gpsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:text-emerald-700">
                          <MapIcon className="h-3 w-3" /> GPS Location
                        </a>
                      ) : null;
                    })()}
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-[10px] font-semibold ${v.status === 'completed' ? 'border-emerald-200/70 bg-emerald-50 text-emerald-700' : v.status === 'planned' ? 'border-amber-200/70 bg-amber-50 text-amber-700' : 'border-sky-200/70 bg-sky-50 text-sky-700'}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {v.status === 'started' || v.status === 'arrived' ? 'In progress' : v.status === 'completed' ? 'Completed' : 'Planned'}
                    </span>
                  </div>
                </div>

                {v.status !== 'completed' && (
                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                    {v.departDateTime && (
                      <span className="mr-auto inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Checked in <span className="font-semibold tabular-nums text-slate-700">{fmtTime(v.departDateTime)}</span>
                      </span>
                    )}
                    {v.status === 'planned' && (
                      <button onClick={() => depart(v._id!)} disabled={busyId === v._id}
                        className="inline-flex min-h-10 sm:min-h-8 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-sky-600 to-blue-600 px-3 py-2 sm:py-1.5 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition-colors hover:from-sky-500 disabled:opacity-60 sm:w-auto">
                        {busyId === v._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                        Check In
                      </button>
                    )}
                    {(v.status === 'arrived' || v.status === 'started') && (
                      <button onClick={() => openCheckout(v._id!)} className="inline-flex min-h-10 sm:min-h-8 w-full items-center justify-center gap-2 rounded-lg border border-emerald-800/20 bg-gradient-to-b from-emerald-600 to-emerald-700 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_3px_rgba(4,120,87,0.12)] transition-colors hover:from-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:w-auto">
                        <CheckCircle2 className="h-3 w-3" /> Check Out
                      </button>
                    )}
                  </div>
                )}
                {v.status === 'completed' && (() => {
                  const outAt = v.outDateTime || v.checkoutDateTime;
                  // Stay = Check In → Check Out, so it matches the two times shown on the card.
                  const stay = durBetween(v.departDateTime, outAt) || v.stayDuration;
                  const short = (d?: string) => (d ? d.replace(/^0h /, '') : '—');
                  const purposeTone: Record<string, string> = {
                    'Collection': 'bg-amber-50 text-amber-700',
                    'New Lead': 'bg-sky-50 text-sky-700',
                    'Follow Up': 'bg-violet-50 text-violet-700',
                  };
                  const inMap = v.departMapLink || gmap(v.departLatitude, v.departLongitude);
                  const outMap = v.outMapLink || gmap(v.outLatitude, v.outLongitude);
                  const pin = (href: string) => href ? (
                    <a href={href} target="_blank" rel="noreferrer" title="Open in Maps"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-cyan-50 hover:text-[#2b2b2b] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                      <MapPin className="h-3 w-3" />
                    </a>
                  ) : null;
                  return (
                    <div className="mt-3 rounded-2xl bg-gradient-to-br from-white to-slate-50 p-3 text-xs shadow-sm ring-1 ring-slate-200/70">
                      {/* check in ─── stayed ─── check out */}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-sky-600">Check In</div>
                            <div className="text-sm font-bold text-slate-900">{fmtTime(v.departDateTime)}</div>
                          </div>
                          {pin(inMap)}
                        </div>
                        <div className="flex flex-1 items-center gap-1.5">
                          <span className="h-px flex-1 bg-gradient-to-r from-sky-200 to-emerald-200" />
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            <Clock className="h-3 w-3" /> {short(stay)}
                          </span>
                          <span className="h-px flex-1 bg-gradient-to-r from-emerald-200 to-emerald-300" />
                        </div>
                        <div className="flex items-center gap-2">
                          {pin(outMap)}
                          <div className="text-right">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-600">Check Out</div>
                            <div className="text-sm font-bold text-slate-900">{fmtTime(outAt)}</div>
                          </div>
                        </div>
                      </div>

                      {/* meeting details */}
                      <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-white p-2.5 ring-1 ring-slate-100">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2b2b2b] to-black text-[11px] font-bold text-white">
                          {initialsOf(v.personName || '?')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                            <div className="min-w-0">
                              <div className="break-words text-sm font-bold text-slate-900">{v.personName || '—'}</div>
                              {v.contactNumber && <a href={`tel:${v.contactNumber}`} className="break-words text-[11px] font-medium text-cyan-700 hover:underline">{v.contactNumber}</a>}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                              {(v.interested === 'yes' || v.interested === 'no') && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${v.interested === 'yes' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{v.interested === 'yes' ? 'Interested' : 'Not interested'}</span>}
                              {v.purpose && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${purposeTone[v.purpose] || 'bg-slate-100 text-slate-700'}`}>{v.purpose}</span>}
                            </div>
                          </div>
                          {v.nextMeetingDate && <p className="mt-2 text-xs font-semibold text-amber-900">Next meeting: {fmtDate(v.nextMeetingDate)}</p>}{v.discussionPoint && <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-600">{v.discussionPoint}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Checkout Modal */}
      <AnimatePresence>
        {checkoutId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCheckoutId(null)}
            className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
            <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE }} onClick={(e) => e.stopPropagation()}
              className="erp-form-theme flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-3xl">
              <div className="erp-form-header flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">
                <h3 className="text-lg font-bold text-slate-900">Checkout Visit</h3>
                <button onClick={() => setCheckoutId(null)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
              </div>
              <div data-lenis-prevent className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                {msg && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{msg}</p>}
                <div>
                  <label className="text-xs font-semibold text-slate-600">Person Name *</label>
                  <input value={checkoutData.personName} onChange={(e) => setCheckoutData((p) => ({ ...p, personName: e.target.value }))} placeholder="Name of person met"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base outline-none focus:border-cyan-400 sm:text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Contact Number *</label>
                  <input value={checkoutData.contactNumber} onChange={(e) => setCheckoutData((p) => ({ ...p, contactNumber: e.target.value }))} placeholder="Phone number" type="tel" inputMode="tel"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base outline-none focus:border-cyan-400 sm:text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Meeting Purpose *</label>
                  <CustomSelect value={checkoutData.purpose} onChange={(val) => setCheckoutData((p) => ({ ...p, purpose: val }))}
                    placeholder="Select purpose"
                    options={[
                      { value: 'Collection', label: 'Collection' },
                      { value: 'New Lead', label: 'New Lead' },
                      { value: 'Follow Up', label: 'Follow Up' },
                    ]}
                    className="mt-1 w-full" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Interested *</label>
                  <CustomSelect value={checkoutData.interested} onChange={(val) => setCheckoutData((p) => ({ ...p, interested: val }))}
                    placeholder="Select interest"
                    options={[
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                    ]}
                    className="mt-1 w-full" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Discussion Point</label>
                  <textarea value={checkoutData.discussionPoint} onChange={(e) => setCheckoutData((p) => ({ ...p, discussionPoint: e.target.value }))} placeholder="Any discussion points or notes..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base outline-none focus:border-cyan-400 sm:text-sm" rows={3} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="next-meeting-date" className="text-xs font-semibold text-slate-600">Next Meeting Date <span className="font-normal">(optional)</span></label>
                  <input id="next-meeting-date" type="date" value={checkoutData.nextMeetingDate} min={new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())} onChange={event => setCheckoutData(previous => ({ ...previous, nextMeetingDate: event.target.value }))} className="min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-800 outline-none focus:border-amber-600 sm:text-sm" />
                  <p className="text-xs leading-5 text-slate-600">A follow-up visit for this client will appear in Visit Plans on this date.</p>
                </div>
                {msg && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{msg}</p>}

              </div>
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4">
                <button onClick={() => setCheckoutId(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
                <button onClick={() => finishVisit(checkoutId!, checkoutData)} disabled={!checkoutData.personName || !checkoutData.contactNumber || !checkoutData.purpose || !checkoutData.interested || busyId === checkoutId ? true : false}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition-colors hover:from-emerald-400 hover:to-green-400 disabled:opacity-60">
                  {busyId === checkoutId ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Complete Visit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ───────────────────────── Stat card ─────────────────────────
const StatCard: React.FC<{ label: string; value: React.ReactNode; icon: React.ComponentType<{ className?: string; onClick?: () => void }>; accent: string; tint: string; className?: string; onClick?: () => void }> = ({ label, value, icon: Icon, accent, tint, className = '', onClick }) => {
  const Container = onClick ? 'button' : 'div';
  return (
  <Container onClick={onClick} type={onClick ? 'button' : undefined} className={`w-full text-left ${onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400' : ''} group relative overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-br from-white/95 to-white/60 px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_4px_18px_-12px_rgba(15,23,42,0.18)] backdrop-blur-sm transition-shadow hover:shadow-[0_8px_24px_-14px_rgba(15,23,42,0.25)] ${className}`}>
    <span aria-hidden="true" className={`absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full ${accent}`} />
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500 sm:text-[11px]">{label}</p>
        <p className={`break-words font-semibold leading-tight tracking-tight text-[#1f1f1f] tabular-nums ${label === 'Selected Date' ? 'text-xl sm:text-2xl' : 'text-[28px]'}`}>{value}</p>
      </div>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${tint} ring-1 ring-inset ring-white/60`}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
  </Container>
);
};

// ───────────────────────── Main page ─────────────────────────
export const SalesPage: React.FC<{ user: ErpUser; admin: boolean; initialTab?: 'summary' | 'all' | 'interested' | 'lost'; openNewPlan?: boolean; onNewPlanOpened?: () => void }> = ({ user, admin, initialTab, openNewPlan, onNewPlanOpened }) => {
  const still = useReducedMotion();
  const [shift, setShift] = useState<Shift>('morning');
  const [live, setLive] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [query, setQuery] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);
  const [mapPersonKey, setMapPersonKey] = useState<string | null>(null);
  useEffect(() => {
    if (!admin) return;
    let active = true;
    erpApi.employees().then(({ rows }) => { if (active) setEmployeeOptions(rows || []); }).catch(() => {});
    return () => { active = false; };
  }, [admin]);
  const [tab, setTab] = useState<'summary' | 'all' | 'interested' | 'lost'>(initialTab || 'summary');
  useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
  const [layout, setLayout] = useState<'grid' | 'list'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches ? 'list' : 'grid',
  );
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [planOpen, setPlanOpen] = useState(false);
  useEffect(() => {
    if (openNewPlan) {
      setPlanOpen(true);
      onNewPlanOpened?.();
    }
  }, [openNewPlan, onNewPlanOpened]);
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState('');
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 15;
  useEffect(() => { setPage(1); }, [query, date, shift, live, tab, employeeFilter]);

  // Export every checked-out visit for the selected date's month, including the Interested answer.
  const exportVisits = async () => {
    if (exporting) return;
    setExporting(true); setExportMsg('');
    try {
      const [y, m] = date.split('-').map(Number);
      const from = `${y}-${String(m).padStart(2, '0')}-01`;
      const last = new Date(y, m, 0).getDate();
      const to = `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
      const res = await erpApi.visitsRange(from, to, admin ? undefined : user.id || undefined);
      const all = (Array.isArray(res?.rows) ? res.rows : []) as Visit[];
      const rows = all.filter((v) => v.customerName && (v.personName || v.outDateTime));
      if (!rows.length) { setExportMsg('No completed visits to export for this month.'); return; }
      const interestLabel = (v: string | undefined) => v === 'yes' ? 'Yes' : v === 'no' ? 'No' : 'Not recorded';
      const dt = (v?: string | null) => v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      const header = ['Date', 'Sales Person', 'Emp Code', 'Company', 'Doctor / Dept', 'Person Met', 'Contact Number', 'Purpose', 'Interested', 'Discussion Point', 'Next Meeting', 'Checked In', 'Checked Out', 'City', 'Status'];
      const body = rows.map((v) => [
        fmtDate(v.date || v.createdAt), v.salesPersonName || v.employeeName || '', v.empCode || '',
        v.customerName || '', v.doctorName || '', v.personName || '', v.contactNumber || '',
        v.purpose || '', interestLabel(v.interested), v.discussionPoint || '', v.nextMeetingDate || '',
        dt(v.arriveDateTime || v.departDateTime), dt(v.outDateTime || v.checkoutDateTime), v.city || '', v.status || '',
      ]);
      await exportSheets(`Visits-${from}-to-${to}.xlsx`, [{ name: 'Visits', rows: [header, ...body] }]);
    } catch (e) {
      setExportMsg(e instanceof Error ? e.message : 'Could not export visits.');
    } finally {
      setExporting(false);
    }
  };

  const load = () => {
    setLoading(true);
    const vReq = erpApi.visits(date, admin ? undefined : user.id || undefined);
    vReq.then((vRes) => {
      const all = Array.isArray(vRes?.rows) ? (vRes.rows as Visit[]) : [];
      // Older checkouts were saved as a separate doc pointing at the plan via `visitId` —
      // fold those details into their visit instead of showing them as their own card.
      const legacy = all.filter((r) => r.visitId && !r.customerName);
      const rows = all.filter((r) => !(r.visitId && !r.customerName)).map((v) => {
        const c = legacy.find((l) => l.visitId === v._id);
        if (!c) return v;
        return {
          ...v,
          personName: v.personName || c.personName,
          contactNumber: v.contactNumber || c.contactNumber,
          purpose: v.purpose || c.purpose,
          discussionPoint: v.discussionPoint || c.discussionPoint,
          outDateTime: v.outDateTime || c.checkoutDateTime,
          outAddress: v.outAddress || c.address,
          outLatitude: v.outLatitude === '' ? c.latitude : v.outLatitude ?? c.latitude,
          outLongitude: v.outLongitude === '' ? c.longitude : v.outLongitude ?? c.longitude,
        };
      });
      setVisits(rows);
    }).catch(() => setVisits([])).finally(() => setLoading(false));
  };
  useEffect(load, [date, admin, user.id]);

  // Approved leaves — sales persons on leave for the selected date get an "On Leave" card.
  const [leaves, setLeaves] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    erpApi.leaves(admin ? undefined : user.id || undefined)
      .then((r) => setLeaves(Array.isArray(r.rows) ? r.rows : []))
      .catch(() => setLeaves([]));
  }, [admin, user.id]);

  const markFollowUpDone = async (id: string) => {
    try {
      await erpApi.updateFollowUp(id, 'completed');
      load();
    } catch (e) {
      console.error('Failed to mark as done:', e);
    }
  };

  // filter by shift (or live = checked in, not yet checked out) + search
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = live
      ? visits.filter((v) => v.status === 'started' || v.status === 'arrived')
      : visits.filter((v) => (v.shift || 'morning') === shift);
    return base.filter((v) => {
      if (admin && employeeFilter && v.employeeId !== employeeFilter) return false;
      if (!q) return true;
      return [v.employeeName, v.salesPersonName, v.doctorName, v.customerName, v.city, v.address, v.arriveAddress, v.departAddress]
        .some((x) => x && String(x).toLowerCase().includes(q));
    });
  }, [visits, shift, live, query, admin, employeeFilter]);

  const persons = useMemo<Person[]>(() => {
    const map = new Map<string, Person>();
    for (const v of filtered) {
      const key = v.employeeId || v.salesPersonName || '—';
      if (!map.has(key)) map.set(key, { key, employeeId: v.employeeId || '', name: v.employeeName || v.salesPersonName || 'Unknown', visits: [] });
      map.get(key)!.visits.push(v);
    }
    return [...map.values()].sort((a, b) => b.visits.length - a.visits.length);
  }, [filtered]);

  const detailPerson = detailKey ? persons.find((p) => p.key === detailKey) || null : null;

  const mapPerson = admin && mapPersonKey ? persons.find(person => person.key === mapPersonKey) : null;
  const visitLocations = mapPerson ? visits.filter(visit => (visit.employeeId || visit.salesPersonName || '—') === mapPerson.key).map(visit => {
    const { markers, path } = pointsOf(visit);
    return { path, markers: markers.map(marker => ({ ...marker, label: (visit.customerName || 'Visit') + ' — ' + marker.label })) };
  }) : [];
  const locationMarkers = visitLocations.flatMap(location => location.markers);
  const filterChoices = new Map(employeeOptions.map(employee => [employee._id, employee.name + (employee.empCode ? ' (' + employee.empCode + ')' : '')]));
  visits.forEach(visit => {
    if (visit.employeeId && !filterChoices.has(visit.employeeId)) filterChoices.set(visit.employeeId, visit.employeeName || visit.salesPersonName || 'Employee');
  });

  // employeeId → approved leave covering the selected date (compared as local YYYY-MM-DD)
  const leaveByEmp = useMemo(() => {
    const day = (v: unknown) => { const d = new Date(v as string); return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA'); };
    const m = new Map<string, Record<string, unknown>>();
    for (const l of leaves) {
      if (String(l.status || '').toLowerCase() !== 'approved') continue;
      const from = day(l.fromDate), to = day(l.toDate) || from;
      if (from && from <= date && date <= to) m.set(String(l.employeeId), l);
    }
    return m;
  }, [leaves, date]);
  // On-leave people who have no visit card of their own (search applies to their name)
  const leaveOnly = useMemo(() => {
    if (live) return [];
    const q = query.trim().toLowerCase();
    return [...leaveByEmp.entries()]
      .filter(([id]) => !admin || !employeeFilter || id === employeeFilter)
      .filter(([id]) => !persons.some((p) => p.employeeId === id))
      .filter(([, l]) => !q || String(l.employeeName || '').toLowerCase().includes(q));
  }, [leaveByEmp, persons, live, query, admin, employeeFilter]);
  const leaveTitle = (l: Record<string, unknown>) => (l.halfDay ? 'Half Day Leave' : 'On Leave');
  const leaveType = (l: Record<string, unknown>) => `${String(l.type || 'Leave')}${l.halfDay ? ` · ${String(l.session || 'First Half')}` : ''}`;
  const leaveRange = (l: Record<string, unknown>) => {
    const f = fmtDate(l.fromDate), t = fmtDate(l.toDate);
    return f === t ? f : `${f} → ${t}`;
  };

  const totalCompanies = filtered.length;
  const activeExecs = persons.length;
  const morning = shift === 'morning';
  const headAccent = morning ? 'from-amber-400 to-orange-500' : 'from-indigo-400 to-violet-600';

  return (
    <div className="sales-followup-page w-full min-w-0 max-w-full space-y-3 [overflow-wrap:anywhere] sm:space-y-5">
      {/* Banner */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
        className={`relative overflow-hidden rounded-2xl border border-amber-100 sm:rounded-3xl bg-gradient-to-r ${morning ? 'from-amber-50 via-orange-50 to-white' : 'from-indigo-50 via-violet-50 to-white'} p-3.5 shadow-sm sm:p-6`}>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className={`flex h-10 w-10 shrink-0 items-center sm:h-12 sm:w-12 justify-center rounded-2xl bg-gradient-to-br ${headAccent} text-white shadow-lg`}>
            {morning ? <Sun className="h-5 w-5 sm:h-6 sm:w-6" /> : <Moon className="h-5 w-5 sm:h-6 sm:w-6" />}
          </span>
          <div className="min-w-0 flex-1 sm:flex-none">
            <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-2xl">Visit Plans</h2>
            <p className="mt-0.5 text-xs leading-4 text-slate-500 sm:text-sm">Sales team daily planned company visits &amp; follow ups</p>
          </div>
          <button onClick={() => setPlanOpen(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 sm:ml-auto sm:w-auto text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-colors hover:from-amber-400 hover:to-orange-400">
            <Plus className="h-4 w-4" /> New Visit Plan
          </button>
        </div>
      </motion.div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/70 bg-white p-2.5 sm:gap-3 sm:p-3 shadow-sm">
        <div className="relative w-full min-w-0 sm:w-auto sm:min-w-[220px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search sales person, company name, address…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-3 text-base outline-none sm:text-sm focus:border-cyan-400 focus:bg-white" />
        </div>
        <div className="relative min-w-0 flex-1 sm:flex-none">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-base font-semibold sm:w-auto sm:text-sm text-slate-700 shadow-sm outline-none focus:border-cyan-400" />
        </div>
        {admin && <div className="min-w-44 flex-1 sm:flex-none"><CustomSelect ariaLabel="Filter by salesperson" value={employeeFilter} onChange={setEmployeeFilter} options={[{ value: '', label: 'All salespeople' }, ...Array.from(filterChoices, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))]} /></div>}
        {/* morning / live meeting toggle */}
        <div className="flex w-full rounded-xl bg-slate-100 p-1 sm:inline-flex sm:w-auto">
          <button onClick={() => { setShift('morning'); setLive(false); }}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs font-bold transition-colors sm:flex-none ${!live ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            <Sun className="h-3.5 w-3.5" /> Morning
          </button>
          <button onClick={() => setLive(true)}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs font-bold transition-colors sm:flex-none ${live ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            Live Meeting
          </button>
        </div>
        {/* summary / all toggle */}
        <div className="flex flex-1 rounded-xl bg-slate-100 p-1 sm:inline-flex sm:flex-none">
          <button onClick={() => setTab('summary')} className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs font-bold transition-colors sm:flex-none ${tab === 'summary' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Users className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Sales Person</span> Summary</button>
          <button onClick={() => setTab('all')} className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs font-bold transition-colors sm:flex-none ${tab === 'all' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Building2 className="h-3.5 w-3.5" /> <span className="whitespace-nowrap">All Plans ({totalCompanies})</span></button>
        </div>
        {/* interested / lost leads toggle */}
        <div className="flex flex-1 rounded-xl bg-slate-100 p-1 sm:inline-flex sm:flex-none">
          <button onClick={() => setTab('interested')} className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs font-bold transition-colors sm:flex-none ${tab === 'interested' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><CheckCircle2 className="h-3.5 w-3.5" /> <span className="whitespace-nowrap">Interested</span></button>
          <button onClick={() => setTab('lost')} className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs font-bold transition-colors sm:flex-none ${tab === 'lost' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><XCircleIcon className="h-3.5 w-3.5" /> <span className="whitespace-nowrap">Lost Leads</span></button>
        </div>
        {/* grid / list toggle */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button onClick={() => setLayout('grid')} className={`rounded-lg p-1.5 transition-colors ${layout === 'grid' ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><LayoutGrid className="h-4 w-4" /></button>
          <button onClick={() => setLayout('list')} className={`rounded-lg p-1.5 transition-colors ${layout === 'list' ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><ListIcon className="h-4 w-4" /></button>
        </div>
        {/* export this month's visits */}
        <button onClick={exportVisits} disabled={exporting} title="Export this month's visits to Excel"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60">
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          <span>Export</span>
        </button>
      </div>
      {exportMsg && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">{exportMsg}</p>}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <StatCard onClick={() => setTab('all')} label="Total Companies Planned" value={totalCompanies} icon={Building2} accent="bg-orange-500" tint="bg-amber-100 text-amber-600" />
        <StatCard onClick={() => setTab('summary')} label="Active Sales Executives" value={activeExecs} icon={Users} accent="bg-sky-500" tint="bg-sky-100 text-sky-600" />
        <StatCard label="Selected Date" value={<span className="text-emerald-600">{date.split('-').reverse().join('-')}</span>} icon={Calendar} accent="bg-emerald-500" tint="bg-emerald-100 text-emerald-600" className="col-span-2 sm:col-span-1" />
      </div>

      {/* Body */}
      {tab === 'interested' || tab === 'lost' ? (
        <SalesLeadsPanel type={tab} layout={layout} query={query} employeeId={admin ? employeeFilter || undefined : user.id || undefined} onChanged={load} />
      ) : loading ? <LoadingSkeleton layout="cards" rows={3} label="Loading visit plans" /> : totalCompanies === 0 && (leaveOnly.length === 0 || tab === 'all') ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white px-3 py-8 text-center sm:py-16 shadow-sm">
          <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-400">{live ? 'No one is in a live meeting right now.' : `No ${shift} plans for this day.`}</p>
          <button onClick={() => setPlanOpen(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-400"><Plus className="h-3.5 w-3.5" /> Create a plan</button>
        </div>
      ) : tab === 'summary' && layout === 'list' ? (
        // Sales person summary — table view
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Sales Person</th>
                  <th className="px-4 py-3 font-semibold">Planned Companies</th>
                  <th className="px-4 py-3 text-center font-semibold">Total</th>
                  <th className="px-4 py-3 text-center font-semibold">Done</th>
                  <th className="px-4 py-3 text-center font-semibold">Pending</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {persons.map((p) => {
                  const done = p.visits.filter((v) => v.status === 'completed').length;
                  const inMeeting = p.visits.some((v) => v.status === 'started' || v.status === 'arrived');
                  const leave = live ? undefined : leaveByEmp.get(p.employeeId);
                  const status = leave
                    ? <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600 ring-1 ring-red-200">{leaveTitle(leave)}</span>
                    : inMeeting
                      ? <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" /> In Meeting</span>
                      : done === p.visits.length
                        ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">All Done</span>
                        : <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">Pending</span>;
                  return (
                    <tr key={p.key} onClick={() => setDetailKey(p.key)} className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-amber-50/40">
                      <td data-label="Sales Person" className="px-4 py-3"><div className="erp-mobile-value">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2b2b2b] to-black text-[11px] font-bold text-white">{initialsOf(p.name)}</span>
                          <span className="font-semibold text-slate-800">{p.name}</span>
                        </div>
                      </div></td>
                      <td data-label="Planned Companies" className="max-w-[280px] px-4 py-3 text-slate-600"><div className="erp-mobile-value">
                        <div className="truncate">{p.visits.map((v) => v.customerName).join(', ')}</div>
                      </div></td>
                      <td data-label="Total" className="px-4 py-3 text-center font-semibold text-slate-800"><div className="erp-mobile-value">{p.visits.length}</div></td>
                      <td data-label="Done" className="px-4 py-3 text-center font-semibold text-emerald-600"><div className="erp-mobile-value">{done}</div></td>
                      <td data-label="Pending" className="px-4 py-3 text-center font-semibold text-amber-600"><div className="erp-mobile-value">{p.visits.length - done}</div></td>
                      <td data-label="Status" className="px-4 py-3"><div className="erp-mobile-value">{status}</div></td>
                      <td data-label="Action" className="px-4 py-3 text-right"><div className="erp-mobile-value">
                        {admin && <button type="button" onClick={event => { event.stopPropagation(); setMapPersonKey(p.key); }} className="mr-3 min-h-9 font-semibold text-cyan-800">Visit locations</button>}
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700">View <ChevronRight className="h-3.5 w-3.5" /></span>
                      </div></td>
                    </tr>
                  );
                })}
                {leaveOnly.map(([id, l]) => (
                  <tr key={`leave-${id}`} className="border-b border-slate-50 last:border-0">
                    <td data-label="Sales Person" className="px-4 py-3"><div className="erp-mobile-value">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-400 to-slate-500 text-[11px] font-bold text-white">{initialsOf(String(l.employeeName || '?'))}</span>
                        <span className="font-semibold text-slate-800">{String(l.employeeName || l.empCode || 'Unknown')}</span>
                      </div>
                    </div></td>
                    <td data-label="Planned Companies" className="px-4 py-3 text-slate-400"><div className="erp-mobile-value">{leaveType(l)} · {leaveRange(l)}</div></td>
                    <td data-label="Total" className="px-4 py-3 text-center text-slate-400"><div className="erp-mobile-value">—</div></td>
                    <td data-label="Done" className="px-4 py-3 text-center text-slate-400"><div className="erp-mobile-value">—</div></td>
                    <td data-label="Pending" className="px-4 py-3 text-center text-slate-400"><div className="erp-mobile-value">—</div></td>
                    <td data-label="Status" className="px-4 py-3"><div className="erp-mobile-value"><span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600 ring-1 ring-red-200">{leaveTitle(l)}</span></div></td>
                    <td data-label="Action" className="px-4 py-3"><div className="erp-mobile-value">—</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'summary' ? (
        <div className={layout === 'grid' ? 'grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
          {leaveOnly.map(([id, l]) => (
            <motion.div key={`leave-${id}`} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}
              className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-400 to-slate-500 text-sm font-bold text-white">{initialsOf(String(l.employeeName || '?'))}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold text-slate-900">{String(l.employeeName || l.empCode || 'Unknown')}</div>
                  <div className="flex items-center gap-1 text-xs text-slate-400"><Calendar className="h-3 w-3" /> {date.split('-').reverse().join('-')}</div>
                </div>
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 ring-1 ring-red-200">{leaveTitle(l)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2.5 ring-1 ring-red-200">
                <span className="flex items-center gap-2 text-sm font-bold text-red-600"><span className="h-1.5 w-1.5 rounded-full bg-red-500" /> {leaveTitle(l)}</span>
                <span className="text-[11px] font-semibold text-red-500">{leaveType(l)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="truncate">{l.reason ? String(l.reason) : 'Approved leave'}</span>
                <span className="shrink-0">{leaveRange(l)}</span>
              </div>
            </motion.div>
          ))}
          {persons.map((p) => {
            const done = p.visits.filter((v) => v.status === 'completed').length;
            const leave = live ? undefined : leaveByEmp.get(p.employeeId);
            return (
              <div key={p.key} className="min-w-0">
              <motion.button onClick={() => setDetailKey(p.key)} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}
                className="group block w-full min-w-0 max-w-full rounded-2xl border border-slate-200/70 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-lg">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#2b2b2b] to-black text-sm font-bold text-white">{initialsOf(p.name)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900">{p.name}</div>
                    <div className="flex items-center gap-1 text-xs text-slate-400"><Calendar className="h-3 w-3" /> {date.split('-').reverse().join('-')}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200"><Building2 className="h-3 w-3" /> {p.visits.length} {p.visits.length > 1 ? 'Companies' : 'Company'}</span>
                </div>

                {leave && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2.5 ring-1 ring-red-200">
                    <span className="flex items-center gap-2 text-sm font-bold text-red-600"><span className="h-1.5 w-1.5 rounded-full bg-red-500" /> {leaveTitle(leave)}</span>
                    <span className="text-[11px] font-semibold text-red-500">{leaveType(leave)}</span>
                  </div>
                )}

                <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Planned Visit List</span>
                    <span className="text-[10px] font-bold text-amber-600">{p.visits.length} TOTAL · {done} done</span>
                  </div>
                  <ul className="space-y-1">
                    {p.visits.slice(0, 4).map((v) => (
                      <li key={v._id} className="flex min-w-0 flex-col items-start gap-1.5 rounded-lg py-1 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                        <span className="flex w-full min-w-0 items-start gap-1.5 sm:flex-1">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${v.status === 'completed' ? 'bg-emerald-500' : v.status === 'planned' ? 'bg-amber-400' : 'bg-sky-500'}`} />
                          <span className="min-w-0 whitespace-normal break-words font-medium text-slate-700">{v.customerName}</span>
                        </span>
                        {live && v.departDateTime
                          ? <span className="max-w-full whitespace-normal break-words rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 ring-1 ring-red-200">In since {fmtTime(v.departDateTime)} · <LiveVisitDuration from={v.departDateTime} /></span>
                          : (v.address || v.city) && <span className="block max-w-full whitespace-normal break-words rounded-md border border-slate-200 bg-white px-2 py-1 text-left text-[11px] leading-4 text-slate-600 sm:max-w-[48%]">{v.address || v.city}</span>}
                      </li>
                    ))}
                    {p.visits.length > 4 && <li className="text-[11px] text-slate-400">+{p.visits.length - 4} more…</li>}
                  </ul>
                </div>

                {done > 0 && (
                  <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-emerald-600 group-hover:text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> View Completed <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                )}
              </motion.button>
              {admin && <button type="button" onClick={() => setMapPersonKey(p.key)} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-cyan-800"><MapPin className="h-4 w-4" /> Visit locations</button>}
              </div>
            );
          })}
        </div>
      ) : (
        // All plans — card list on phones, flat table from sm up
        <>
        <div className="space-y-2 sm:hidden">
          {filtered.slice((page - 1) * pageSize, page * pageSize).map((v) => (
            <div key={v._id} onClick={() => setSelectedVisit(v)} className="cursor-pointer rounded-2xl border border-slate-200/70 bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-bold text-slate-900">{v.customerName}</div><div className="my-2"><ClientHistoryButton visitId={v._id} clientName={v.customerName} /></div>
                  <div className="truncate text-xs text-slate-500">{v.employeeName || v.salesPersonName || '—'}{(v.address || v.city) ? ` · ${v.address || v.city}` : ''}</div>
                </div>
                <StatusChip s={v.status} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">In <b className="text-slate-800">{v.departDateTime ? fmtTime(v.departDateTime) : '—'}</b></span>
                <span className="text-slate-500">Out <b className="text-slate-800">{v.outDateTime ? fmtTime(v.outDateTime) : '—'}</b></span>
                <span className="text-slate-500">Stayed <b className="text-slate-800">{v.stayDuration || '—'}</b></span>
              </div>
              {v.status !== 'completed' && v._id && (
                <button onClick={() => markFollowUpDone(v._id as string)} className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="hidden overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm sm:block">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[1060px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Sales Person</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Company</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Address</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Departed</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Reached</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Finished</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center font-semibold">Travel</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center font-semibold">Stayed</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice((page - 1) * pageSize, page * pageSize).map((v) => (
                  <tr
                    key={v._id}
                    onClick={() => setSelectedVisit(v)}
                    className="cursor-pointer border-b border-slate-100 last:border-0 transition-colors hover:bg-amber-50/50"
                  >
                    <td data-label="Sales Person" className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                      <div className="erp-mobile-value">{v.employeeName || v.salesPersonName || '—'}</div>
                    </td>
                    <td data-label="Company" className="min-w-[190px] max-w-[240px] px-4 py-3 text-slate-700">
                      <div className="erp-mobile-value">
                        <div className="font-semibold text-slate-900">{v.customerName}</div>
                        {v.doctorName && <div className="text-xs text-slate-600">Doctor: {v.doctorName}</div>}
                        {v.purpose && <div className="text-xs text-slate-400">{v.purpose}</div>}
                      </div>
                    </td>
                    <td data-label="Address" className="max-w-[230px] px-4 py-3 text-xs text-slate-500">
                      <div className="erp-mobile-value line-clamp-2" title={String(v.address || v.city || '')}>{v.address || v.city || '—'}</div>
                    </td>
                    <td data-label="Departed" className="whitespace-nowrap px-4 py-3 text-slate-600">
                      <div className="erp-mobile-value">{v.departDateTime ? fmtTime(v.departDateTime) : '—'}</div>
                    </td>
                    <td data-label="Reached" className="whitespace-nowrap px-4 py-3 text-slate-600">
                      <div className="erp-mobile-value">{v.arriveDateTime ? fmtTime(v.arriveDateTime) : '—'}</div>
                    </td>
                    <td data-label="Finished" className="whitespace-nowrap px-4 py-3 text-slate-600">
                      <div className="erp-mobile-value">{v.outDateTime ? fmtTime(v.outDateTime) : '—'}</div>
                    </td>
                    <td data-label="Travel" className="whitespace-nowrap px-4 py-3 text-center text-slate-600">
                      <div className="erp-mobile-value">{v.travelDuration || '—'}</div>
                    </td>
                    <td data-label="Stayed" className="whitespace-nowrap px-4 py-3 text-center font-semibold text-slate-700">
                      <div className="erp-mobile-value">{v.stayDuration || '—'}</div>
                    </td>
                    <td data-label="Status" className="whitespace-nowrap px-4 py-3">
                      <div className="erp-mobile-value"><StatusChip s={v.status} /></div>
                    </td>
                    <td data-label="Action" className="whitespace-nowrap px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="erp-mobile-value flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedVisit(v)}
                          title="View full visit details"
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                        <ClientHistoryButton visitId={v._id} clientName={v.customerName} />
                        {v.status !== 'completed' && v._id && (
                          <button onClick={() => markFollowUpDone(v._id as string)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-100">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <PaginationBar page={page} total={filtered.length} pageSize={pageSize} onPage={setPage} />
        </>
      )}

      <AnimatePresence>
        {planOpen && <NewPlanModal user={user} admin={admin} shift={shift} date={date} onClose={() => setPlanOpen(false)} onSaved={() => { setPlanOpen(false); load(); }} />}
        {mapPerson && <div className="fixed inset-0 z-[180] flex items-center justify-center bg-black/50 p-4" onClick={() => setMapPersonKey(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="visit-locations-title" onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') setMapPersonKey(null); }} className="max-h-[85dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="visit-locations-title" className="font-semibold text-slate-900">{mapPerson.name} &middot; Visit locations &middot; {date}</h2>
              <button type="button" autoFocus onClick={() => setMapPersonKey(null)} className="min-h-10 rounded-lg px-3 text-sm font-semibold text-slate-700">Close</button>
            </div>
            {locationMarkers.length ? <TrackMap markers={locationMarkers} paths={visitLocations.map(location => location.path)} /> : <p className="py-5 text-sm text-slate-600">No GPS locations recorded for these visits.</p>}
          </section>
        </div>}
        {detailPerson && <DetailModal person={detailPerson} shift={shift} onClose={() => setDetailKey(null)} onChanged={load} />}
      </AnimatePresence>

      {selectedVisit && createPortal(
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setSelectedVisit(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full Visit Details"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{selectedVisit.customerName || 'Visit Details'}</h3>
                  <StatusChip s={selectedVisit.status} />
                </div>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  {fmtDate(selectedVisit.date || selectedVisit.createdAt)} · Assigned to <strong className="text-slate-900">{selectedVisit.employeeName || selectedVisit.salesPersonName || 'Salesperson'}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                aria-label="Close visit details"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Doctor / Person Met</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    {selectedVisit.personName || selectedVisit.doctorName || 'Not recorded'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Contact Number</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {selectedVisit.contactNumber || 'Not recorded'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Full Address</p>
                  <p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-slate-700">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{selectedVisit.address || selectedVisit.city || 'Not recorded'}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {[
                  ['Departed', selectedVisit.departDateTime ? fmtTime(selectedVisit.departDateTime) : '—'],
                  ['Reached', selectedVisit.arriveDateTime ? fmtTime(selectedVisit.arriveDateTime) : '—'],
                  ['Finished', selectedVisit.outDateTime ? fmtTime(selectedVisit.outDateTime) : '—'],
                  ['Travel', selectedVisit.travelDuration || '—'],
                  ['Stayed', selectedVisit.stayDuration || '—'],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">{label}</p>
                    <p className="mt-1 text-xs font-bold text-slate-900">{val}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Purpose</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{selectedVisit.purpose || 'Not recorded'}</p>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Discussion / Remarks</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                    {selectedVisit.discussionPoint || selectedVisit.remark || 'No discussion notes recorded.'}
                  </p>
                </div>
                {selectedVisit.nextMeetingDate && (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                    Next Meeting Scheduled: {fmtDate(selectedVisit.nextMeetingDate)}
                  </p>
                )}
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
              <ClientHistoryButton visitId={selectedVisit._id} clientName={selectedVisit.customerName} />
              <div className="flex items-center gap-2">
                {selectedVisit.status !== 'completed' && selectedVisit._id && (
                  <button
                    type="button"
                    onClick={() => {
                      markFollowUpDone(selectedVisit._id as string);
                      setSelectedVisit(null);
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedVisit(null)}
                  className="min-h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </footer>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
