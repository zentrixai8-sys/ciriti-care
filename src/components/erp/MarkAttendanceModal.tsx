import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Loader2, MapPin, Clock, X, LogIn, LogOut, RefreshCw, Shield } from 'lucide-react';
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

export const MarkAttendanceModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  user?: ErpUser;
  onSuccess?: () => void;
}> = ({ isOpen, onClose, user, onSuccess }) => {
  const still = useReducedMotion();
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [todayCheckIn, setTodayCheckIn] = useState('');
  const [todayCheckOut, setTodayCheckOut] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setSuccess('');
      setLat(null);
      setAccuracy(null);
      setLon(null);
      setAddress('');
      // Load today's attendance
      if (user?.id) {
        erpApi.myAttendanceToday(user.pushToken)
          .then((res) => {
            const today_rec = res.row;
            if (today_rec) {
              setTodayCheckIn(today_rec.inDateTime ? new Date(today_rec.inDateTime).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : '');
              setTodayCheckOut(today_rec.outDateTime ? new Date(today_rec.outDateTime).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : '');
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
    }
  }, [isOpen, user?.id]);

  const fetchLocation = async () => {
    setFetching(true);
    setError('');
    try {
      const pos = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition((p) => resolve(p.coords), reject, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
      });
      if (!Number.isFinite(pos.accuracy) || pos.accuracy > 100) throw new Error('Location is not precise enough. Enable precise location/GPS and try again outdoors.');
      setAccuracy(pos.accuracy);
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
    if (lat === null || lon === null || accuracy === null) {
      setError('Location is required');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const punch = await erpApi.markMyAttendance('checkin', lat, lon, address, accuracy);
      setSuccess(`Checked in successfully at ${new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}`);
      setTodayCheckIn(new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }));
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check in');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (lat === null || lon === null || accuracy === null) {
      setError('Location is required');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const punch = await erpApi.markMyAttendance('checkout', lat, lon, address, accuracy);
      setSuccess(`Checked out successfully at ${new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}`);
      setTodayCheckOut(new Date(punch.time).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }));
      setTimeout(() => {
        onSuccess?.();
        onClose();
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
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <motion.div initial={still ? undefined : { y: 48 }} animate={{ y: 0 }} exit={still ? undefined : { y: 48 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-3xl">

            {/* header with close */}
            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Mark Attendance</h2>
                <p className="text-xs text-slate-500 mt-0.5">Attendance tab se live IN/OUT records aur location based marking.</p>
              </div>
              <button onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            {/* content */}
            <div data-lenis-prevent className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5 space-y-4">

              {/* Location Guard Card */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-white">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-teal-700">Location Guard</div>
                      <div className="text-sm font-bold text-slate-900">{user?.name || 'Employee'}</div>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${nextAction === 'checkin' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    Next: {nextAction === 'checkin' ? 'IN' : 'OUT'}
                  </span>
                </div>

                {/* Today IN/OUT */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white border border-slate-200 p-3 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">Today IN</div>
                    <div className="text-base font-bold text-slate-900">{todayCheckIn || '—'}</div>
                    <div className="text-[10px] text-slate-500">Current day</div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">Today OUT</div>
                    <div className="text-base font-bold text-slate-900">{todayCheckOut || '—'}</div>
                    <div className="text-[10px] text-slate-500">Current day</div>
                  </div>
                </div>
              </div>

              {/* Location Ready Status */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white mt-0.5">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900">Location ready</div>
                  <div className="text-xs text-slate-600 mt-0.5">Out of office users can punch from anywhere.</div>
                </div>
              </div>

              {/* Location Capture */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-600 mb-3 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> Capture Location
                </div>
                {lat !== null && lon !== null ? (
                  <div className="space-y-2">
                    <div className="rounded-lg bg-white p-3 border border-slate-200 text-center">
                      <div className="text-xs text-slate-500 mb-1">Coordinates</div>
                      <div className="text-xs font-mono text-slate-900">{lat.toFixed(6)}, {lon.toFixed(6)}</div>
                    </div>
                    {address && (
                      <div className="rounded-lg bg-white p-3 border border-slate-200 text-center">
                        <div className="text-xs text-slate-500 mb-1">Address</div>
                        <div className="text-xs text-slate-900 break-words">{address}</div>
                      </div>
                    )}
                    <button onClick={fetchLocation} disabled={fetching}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 flex items-center justify-center gap-1.5">
                      {fetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} {fetching ? 'Getting...' : 'Update Location'}
                    </button>
                  </div>
                ) : (
                  <button onClick={fetchLocation} disabled={fetching}
                    className="w-full rounded-lg bg-gradient-to-r from-cyan-600 to-sky-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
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
              </div>

              {/* messages */}
              {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700">{error}</div>}
              {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs text-emerald-700">{success}</div>}
            </div>

            {/* Check In / Check Out Button */}
            <div className="border-t border-slate-100 p-4 sm:p-5">
              {canCheckIn ? (
                <button onClick={handleCheckIn} disabled={loading || lat === null || lon === null || accuracy === null}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
                  {loading ? 'Processing...' : 'Check IN'}
                </button>
              ) : canCheckOut ? (
                <button onClick={handleCheckOut} disabled={loading || lat === null || lon === null || accuracy === null}
                  className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-3.5 text-base font-bold text-white shadow-lg shadow-rose-600/30 transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogOut className="h-5 w-5" />}
                  {loading ? 'Processing...' : 'Check OUT'}
                </button>
              ) : (
                <button disabled className="w-full rounded-xl bg-slate-300 px-4 py-3.5 text-base font-bold text-slate-500 flex items-center justify-center gap-2">
                  <Clock className="h-5 w-5" /> Already Checked Out
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
