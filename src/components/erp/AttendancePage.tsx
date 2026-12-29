import { LoadingSkeleton } from './LoadingSkeleton';
import { lockScroll } from '../../utils/smoothScroll';
import { createPortal } from 'react-dom';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, Calendar, Download, X, ChevronLeft, ChevronRight,
  TrendingUp, CheckCircle, XCircle, Clock, AlertTriangle, ExternalLink, Plus, Edit3, Trash2,
  List, Filter, Check, Loader2, MapPin, Navigation, FileSpreadsheet, Coffee
} from 'lucide-react';
import { erpApi, fmtDate, type ErpUser, type EmployeeOption } from './erpApi';
import { MarkAttendanceModal } from './MarkAttendanceModal';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const todayISO = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const YEARS = ['2024', '2025', '2026', '2027'];

interface AttendanceRecord {
  _id?: string;
  employeeId?: string;
  employeeName?: string;
  salesPersonName?: string;
  empCode?: string;
  inDateTime?: string;
  outDateTime?: string | null;
  loginDateTime?: string;
  logoutDateTime?: string | null;
  status?: string; // 'present' | 'half_day' | 'absent' | 'punch_miss' | 'completed'
  latitude?: number | '';
  longitude?: number | '';
  mapLink?: string;
  address?: string;
  totalHours?: string;
  date?: string;
  createdAt?: string;
  remarks?: string;
}

