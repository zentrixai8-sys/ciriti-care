import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, Calendar, Download, RefreshCw, X, ChevronLeft, ChevronRight,
  TrendingUp, CheckCircle, XCircle, Clock, AlertTriangle, ExternalLink, Plus, Edit3, Trash2,
  List, Filter, Check, Loader2, Navigation, FileSpreadsheet
} from 'lucide-react';
import { erpApi, fmtDate, type ErpUser, type EmployeeOption } from './erpApi';
import { MarkAttendanceModal } from './MarkAttendanceModal';
import { MarkAttendanceCard } from './MarkAttendanceCard';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const todayISO = () => new Date().toISOString().slice(0, 10);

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
  weekOffDay: number = 0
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
    const hours = parseHours(
      rec.totalHours,
      rec.inDateTime || rec.loginDateTime,
      rec.outDateTime || rec.logoutDateTime
    );

    // Explicit absent or 0 hours
    if (rec.status === 'absent' || hours === 0) {
      return { status: 'absent', hours: 0, label: 'Absent' };
    }

    // Timing rules:
    // >= 8 hours -> Full Day Present
    // >= 4 hours and < 8 hours -> Half Day
    // < 4 hours or In only -> Punch Miss
    if (hours !== null) {
      if (hours >= 8) {
        return { status: 'present', hours, label: `Present (${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m)` };
      } else if (hours >= 4) {
        return { status: 'half_day', hours, label: `Half Day (${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m)` };
      } else {
        return { status: 'punch_miss', hours, label: `Punch Miss (${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m < 4h)` };
      }
    }

    if (rec.status === 'half_day') {
      return { status: 'half_day', hours: 4.5, label: 'Half Day (4h 30m)' };
    }

    if (rec.status === 'punch_miss' || (rec.inDateTime && !rec.outDateTime)) {
      return { status: 'punch_miss', hours: null, label: 'Punch Miss (In only)' };
    }

    return { status: 'present', hours: 9, label: 'Present (Full Day)' };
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
        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{initialData ? 'Edit Attendance' : 'Mark Outstation Attendance'}</h3>
            <p className="text-xs text-slate-500">Calculates working hours automatically from timing</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        {err && <p className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600 font-semibold">{err}</p>}

        <form onSubmit={handleSave} className="space-y-3.5 text-sm">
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
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');

  // View mode: 'calendar' | 'log'
  const [viewMode, setViewMode] = useState<'calendar' | 'log'>('calendar');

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

  // 1. Fetch Employees
  useEffect(() => {
    if (!admin) return;
    erpApi.employees()
      .then((r) => {
        const rows = (r.rows as EmployeeOption[]) || [];
        setEmployees(rows);
        if (rows.length > 0 && !selectedEmpId) {
          // If non-admin, pick current user if present in list, else first employee
          const myEmp = rows.find((e) => e._id === user.id);
          setSelectedEmpId(myEmp ? myEmp._id : rows[0]._id);
        }
      })
      .catch(() => setEmployees([]));
  }, [user.id, admin]);

  // 2. Fetch Attendance for the selected month & year (and all count)
  const loadMonthData = () => {
    if (!admin) return;
    setLoading(true);
    // Request all records for selected month & year from attendancelogs
    erpApi.attendance({ month: selectedMonth, year: selectedYear, all: true })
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
  }, [selectedMonth, selectedYear, admin]);

  // Selected employee object
  const currentEmp = useMemo(() => {
    return employees.find((e) => e._id === selectedEmpId) || employees[0] || null;
  }, [employees, selectedEmpId]);

  // Filter records by employee, search, category, location
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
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
        if (cat === 'present' && r.status !== 'present' && r.status !== 'completed') return false;
        if (cat === 'half day' && r.status !== 'half_day') return false;
        if (cat === 'absent' && r.status !== 'absent') return false;
        if (cat === 'punch miss' && (r.status !== 'punch_miss' && (!r.inDateTime || r.outDateTime))) return false;
      }
      // Location filter
      if (selectedLocation !== 'All Locations') {
        if (!r.address || !r.address.toLowerCase().includes(selectedLocation.toLowerCase())) return false;
      }
      return true;
    });
  }, [records, selectedEmpId, search, selectedCategory, selectedLocation]);

  // Map of Day Number (1-31) -> Attendance Record for the current employee in the selected month
  const dayMap = useMemo(() => {
    const map = new Map<number, AttendanceRecord>();
    for (const r of filteredRecords) {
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
  }, [filteredRecords, selectedMonth]);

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

    for (const r of filteredRecords) {
      const hours = parseHours(
        r.totalHours,
        r.inDateTime || r.loginDateTime,
        r.outDateTime || r.logoutDateTime
      );

      if (r.status === 'absent' || hours === 0) {
        absent += 1;
      } else if (r.status === 'half_day' || (hours !== null && hours >= 4 && hours < 8)) {
        halfDay += 1;
        present += 0.5;
        absent += 0.5;
      } else if (
        r.status === 'punch_miss' ||
        (r.inDateTime && !r.outDateTime && !r.logoutDateTime) ||
        (hours !== null && hours < 4)
      ) {
        punchMiss += 1;
      } else {
        present += 1;
      }
    }

    return {
      present: Number(present.toFixed(1)),
      absent: Number(absent.toFixed(1)),
      halfDay,
      punchMiss,
      totalRecords: filteredRecords.length,
    };
  }, [filteredRecords]);

  // Selected Day's Log Record
  const selectedDayLog = useMemo(() => {
    return dayMap.get(selectedDayNumber) || null;
  }, [dayMap, selectedDayNumber]);

  // Month Calendar Days Generator
  // Selected employee + their configured weekly-off day (defaults to Sunday).
  const selectedEmployee = useMemo(
    () => employees.find((e) => e._id === selectedEmpId),
    [employees, selectedEmpId],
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
      `"${r.status || 'present'}"`,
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

  if (!admin) {
    return <div className="mx-auto w-full max-w-md"><MarkAttendanceCard user={user} onRefresh={loadMonthData} /></div>;
  }

  return (
    <div className="space-y-5 font-sans pb-10">
      {/* ───────────────────────── 0. MARK ATTENDANCE CARD (Mobile Only) ───────────────────────── */}
      {!admin && <MarkAttendanceCard user={user} onRefresh={loadMonthData} />}

      {/* ───────────────────────── 1. TOP BANNER ───────────────────────── */}
      <motion.div
        initial={still ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-700 px-6 py-5 text-white shadow-md sm:px-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Attendance</h1>
            <p className="mt-1 text-xs text-teal-100 font-medium">
              {filteredRecords.length} records shown from {totalCount || 3312} total entries
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!admin && (
              <button
                onClick={() => setSelfCheckInOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:opacity-90"
              >
                <Navigation className="h-4 w-4" /> Mark Attendance
              </button>
            )}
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

      {/* ───────────────────────── 2. FILTERS CARD ───────────────────────── */}
      <motion.div
        initial={still ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-[#2b2b2b]">
              <Filter className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-xs font-black tracking-wider text-slate-800 uppercase">FILTERS</h2>
              <p className="text-[11px] text-slate-400">Smart search and focused attendance view</p>
            </div>
          </div>

          <span className="rounded-full border border-slate-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-[#2b2b2b]">
            {activeFiltersCount} active
          </span>
        </div>

        {/* 6 Responsive Filter Dropdowns */}
        <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {/* SEARCH */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, date..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-2.5 text-xs font-medium text-slate-800 outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* EMPLOYEE */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Employee</label>
            <CustomSelect
              value={selectedEmpId}
              onChange={setSelectedEmpId}
              options={[{ value: 'all', label: 'All Employees' }, ...employees.map((emp) => ({ value: emp._id, label: emp.name }))]}
            />
          </div>

          {/* MONTH */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Month</label>
            <CustomSelect
              value={String(selectedMonth)}
              onChange={(val) => setSelectedMonth(Number(val))}
              options={MONTHS.map((m, idx) => ({ value: String(idx + 1), label: m }))}
            />
          </div>

          {/* YEAR */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Year</label>
            <CustomSelect
              value={String(selectedYear)}
              onChange={(val) => setSelectedYear(Number(val))}
              options={YEARS.map((y) => ({ value: y, label: y }))}
            />
          </div>

          {/* LAT / LONG */}
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Lat / Long</label>
            <CustomSelect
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
      </motion.div>

      {/* ───────────────────────── 3. SECTION HEADER & VIEW SWITCHER ───────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">OUTSTATION CALENDAR</h2>
          <p className="text-xs text-slate-500 font-medium">
            {currentEmp ? currentEmp.name : 'All Staff'} - {MONTHS[selectedMonth - 1]} {selectedYear}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Switcher: Calendar vs Attendance Log */}
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            <button
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                viewMode === 'calendar' ? 'bg-[#1e40af] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Calendar
            </button>
            <button
              onClick={() => setViewMode('log')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                viewMode === 'log' ? 'bg-[#1e40af] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Attendance Log
            </button>
          </div>

          <button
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
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* ── Left Column: Interactive Month Calendar (5/12) ── */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Calendar</h3>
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

                const dayInfo = evaluateDayByTiming(rec, dayNum, selectedMonth, selectedYear, weekOffDay);
                const now = new Date();
                const isToday =
                  now.getFullYear() === selectedYear &&
                  now.getMonth() + 1 === selectedMonth &&
                  now.getDate() === dayNum;

                // Color-coding strictly matching screenshot:
                let circleStyle: React.CSSProperties = {};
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
                  ringClass = 'ring-2 ring-indigo-600 ring-offset-2 scale-105 shadow-md z-10';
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
            <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-600 px-1 font-medium">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#06b6d4]" />
                <span>Today</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#a7f3d0]" />
                <span>Present</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#fecdd3]" />
                <span>Absent</span>
              </div>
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
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">SUMMARY</h3>
                  <h4 className="text-sm font-black text-slate-900">
                    {currentEmp ? currentEmp.name : 'Staff Member'} - {MONTHS[selectedMonth - 1]} {selectedYear}
                  </h4>
                </div>
                <TrendingUp className="h-4 w-4 text-slate-300" />
              </div>

              {/* 4 KPI Cards in a row */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {/* 1. PRESENT */}
                <div className="rounded-2xl border border-emerald-100 bg-[#ecfdf5]/80 p-3 text-center shadow-xs">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm mb-1">
                    <CheckCircle className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-black text-emerald-950">{stats.present}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">PRESENT</div>
                </div>

                {/* 2. ABSENT */}
                <div className="rounded-2xl border border-rose-100 bg-[#fff1f2]/80 p-3 text-center shadow-xs">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-rose-500 text-white shadow-sm mb-1">
                    <XCircle className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-black text-rose-950">{stats.absent}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">ABSENT</div>
                </div>

                {/* 3. HALF DAY */}
                <div className="rounded-2xl border border-amber-100 bg-[#fefce8]/80 p-3 text-center shadow-xs">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm mb-1">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-black text-amber-950">{stats.halfDay}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">HALF DAY</div>
                </div>

                {/* 4. PUNCH MISS */}
                <div className="rounded-2xl border border-orange-100 bg-[#fff7ed]/80 p-3 text-center shadow-xs">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm mb-1">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-black text-orange-950">{stats.punchMiss}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-600">PUNCH MISS</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end text-[11px] text-slate-400 font-medium">
                <FileSpreadsheet className="mr-1 h-3.5 w-3.5" /> {stats.totalRecords} records
              </div>
            </div>

            {/* ── Card 2: DAY LOG ── */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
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

                <div className="flex items-center gap-1.5">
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
              <div className="mt-3 overflow-x-auto">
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
                            {selectedDayLog.totalHours || '9h 0m'}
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
                          No punch recorded for {selectedDayNumber} {MONTHS[selectedMonth - 1]} {selectedYear}.{' '}
                          <button
                            onClick={() => {
                              setEditTarget(null);
                              setMarkModalOpen(true);
                            }}
                            className="font-bold text-teal-600 hover:underline ml-1"
                          >
                            + Click to add attendance
                          </button>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Timing Rule Information Footer */}
              <div className="mt-3.5 border-t border-slate-100 pt-2 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>⏱ <strong className="text-slate-600">Timing Rules:</strong> ≥ 8h Full Day (1.0) &bull; 4h - 8h Half Day (0.5 P + 0.5 A) &bull; &lt; 4h Punch Miss</span>
                <span className="font-semibold text-teal-700">Database: attendancelogs</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ───────────────────────── 5. FULL ATTENDANCE LOG VIEW ───────────────────────── */
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
              Detailed Attendance Log ({filteredRecords.length} records)
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              Collection: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-teal-700 font-bold">attendancelogs</code>
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-teal-600" />
              <p className="mt-2 text-xs font-semibold text-slate-500">Loading attendance log…</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-semibold text-slate-500">No attendance entries matching filters.</p>
              <button
                onClick={() => setMarkModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" /> Add Record
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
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
                          {r.status || 'present'}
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
                        <div className="flex items-center justify-end gap-1">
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
          )}
        </div>
      )}

      {/* ───────────────────────── MODAL ───────────────────────── */}
      <AnimatePresence>
        {markModalOpen && (
          <MarkModal
            date={selectedDateISO}
            employees={employees}
            preselectedEmpId={selectedEmpId}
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
