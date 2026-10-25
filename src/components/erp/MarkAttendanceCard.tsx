import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, MapPin, LogIn, Shield, RefreshCw } from 'lucide-react';
import { erpApi, type ErpUser } from './erpApi';

const EASE = [0.2, 0.8, 0.25, 1] as const;

const getAddressFromCoords = async (lat: number, lon: number): Promise<string> => {
  try {
    const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
    const data = await resp.json();
    return data.address?.road || data.address?.city || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  }
};

export const MarkAttendanceCard: React.FC<{
  user?: ErpUser;
  onRefresh?: () => void;
}> = ({ user, onRefresh }) => {
  const still = useReducedMotion();
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [todayCheckIn, setTodayCheckIn] = useState('');
  const [todayCheckOut, setTodayCheckOut] = useState('');

  const loadTodayAttendance = () => {
    if (user?.id) {
      const today = new Date().toISOString().slice(0, 10);
      erpApi.attendance({ date: today })
        .then((res) => {
          const today_rec = (res.rows as any[] || []).find((r) => String(r.employeeId) === String(user.id));
          if (today_rec) {
            setTodayCheckIn(today_rec.inDateTime ? new Date(today_rec.inDateTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');
            setTodayCheckOut(today_rec.outDateTime ? new Date(today_rec.outDateTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');
          } else {
            setTodayCheckIn('');
            setTodayCheckOut('');
          }
        })
        .catch(() => {
          setTodayCheckIn('');
          setTodayCheckOut('');
        });
    }
  };

  useEffect(() => {
    loadTodayAttendance();
  }, [user?.id]);

  const fetchLocation = async () => {
    setFetching(true);
    setError('');
    try {
      const pos = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition((p) => resolve(p.coords), reject, { timeout: 10000 });
      });
      setLat(pos.latitude);
      setLon(pos.longitude);
      const addr = await getAddressFromCoords(pos.latitude, pos.longitude);
      setAddress(addr);
    } catch (err) {
      setError(
        err instanceof GeolocationPositionError
          ? err.code === 1
            ? 'Location permission denied'
            : err.code === 3
              ? 'Location timeout'
              : 'Location unavailable'
          : 'Could not get location'
      );
    } finally {
      setFetching(false);
    }
  };

  const handleCheckIn = async () => {
    if (lat === null || lon === null) {
      setError('Location is required');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await erpApi.markMyAttendance('checkin', lat, lon, address);
      setSuccess(`Checked in at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
      setTodayCheckIn(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      setTimeout(() => {
        onRefresh?.();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check in');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (lat === null || lon === null) {
      setError('Location is required');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await erpApi.markMyAttendance('checkout', lat, lon, address);
      setSuccess(`Checked out at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
      setTodayCheckOut(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      setTimeout(() => {
        onRefresh?.();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check out');
    } finally {
      setLoading(false);
    }
  };

  const nextAction = todayCheckIn && !todayCheckOut ? 'checkout' : 'checkin';
  const canCheckIn = !todayCheckIn;
  const canCheckOut = !!todayCheckIn && !todayCheckOut;

  return (
    <motion.div initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
      className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:hidden">

      {/* Header */}
      <div className="border-b border-slate-100 pb-3">
        <h2 className="text-base font-black tracking-tight text-slate-900">Mark Attendance</h2>
        <p className="text-xs text-slate-500 mt-1">Attendance tab se live IN/OUT records aur location based marking.</p>
      </div>

      {/* Refresh Button */}
      <button onClick={loadTodayAttendance}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 flex items-center justify-center gap-2">
        <RefreshCw className="h-4 w-4" /> Refresh
      </button>

      {/* Location Guard Card */}
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-white shrink-0">
              <Shield className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">Location Guard</div>
              <div className="text-sm font-bold text-slate-900 truncate">{user?.name || 'Employee'}</div>
            </div>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold shrink-0 ${nextAction === 'checkin' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
            Next: {nextAction === 'checkin' ? 'IN' : 'OUT'}
          </span>
        </div>

        {/* Today IN/OUT */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-white/60 border border-teal-100 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700 mb-1">Today IN</div>
            <div className="text-sm font-bold text-slate-900">{todayCheckIn || '—'}</div>
            <div className="text-[10px] text-slate-500">Current day</div>
          </div>
          <div className="rounded-xl bg-white/60 border border-teal-100 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700 mb-1">Today OUT</div>
            <div className="text-sm font-bold text-slate-900">{todayCheckOut || '—'}</div>
            <div className="text-[10px] text-slate-500">Current day</div>
          </div>
        </div>
      </div>

      {/* Location Status */}
      {lat !== null && lon !== null ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2.5">
          <MapPin className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-slate-900">Location ready</div>
            <div className="text-xs text-slate-600 mt-0.5">Out of office users can punch from anywhere.</div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2.5">
          <MapPin className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-red-900">Location needed</div>
            <div className="text-xs text-red-700 mt-0.5">Tap "Capture Location" to get your coordinates.</div>
          </div>
        </div>
      )}

      {/* Messages */}
      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs text-emerald-700">{success}</div>}

      {/* Capture Location Button */}
      {(!lat || !lon) && (
        <button onClick={fetchLocation} disabled={fetching}
          className="w-full rounded-lg bg-gradient-to-r from-cyan-600 to-sky-600 px-3 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
          {fetching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Getting location...
            </>
          ) : (
            <>
              <MapPin className="h-4 w-4" /> Capture Location
            </>
          )}
        </button>
      )}

      {/* Check In / Check Out Button */}
      {canCheckIn ? (
        <button onClick={handleCheckIn} disabled={loading || lat === null || lon === null}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-base font-bold text-white shadow-lg shadow-emerald-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
          {loading ? 'Processing...' : 'Check IN'}
        </button>
      ) : canCheckOut ? (
        <button onClick={handleCheckOut} disabled={loading || lat === null || lon === null}
          className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-3 text-base font-bold text-white shadow-lg shadow-rose-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
          {loading ? 'Processing...' : 'Check OUT'}
        </button>
      ) : (
        <div className="w-full rounded-xl bg-slate-100 px-4 py-3 text-base font-bold text-slate-500 flex items-center justify-center gap-2">
          ✓ All done for today
        </div>
      )}
    </motion.div>
  );
};
