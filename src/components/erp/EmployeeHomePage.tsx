import { LoadingSkeleton, SkeletonBlock } from './LoadingSkeleton';
import { OverviewTargets } from './OverviewTargets';
import { DashboardToday, DashboardCatalog } from './DashboardHighlights';
import React, { useEffect, useState } from 'react';
import { CalendarCheck, CalendarRange, FileText, Truck, ListChecks, Navigation, ChevronRight } from 'lucide-react';
import { erpApi, type ErpUser } from './erpApi';
import { QuickActions, type QuickAction } from './QuickActions';

const tools = [
  { key: 'attendance', label: 'Attendance', count: 'attendance', icon: CalendarCheck },
  { key: 'leaves', label: 'My Leaves', count: 'leaves', icon: CalendarRange },
  { key: 'quotation', label: 'Quotations', count: 'quotations', icon: FileText },
  { key: 'followup', label: 'Visit', count: 'visits', icon: Navigation },
  { key: 'tasks', label: 'Pending Task', count: 'pendingTasks', icon: ListChecks },
  { key: 'so', label: 'Sale Order', count: 'salesOrders', icon: Truck },
] as const;

export function EmployeeHomePage<T extends string>({ user, onGo, allowedPages, quickActions }: { user: ErpUser; onGo: (page: T) => void; allowedPages: T[]; quickActions: QuickAction<T>[] }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof erpApi.myDashboard>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = () => {
    setLoading(true); setError('');
    erpApi.myDashboard().then((result) => {
      if (!result.personal) throw new Error('Personal dashboard unavailable');
      setData(result);
    }).catch(() => setError('Could not load your records. Please refresh.')).finally(() => setLoading(false));
  };
  useEffect(() => { setData(null); load(); }, [user.id]);
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const visible = tools.filter((tool) => allowedPages.includes(tool.key as T));
  return <div className="employee-home min-w-0 space-y-3 pb-4 sm:space-y-5 sm:pb-6">
    <div className="flex items-center justify-between gap-3">
      <div><p className="text-xs text-slate-600 sm:text-sm">{greeting},</p><h2 className="text-2xl font-semibold tracking-tight sm:text-3xl text-slate-900">{user.name?.split(' ')[0] || 'Welcome'}</h2></div>

    </div>
    <DashboardToday loading={loading} activity={loading ? 'Loading your activity...' : `${data?.counts.pendingTasks ?? 0} pending tasks - ${data?.counts.completedTasks ?? 0} completed`} actionLabel="View my attendance" onOpen={() => onGo('attendance' as T)} />
    <QuickActions actions={quickActions} onGo={onGo} />
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <section>
      <div className="mb-2 flex items-center justify-between sm:mb-3"><h3 className="text-sm font-semibold text-slate-900 sm:text-base">My overview</h3><span className="text-xs font-semibold text-slate-600">All time</span></div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {visible.map(({ key, label, count, icon: Icon }, index) => <button type="button" key={key} title={`Open ${label}`} aria-label={`Open ${label}`} onClick={() => onGo(key as T)} className="group relative min-w-0 cursor-pointer rounded-2xl border border-slate-300 bg-slate-100 p-2.5 text-left shadow-sm transition-all hover:border-teal-600 hover:bg-teal-50 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:rounded-3xl sm:p-4">
          <ChevronRight aria-hidden="true" className="absolute right-2 top-3 h-3.5 w-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-800 sm:right-3 sm:top-4" />
          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${index % 2 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></span>
          <p className="mt-1.5 text-xl font-bold sm:mt-3 sm:text-2xl tabular-nums text-slate-900">{loading ? <SkeletonBlock className="h-6 w-12 max-w-full align-middle" /> : !data ? '—' : data.counts[count] ?? 0}</p><p className="mt-0.5 text-[11px] font-semibold leading-4 text-slate-700 sm:mt-1 sm:text-xs">{label}</p>
        </button>)}
        {allowedPages.includes('targets' as T) && <div className="col-span-3 mt-1 grid min-w-0 grid-cols-2 gap-2 sm:gap-3"><OverviewTargets key={user.id || user.email} userId={user.id} onOpen={() => onGo('targets' as T)} /></div>}
      </div>
    </section>
    <DashboardCatalog onOpen={() => onGo('catalog' as T)} />
    {allowedPages.includes('tasks' as T) && <section className="overflow-hidden rounded-3xl border border-slate-300 bg-slate-100 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 sm:p-4"><h3 className="text-sm font-semibold">My recent tasks</h3><button onClick={() => onGo('tasks' as T)} className="min-h-10 text-xs text-slate-600">View all</button></div>
      {loading ? <LoadingSkeleton rows={3} label="Loading recent tasks" /> : !data?.recentTasks.length ? <p className="p-3 text-xs text-slate-600 sm:p-5 sm:text-sm">{loading ? 'Loading your tasks…' : 'Your assigned tasks will appear here.'}</p> : data.recentTasks.map((task) => <button key={task._id} onClick={() => onGo('tasks' as T)} className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 sm:p-4 text-left last:border-0"><ListChecks className="h-5 w-5 shrink-0 text-amber-700" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">Meet {task.doctorName}</span><span className="text-xs capitalize text-slate-600">{task.status}</span></span><ChevronRight className="h-4 w-4 text-slate-600" /></button>)}
    </section>}
  </div>;
}
