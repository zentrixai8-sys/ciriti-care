import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, Loader2, MapPin, ShieldCheck } from 'lucide-react';

const SETUP_KEY = 'criticare.permission-setup.v1';
let reviewedThisSession = false;
type Access = PermissionState | 'unsupported';
const installed = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

// The OS prompts are triggered only by the matching button's user gesture.
// No location coordinates are stored or sent during this setup.
export function AppPermissions() {
  const [open, setOpen] = useState(false);
  const [location, setLocation] = useState<Access>('prompt');
  const [notifications, setNotifications] = useState<Access>('prompt');
  const [busy, setBusy] = useState<'location' | 'notifications' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const show = (justInstalled = false) => {
      let reviewed = reviewedThisSession;
      try { reviewed ||= localStorage.getItem(SETUP_KEY) === 'reviewed'; } catch { /* use memory */ }
      if (!reviewed && (justInstalled || installed())) setOpen(true);
    };
    const onInstall = () => show(true);
    const onMode = () => show();
    show();
    window.addEventListener('appinstalled', onInstall);
    displayMode.addEventListener('change', onMode);
    return () => { window.removeEventListener('appinstalled', onInstall); displayMode.removeEventListener('change', onMode); };
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let status: PermissionStatus | undefined;
    const updateNotifications = () => setNotifications(!window.isSecureContext || !('Notification' in window) || !('PushManager' in window) ? 'unsupported' : Notification.permission === 'default' ? 'prompt' : Notification.permission);
    updateNotifications();
    if (!window.isSecureContext || !navigator.geolocation) setLocation('unsupported');
    else navigator.permissions?.query({ name: 'geolocation' }).then((permission) => {
      if (cancelled) return;
      status = permission;
      setLocation(permission.state);
      permission.onchange = () => { if (!cancelled) setLocation(permission.state); };
    }).catch(() => { /* Safari may not support querying this permission. */ });
    const refresh = () => { if (!document.hidden) updateNotifications(); };
    document.addEventListener('visibilitychange', refresh);
    return () => { cancelled = true; if (status) status.onchange = null; document.removeEventListener('visibilitychange', refresh); };
  }, [open]);

  const allowLocation = () => {
    setMessage('');
    if (!window.isSecureContext || !navigator.geolocation) { setLocation('unsupported'); setMessage('Location needs HTTPS and location services on your device.'); return; }
    if (location === 'denied') { setMessage('Allow Location in your phone/browser app settings, then return here.'); return; }
    setBusy('location');
    navigator.geolocation.getCurrentPosition(() => { setLocation('granted'); setBusy(null); }, (error) => {
      if (error.code === 1) setLocation('denied');
      setMessage(error.code === 1 ? 'Location was blocked. You can allow it later in app settings.' : 'Turn on device location and try again.');
      setBusy(null);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
  const allowNotifications = async () => {
    setMessage('');
    if (!('Notification' in window) || !('PushManager' in window) || !window.isSecureContext) { setNotifications('unsupported'); setMessage('Use the installed app over HTTPS. On iPhone, use Add to Home Screen and open that app.'); return; }
    if (Notification.permission === 'denied') { setMessage('Allow Notifications in your phone/browser app settings, then return here.'); return; }
    setBusy('notifications');
    try {
      const permission = await Notification.requestPermission();
      setNotifications(permission === 'default' ? 'prompt' : permission);
      if (permission === 'granted') window.dispatchEvent(new Event('criticare:notification-permission'));
      if (permission !== 'granted') setMessage('Notifications are not allowed yet. You can enable them later from the bell panel.');
    } catch { setMessage('Could not request notifications. Check your device settings.'); }
    finally { setBusy(null); }
  };
  const finish = () => {
    reviewedThisSession = true;
    try { localStorage.setItem(SETUP_KEY, 'reviewed'); } catch { /* use memory */ }
    setOpen(false);
  };
  if (!open) return null;
  const label = (access: Access) => access === 'granted' ? 'Allowed' : access === 'denied' ? 'Settings' : access === 'unsupported' ? 'Check device' : 'Allow';

  return createPortal(<div className="erp-shell fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
    <section role="dialog" aria-modal="true" aria-labelledby="app-permissions-title" className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-3xl border border-white/80 bg-[#faf9f5] p-5 shadow-2xl">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ffe2c2] text-amber-800"><ShieldCheck className="h-5 w-5" /></span>
      <h2 id="app-permissions-title" className="mt-3 text-xl font-semibold tracking-tight text-slate-900">Set up your app</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">Enable these permissions for attendance and important work alerts.</p>
      <div className="mt-4 space-y-2">
        {[
          { id: 'location' as const, title: 'Location', detail: 'For attendance punches and visit check-ins.', icon: MapPin, access: location, action: allowLocation },
          { id: 'notifications' as const, title: 'Notifications', detail: 'For leave and visit alerts, even when the app is closed.', icon: Bell, access: notifications, action: allowNotifications },
        ].map(({ id, title, detail, icon: Icon, access, action }) => <div key={id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
          <Icon className="h-5 w-5 shrink-0 text-slate-500" />
          <div className="min-w-0 flex-1"><h3 className="text-xs font-semibold text-slate-800">{title}</h3><p className="mt-1 text-[11px] leading-4 text-slate-500">{detail}</p></div>
          <button onClick={action} disabled={!!busy || access === 'granted'} aria-label={`${label(access)} ${title}`} className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold disabled:opacity-70 ${access === 'granted' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-800'}`}>
            {busy === id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : access === 'granted' ? <Check className="h-3.5 w-3.5" /> : null}{label(access)}
          </button>
        </div>)}
      </div>
      {message && <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{message}</p>}
      <p className="mt-3 text-[10px] leading-4 text-slate-400">You control these permissions in your device settings. Other access is requested only when a feature needs it.</p>
      <button onClick={finish} disabled={!!busy} className="mt-4 min-h-11 w-full rounded-xl bg-[#2b2b2b] text-sm font-semibold text-white disabled:opacity-50">Continue</button>
    </section>
  </div>, document.body);
}
