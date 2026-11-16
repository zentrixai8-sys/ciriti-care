import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Navigation, RefreshCw, FileDown, Upload, XCircle, FileSpreadsheet, Map as MapIcon,
  Filter, Search, Smartphone, Calendar, Loader2, Inbox, MapPin, ExternalLink,
} from 'lucide-react';
import { erpApi, type ErpUser } from './erpApi';
import { TrackMap, type MapPoint } from './TrackMap';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;

const fmtDT = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

interface GpsRow {
  _id?: string; mobileNumber?: string; name?: string; latitude?: number; longitude?: number;
  mapLink?: string; address?: string; dateTime?: string; source?: string; customerName?: string;
}

// ── Load SheetJS (xlsx) from CDN on demand — no npm dependency ──
let xlsxPromise: Promise<unknown> | null = null;
function loadXlsx(): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const w = window as unknown as { XLSX?: unknown };
  if (w.XLSX) return Promise.resolve(w.XLSX);
  if (!xlsxPromise) {
    xlsxPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.async = true;
      s.onload = () => resolve((window as unknown as { XLSX: unknown }).XLSX);
      s.onerror = () => reject(new Error('Failed to load spreadsheet library'));
      document.body.appendChild(s);
    });
  }
  return xlsxPromise as Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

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

const SourcePill: React.FC<{ s?: string }> = ({ s }) => (
  <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${s === 'live' || s === 'Check Out' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'}`}>{s || 'excel'}</span>
);

export const GpsTrackingPage: React.FC<{ user: ErpUser }> = ({ user }) => {
  const still = useReducedMotion();
  const [rows, setRows] = useState<GpsRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const requestId = useRef(0);
  const [mobiles, setMobiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'table' | 'map'>('table');
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');

  // filters
  const [q, setQ] = useState('');
  const [mobile, setMobile] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => {
    setLoading(true);
    erpApi.visitGps({ q, mobile, from, to })
      .then((r) => { setRows((r.rows as GpsRow[]) || []); setMobiles(r.mobiles || []); })
      .catch(() => { setRows([]); })
      .finally(() => setLoading(false));
  };
  // reload whenever filters change
  useEffect(() => {
    const timer = window.setTimeout(load, 350);
    return () => { window.clearTimeout(timer); ++requestId.current; };
  }, [q, mobile, from, to, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3500); };

  // ── Sync GPS: capture one live ping ──
  const syncGps = async () => {
    setBusy('sync');
    try {
      const loc = await getLocation();
      if (loc.latitude === '' || loc.longitude === '') { flash('Could not get your location. Allow GPS permission.'); return; }
      await erpApi.gpsPing({
        mobileNumber: user.phone != null ? String(user.phone) : '',
        name: user.name || '',
        latitude: Number(loc.latitude), longitude: Number(loc.longitude), address: loc.address,
      });
      flash('Live location captured.');
      load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Failed'); } finally { setBusy(''); }
  };

  // ── Sample Excel: download a template ──
  const sampleExcel = async () => {
    setBusy('sample');
    try {
      const XLSX = await loadXlsx();
      const sample = [
        { mobileNumber: '9876543210', name: 'Mayank Joshi', latitude: 21.2514, longitude: 81.6296, address: 'Raipur, Chhattisgarh', dateTime: '2026-10-24 10:30' },
        { mobileNumber: '9123456780', name: 'Vaibhav', latitude: 22.0797, longitude: 82.1409, address: 'Bilaspur, Chhattisgarh', dateTime: '2026-10-24 11:15' },
      ];
      const ws = XLSX.utils.json_to_sheet(sample);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'GPS');
      XLSX.writeFile(wb, 'gps-sample.xlsx');
    } catch (e) { flash(e instanceof Error ? e.message : 'Failed'); } finally { setBusy(''); }
  };

  // ── Upload Excel/CSV: parse client-side and bulk import ──
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('upload');
    try {
      const XLSX = await loadXlsx();
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(ws, { defval: '' }) as Record<string, unknown>[];
      if (!data.length) { flash('The file has no rows.'); return; }
      const res = await erpApi.gpsBulk(data, 'excel');
      flash(`Imported ${res.inserted ?? 0} GPS record(s).`);
      load();
    } catch (err) { flash(err instanceof Error ? err.message : 'Upload failed'); } finally { setBusy(''); }
  };

  // ── Clear Excel-sourced records ──
  const clearExcel = async () => {
    if (!window.confirm('Delete all Excel-imported GPS records? Live pings are kept.')) return;
    setBusy('clear');
    try { const r = await erpApi.gpsClear('excel'); flash(`Cleared ${r.deleted ?? 0} record(s).`); load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Failed'); } finally { setBusy(''); }
  };

  // Map points from current rows (oldest → newest for a sensible route line).
  const mapData = useMemo(() => {
    const pts = [...rows]
      .filter((r) => isFinite(Number(r.latitude)) && isFinite(Number(r.longitude)))
      .sort((a, b) => new Date(a.dateTime || 0).getTime() - new Date(b.dateTime || 0).getTime());
    const markers: MapPoint[] = pts.map((r, i) => ({
      lat: Number(r.latitude), lon: Number(r.longitude),
      label: `${r.name || r.mobileNumber || 'Point'}${r.customerName ? ` @ ${r.customerName}` : ''} · ${r.source || ''} · ${fmtDT(r.dateTime)}`,
      color: r.source === 'live' ? '#10b981' : i === 0 ? '#0ea5e9' : i === pts.length - 1 ? '#ef4444' : '#8b5cf6',
    }));
    return { markers, path: markers };
  }, [rows]);

  const btn = 'inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold shadow-sm transition-colors disabled:opacity-60';

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
        className="rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-teal-50 to-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-lg">
            <Navigation className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">Real-Time GPS &amp; Excel Upload</h2>
            <p className="text-sm text-slate-500">Upload Excel files or capture live pings to record system location data</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button onClick={syncGps} disabled={!!busy} className={`${btn} border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-700`}>
              {busy === 'sync' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Sync GPS
            </button>
            <button onClick={sampleExcel} disabled={!!busy} className={`${btn} border border-slate-200 bg-white text-slate-700 hover:border-slate-300`}>
              {busy === 'sample' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Sample Excel
            </button>
            <button onClick={() => fileRef.current?.click()} disabled={!!busy} className={`${btn} bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-emerald-600/25 hover:from-emerald-500 hover:to-teal-500`}>
              {busy === 'upload' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload GPS Excel
            </button>
            <button onClick={clearExcel} disabled={!!busy} className={`${btn} border border-red-200 bg-white text-red-600 hover:bg-red-50`}>
              {busy === 'clear' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />} Clear Excel
            </button>
          </div>
        </div>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFile} />
      </motion.div>

      {toast && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">{toast}</motion.p>}

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab('table')} className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${tab === 'table' ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
          <FileSpreadsheet className="h-4 w-4" /> Visit GPS ({total})
        </button>
        <button onClick={() => setTab('map')} className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${tab === 'map' ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
          <MapIcon className="h-4 w-4" /> Road Map
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600"><Filter className="h-4 w-4" /></span>
          <span className="text-sm font-bold text-slate-700">Filters</span>
          <div className="relative min-w-0 basis-full sm:ml-2 sm:min-w-[180px] sm:flex-1 sm:basis-auto sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search records…" className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-400 focus:bg-white" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500"><Smartphone className="h-3 w-3" /> Mobile Number</label>
            <CustomSelect value={mobile} onChange={(value) => { setMobile(value); setPage(1); }} options={[{ value: 'all', label: 'All Mobile Numbers' }, ...mobiles.map((m) => ({ value: m, label: m }))]} />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500"><Calendar className="h-3 w-3" /> From Date</label>
            <input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="w-full rounded-xl bg-white/60 ring-1 ring-white/80 backdrop-blur-sm px-3 py-2.5 text-sm text-slate-700 outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b]" />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500"><Calendar className="h-3 w-3" /> To Date</label>
            <input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="w-full rounded-xl bg-white/60 ring-1 ring-white/80 backdrop-blur-sm px-3 py-2.5 text-sm text-slate-700 outline-none transition-all focus:ring-2 focus:ring-[#2b2b2b]" />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <span>{total} GPS points ? Page {page} of {Math.max(1, Math.ceil(total / 50))}{tab === 'map' ? ' ? Map shows this page' : ''}</span>
        <div className="flex gap-2">
          <button className={btn} disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <button className={btn} disabled={loading || page * 50 >= total} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </div>
      {/* Body */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-20 text-center shadow-sm"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-300" /></div>
      ) : tab === 'map' ? (
        mapData.markers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm"><Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" /><p className="text-sm text-slate-400">No GPS points to map.</p></div>
        ) : (
          <div className="space-y-2">
            <TrackMap markers={mapData.markers} path={mapData.path} height={460} />
            <p className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Start</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> En-route</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Latest</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Live ping</span>
            </p>
          </div>
        )
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm">
          <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-400">No visit GPS yet. Check In / Check Out locations from Sales Follow-up show here.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="erp-mobile-table w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Mobile</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Company</th>
                  <th className="px-4 py-3 font-semibold">Latitude</th>
                  <th className="px-4 py-3 font-semibold">Longitude</th>
                  <th className="px-4 py-3 font-semibold">Address</th>
                  <th className="px-4 py-3 font-semibold">Date &amp; Time</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Map</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id} className="border-b border-slate-50 last:border-0 hover:bg-emerald-50/40">
                    <td data-label="Mobile" className="px-4 py-3 font-mono text-xs text-slate-700"><div className="erp-mobile-value">{r.mobileNumber || '—'}</div></td>
                    <td data-label="Name" className="px-4 py-3 font-semibold text-slate-800"><div className="erp-mobile-value">{r.name || '—'}</div></td>
                    <td data-label="Company" className="px-4 py-3 text-slate-700"><div className="erp-mobile-value">{r.customerName || '—'}</div></td>
                    <td data-label="Latitude" className="px-4 py-3 font-mono text-xs text-slate-600"><div className="erp-mobile-value">{r.latitude != null ? Number(r.latitude).toFixed(5) : '—'}</div></td>
                    <td data-label="Longitude" className="px-4 py-3 font-mono text-xs text-slate-600"><div className="erp-mobile-value">{r.longitude != null ? Number(r.longitude).toFixed(5) : '—'}</div></td>
                    <td data-label="Address" className="px-4 py-3"><div className="erp-mobile-value"><span className="line-clamp-1 max-w-[240px] text-xs text-slate-600">{r.address || '—'}</span></div></td>
                    <td data-label="Date & time" className="px-4 py-3 text-xs text-slate-600"><div className="erp-mobile-value">{fmtDT(r.dateTime)}</div></td>
                    <td data-label="Source" className="px-4 py-3"><div className="erp-mobile-value"><SourcePill s={r.source} /></div></td>
                    <td data-label="Map" className="px-4 py-3"><div className="erp-mobile-value">
                      {r.mapLink ? (
                        <a href={r.mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50">
                          <MapPin className="h-3 w-3" /> Map <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ) : <span className="text-slate-300">—</span>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
