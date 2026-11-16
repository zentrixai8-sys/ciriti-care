import { CareerJobsPage } from './CareerJobsPage';
import React from 'react';
import type { ErpUser } from './erpApi';
import { EmployeePage } from './EmployeePage';
import { AttendancePage } from './AttendancePage';
import { LeavePage } from './LeavePage';
import { SalarySlipPage } from './SalarySlipPage';

export type HrTab = 'jobs' | 'directory' | 'attendance' | 'leaves' | 'salary';

// HR navigation is provided by the sidebar submenu.
export const HrPage: React.FC<{ user: ErpUser; tab?: HrTab; onTabChange?: (t: HrTab) => void }> = ({ user, tab = 'directory' }) => {
  return (
    <div className="space-y-5">
      {tab === 'jobs' && <CareerJobsPage />}
      {tab === 'directory' && <EmployeePage />}
      {tab === 'attendance' && <AttendancePage user={user} admin />}
      {tab === 'leaves' && <LeavePage user={user} admin />}
      {tab === 'salary' && <SalarySlipPage />}
    </div>
  );
};