const fmtTime = (v: unknown): string => {
  if (!v) return '—';
  const d = new Date(v as string);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const timeToHHMM = (v: unknown): string => {
  if (!v) return '';
  const d = new Date(v as string);
  if (isNaN(d.getTime())) return String(v);
  return d.toTimeString().slice(0, 5);
};

// ───────────────────────── Timing Calculation Helpers ─────────────────────────
// Calculates total hours worked from totalHours string or from inDateTime & outDateTime
function parseHours(
  totalHours?: string | null,
  inDT?: string | null,
  outDT?: string | null
): number | null {
  if (totalHours) {
    const th = String(totalHours).trim();
    const hmMatch = th.match(/(\d+)\s*h(?:ours?)?(?:\s*(\d+)\s*m)?/i);
    if (hmMatch) {
      const h = parseInt(hmMatch[1], 10) || 0;
      const m = parseInt(hmMatch[2], 10) || 0;
      return h + m / 60;
    }
    const colonMatch = th.match(/^(\d+):(\d+)$/);
    if (colonMatch) {
      return parseInt(colonMatch[1], 10) + parseInt(colonMatch[2], 10) / 60;
    }
    const n = parseFloat(th);
    if (!isNaN(n)) return n;
  }
  if (inDT && outDT) {
    const t1 = new Date(inDT).getTime();
    const t2 = new Date(outDT).getTime();
    if (!isNaN(t1) && !isNaN(t2) && t2 > t1) {
      return (t2 - t1) / 3600000;
    }
  }
  return null;
}

function shiftHours(employee?: EmployeeOption | null): number {
  const minutes = (value?: string) => {
    const match = value?.match(/^(\d{1,2}):(\d{2})$/);
    return match && +match[1] < 24 && +match[2] < 60 ? +match[1] * 60 + +match[2] : null;
  };
  const start = minutes(employee?.shiftStart), end = minutes(employee?.shiftEnd);
  if (start === null || end === null || start === end) return 8;
  return ((end - start + 1440) % 1440) / 60;
}

function timingResult(rec: AttendanceRecord, fullDay: number): DayStatusResult {
  const punchIn = rec.inDateTime || rec.loginDateTime;
  const punchOut = rec.outDateTime || rec.logoutDateTime;
  const hours = punchIn && punchOut
    ? parseHours(null, punchIn, punchOut)
    : punchIn || punchOut ? null : parseHours(rec.totalHours);
  if (rec.status === 'absent') return { status: 'absent', hours: 0, label: 'Absent' };
  if (hours === null) return { status: 'punch_miss', hours, label: 'Punch Miss (Incomplete punches)' };
  if (hours === 0) return { status: 'absent', hours, label: 'Absent' };
  const status = hours >= fullDay ? 'present' : hours >= fullDay / 2 ? 'half_day' : 'punch_miss';
  return { status, hours, label: `${status.replace('_', ' ')} (${formatHours(hours)})` };
}

function formatHours(hours: number | null): string {
  if (hours === null) return '-';
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

type DayStatusType = 'present' | 'half_day' | 'absent' | 'punch_miss' | 'sunday' | 'today' | 'future' | 'empty';

interface DayStatusResult {
  status: DayStatusType;
  hours: number | null;
  label: string;
}

// Sunday=0 … Saturday=6 — matches Date.getDay() and the EmployeePage week-off picker.
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Evaluate day status strictly by working timing. `weekOffDay` is the employee's
// configured weekly-off day index (0-6); when no record exists on that day it's
// marked as the weekly off instead of a working absence.
function evaluateDayByTiming(
  rec: AttendanceRecord | undefined,
  dayNum: number,
  selectedMonth: number,
  selectedYear: number,
  weekOffDay: number = 0,
  fullDay: number = 8
): DayStatusResult {
  const cellDate = new Date(selectedYear, selectedMonth - 1, dayNum);
  const isWeekOff = weekOffDay >= 0 && cellDate.getDay() === weekOffDay;

  const now = new Date();
  const isToday =
    now.getFullYear() === selectedYear &&
    now.getMonth() + 1 === selectedMonth &&
    now.getDate() === dayNum;

  const isFuture =
    cellDate.getTime() > new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  if (rec) {
    return timingResult(rec, fullDay);
  }

  // If NO record exists for this day:
  if (isWeekOff) {
    return { status: 'sunday', hours: null, label: `${WEEKDAYS[weekOffDay]} (Weekly Off)` };
  }

  if (isToday) {
    return { status: 'today', hours: null, label: 'Today (Pending Punch)' };
  }

  if (isFuture) {
    return { status: 'future', hours: null, label: 'Upcoming' };
  }

  return { status: 'empty', hours: null, label: 'No punch' };
}

// ───────────────────────── Mark / Edit Modal ─────────────────────────
const MarkModal: React.FC<{
  date: string;
  employees: EmployeeOption[];
  preselectedEmpId?: string;
  initialData?: AttendanceRecord | null;
  onClose: () => void;
  onSaved: () => void;
}> = ({ date: initialDate, employees, preselectedEmpId, initialData, onClose, onSaved }) => {
  const [employeeId, setEmployeeId] = useState(initialData?.employeeId || preselectedEmpId || (employees[0]?._id || ''));
  const [date, setDate] = useState(initialData?.date ? String(initialData.date).slice(0, 10) : initialDate);
  const [status, setStatus] = useState<'present' | 'half_day' | 'absent' | 'punch_miss'>(
    (initialData?.status as any) || 'present'
  );
  const [inTime, setInTime] = useState(initialData?.inDateTime ? timeToHHMM(initialData.inDateTime) : '09:30');
  const [outTime, setOutTime] = useState(initialData?.outDateTime ? timeToHHMM(initialData.outDateTime) : '18:30');
  const [address, setAddress] = useState(initialData?.address || 'Raipur Office');
  const [remarks, setRemarks] = useState(initialData?.remarks || '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  // Auto calculate duration from in & out time
  const calculatedHours = useMemo(() => {
    if (status === 'absent') return 0;
    if (!inTime) return null;
    if (status === 'punch_miss' || !outTime) return null;
    const [h1, m1] = inTime.split(':').map(Number);
    const [h2, m2] = outTime.split(':').map(Number);
    const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    return diff > 0 ? diff / 60 : 0;
  }, [inTime, outTime, status]);

  // When status changes, adjust default timing
  const handleStatusChange = (newStatus: 'present' | 'half_day' | 'absent' | 'punch_miss') => {
    setStatus(newStatus);
    if (newStatus === 'half_day') {
      if (outTime === '18:30' || !outTime) setOutTime('14:00'); // 4h 30m
    } else if (newStatus === 'present') {
      if (outTime === '14:00' || !outTime) setOutTime('18:30'); // 9h 0m
    } else if (newStatus === 'punch_miss') {
      setOutTime('');
    }
  };

  // When time changes, optionally suggest status
  const handleOutTimeChange = (newOut: string) => {
    setOutTime(newOut);
    if (inTime && newOut) {
      const [h1, m1] = inTime.split(':').map(Number);
      const [h2, m2] = newOut.split(':').map(Number);
      const diffHrs = ((h2 * 60 + m2) - (h1 * 60 + m1)) / 60;
      if (diffHrs >= 8 && status === 'half_day') setStatus('present');
      else if (diffHrs >= 4 && diffHrs < 8 && status === 'present') setStatus('half_day');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) {
      setErr('Please select an employee.');
      return;
    }
    setSaving(true);
    setErr('');
    try {
      await erpApi.markAttendance({
        employeeId,
        date,
        status: status === 'punch_miss' ? 'present' : status,
        inTime: status === 'absent' ? '' : inTime,
        outTime: status === 'absent' || status === 'punch_miss' ? '' : outTime,
        address,
        remarks,
      });
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="erp-form-theme w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4"
      >
        <div className="erp-form-header flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{initialData ? 'Edit Attendance' : 'Mark Outstation Attendance'}</h3>
            <p className="text-xs text-slate-500">Calculates working hours automatically from timing</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        {err && <p className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600 font-semibold">{err}</p>}

        <form onSubmit={handleSave} className="erp-form-theme space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Employee</label>
            <CustomSelect
              value={employeeId}
              onChange={setEmployeeId}
              options={employees.map((emp) => ({ value: emp._id, label: `${emp.name} ${emp.empCode ? `(${emp.empCode})` : ''}` }))}
              placeholder="Select employee"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
              <CustomSelect
                value={status}
                onChange={(val) => handleStatusChange(val as any)}
                options={[
                  { value: 'present', label: 'Present (Full Day ≥ 8h)' },
                  { value: 'half_day', label: 'Half Day (4h - 8h)' },
                  { value: 'absent', label: 'Absent (0h)' },
                  { value: 'punch_miss', label: 'Punch Miss (In only)' }
                ]}
              />
            </div>
          </div>

          {status !== 'absent' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">In Time</label>
                  <input
                    type="time"
                    value={inTime}
                    onChange={(e) => setInTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500"
                  />
                </div>
                {status !== 'punch_miss' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Out Time</label>
                    <input
                      type="time"
                      value={outTime}
                      onChange={(e) => handleOutTimeChange(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500"
                    />
                  </div>
                )}
              </div>

              {/* Live Timing Indicator */}
              {calculatedHours !== null && (
                <div className="flex items-center justify-between rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs text-teal-800">
                  <span className="font-medium">Calculated Duration:</span>
                  <span className="font-black">
                    {Math.floor(calculatedHours)}h {Math.round((calculatedHours % 1) * 60)}m &bull;{' '}
                    {calculatedHours >= 8 ? 'Full Day Present' : calculatedHours >= 4 ? 'Half Day' : 'Punch Miss (<4h)'}
                  </span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Address / Site Location</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Tilda Neora, Raipur Tahsil, Raipur, Chhattisgarh"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. On-site client audit, factory visit"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save Entry
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// ───────────────────────── Main Attendance Component ─────────────────────────
export const AttendancePage: React.FC<{ user: ErpUser; admin: boolean }> = ({ user, admin }) => {
  const still = useReducedMotion();

  // Filters State matching screenshot
  const [search, setSearch] = useState('');
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);
  const filterSheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!advancedFiltersOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const releaseScroll = lockScroll();
    const desktop = window.matchMedia('(min-width: 640px)');
    const closeOnDesktop = () => { if (desktop.matches) setAdvancedFiltersOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAdvancedFiltersOpen(false);
      if (event.key !== 'Tab') return;
      const elements = filterSheetRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]');
      if (!elements?.length) return;
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    desktop.addEventListener('change', closeOnDesktop);
    document.addEventListener('keydown', onKey);
    return () => { releaseScroll(); document.removeEventListener('keydown', onKey); desktop.removeEventListener('change', closeOnDesktop); previous?.focus(); };
  }, [advancedFiltersOpen]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>(admin ? 'all' : user.id || '');
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');


  // View mode: 'calendar' | 'log' (Admin defaults to 'log' so mobile/desktop immediately show attendance entries)
  const [viewMode, setViewMode] = useState<'calendar' | 'log'>(admin ? 'log' : 'calendar');

  // Optional single-day filter (Admin defaults to Today so who came in today is immediately visible)
  const [dateFilter, setDateFilter] = useState<string>(admin ? todayISO() : '');

  // Selected date for the Day Log (defaults to today or 1st of month)
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(new Date().getDate());

  // Data state
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Modal state
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AttendanceRecord | null>(null);
  const [selfCheckInOpen, setSelfCheckInOpen] = useState(false);
  const [todayCheckIn, setTodayCheckIn] = useState<string>('');
  const [mobilePicker, setMobilePicker] = useState<'employee' | 'month' | 'year' | null>(null);
  const [mobileEmpQuery, setMobileEmpQuery] = useState('');
  const [todaySummaryTab, setTodaySummaryTab] = useState<'present' | 'absent' | null>(null);

  // 1. Fetch Employees
  useEffect(() => {
    erpApi.employees()
      .then((r) => {
        const rows = (r.rows as EmployeeOption[]) || [];
        setEmployees(admin ? rows : rows.filter((e) => e._id === user.id));
      })
      .catch(() => setEmployees([]));
  }, [user.id, admin]);

  // 2. Fetch Attendance for the selected month & year (and all count)
  const loadMonthData = () => {
    if (!admin && !user.id) { setRecords([]); setLoading(false); return; }
    setLoading(true);
    // Request all records for selected month & year from attendancelogs
    erpApi.attendance({ month: selectedMonth, year: selectedYear, ...(admin ? { all: true } : { employeeId: user.id }) })
      .then((res) => {
        const rows = (res.rows as AttendanceRecord[]) || [];
        setRecords(rows);
        setTotalCount(rows.length);
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMonthData();
  }, [selectedMonth, selectedYear, admin, user.id]);

  // Selected employee object
  const currentEmp = useMemo(() => {
    return employees.find((e) => e._id === selectedEmpId) || null;
  }, [employees, selectedEmpId]);

  // Filter records by employee, search, category, location
  const filteredRecords = useMemo(() => {
    return records.map((r) => {
      const employee = employees.find((e) => e._id === String(r.employeeId));
      const result = timingResult(r, shiftHours(employee));
      return { ...r, status: result.status, totalHours: result.hours === null ? '' : formatHours(result.hours) };
    }).filter((r) => {
      // Employee filter
      if (selectedEmpId && selectedEmpId !== 'all' && String(r.employeeId) !== String(selectedEmpId)) {
        return false;
      }
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const str = `${r.employeeName || ''} ${r.empCode || ''} ${r.address || ''} ${r.date || ''}`.toLowerCase();
        if (!str.includes(q)) return false;
      }
      // Category filter
      if (selectedCategory !== 'All Categories') {
        const cat = selectedCategory.toLowerCase();
        if (cat === 'present' && r.status !== 'present') return false;
        if (cat === 'half day' && r.status !== 'half_day') return false;
        if (cat === 'absent' && r.status !== 'absent') return false;
        if (cat === 'punch miss' && (r.status !== 'punch_miss' && (!r.inDateTime || r.outDateTime))) return false;
      }
      // Date filter (Today or specific date)
      if (dateFilter) {
        const recDate = String(r.date || r.createdAt || '').slice(0, 10);
        if (recDate !== dateFilter) return false;
      }
      // Location filter
      if (selectedLocation !== 'All Locations') {
        if (!r.address || !r.address.toLowerCase().includes(selectedLocation.toLowerCase())) return false;
      }
      return true;
    });
  }, [records, employees, selectedEmpId, search, selectedCategory, selectedLocation, dateFilter]);

  const calendarRecords = useMemo(() => filteredRecords.filter((r) =>
    !currentEmp || String(r.employeeId) === currentEmp._id
  ), [filteredRecords, currentEmp]);

  // Map of Day Number (1-31) -> Attendance Record for the current employee in the selected month
  const dayMap = useMemo(() => {
    const map = new Map<number, AttendanceRecord>();
    if (!currentEmp) return map;
    for (const r of calendarRecords) {
      if (r.date) {
        const dateStr = String(r.date).slice(0, 10);
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const m = parseInt(parts[1], 10);
          const d = parseInt(parts[2], 10);
          if (m === selectedMonth && !isNaN(d)) {
            map.set(d, r);
            continue;
          }
        }
        const d = new Date(r.date);
        if (!isNaN(d.getTime())) {
          map.set(d.getUTCDate(), r);
        }
      }
    }
    return map;
  }, [calendarRecords, selectedMonth, currentEmp]);

  // Timing-based KPI calculations:
  // - Working hours ≥ 8 hrs -> Full Day Present (1.0)
  // - Working hours 4 - 8 hrs -> Half Day (adds 0.5 to Present, 0.5 to Absent, +1 to Half Day count)
  // - Absent / 0 hrs -> Absent (1.0)
  // - Working hours < 4 hrs or In-only without Out -> Punch Miss
  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let halfDay = 0;
    let punchMiss = 0;
    let workingHours = 0;

    for (const r of calendarRecords) {
      const result = timingResult(r, shiftHours(employees.find((e) => e._id === String(r.employeeId))));
      workingHours += result.hours || 0;
      if (result.status === 'absent') absent++;
      else if (result.status === 'half_day') { halfDay++; present += 0.5; absent += 0.5; }
      else if (result.status === 'punch_miss') punchMiss++;
      else present++;
    }

    return {
      present: Number(present.toFixed(1)),
      absent: Number(absent.toFixed(1)),
      halfDay,
      punchMiss,
      workingHours: Number(workingHours.toFixed(1)),
      weekOff: currentEmp ? Array.from({ length: new Date(selectedYear, selectedMonth, 0).getDate() }, (_, i) => new Date(selectedYear, selectedMonth - 1, i + 1)).filter((date) => {
        const off = WEEKDAYS.indexOf(currentEmp.weekOff || 'Sunday');
        return date <= new Date() && date.getDay() === off;
      }).length : 0,
      totalRecords: calendarRecords.length,
    };
  }, [calendarRecords, employees, currentEmp, selectedMonth, selectedYear]);

  const todaySummary = useMemo(() => {
    const today = todayISO();
    const istDateISO = (v: unknown) => {
      if (!v) return '';
      const s = String(v).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const d = new Date(s);
      if (isNaN(d.getTime())) return s.slice(0, 10);
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    };
    const byEmp = new Map<string, AttendanceRecord>();
    for (const r of records) {
      const d = istDateISO(r.date || r.inDateTime || r.loginDateTime);
      if (d !== today) continue;
      const eid = String(r.employeeId || '');
      if (eid && !byEmp.has(eid)) byEmp.set(eid, r);
    }
    const present: { id: string; name: string; empCode?: string; punchIn: string; location: string; mapLink?: string }[] = [];
    const absent: { id: string; name: string; empCode?: string }[] = [];
    const seen = new Set<string>();
    for (const emp of employees) {
      seen.add(emp._id);
      const rec = byEmp.get(emp._id);
      const punchInRaw = rec?.inDateTime || rec?.loginDateTime;
      if (rec && rec.status !== 'absent' && (punchInRaw || ['present', 'half_day', 'completed'].includes(String(rec.status || '')))) {
        const lat = rec.latitude !== undefined && rec.latitude !== '' ? Number(rec.latitude) : null;
        const lng = rec.longitude !== undefined && rec.longitude !== '' ? Number(rec.longitude) : null;
        const coords = lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng) ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : '';
        present.push({
          id: emp._id,
          name: emp.name,
          empCode: emp.empCode,
          punchIn: fmtTime(punchInRaw),
          location: rec.address || coords || 'Location not captured',
          mapLink: rec.mapLink || (lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng) ? `https://maps.google.com/?q=${lat},${lng}` : undefined),
        });
      } else {
        absent.push({ id: emp._id, name: emp.name, empCode: emp.empCode });
      }
    }
    for (const [eid, rec] of byEmp.entries()) {
      if (seen.has(eid)) continue;
      const punchInRaw = rec.inDateTime || rec.loginDateTime;
      if (rec.status !== 'absent' && (punchInRaw || ['present', 'half_day', 'completed'].includes(String(rec.status || '')))) {
        const lat = rec.latitude !== undefined && rec.latitude !== '' ? Number(rec.latitude) : null;
        const lng = rec.longitude !== undefined && rec.longitude !== '' ? Number(rec.longitude) : null;
        const coords = lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng) ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : '';
        present.push({
          id: eid,
          name: rec.employeeName || rec.salesPersonName || 'Employee',
          empCode: rec.empCode,
          punchIn: fmtTime(punchInRaw),
          location: rec.address || coords || 'Location not captured',
          mapLink: rec.mapLink || (lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng) ? `https://maps.google.com/?q=${lat},${lng}` : undefined),
        });
      }
    }
    return { present, absent };
  }, [records, employees]);

  // Selected Day's Log Record
  const selectedDayLog = useMemo(() => {
    return dayMap.get(selectedDayNumber) || null;
  }, [dayMap, selectedDayNumber]);

  // Month Calendar Days Generator
  // Selected employee + their configured weekly-off day (defaults to Sunday).
  const selectedEmployee = useMemo(
    () => currentEmp,
    [currentEmp],
  );
  const weekOffDay = useMemo(() => {
    const wo = selectedEmployee?.weekOff;
    const idx = wo ? WEEKDAYS.indexOf(wo) : 0;
    return idx >= 0 ? idx : 0;
  }, [selectedEmployee]);

  const calendarGrid = useMemo(() => {
    const firstDayIndex = new Date(selectedYear, selectedMonth - 1, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const prevMonthDays = new Date(selectedYear, selectedMonth - 1, 0).getDate();

    const days = [];
    // Previous month trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({ day: prevMonthDays - i, isCurrentMonth: false });
    }
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ day: i, isCurrentMonth: true });
    }
    // Next month leading days (to complete 35 or 42 grid cells)
    const totalSlots = days.length <= 35 ? 35 : 42;
    const remaining = totalSlots - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ day: i, isCurrentMonth: false });
    }
    return days;
  }, [selectedMonth, selectedYear]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (selectedEmpId && selectedEmpId !== 'all') count++;
    if (selectedMonth) count++;
    if (selectedYear) count++;
    if (selectedLocation !== 'All Locations') count++;
    if (selectedCategory !== 'All Categories') count++;
    return count;
  }, [search, selectedEmpId, selectedMonth, selectedYear, selectedLocation, selectedCategory]);

  // Navigate month
  const prevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Export to CSV / Excel
  const downloadExcel = () => {
    const headers = ['Employee Name', 'Emp Code', 'Date', 'Status', 'In Time', 'Out Time', 'Total Hours', 'Address'];
    const rows = filteredRecords.map((r) => [
      `"${r.employeeName || currentEmp?.name || ''}"`,
      `"${r.empCode || currentEmp?.empCode || ''}"`,
      `"${r.date ? String(r.date).slice(0, 10) : ''}"`,
      `"${r.status?.replace('_', ' ') || 'present'}"`,
      `"${fmtTime(r.inDateTime || r.loginDateTime)}"`,
      `"${fmtTime(r.outDateTime || r.logoutDateTime)}"`,
      `"${r.totalHours || ''}"`,
      `"${(r.address || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Attendance_${MONTHS[selectedMonth - 1]}_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Delete attendance record
  const handleDeleteRecord = async (id?: string) => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this attendance record?')) return;
    try {
      await erpApi.deleteAttendance(id);
      loadMonthData();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  // Helper to format ISO date string for Day Log
  const selectedDateISO = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDayNumber).padStart(2, '0')}`;

  const handleDateFilterChange = (val: string) => {
    setDateFilter(val);
    if (val) {
      const [y, m] = val.split('-').map(Number);
      if (y && m) {
        if (y !== selectedYear) setSelectedYear(y);
        if (m !== selectedMonth) setSelectedMonth(m);
      }
    }
  };

  const extraFilterCount = Number(!!search.trim()) + Number(selectedLocation !== 'All Locations') + Number(selectedCategory !== 'All Categories') + Number(admin && selectedEmpId !== 'all') + Number(Boolean(dateFilter));
  const resetFilters = () => { setSearch(''); setSelectedLocation('All Locations'); setSelectedCategory('All Categories'); if (admin) { setSelectedEmpId('all'); setDateFilter(todayISO()); } else { setDateFilter(''); } };
  const renderMobileModalFilters = () => {
    const selectedEmpName = selectedEmpId === 'all' ? 'All Employees' : (employees.find((e) => e._id === selectedEmpId)?.name || 'Select Employee');
    const filteredEmps = employees.filter((e) => !mobileEmpQuery.trim() || e.name.toLowerCase().includes(mobileEmpQuery.trim().toLowerCase()));

    return (
      <div className="space-y-3.5">
        {/* SEARCH */}
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, emp code, address..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
            />
          </div>
        </div>

        {/* DATE (Admin) */}
        {admin && (
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Date</label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDateFilterChange(todayISO())}
                className={`h-9 shrink-0 rounded-xl px-3 text-xs font-bold transition ${dateFilter === todayISO() ? 'bg-teal-600 text-white shadow-sm' : 'border border-slate-200 bg-slate-50 text-slate-700'}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className={`h-9 shrink-0 rounded-xl px-3 text-xs font-bold transition ${!dateFilter ? 'bg-teal-600 text-white shadow-sm' : 'border border-slate-200 bg-slate-50 text-slate-700'}`}
              >
                All Month
              </button>
              <input
                type="date"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => handleDateFilterChange(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
          </div>
        )}

        {/* EMPLOYEE (Inline Accordion Picker) */}
        {admin && (
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Employee</label>
            <button
              type="button"
              onClick={() => { setMobilePicker(mobilePicker === 'employee' ? null : 'employee'); setMobileEmpQuery(''); }}
              className={`flex h-10 w-full items-center justify-between rounded-xl border px-3 text-xs font-semibold transition ${
                mobilePicker === 'employee' ? 'border-teal-500 bg-teal-50/40 text-teal-900' : 'border-slate-200 bg-slate-50/70 text-slate-800'
              }`}
            >
              <span className="truncate">{selectedEmpName}</span>
              <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${mobilePicker === 'employee' ? 'rotate-90 text-teal-600' : ''}`} />
            </button>
            {mobilePicker === 'employee' && (
              <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-2">
                  <input
                    type="text"
                    value={mobileEmpQuery}
                    onChange={(e) => setMobileEmpQuery(e.target.value)}
                    placeholder="Search employee..."
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto p-1">
                  <button
                    type="button"
                    onClick={() => { setSelectedEmpId('all'); setMobilePicker(null); }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold ${
                      selectedEmpId === 'all' ? 'bg-teal-600 text-white' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>All Employees</span>
                    {selectedEmpId === 'all' && <Check className="h-3.5 w-3.5" />}
                  </button>
                  {filteredEmps.map((emp) => (
                    <button
                      key={emp._id}
                      type="button"
                      onClick={() => { setSelectedEmpId(emp._id); setMobilePicker(null); }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                        selectedEmpId === emp._id ? 'bg-teal-600 text-white font-semibold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{emp.name}</span>
                      {selectedEmpId === emp._id && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  ))}
                  {filteredEmps.length === 0 && (
                    <p className="px-2.5 py-2 text-xs text-slate-400">No employee found</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MONTH & YEAR (Inline Pill Pickers) */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Month</label>
            <button
              type="button"
              onClick={() => setMobilePicker(mobilePicker === 'month' ? null : 'month')}
              className={`flex h-10 w-full items-center justify-between rounded-xl border px-3 text-xs font-semibold transition ${
                mobilePicker === 'month' ? 'border-teal-500 bg-teal-50/40 text-teal-900' : 'border-slate-200 bg-slate-50/70 text-slate-800'
              }`}
            >
              <span>{MONTHS[selectedMonth - 1]}</span>
              <ChevronRight className={`h-4 w-4 text-slate-400 transition-transform ${mobilePicker === 'month' ? 'rotate-90 text-teal-600' : ''}`} />
            </button>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Year</label>
            <button
              type="button"
              onClick={() => setMobilePicker(mobilePicker === 'year' ? null : 'year')}
              className={`flex h-10 w-full items-center justify-between rounded-xl border px-3 text-xs font-semibold transition ${
                mobilePicker === 'year' ? 'border-teal-500 bg-teal-50/40 text-teal-900' : 'border-slate-200 bg-slate-50/70 text-slate-800'
              }`}
            >
              <span>{selectedYear}</span>
              <ChevronRight className={`h-4 w-4 text-slate-400 transition-transform ${mobilePicker === 'year' ? 'rotate-90 text-teal-600' : ''}`} />
            </button>
          </div>
        </div>

        {mobilePicker === 'month' && (
          <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
            {MONTHS.map((m, idx) => {
              const mNum = idx + 1;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setSelectedMonth(mNum);
                    if (dateFilter && Number(dateFilter.slice(5, 7)) !== mNum) setDateFilter('');
                    setMobilePicker(null);
                  }}
                  className={`h-8 rounded-lg text-[11px] font-bold transition ${
                    selectedMonth === mNum ? 'bg-teal-600 text-white shadow-sm' : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {m.slice(0, 3)}
                </button>
              );
            })}
          </div>
        )}

        {mobilePicker === 'year' && (
          <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
            {YEARS.map((y) => {
              const yNum = Number(y);
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setSelectedYear(yNum);
                    if (dateFilter && Number(dateFilter.slice(0, 4)) !== yNum) setDateFilter('');
                    setMobilePicker(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-bold transition ${
                    selectedYear === yNum ? 'bg-teal-600 text-white shadow-sm' : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {y}
                </button>
              );
            })}
          </div>
        )}

        {/* LOCATION PILLS */}
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Location</label>
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: 'All Locations', label: 'All' },
              { value: 'Raipur', label: 'Raipur' },
              { value: 'Tilda', label: 'Tilda Neora' },
              { value: 'Office', label: 'Main Office' },
            ].map((loc) => (
              <button
                key={loc.value}
                type="button"
                onClick={() => setSelectedLocation(loc.value)}
                className={`h-8 rounded-xl px-3 text-xs font-bold transition ${
                  selectedLocation === loc.value
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {loc.label}
              </button>
            ))}
          </div>
        </div>

        {/* STATUS / CATEGORY PILLS */}
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Status</label>
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: 'All Categories', label: 'All' },
              { value: 'Present', label: 'Present' },
              { value: 'Half Day', label: 'Half Day' },
              { value: 'Absent', label: 'Absent' },
              { value: 'Punch Miss', label: 'Punch Miss' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setSelectedCategory(item.value)}
                className={`h-8 rounded-xl px-3 text-xs font-bold transition ${
                  selectedCategory === item.value
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderFilterFields = (inModal = false) => (
<div className="mt-2 grid grid-cols-2 gap-2.5 sm:mt-3.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          {/* SEARCH */}
          <div className="col-span-2 sm:col-span-1">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search attendance..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-2.5 text-sm font-medium text-slate-800 outline-none sm:text-xs focus:border-teal-500"
              />
            </div>
          </div>

          {/* EMPLOYEE */}
          {admin && <div className="col-span-2 sm:col-span-1">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Employee</label>
            <CustomSelect
              constrainMenu={inModal}
              value={selectedEmpId}
              onChange={setSelectedEmpId}
              options={[...(admin ? [{ value: 'all', label: 'All Employees' }] : []), ...employees.map((emp) => ({ value: emp._id, label: emp.name }))]}
            />
          </div>}

          {/* MONTH */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Month</label>
            <CustomSelect
              constrainMenu={inModal}
              value={String(selectedMonth)}
              onChange={(val) => {
                const nextMonth = Number(val);
                setSelectedMonth(nextMonth);
                if (dateFilter && Number(dateFilter.slice(5, 7)) !== nextMonth) setDateFilter('');
              }}
              options={MONTHS.map((m, idx) => ({ value: String(idx + 1), label: m }))}
            />
          </div>

          {/* YEAR */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Year</label>
            <CustomSelect
              constrainMenu={inModal}
              value={String(selectedYear)}
              onChange={(val) => {
                const nextYear = Number(val);
                setSelectedYear(nextYear);
                if (dateFilter && Number(dateFilter.slice(0, 4)) !== nextYear) setDateFilter('');
              }}
              options={YEARS.map((y) => ({ value: y, label: y }))}
            />
          </div>

          {/* LAT / LONG */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Location</label>
            <CustomSelect
              constrainMenu={inModal}
              value={selectedLocation}
              onChange={setSelectedLocation}
              options={[
                { value: 'All Locations', label: 'All Locations' },
                { value: 'Raipur', label: 'Raipur' },
                { value: 'Tilda', label: 'Tilda Neora' },
                { value: 'Office', label: 'Main Office' },
              ]}
            />
          </div>

          {/* CATEGORY */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Category</label>
            <CustomSelect
              constrainMenu={inModal}
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                { value: 'All Categories', label: 'All Categories' },
                { value: 'Present', label: 'Present' },
                { value: 'Half Day', label: 'Half Day' },
                { value: 'Absent', label: 'Absent' },
                { value: 'Punch Miss', label: 'Punch Miss' },
              ]}
            />
          </div>
        </div>
  );


  return (
    <div className="space-y-3 font-sans pb-10 sm:space-y-5">
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-emerald-800 via-teal-700 to-sky-900 px-4 py-2.5 text-white shadow-[0_8px_24px_-14px_rgba(15,118,110,0.7)] sm:hidden">
        <div aria-hidden className="pointer-events-none absolute -right-6 -top-12 h-36 w-36 rounded-full bg-white/5" />
        <div className="relative flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight">Attendance</h1>
            <p className="mt-0.5 text-[10px] text-teal-50/85">
              {loading ? 'Loading records...' : `${filteredRecords.length} records shown from ${totalCount} entries`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {admin && (
              <button
                type="button"
                onClick={downloadExcel}
                aria-label="Download Excel"
                className="flex h-10 items-center gap-1 rounded-full bg-rose-500/90 px-3 text-[11px] font-bold text-white shadow-sm"
              >
                <Download className="h-3.5 w-3.5" /> Excel
              </button>
            )}
            <button onClick={() => setAdvancedFiltersOpen(true)} aria-label="Open attendance filters" aria-haspopup="dialog" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/10">
              <Filter className="h-4.5 w-4.5" />
              {extraFilterCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-300 px-1 text-[9px] font-bold text-teal-950">{extraFilterCount}</span>}
            </button>
          </div>
        </div>
      </section>
      {/* ───────────────────────── 0. MARK ATTENDANCE CARD (Mobile Only) ───────────────────────── */}


      {/* ───────────────────────── 1. TOP BANNER (Desktop) ───────────────────────── */}
      {admin && (
      <motion.div
        initial={still ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative hidden overflow-hidden rounded-2xl bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-700 px-6 py-5 text-white shadow-md sm:block sm:px-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Attendance</h1>
            <p className="mt-1 text-xs text-teal-100 font-medium">
              {filteredRecords.length} records shown from {totalCount} total entries
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1e1b4b] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#282467]"
            >
              <Download className="h-4 w-4" /> Download Report
            </button>
            <button
              onClick={downloadExcel}
              className="inline-flex items-center gap-2 rounded-xl bg-[#e11d48] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#f43f5e]"
            >
              <Download className="h-4 w-4" /> Download Excel
            </button>
          </div>
        </div>
      </motion.div>
      )}

      {admin && (
        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">Today&apos;s Summary</h2>
              <p className="text-[11px] text-slate-500">{fmtDate(todayISO())} · Tap Present or Absent to view details</p>
            </div>
            {todaySummaryTab && (
              <button
                type="button"
                onClick={() => setTodaySummaryTab(null)}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-100 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" /> Close
              </button>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTodaySummaryTab((t) => (t === 'present' ? null : 'present'))}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                todaySummaryTab === 'present'
                  ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/30'
                  : 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50'
              }`}
            >
              <div>
                <span className="block text-[11px] font-bold text-emerald-800">Present Today</span>
                <span className="mt-0.5 block text-xl font-black tabular-nums text-emerald-950">{todaySummary.present.length}</span>
              </div>
              <CheckCircle className="h-6 w-6 text-emerald-600" />
            </button>
            <button
              type="button"
              onClick={() => setTodaySummaryTab((t) => (t === 'absent' ? null : 'absent'))}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                todaySummaryTab === 'absent'
                  ? 'border-rose-500 bg-rose-50 ring-1 ring-rose-500/30'
                  : 'border-rose-200 bg-rose-50/50 hover:bg-rose-50'
              }`}
            >
              <div>
                <span className="block text-[11px] font-bold text-rose-800">Absent Today</span>
                <span className="mt-0.5 block text-xl font-black tabular-nums text-rose-950">{todaySummary.absent.length}</span>
              </div>
              <XCircle className="h-6 w-6 text-rose-600" />
            </button>
          </div>
          {todaySummaryTab === 'present' && (
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto border-t border-slate-100 pt-3">
              {todaySummary.present.length === 0 ? (
                <p className="py-2 text-center text-xs text-slate-500">No employees punched in today yet.</p>
              ) : (
                todaySummary.present.map((item) => (
                  <div key={item.id} className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {item.name} {item.empCode ? <span className="font-normal text-slate-500">({item.empCode})</span> : null}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                        <Clock className="h-3 w-3" /> {item.punchIn}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2 text-[11px] text-slate-600">
                      <span className="inline-flex items-start gap-1">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                        <span className="break-words">{item.location}</span>
                      </span>
                      {item.mapLink && (
                        <a
                          href={item.mapLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-0.5 font-bold text-blue-700 underline"
                        >
                          Map <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
          {todaySummaryTab === 'absent' && (
            <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto border-t border-slate-100 pt-3">
              {todaySummary.absent.length === 0 ? (
                <p className="py-2 text-center text-xs text-slate-500">No absent employees today.</p>
              ) : (
                todaySummary.absent.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{item.name}</span>
                      {item.empCode && (
                        <span className="ml-1.5 text-[11px] text-slate-500">
                          {item.empCode}
                        </span>
                      )}
                    </div>
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">Absent</span>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────── 2. FILTERS CARD ───────────────────────── */}
      <div className="hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:block">
        <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700"><Filter className="h-4 w-4" />Filters</h2><span className="text-xs text-slate-500">{activeFiltersCount} active</span></div>
        {renderFilterFields(false)}
      </div>
      {advancedFiltersOpen && createPortal(
        <div className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-950/45 backdrop-blur-sm sm:hidden" onClick={() => setAdvancedFiltersOpen(false)}>
          <motion.div ref={filterSheetRef} role="dialog" aria-modal="true" aria-labelledby="attendance-filter-title" initial={still ? false : { y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={(event) => event.stopPropagation()} className="erp-form-theme flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl">
            <div className="shrink-0 border-b border-slate-100 bg-white px-5 pb-3 pt-3">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-200" />
              <div className="flex items-center justify-between">
                <div>
                  <h2 id="attendance-filter-title" className="text-base font-bold text-slate-900">Attendance filters</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Filter by date, staff, location or status</p>
                </div>
                <button autoFocus onClick={() => setAdvancedFiltersOpen(false)} aria-label="Close filters" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-4">
              {renderMobileModalFilters()}
            </div>
            <div className="flex shrink-0 gap-3 border-t border-slate-100 bg-white px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-3">
              <button onClick={resetFilters} className="min-h-11 rounded-2xl border border-slate-200 px-5 text-sm font-semibold text-slate-600">Reset</button>
              <button onClick={() => setAdvancedFiltersOpen(false)} className="min-h-11 flex-1 rounded-2xl bg-gradient-to-r from-teal-700 to-cyan-800 px-4 text-sm font-semibold text-white shadow-lg shadow-teal-900/10">Show {filteredRecords.length} records</button>
            </div>
          </motion.div>
        </div>, document.body)}


      {/* ───────────────────────── 3. SECTION HEADER & VIEW SWITCHER ───────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">{viewMode === 'calendar' ? 'ATTENDANCE CALENDAR' : 'OUTSTATION LOG'}</h2>
          <p className="text-xs text-slate-500 font-medium">
            {currentEmp ? currentEmp.name : 'All Employees'} - {dateFilter ? (dateFilter === todayISO() ? `Today (${fmtDate(dateFilter)})` : fmtDate(dateFilter)) : `${MONTHS[selectedMonth - 1]} ${selectedYear}`}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {admin && (
            <div className="flex w-full items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm sm:w-auto">
              <button
                type="button"
                onClick={() => handleDateFilterChange(todayISO())}
                className={`min-h-8 flex-1 rounded-xl px-3 py-1 text-xs font-bold transition sm:flex-none ${
                  dateFilter === todayISO()
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className={`min-h-8 flex-1 rounded-xl px-3 py-1 text-xs font-bold transition sm:flex-none ${
                  !dateFilter
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                All Month
              </button>
              <input
                type="date"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => handleDateFilterChange(e.target.value)}
                className="min-h-8 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
              />
            </div>
          )}
          {/* Switcher: Calendar vs Attendance Log */}
          <div className="inline-flex w-full rounded-full border border-slate-200 bg-white p-1 shadow-sm sm:w-auto">
            <button
              onClick={() => setViewMode('calendar')}
              className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:flex-none ${
                viewMode === 'calendar' ? 'bg-gradient-to-r from-indigo-700 to-blue-600 text-white shadow-md shadow-indigo-500/15' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Calendar
            </button>
            <button
              onClick={() => setViewMode('log')}
              className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:flex-none ${
                viewMode === 'log' ? 'bg-gradient-to-r from-indigo-700 to-blue-600 text-white shadow-md shadow-indigo-500/15' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Outstation Log
            </button>
          </div>

          <button
            hidden={!admin}
            onClick={() => {
              setEditTarget(null);
              setMarkModalOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white shadow hover:bg-teal-700 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Mark Entry
          </button>
        </div>
      </div>

      {/* ───────────────────────── 4. MAIN SPLIT BODY ───────────────────────── */}
      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12">
          {/* ── Left Column: Interactive Month Calendar (5/12) ── */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="space-y-2"><h3 className="text-base font-black text-slate-900">Calendar</h3>
              {!currentEmp && <p className="text-xs text-slate-500">Select an employee above to view their calendar.</p>}</div>
              <button
                onClick={() => {
                  setSelectedMonth(new Date().getMonth() + 1);
                  setSelectedYear(new Date().getFullYear());
                  setSelectedDayNumber(new Date().getDate());
                }}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Go to calendar
              </button>
            </div>

            {/* Month Nav Bar */}
            <div className="mt-4 flex items-center justify-between px-2">
              <button
                onClick={prevMonth}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h4 className="text-sm font-black text-slate-900">
                {MONTHS[selectedMonth - 1]} {selectedYear}
              </h4>
              <button
                onClick={nextMonth}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekdays Row */}
            <div className="mt-3 grid grid-cols-7 text-center text-xs font-bold text-slate-600">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
                <div key={w} className="py-1">{w}</div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="mt-1 grid grid-cols-7 gap-y-2 gap-x-1 text-center text-xs font-bold">
              {calendarGrid.map((cell, idx) => {
                if (!cell.isCurrentMonth) {
                  return (
                    <div key={idx} className="flex h-9 w-9 items-center justify-center mx-auto text-slate-300 font-normal">
                      {cell.day}
                    </div>
                  );
                }

                const dayNum = cell.day;
                const rec = dayMap.get(dayNum);
                const isSelected = selectedDayNumber === dayNum;

                const dayInfo = currentEmp ? evaluateDayByTiming(rec, dayNum, selectedMonth, selectedYear, weekOffDay, shiftHours(currentEmp)) : { status: 'future' as DayStatusType, hours: null, label: 'Select an employee' };
                const now = new Date();
                const isToday =
                  now.getFullYear() === selectedYear &&
                  now.getMonth() + 1 === selectedMonth &&
                  now.getDate() === dayNum;

                // Color-coding strictly matching screenshot:
                let circleStyle: React.CSSProperties = { border: '1px solid #e2e8f0', backgroundColor: '#fff' };
                let textClass = 'text-slate-800 font-medium';
                let hasRedDot = false;

                if (dayInfo.status === 'absent') {
                  // Solid Red circle with white text (like Day 16 in screenshot)
                  circleStyle = { backgroundColor: '#ef4444' };
                  textClass = 'text-white font-black';
                  hasRedDot = true;
                } else if (dayInfo.status === 'half_day') {
                  // Half green / half pink circle (like Days 3-9, 13, 15, 17, 19, 21, 23, 24 in screenshot)
                  circleStyle = { background: 'linear-gradient(90deg, #a7f3d0 50%, #fecdd3 50%)' };
                  textClass = 'text-slate-900 font-bold';
                } else if (dayInfo.status === 'punch_miss') {
                  circleStyle = { backgroundColor: '#fed7aa' };
                  textClass = 'text-amber-950 font-bold';
                } else if (dayInfo.status === 'present') {
                  // Mint green circle (like Days 1, 2, 10, 11, 12, 14, 20, 22 in screenshot)
                  circleStyle = { backgroundColor: '#a7f3d0' };
                  textClass = 'text-slate-900 font-semibold';
                } else if (dayInfo.status === 'sunday') {
                  // Soft purple circle (like Day 18 in screenshot)
                  circleStyle = { backgroundColor: '#ede9fe' };
                  textClass = 'text-[#6d28d9] font-bold';
                }

                // Ring outlines:
                let ringClass = '';
                if (isSelected) {
                  ringClass = 'ring-2 ring-teal-500 ring-offset-2 scale-105 shadow-sm z-10';
                } else if (isToday) {
                  ringClass = 'ring-2 ring-[#06b6d4] ring-offset-1 font-black';
                } else {
                  ringClass = 'hover:scale-105';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDayNumber(dayNum)}
                    style={circleStyle}
                    title={`${dayNum} ${MONTHS[selectedMonth - 1]}: ${dayInfo.label}`}
                    className={`relative mx-auto flex h-9 w-9 items-center justify-center rounded-full transition-all ${textClass} ${ringClass}`}
                  >
                    <span>{dayNum}</span>
                    {/* Tiny red dot indicator underneath if absent (like day 16 in screenshot) */}
                    {hasRedDot && (
                      <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Calendar Legend matching user screenshot */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-x-3 gap-y-2 items-center justify-between text-[9px] sm:text-[11px] text-slate-600 px-1 font-medium">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#06b6d4]" />
                <span>Today</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#a7f3d0]" />
                <span>Present</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
                <span>Absent</span>
              </div>
              <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[linear-gradient(90deg,#a7f3d0_50%,#fecdd3_50%)]" /><span>Half day</span></div>
              <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-orange-200" /><span>Punch miss</span></div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#c4b5fd]" />
                <span>{WEEKDAYS[weekOffDay]} off</span>
              </div>
            </div>

            {/* Shift & week-off applied for this employee */}
            {selectedEmployee && (selectedEmployee.shiftStart || selectedEmployee.weekOff) && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-500">
                {(selectedEmployee.shiftStart || selectedEmployee.shiftEnd) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">
                    ⏰ Shift {selectedEmployee.shiftStart || '—'}–{selectedEmployee.shiftEnd || '—'}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">
                  🗓️ Week off: {selectedEmployee.weekOff || 'Sunday'}
                </span>
              </div>
            )}
          </div>

          {/* ── Right Column: Summary KPI Cards & Day Log (7/12) ── */}
          <div className="lg:col-span-7 space-y-4">
            {/* ── Card 1: SUMMARY ── */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">SUMMARY</h3>
                  <h4 className="text-sm font-black text-slate-900">
                    {currentEmp ? currentEmp.name : 'All Employees'} - {MONTHS[selectedMonth - 1]} {selectedYear}
                  </h4>
                </div>
                <TrendingUp className="h-4 w-4 text-slate-300" />
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-3">
                {[
                  { label: 'Present', value: admin && !currentEmp && dateFilter === todayISO() ? todaySummary.present.length : stats.present, icon: CheckCircle, tone: 'bg-emerald-50 text-emerald-700', badge: 'bg-emerald-500', key: 'present' as const },
                  { label: 'Absent', value: admin && !currentEmp && dateFilter === todayISO() ? todaySummary.absent.length : stats.absent, icon: XCircle, tone: 'bg-rose-50 text-rose-700', badge: 'bg-rose-500', key: 'absent' as const },
                  { label: 'Half Day', value: stats.halfDay, icon: Clock, tone: 'bg-amber-50 text-amber-700', badge: 'bg-amber-500', key: null },
                  { label: 'Week Off', value: stats.weekOff, icon: Coffee, tone: 'bg-violet-50 text-violet-700', badge: 'bg-violet-500', key: null },
                  { label: 'Punch Miss', value: stats.punchMiss, icon: AlertTriangle, tone: 'bg-orange-50 text-orange-700', badge: 'bg-orange-500', key: null },
                  { label: 'Working Hours', value: `${stats.workingHours}h`, icon: Clock, tone: 'bg-cyan-50 text-cyan-700', badge: 'bg-cyan-500', key: null },
                ].map(({ label, value, icon: Icon, tone, badge, key }) => key && admin ? (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setTodaySummaryTab((t) => (t === key ? null : key))}
                    className={`flex min-w-0 flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center transition sm:rounded-2xl sm:p-3 ${tone} ${todaySummaryTab === key ? 'ring-2 ring-slate-900/40' : 'hover:opacity-90'}`}
                  >
                    <span className={`mb-1 flex h-5 w-5 items-center justify-center rounded-full sm:mb-2 sm:h-6 sm:w-6 text-white shadow-sm ${badge}`}><Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" /></span>
                    <div className="text-lg font-bold leading-6 tabular-nums sm:text-2xl">{value}</div><div className="mt-0.5 text-[8px] font-bold leading-3 uppercase tracking-wide sm:mt-1 sm:text-[10px]">{label}</div>
                  </button>
                ) : (
                  <div key={label} className={`flex min-w-0 flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center sm:rounded-2xl sm:p-3 ${tone}`}>
                    <span className={`mb-1 flex h-5 w-5 items-center justify-center rounded-full sm:mb-2 sm:h-6 sm:w-6 text-white shadow-sm ${badge}`}><Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" /></span>
                    <div className="text-lg font-bold leading-6 tabular-nums sm:text-2xl">{value}</div><div className="mt-0.5 text-[8px] font-bold leading-3 uppercase tracking-wide sm:mt-1 sm:text-[10px]">{label}</div>
                  </div>
                ))}
              </div>

              {admin && todaySummaryTab && (
                <div className="mt-3 max-h-64 space-y-2 overflow-y-auto border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span>{todaySummaryTab === 'present' ? `Present Today (${todaySummary.present.length})` : `Absent Today (${todaySummary.absent.length})`}</span>
                    <button type="button" onClick={() => setTodaySummaryTab(null)} className="text-slate-500 underline">Close</button>
                  </div>
                  {todaySummaryTab === 'present' ? (
                    todaySummary.present.length === 0 ? (
                      <p className="py-2 text-center text-xs text-slate-500">No employees punched in today yet.</p>
                    ) : (
                      todaySummary.present.map((item) => (
                        <div key={item.id} className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              {item.name} {item.empCode ? <span className="font-normal text-slate-500">({item.empCode})</span> : null}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                              <Clock className="h-3 w-3" /> {item.punchIn}
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-2 text-[11px] text-slate-600">
                            <span className="inline-flex items-start gap-1">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                              <span className="break-words">{item.location}</span>
                            </span>
                            {item.mapLink && (
                              <a href={item.mapLink} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-0.5 font-bold text-blue-700 underline">
                                Map <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))
                    )
                  ) : todaySummary.absent.length === 0 ? (
                    <p className="py-2 text-center text-xs text-slate-500">No absent employees today.</p>
                  ) : (
                    todaySummary.absent.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{item.name}</span>
                          {item.empCode && <span className="ml-1.5 text-[11px] text-slate-500">{item.empCode}</span>}
                        </div>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">Absent</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              <div className="mt-2 flex items-center justify-end text-[10px] sm:mt-3 sm:text-[11px] text-slate-400 font-medium">
                <FileSpreadsheet className="mr-1 h-3.5 w-3.5" /> {stats.totalRecords} records
              </div>
            </div>

            {/* ── Card 2: DAY LOG ── */}
            <div className="attendance-day-log rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm sm:p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">DAY LOG</h3>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-900">
                      {selectedDayNumber} {MONTHS[selectedMonth - 1]} {selectedYear}
                    </h4>
                    {selectedDayLog && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                        selectedDayLog.status === 'absent'
                          ? 'bg-rose-100 text-rose-700'
                          : selectedDayLog.status === 'half_day'
                          ? 'bg-amber-100 text-amber-800'
                          : selectedDayLog.status === 'punch_miss'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {selectedDayLog.status === 'half_day'
                          ? 'Half Day'
                          : selectedDayLog.status === 'absent'
                          ? 'Absent'
                          : selectedDayLog.status === 'punch_miss'
                          ? 'Punch Miss'
                          : 'Present'}
                      </span>
                    )}
                  </div>
                </div>

                <div hidden={!admin} className={admin ? "flex items-center gap-1.5" : "hidden"}>
                  <button
                    onClick={() => {
                      setEditTarget(selectedDayLog);
                      setMarkModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Edit3 className="h-3 w-3" /> {selectedDayLog ? 'Edit' : 'Mark'}
                  </button>
                  {selectedDayLog && (
                    <button
                      onClick={() => handleDeleteRecord(selectedDayLog._id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Day Log Table matching image layout */}
              <div className="mt-2 overflow-x-auto">
                <table className="erp-mobile-table w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400">
                      <th className="pb-2">EMPLOYEE</th>
                      <th className="pb-2">IN</th>
                      <th className="pb-2">OUT</th>
                      <th className="pb-2">HOURS</th>
                      <th className="pb-2">ADDRESS</th>
                      <th className="pb-2 text-right">MAP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {selectedDayLog ? (
                      <tr className="hover:bg-slate-50/50">
                        <td data-label="EMPLOYEE" className="py-3 font-bold text-slate-900"><div className="erp-mobile-value">
                          {selectedDayLog.employeeName || currentEmp?.name || 'Staff Member'}
                        </div></td>
                        <td data-label="IN" className="py-3 font-semibold text-slate-700"><div className="erp-mobile-value">
                          {fmtTime(selectedDayLog.inDateTime || selectedDayLog.loginDateTime)}
                        </div></td>
                        <td data-label="OUT" className="py-3 font-semibold text-slate-700"><div className="erp-mobile-value">
                          {fmtTime(selectedDayLog.outDateTime || selectedDayLog.logoutDateTime)}
                        </div></td>
                        <td data-label="HOURS" className="py-3"><div className="erp-mobile-value">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-800">
                            {formatHours(timingResult(selectedDayLog, shiftHours(currentEmp)).hours)}
                          </span>
                        </div></td>
                        <td data-label="ADDRESS" className="py-3 text-slate-600 max-w-[240px] truncate" title={selectedDayLog.address}><div className="erp-mobile-value">
                          {selectedDayLog.address || 'Tilda Neora, Raipur Tahsil, Raipur, Chhattisgarh'}
                        </div></td>
                        <td data-label="MAP" className="py-3 text-right"><div className="erp-mobile-value">
                          {selectedDayLog.mapLink ? (
                            <a
                              href={selectedDayLog.mapLink}
                              target="_blank"
                              rel="noreferrer"
                              className="font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5"
                            >
                              View <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ) : (
                            <a
                              href={`https://www.google.com/maps?q=${encodeURIComponent(selectedDayLog.address || 'Raipur')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5"
                            >
                              View <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div></td>
                      </tr>
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-400 font-medium">
                          {!currentEmp ? 'Select an employee to view the day log. ' : 'No punch recorded for '} {selectedDayNumber} {MONTHS[selectedMonth - 1]} {selectedYear}.{' '}
                          <button
                            hidden={!admin}
                            onClick={() => {
                              setEditTarget(null);
                              setMarkModalOpen(true);
                            }}
                            className="font-bold text-teal-600 hover:underline ml-1"
                          >
                            {admin ? '+ Click to add attendance' : ''}
                          </button>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Timing Rule Information Footer */}
              <div className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span><strong className="text-slate-600">Shift:</strong> {currentEmp?.shiftStart || 'Not set'} to {currentEmp?.shiftEnd || 'Not set'} | Full day: {shiftHours(currentEmp)}h | Half day: {shiftHours(currentEmp) / 2}h | Incomplete punches: Punch Miss{!currentEmp?.shiftStart || !currentEmp?.shiftEnd ? ' (8h fallback)' : ''}</span>
                <span className="hidden font-semibold text-teal-700 sm:inline">Database: attendancelogs</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ───────────────────────── 5. FULL ATTENDANCE LOG VIEW ───────────────────────── */
        <div className="rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm sm:p-5">
          <div className="mb-4 hidden items-center justify-between sm:flex">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
              Detailed Attendance Log ({filteredRecords.length} records)
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              Collection: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-teal-700 font-bold">attendancelogs</code>
            </span>
          </div>

          {loading ? <LoadingSkeleton label="Loading attendance log" /> : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-semibold text-slate-500">No attendance entries matching filters.</p>
              <button
                hidden={!admin}
                onClick={() => setMarkModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" /> Add Record
              </button>
            </div>
          ) : (
            <>
            <div className="space-y-2 sm:hidden">
              {[...filteredRecords].sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || ''))).map((record, index) => {
                const status = record.status || 'punch_miss';
                const tone = status === 'present' ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : status === 'absent' ? 'border-rose-100 bg-rose-50 text-rose-700' : status === 'half_day' ? 'border-amber-100 bg-amber-50 text-amber-700' : 'border-orange-100 bg-orange-50 text-orange-700';
                const hasCoordinates = record.latitude !== undefined && record.latitude !== '' && record.longitude !== undefined && record.longitude !== '' && Number.isFinite(Number(record.latitude)) && Number.isFinite(Number(record.longitude));
                const mapUrl = record.mapLink || (hasCoordinates ? `https://www.google.com/maps?q=${record.latitude},${record.longitude}` : record.address?.trim() ? `https://www.google.com/maps?q=${encodeURIComponent(record.address)}` : '');
                const time = (value?: string | null) => {
                  const date = new Date(value || '');
                  return !value || isNaN(date.getTime()) ? '-' : date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
                };
                return <article key={record._id || index} className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-[0_2px_5px_rgba(15,23,42,0.035)]">
                  <div className="flex items-start justify-between gap-2"><div><p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">Date</p><h3 className="mt-0.5 text-[13px] font-bold text-slate-900">{fmtDate(record.date || record.createdAt)}</h3></div><span className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold capitalize ${tone}`}>{status.replace('_', ' ')}</span></div>
                  {admin && <p className="mt-2 text-xs font-semibold text-slate-600">{record.employeeName || 'Employee'}{record.empCode ? ` ? ${record.empCode}` : ''}</p>}
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5"><p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">In time</p><p className="mt-0.5 text-xs font-semibold tabular-nums text-slate-800">{time(record.inDateTime || record.loginDateTime)}</p></div>
                    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5"><p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Out time</p><p className="mt-0.5 text-xs font-semibold tabular-nums text-slate-800">{time(record.outDateTime || record.logoutDateTime)}</p></div>
                  </div>
                  <div className="mt-1.5 rounded-lg bg-indigo-50/80 px-2.5 py-1.5"><p className="text-[9px] font-bold uppercase tracking-wide text-indigo-400">Address</p><p className="mt-0.5 break-words text-[10px] font-medium leading-4 text-slate-700">{record.address || (hasCoordinates ? `${record.latitude}, ${record.longitude}` : 'Address not available')}</p>{mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex min-h-7 items-center gap-1 text-[10px] font-semibold text-indigo-700">View Map <ExternalLink className="h-3 w-3" /></a>}</div>
                  {(record.totalHours || admin) && <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] text-slate-500">{record.totalHours ? `Worked: ${record.totalHours}` : ''}</span>{admin && <div className="flex gap-1"><button onClick={() => { setEditTarget(record); setMarkModalOpen(true); }} aria-label="Edit attendance" className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500"><Edit3 className="h-3.5 w-3.5" /></button><button onClick={() => handleDeleteRecord(record._id)} aria-label="Delete attendance" className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button></div>}</div>}
                </article>;
              })}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="erp-mobile-table w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-3.5 py-2.5">Date</th>
                    <th className="px-3.5 py-2.5">Staff</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">In Time</th>
                    <th className="px-3.5 py-2.5">Out Time</th>
                    <th className="px-3.5 py-2.5">Total Hours</th>
                    <th className="px-3.5 py-2.5">Address</th>
                    <th className="px-3.5 py-2.5">Map</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70">
                      <td data-label="Date" className="px-3.5 py-3 font-semibold text-slate-800"><div className="erp-mobile-value">{fmtDate(r.date || r.createdAt)}</div></td>
                      <td data-label="Staff" className="px-3.5 py-3"><div className="erp-mobile-value">
                        <span className="font-bold text-slate-900">{r.employeeName || '—'}</span>
                        {r.empCode && <span className="ml-1 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-mono text-slate-500">{r.empCode}</span>}
                      </div></td>
                      <td data-label="Status" className="px-3.5 py-3"><div className="erp-mobile-value">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          r.status === 'absent'
                            ? 'bg-rose-100 text-rose-700'
                            : r.status === 'half_day'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {r.status?.replace('_', ' ') || 'present'}
                        </span>
                      </div></td>
                      <td data-label="In Time" className="px-3.5 py-3 font-semibold text-slate-700"><div className="erp-mobile-value">{fmtTime(r.inDateTime || r.loginDateTime)}</div></td>
                      <td data-label="Out Time" className="px-3.5 py-3 font-semibold text-slate-700"><div className="erp-mobile-value">{fmtTime(r.outDateTime || r.logoutDateTime)}</div></td>
                      <td data-label="Total Hours" className="px-3.5 py-3 font-bold text-slate-800"><div className="erp-mobile-value">{r.totalHours || '—'}</div></td>
                      <td data-label="Address" className="px-3.5 py-3 text-slate-600 max-w-[220px] truncate" title={r.address}><div className="erp-mobile-value">{r.address || '—'}</div></td>
                      <td data-label="Map" className="px-3.5 py-3"><div className="erp-mobile-value">
                        <a
                          href={r.mapLink || `https://www.google.com/maps?q=${encodeURIComponent(r.address || 'Raipur')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-blue-600 hover:underline"
                        >
                          View
                        </a>
                      </div></td>
                      <td data-label="Actions" className="px-3.5 py-3 text-right"><div className="erp-mobile-value">
                        <div className={admin ? "flex items-center justify-end gap-1" : "hidden"}>
                          <button
                            onClick={() => {
                              setEditTarget(r);
                              setMarkModalOpen(true);
                            }}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Edit"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteRecord(r._id)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* ───────────────────────── MODAL ───────────────────────── */}
      <AnimatePresence>
        {admin && markModalOpen && (
          <MarkModal
            date={selectedDateISO}
            employees={employees}
            preselectedEmpId={currentEmp?._id}
            initialData={editTarget}
            onClose={() => {
              setMarkModalOpen(false);
              setEditTarget(null);
            }}
            onSaved={() => {
              setMarkModalOpen(false);
              setEditTarget(null);
              loadMonthData();
            }}
          />
        )}
      </AnimatePresence>

      {/* Mark Attendance (Self Check-In/Out) Modal */}
      <MarkAttendanceModal isOpen={selfCheckInOpen} onClose={() => setSelfCheckInOpen(false)} user={user} onSuccess={loadMonthData} />
    </div>
  );
};
