import { LoadingSkeleton } from './LoadingSkeleton';
import { UserManagementPage } from './UserManagementPage';
import { TermsSettingsSection } from './TermsSettingsSection';
import { DepartmentDashboardBuilder } from './DepartmentDashboardBuilder';
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings as SettingsIcon, Check, LayoutDashboard, Palette as PaletteIcon, Type, Save, RotateCcw, AlarmClock, Loader2, Bell, Users, FileText } from 'lucide-react';
import {
  CHART_STYLE_OPTIONS, getChartStyle, setChartStyle, type ChartStyle,
  THEME_OPTIONS, THEMES, PALETTES, getTheme, setTheme, type Theme,
  FONT_OPTIONS, FONTS, getAppFont, setAppFont, type AppFont,
} from './chartPrefs';
import { erpApi } from './erpApi';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const GLASS = 'rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.05] backdrop-blur-xl';
const SAMPLE = [55, 25, 12, 8];

// ── mini chart previews (parameterised by palette colours) ──
const wedge = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number) => {
  const p0 = { x: cx + rx * Math.cos(a0), y: cy + ry * Math.sin(a0) };
  const p1 = { x: cx + rx * Math.cos(a1), y: cy + ry * Math.sin(a1) };
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${cx} ${cy} L${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${rx} ${ry} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`;
};
const slicesOf = (seg: number[]) => {
  const total = seg.reduce((a, b) => a + b, 0);
  let ang = -Math.PI / 2;
  return seg.map((v, i) => { const a0 = ang, a1 = ang + (v / total) * Math.PI * 2; ang = a1; return { i, a0, a1 }; });
};
const MiniDonut: React.FC<{ cols: string[][] }> = ({ cols }) => {
  const total = SAMPLE.reduce((a, b) => a + b, 0);
  let off = 0;
  return (
    <svg viewBox="0 0 42 42" className="h-16 w-16 -rotate-90">
      <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#eef1f3" strokeWidth="5" />
      {SAMPLE.map((v, i) => {
        const len = (v / total) * 100;
        const el = <circle key={i} cx="21" cy="21" r="15.9155" fill="none" stroke={cols[i][1]} strokeWidth="5" strokeDasharray={`${len - 1.5} ${100 - len + 1.5}`} strokeDashoffset={-off} strokeLinecap="round" />;
        off += len;
        return el;
      })}
    </svg>
  );
};
const MiniPie: React.FC<{ cols: string[][] }> = ({ cols }) => (
  <svg viewBox="0 0 48 48" className="h-16 w-16">
    {slicesOf(SAMPLE).map((s) => <path key={s.i} d={wedge(24, 24, 21, 21, s.a0, s.a1)} fill={cols[s.i][1]} stroke="#fff" strokeWidth="1.2" />)}
  </svg>
);
const Mini3D: React.FC<{ cols: string[][] }> = ({ cols }) => {
  const cx = 24, cy = 20, rx = 20, ry = 12, depth = 5;
  const ePt = (a: number) => ({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
  const outer = (a0: number, a1: number) => {
    const p0 = ePt(a0), p1 = ePt(a1); const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${rx} ${ry} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} L${p1.x.toFixed(2)} ${(p1.y + depth).toFixed(2)} A${rx} ${ry} 0 ${large} 0 ${p0.x.toFixed(2)} ${(p0.y + depth).toFixed(2)} Z`;
  };
  const sl = slicesOf(SAMPLE);
  return (
    <svg viewBox="0 0 48 40" className="h-16 w-16">
      {sl.map((s) => <path key={`b${s.i}`} d={outer(s.a0, s.a1)} fill={cols[s.i][2]} />)}
      {sl.map((s) => <path key={`t${s.i}`} d={wedge(cx, cy, rx, ry, s.a0, s.a1)} fill={cols[s.i][1]} stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />)}
    </svg>
  );
};
const ChartPreview: React.FC<{ style: ChartStyle; cols: string[][] }> = ({ style, cols }) =>
  style === 'donut' ? <MiniDonut cols={cols} /> : style === 'pie' ? <MiniPie cols={cols} /> : <Mini3D cols={cols} />;

