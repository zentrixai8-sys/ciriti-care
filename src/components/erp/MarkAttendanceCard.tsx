import { SkeletonBlock } from './LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, LogIn, Shield } from 'lucide-react';
import { erpApi, type ErpUser } from './erpApi';

const EASE = [0.2, 0.8, 0.25, 1] as const;

export const MarkAttendanceCard: React.FC<{
  user?: ErpUser;
  onRefresh?: () => void;
}> = ({ user, onRefresh }) => {
  const still = useReducedMotion();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [reading, setReading] = useState(Boolean(user?.id));
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [todayCheckIn, setTodayCheckIn] = useState('');
  const [todayCheckOut, setTodayCheckOut] = useState('');

  const loadTodayAttendance = () => {
    if (user?.id) {
      setReading(true);
      erpApi.myAttendanceToday(user.pushToken)
        .then((res) => {
          setError('');
          const today_rec = res.row;
          if (today_rec) {
            setTodayCheckIn(today_rec.inDateTime ? new Date(today_rec.inDateTime).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : '');
            setTodayCheckOut(today_rec.outDateTime ? new Date(today_rec.outDateTime).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : '');
          } else {
            setTodayCheckIn('');
            setTodayCheckOut('');
          }
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Could not load attendance. Tap Refresh to try again.');
        }).finally(() => setReading(false));
    }
  };

  useEffect(() => {
    loadTodayAttendance();
  }, [user?.id, user?.pushToken]);

  const fetchLocation = async () => {
    setFetching(true);
    setError('');
    try {
      if (!navigator.geolocation) throw new Error('Location is not supported on this device.');
      const pos = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition((p) => resolve(p.coords), reject, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
      });
      if (!Number.isFinite(pos.accuracy) || pos.accuracy > 100) throw new Error('Location is not precise enough. Enable precise location/GPS and try again outdoors.');
      // Coordinates are enough to save the punch and open its exact map pin.
      // Do not make attendance wait on a third-party address lookup.
      return { latitude: pos.latitude, longitude: pos.longitude, accuracy: pos.accuracy, address: `${pos.latitude.toFixed(6)}, ${pos.longitude.toFixed(6)}` };
    } catch (err) {
      const code = (err as { code?: number })?.code;
      throw new Error(code === 1 ? 'Allow location access in browser settings, then tap punch again.' : code === 3 ? 'Location timed out. Please try punching again.' : err instanceof Error ? err.message : 'Location unavailable. Turn on GPS and try again.');
    } finally {
      setFetching(false);
    }
  };

  const handleCheckIn = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const location = await fetchLocation();
      const punch = await erpApi.markMyAttendance('checkin', location.latitude, location.longitude, location.address, location.accuracy);
      setSuccess(`Checked in at ${new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}`);
      setTodayCheckIn(new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }));
      onRefresh?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check in');
      loadTodayAttendance();
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const location = await fetchLocation();
      const punch = await erpApi.markMyAttendance('checkout', location.latitude, location.longitude, location.address, location.accuracy);
      setSuccess(`Checked out at ${new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}`);
      setTodayCheckOut(new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }));
      onRefresh?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check out');
      loadTodayAttendance();
    } finally {
      setLoading(false);
    }
  };

  const nextAction = todayCheckIn && !todayCheckOut ? 'checkout' : 'checkin';
  const canCheckIn = !todayCheckIn;
  const canCheckOut = !!todayCheckIn && !todayCheckOut;

  return (
    <motion.div initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
      className="space-y-3 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">

      {/* Header */}
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-base font-black tracking-tight text-slate-900">Mark Attendance</h2>
        <p className="text-xs text-slate-700 mt-1">Attendance tab se live IN/OUT records aur location based marking.</p>
      </div>

      {/* Refresh Button */}


      {/* Location Guard Card */}
      <div className="rounded-2xl border border-teal-400 bg-teal-100/70 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-white shrink-0">
              <Shield className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-900">Location Guard</div>
              <div className="text-sm font-bold text-slate-900 truncate">{user?.name || 'Employee'}</div>
            </div>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold shrink-0 ${nextAction === 'checkin' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
            Next: {nextAction === 'checkin' ? 'IN' : 'OUT'}
          </span>
        </div>

        {/* Today IN/OUT */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-white border border-teal-300 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-900 mb-1">Today IN</div>
            <div className="text-base font-bold text-slate-950">{reading ? <SkeletonBlock className="h-5 w-20 max-w-full align-middle" /> : todayCheckIn || '—'}</div>
            <div className="text-[11px] font-medium text-slate-700">Current day</div>
          </div>
          <div className="rounded-xl bg-white border border-teal-300 p-2.5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-900 mb-1">Today OUT</div>
            <div className="text-base font-bold text-slate-950">{reading ? <SkeletonBlock className="h-5 w-20 max-w-full align-middle" /> : todayCheckOut || '—'}</div>
            <div className="text-[11px] font-medium text-slate-700">Current day</div>
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs text-emerald-700">{success}</div>}

      {/* Check In / Check Out Button */}
      {canCheckIn ? (
        <button onClick={handleCheckIn} disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-base font-bold text-white shadow-lg shadow-emerald-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
          {fetching ? 'Getting location?' : loading ? 'Saving?' : 'Check IN'}
        </button>
      ) : canCheckOut ? (
        <button onClick={handleCheckOut} disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-3 text-base font-bold text-white shadow-lg shadow-rose-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
          {fetching ? 'Getting location?' : loading ? 'Saving?' : 'Check OUT'}
        </button>
      ) : (
        <div className="w-full rounded-xl border border-slate-300 bg-slate-200 px-4 py-3 text-base font-bold text-slate-700 flex items-center justify-center gap-2">
           All done for today
        </div>
      )}
    </motion.div>
  );
};
