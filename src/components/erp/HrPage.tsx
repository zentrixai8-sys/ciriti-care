import React, { useState } from 'react';
import { UsersRound, CalendarCheck, CalendarRange } from 'lucide-react';
import type { ErpUser } from './erpApi';
import { EmployeePage } from './EmployeePage';
import { AttendancePage } from './AttendancePage';
import { LeavePage } from './LeavePage';

export type HrTab = 'directory' | 'attendance' | 'leaves';
const TABS: { key: HrTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'directory', label: 'Employee Directory', icon: UsersRound },
  { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { key: 'leaves', label: 'Leaves', icon: CalendarRange },
];

// Admin/HR view — tabbed: directory, attendance overview, leave management.
// The tab is controlled when the sidebar drives it, and self-managed otherwise.
export const HrPage: React.FC<{ user: ErpUser; tab?: HrTab; onTabChange?: (t: HrTab) => void }> = ({ user, tab: tabProp, onTabChange }) => {
  const [ownTab, setOwnTab] = useState<HrTab>('directory');
  const tab = tabProp ?? ownTab;
  const setTab = (t: HrTab) => (onTabChange ? onTabChange(t) : setOwnTab(t));
  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${tab === t.key ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'directory' && <EmployeePage />}
      {tab === 'attendance' && <AttendancePage user={user} admin />}
      {tab === 'leaves' && <LeavePage user={user} admin />}
    </div>
  );
};