const OptionCard: React.FC<{ selected: boolean; onClick: () => void; accent: string; children: React.ReactNode }> = ({ selected, onClick, accent, children }) => (
  <motion.button onClick={onClick} whileHover={{ y: -3 }} transition={{ duration: 0.2, ease: EASE }}
    className="relative flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-center transition-colors"
    style={{ borderColor: selected ? accent : '#e2e8f0', backgroundColor: selected ? `color-mix(in srgb, ${accent} 7%, white)` : '#fff' }}>
    {selected && <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full text-white shadow" style={{ backgroundColor: accent }}><Check className="h-3 w-3" /></span>}
    {children}
  </motion.button>
);

const Switch: React.FC<{ on: boolean; onToggle: () => void }> = ({ on, onToggle }) => (
  <button role="switch" aria-checked={on} onClick={onToggle}
    className="relative h-7 w-12 shrink-0 rounded-full transition-colors" style={{ backgroundColor: on ? '#2a9d8f' : '#cbd5e1' }}>
    <motion.span layout className="absolute top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ left: on ? 24 : 4 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
  </button>
);

const NOTIFY_CATEGORIES = [
  { key: 'attendance', label: 'Attendance', desc: 'Check-in / out and auto punch alerts.' },
  { key: 'oneTimeTask', label: 'One-time tasks', desc: 'When a task is assigned or becomes due.' },
  { key: 'leave', label: 'Leave requests', desc: 'Leave applied, approved or rejected.' },
  { key: 'visit', label: 'Visits & follow-ups', desc: 'Visit plans and follow-up reminders.' },
  { key: 'enquiry', label: 'Website enquiries', desc: 'New enquiries submitted on the website.' },
  { key: 'editApproval', label: 'Edit approvals', desc: 'When a user edits a record, notify admin.' },
  { key: 'deleteApproval', label: 'Delete approvals', desc: 'When a user deletes a record, notify admin.' },
];

export const SETTINGS_SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'theme', label: 'Theme', icon: PaletteIcon },
  { key: 'font', label: 'Font style', icon: Type },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'attendance', label: 'Attendance', icon: AlarmClock },
  { key: 'terms', label: 'Terms & Conditions', icon: FileText },
  { key: 'users', label: 'User Management', icon: Users },
] as const;
export type SettingsSection = typeof SETTINGS_SECTIONS[number]['key'];

type Draft = { style: ChartStyle; theme: Theme; font: AppFont };

export const SettingsPage: React.FC<{ canManageUsers?: boolean; activeSection?: SettingsSection; onSectionChange?: (section: SettingsSection) => void; hideNavigation?: boolean }> = ({ canManageUsers = false, activeSection, onSectionChange, hideNavigation = false }) => {
  const [localSection, setLocalSection] = useState<SettingsSection>('dashboard');
  const section = activeSection === 'users' && !canManageUsers ? 'dashboard' : activeSection || localSection;
  const setSection = (next: SettingsSection) => { setLocalSection(next); onSectionChange?.(next); };
  const [saved, setSaved] = useState<Draft>({ style: getChartStyle(), theme: getTheme(), font: getAppFont() });
  const [draft, setDraft] = useState<Draft>(saved);

  const dirty = draft.style !== saved.style || draft.theme !== saved.theme || draft.font !== saved.font;
  const accent = THEMES[draft.theme].accent;
  const cols = PALETTES[THEMES[draft.theme].palette];

  const [uiSaving, setUiSaving] = useState(false);
  const save = async () => {
    // Apply instantly (local cache) …
    setChartStyle(draft.style);
    setTheme(draft.theme);
    setAppFont(draft.font);
    setSaved(draft);
    // … and persist globally to the database.
    setUiSaving(true);
    try { await erpApi.saveUiSettings({ chartStyle: draft.style, theme: draft.theme, font: draft.font }); }
    catch { /* local cache keeps it applied; will re-sync next load */ }
    finally { setUiSaving(false); }
  };
  const reset = () => setDraft(saved);

  // ── Attendance auto out-punch (backend setting) ──
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoTime, setAutoTime] = useState('20:00');
  const [autoBaseline, setAutoBaseline] = useState({ enabled: false, time: '20:00' });
  const [autoLoading, setAutoLoading] = useState(true);
  const [autoSaving, setAutoSaving] = useState(false);
  const [autoMsg, setAutoMsg] = useState('');

  useEffect(() => {
    erpApi.attendanceSettings()
      .then((r) => { setAutoEnabled(r.autoOutPunch.enabled); setAutoTime(r.autoOutPunch.time); setAutoBaseline(r.autoOutPunch); })
      .catch(() => { /* keep defaults */ })
      .finally(() => setAutoLoading(false));
  }, []);

  const autoDirty = autoEnabled !== autoBaseline.enabled || autoTime !== autoBaseline.time;
  const saveAuto = async () => {
    setAutoSaving(true); setAutoMsg('');
    try {
      const r = await erpApi.saveAttendanceSettings({ enabled: autoEnabled, time: autoTime });
      setAutoBaseline(r.autoOutPunch);
      setAutoMsg('Saved.');
      setTimeout(() => setAutoMsg(''), 2500);
    } catch {
      setAutoMsg('Could not save. Try again.');
    } finally { setAutoSaving(false); }
  };
  const hhmmLabel = (() => {
    const [h, m] = autoTime.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
  })();

  // ── Notification category toggles (backend setting) ──
  const [notif, setNotif] = useState<Record<string, boolean>>({});
  const [notifBase, setNotifBase] = useState<Record<string, boolean>>({});
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifMsg, setNotifMsg] = useState('');

  useEffect(() => {
    erpApi.notificationSettings()
      .then((r) => { setNotif(r.notifications); setNotifBase(r.notifications); })
      .catch(() => { /* defaults on */ })
      .finally(() => setNotifLoading(false));
  }, []);

  const notifOn = (k: string) => notif[k] !== false;
  const notifDirty = NOTIFY_CATEGORIES.some((c) => (notif[c.key] !== false) !== (notifBase[c.key] !== false));
  const saveNotif = async () => {
    setNotifSaving(true); setNotifMsg('');
    try {
      const payload = Object.fromEntries(NOTIFY_CATEGORIES.map((c) => [c.key, notif[c.key] !== false]));
      const r = await erpApi.saveNotificationSettings(payload);
      setNotif(r.notifications); setNotifBase(r.notifications);
      setNotifMsg('Saved.'); setTimeout(() => setNotifMsg(''), 2500);
    } catch {
      setNotifMsg('Could not save. Try again.');
    } finally { setNotifSaving(false); }
  };

  return (
    <div className="space-y-6 pb-24">
      {/* header */}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c] shadow-md ring-1 ring-white/10"><SettingsIcon className="h-5 w-5" /></span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">Settings</h2>
          <p className="text-xs text-slate-500">Personalise your dashboard, theme and font. Remember to save.</p>
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row">
        {/* section nav */}
        {!hideNavigation && <nav className="flex shrink-0 gap-2 overflow-x-auto lg:w-56 lg:flex-col lg:overflow-visible">
          {SETTINGS_SECTIONS.filter((item) => item.key !== 'users' || canManageUsers).map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setSection(key)}
              className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${section === key ? 'bg-[#2b2b2b] text-white shadow-md' : 'bg-white/70 text-slate-600 ring-1 ring-black/5 hover:text-[#2b2b2b]'}`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </nav>}

        {/* content */}
        <div className="min-w-0 flex-1">
          {section === 'users' && canManageUsers && <UserManagementPage />}
          {section === 'terms' && <TermsSettingsSection canEdit={canManageUsers} />}
          {section === 'dashboard' && (
            <>
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-semibold text-slate-800">Dashboard chart style</h3>
                <p className="mb-4 text-xs text-slate-500">How the KPI tiles on your dashboard are drawn.</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {CHART_STYLE_OPTIONS.map((opt) => (
                    <OptionCard key={opt.value} accent={accent} selected={draft.style === opt.value} onClick={() => setDraft((d) => ({ ...d, style: opt.value }))}>
                      <div className="flex h-16 items-center justify-center"><ChartPreview style={opt.value} cols={cols} /></div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{opt.label}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{opt.desc}</p>
                      </div>
                    </OptionCard>
                  ))}
                </div>
              </div>
              {canManageUsers && <DepartmentDashboardBuilder />}
            </>
          )}

          {section === 'theme' && (
            <div className={`${GLASS} p-5`}>
              <h3 className="text-sm font-semibold text-slate-800">System theme</h3>
              <p className="mb-4 text-xs text-slate-500">Changes the accent colour across the whole app and your dashboard charts.</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {THEME_OPTIONS.map((opt) => {
                  const c = PALETTES[opt.palette];
                  return (
                    <OptionCard key={opt.value} accent={opt.accent} selected={draft.theme === opt.value} onClick={() => setDraft((d) => ({ ...d, theme: opt.value }))}>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full ring-2 ring-white shadow" style={{ backgroundColor: opt.accent }}>
                        <span className="h-4 w-4 rounded-full bg-white/40" />
                      </span>
                      <div className="flex items-center justify-center gap-0.5">
                        {c.map((row, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ backgroundColor: row[1] }} />)}
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{opt.label}</p>
                    </OptionCard>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'font' && (
            <div className={`${GLASS} p-5`}>
              <h3 className="text-sm font-semibold text-slate-800">Font style</h3>
              <p className="mb-4 text-xs text-slate-500">The typeface used across the whole app.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {FONT_OPTIONS.map((opt) => (
                  <OptionCard key={opt.value} accent={accent} selected={draft.font === opt.value} onClick={() => setDraft((d) => ({ ...d, font: opt.value }))}>
                    <div className="flex w-full items-center gap-3" style={{ fontFamily: FONTS[opt.value] }}>
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-2xl font-bold text-slate-700">Aa</span>
                      <div className="min-w-0 text-left">
                        <p className="text-sm font-semibold text-slate-800">{opt.label}</p>
                        <p className="truncate text-[12px] text-slate-500">The quick brown fox — 12,345</p>
                      </div>
                    </div>
                  </OptionCard>
                ))}
              </div>
            </div>
          )}

          {section === 'notifications' && (
            <div className={`${GLASS} p-5`}>
              <h3 className="text-sm font-semibold text-slate-800">Notifications</h3>
              <p className="mb-4 text-xs text-slate-500">Choose which notifications are sent. Turn any category off to silence it for everyone.</p>

              {notifLoading ? <LoadingSkeleton rows={4} label="Loading notification settings" /> : (
                <div className="space-y-2.5">
                  {NOTIFY_CATEGORIES.map((c) => (
                    <div key={c.key} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">{c.label}</p>
                        <p className="text-[11px] text-slate-500">{c.desc}</p>
                      </div>
                      <Switch on={notifOn(c.key)} onToggle={() => setNotif((n) => ({ ...n, [c.key]: !(n[c.key] !== false) }))} />
                    </div>
                  ))}

                  <div className="flex items-center gap-3 pt-1">
                    <button onClick={saveNotif} disabled={notifSaving || !notifDirty}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-4 py-2.5 text-sm font-bold text-white shadow transition hover:bg-black disabled:opacity-50">
                      {notifSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
                    </button>
                    {notifMsg && <span className="text-xs font-medium text-emerald-600">{notifMsg}</span>}
                    {notifDirty && !notifMsg && <span className="text-xs text-amber-600">Unsaved changes</span>}
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'attendance' && (
            <div className={`${GLASS} p-5`}>
              <h3 className="text-sm font-semibold text-slate-800">Auto out-punch</h3>
              <p className="mb-4 text-xs text-slate-500">Automatically punch out everyone who checked in but never checked out, at a fixed time each night.</p>

              {autoLoading ? <LoadingSkeleton layout="details" rows={1} label="Loading attendance settings" /> : (
                <div className="space-y-4">
                  {/* toggle */}
                  <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ backgroundColor: autoEnabled ? '#2a9d8f' : '#94a3b8' }}><AlarmClock className="h-4 w-4" /></span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">Auto out-punch</p>
                        <p className="text-[11px] text-slate-500">{autoEnabled ? `On — everyone auto-punches out at ${hhmmLabel}` : 'Off — employees punch out manually'}</p>
                      </div>
                    </div>
                    <button role="switch" aria-checked={autoEnabled} onClick={() => setAutoEnabled((v) => !v)}
                      className="relative h-7 w-12 shrink-0 rounded-full transition-colors" style={{ backgroundColor: autoEnabled ? '#2a9d8f' : '#cbd5e1' }}>
                      <motion.span layout className="absolute top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ left: autoEnabled ? 24 : 4 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
                    </button>
                  </div>

                  {/* time */}
                  <div className={`flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition-opacity ${autoEnabled ? '' : 'pointer-events-none opacity-50'}`}>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Out-punch time</p>
                      <p className="text-[11px] text-slate-500">When the automatic punch-out runs each day.</p>
                    </div>
                    <input type="time" value={autoTime} onChange={(e) => setAutoTime(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2a9d8f]" />
                  </div>

                  <div className="flex items-center gap-3">
                    <button onClick={saveAuto} disabled={autoSaving || !autoDirty}
                      className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow transition disabled:opacity-50"
                      style={{ backgroundColor: '#2b2b2b' }}>
                      {autoSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
                    </button>
                    {autoMsg && <span className="text-xs font-medium text-emerald-600">{autoMsg}</span>}
                    {autoDirty && !autoMsg && <span className="text-xs text-amber-600">Unsaved changes</span>}
                  </div>

                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                    When ON, the server checks every minute after {hhmmLabel} and punches out anyone still checked in for the day. Each person is punched out only once.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* sticky save bar — appears when there are unsaved changes */}
      <AnimatePresence>
        {dirty && (
          <motion.div
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[min(92%,680px)] items-center justify-between gap-3 rounded-2xl bg-[#2b2b2b] px-5 py-3 text-white shadow-2xl ring-1 ring-white/10">
            <span className="flex items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} /> You have unsaved changes</span>
            <div className="flex items-center gap-2">
              <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/20"><RotateCcw className="h-3.5 w-3.5" /> Reset</button>
              <button onClick={save} disabled={uiSaving} className="erp-form-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-[#1f1f1f] shadow transition hover:brightness-105 disabled:opacity-60" style={{ backgroundColor: accent }}>{uiSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SettingsPage;
