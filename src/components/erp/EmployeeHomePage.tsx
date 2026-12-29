import { LoadingSkeleton, SkeletonBlock } from './LoadingSkeleton';
import { OverviewTargets } from './OverviewTargets';
import { DashboardToday, DashboardCatalog } from './DashboardHighlights';
import React, { useEffect, useState } from 'react';
import {
  CalendarCheck, FileText, Truck, ListChecks, Navigation, ChevronRight,
  Wrench, ShieldCheck, BarChart3, PhoneCall, AlertTriangle, Package, ClipboardList, CalendarRange,
} from 'lucide-react';
import { erpApi, type ErpUser } from './erpApi';
import { QuickActions, type QuickAction } from './QuickActions';
import {
  CARD_META,
  defaultDepartmentDashboard,
  normalizeDepartmentDashboard,
  type DashboardCardKey,
  type DashboardSectionKey,
} from './departmentDashboard';

const CARD_ICONS: Record<DashboardCardKey, React.ComponentType<{ className?: string }>> = {
  visitPlans: ClipboardList,
  visits: Navigation,
  salesOrders: Truck,
  quotations: FileText,
  pendingTasks: ListChecks,
  serviceCalls: Wrench,
  workshopCalls: Wrench,
  deliveries: Truck,
  storeItems: Package,
  amcDue: ShieldCheck,
  paymentFollowUps: PhoneCall,
  attendance: CalendarCheck,
  leaves: CalendarRange,
  reports: BarChart3,
};

/**
 * What the engineer has to do next on a call they have already accepted — the home page
 * row is a shortcut back into the workflow, so it names the step rather than the stage
 * that is already behind them.
 */
const NEXT_STEP: Record<string, string> = {
  accepted: 'Plan the onsite visit',
  onsite_planned: 'Confirm asset & warranty',
  asset_confirmed: 'Record problem observed',
  problem_observed: 'Prepare the estimate',
  estimate: 'Awaiting approval',
  pending: 'On hold for material',
  photo_proof: 'Take customer signature',
  signature: 'Share report & close',
};
const nextStep = (stage?: string) => NEXT_STEP[stage || ''] || 'In progress';

const statusTone = (status?: string) =>
  status === 'Escalated' ? 'bg-rose-100 text-rose-800'
    : status === 'Pending' ? 'bg-amber-100 text-amber-800'
    : status === 'Resolved' ? 'bg-emerald-100 text-emerald-800'
    : 'bg-sky-100 text-sky-800';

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

  // An assigned call is the most time-critical thing on this page, so refresh it when a
  // push lands and whenever the engineer returns to the app.
  useEffect(() => {
    const refresh = () => { if (!document.hidden) load(); };
    window.addEventListener('criticare:push-received', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('criticare:push-received', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [user.id]);

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const activeDepartment = data?.department || user.department || '';
  const dashboardConfig = data?.dashboardConfig
    ? normalizeDepartmentDashboard(data.dashboardConfig, activeDepartment)
    : defaultDepartmentDashboard(activeDepartment);
  const visibleCards = dashboardConfig.cards.filter(
    (card) => card.visible && allowedPages.includes(CARD_META[card.key].page as T),
  );
  const serviceCalls = data?.myServiceCalls ?? [];
  const awaiting = serviceCalls.filter((call) => call.needsAcceptance).length;
  const showTasks = allowedPages.includes('tasks' as T);
  const showOngoing = allowedPages.includes('service-calls' as T);
  const ongoingCalls = showOngoing ? (data?.myOngoingCalls ?? []) : [];
  const recentTasks = showTasks ? (data?.recentTasks ?? []) : [];

  const renderSection = (sectionKey: DashboardSectionKey) => {
    switch (sectionKey) {
      case 'todayActivity':
        return (
          <DashboardToday
            key={sectionKey}
            loading={loading}
            activity={loading ? 'Loading your activity...' : `${data?.counts.pendingTasks ?? 0} pending tasks - ${data?.counts.completedTasks ?? 0} completed`}
            actionLabel="View my attendance"
            onOpen={() => onGo('attendance' as T)}
          />
        );
      case 'quickActions':
        return <QuickActions key={sectionKey} actions={quickActions} onGo={onGo} />;
      case 'newServiceCalls':
        if (!allowedPages.includes('service-calls' as T)) return null;
        return (
          <section key={sectionKey} className="overflow-hidden rounded-3xl border border-slate-300 bg-slate-100 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 sm:p-4">
              <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-900">
                <Wrench aria-hidden="true" className="h-4 w-4 shrink-0 text-teal-700" />
                <span className="truncate">New service calls</span>
                {awaiting > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    <AlertTriangle className="h-3 w-3" /> {awaiting} to accept
                  </span>
                )}
              </h3>
              <button type="button" onClick={() => onGo('service-calls' as T)} className="min-h-10 shrink-0 text-xs font-semibold text-slate-600 hover:text-teal-700">View all</button>
            </div>
            {loading ? <LoadingSkeleton rows={2} label="Loading your service calls" />
              : serviceCalls.length === 0
                ? <p className="p-3 text-xs text-slate-600 sm:p-5 sm:text-sm">New calls assigned to you will appear here. Accepted calls move to My recent tasks.</p>
                : serviceCalls.map((call) => (
                  <button key={call._id} type="button" onClick={() => onGo('service-calls' as T)}
                    className={`flex w-full items-center gap-3 border-b border-slate-200 px-3 py-2.5 text-left last:border-0 hover:bg-white sm:px-4 ${call.needsAcceptance ? 'bg-amber-50/70' : ''}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{call.customerName || 'Service call'}</span>
                      <span className="block truncate text-xs text-slate-600">
                        {[call.equipmentName, call.serialNumber].filter(Boolean).join(' · ') || 'Equipment not set'}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        {call.needsAcceptance
                          ? <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">Please accept</span>
                          : <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusTone(call.status)}`}>{call.status || 'Open'}</span>}
                        {call.priority && call.priority !== 'Normal' && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">{call.priority}</span>
                        )}
                        {call.scheduledDate && <span className="text-[10px] font-medium text-slate-500">Due {call.scheduledDate}</span>}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-600" />
                  </button>
                ))}
          </section>
        );
      case 'overviewCards':
        if (visibleCards.length === 0) return null;
        return (
          <section key={sectionKey}>
            <div className="mb-2 flex items-center justify-between sm:mb-3">
              <h3 className="text-sm font-semibold text-slate-900 sm:text-base">My overview</h3>
              <span className="text-xs font-semibold text-slate-600">{activeDepartment ? `${activeDepartment} · All time` : 'All time'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {visibleCards.map((card, index) => {
                const meta = CARD_META[card.key];
                const Icon = CARD_ICONS[card.key];
                const countKey = meta.countKey;
                return (
                  <button
                    type="button"
                    key={card.key}
                    title={`Open ${card.label}`}
                    aria-label={`Open ${card.label}`}
                    onClick={() => onGo(meta.page as T)}
                    className="group relative min-w-0 cursor-pointer rounded-2xl border border-slate-300 bg-slate-100 p-2.5 text-left shadow-sm transition-all hover:border-teal-600 hover:bg-teal-50 hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:rounded-3xl sm:p-4"
                  >
                    <ChevronRight aria-hidden="true" className="absolute right-2 top-3 h-3.5 w-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-800 sm:right-3 sm:top-4" />
                    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${index % 2 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </span>
                    <p className="mt-1.5 text-xl font-bold sm:mt-3 sm:text-2xl tabular-nums text-slate-900">
                      {!countKey ? <span className="text-sm font-semibold text-slate-600">Open</span>
                        : loading ? <SkeletonBlock className="h-6 w-12 max-w-full align-middle" />
                        : !data ? '—' : data.counts[countKey] ?? 0}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold leading-4 text-slate-700 sm:mt-1 sm:text-xs">{card.label}</p>
                  </button>
                );
              })}
            </div>
          </section>
        );
      case 'targets':
        if (!allowedPages.includes('targets' as T)) return null;
        return (
          <div key={sectionKey} className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3">
            <OverviewTargets key={user.id || user.email} userId={user.id} onOpen={() => onGo('targets' as T)} />
          </div>
        );
      case 'catalog':
        return <DashboardCatalog key={sectionKey} onOpen={() => onGo('catalog' as T)} />;
      case 'recentTasks':
        if (!showTasks && !showOngoing) return null;
        return (
          <section key={sectionKey} className="overflow-hidden rounded-3xl border border-slate-300 bg-slate-100 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 sm:p-4">
              <h3 className="text-sm font-semibold">My recent tasks</h3>
              <button onClick={() => onGo((showTasks ? 'tasks' : 'service-calls') as T)} className="min-h-10 text-xs text-slate-600">View all</button>
            </div>
            {loading ? <LoadingSkeleton rows={3} label="Loading recent tasks" />
              : !ongoingCalls.length && !recentTasks.length
                ? <p className="p-3 text-xs text-slate-600 sm:p-5 sm:text-sm">Calls you have accepted and your assigned tasks will appear here.</p>
                : <>
                  {ongoingCalls.map((call) => (
                    <button key={call._id} type="button" onClick={() => onGo('service-calls' as T)}
                      className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2.5 text-left last:border-0 hover:bg-white sm:px-4">
                      <Wrench aria-hidden="true" className="h-5 w-5 shrink-0 text-teal-700" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{call.customerName || 'Service call'}</span>
                        <span className="block truncate text-xs text-slate-600">
                          {[call.equipmentName, call.serialNumber].filter(Boolean).join(' · ') || 'Equipment not set'}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-900">{nextStep(call.workflowStage)}</span>
                          {call.scheduledDate
                            ? <span className="text-[10px] font-medium text-slate-500">Visit {call.scheduledDate}{call.taskTime ? ` · ${call.taskTime}` : ''}</span>
                            : <span className="text-[10px] font-medium text-amber-700">Visit not scheduled</span>}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-600" />
                    </button>
                  ))}
                  {recentTasks.map((task) => <button key={task._id} onClick={() => onGo('tasks' as T)} className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 sm:p-4 text-left last:border-0"><ListChecks className="h-5 w-5 shrink-0 text-amber-700" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">Meet {task.doctorName}</span><span className="text-xs capitalize text-slate-600">{task.status}</span></span><ChevronRight className="h-4 w-4 text-slate-600" /></button>)}
                </>}
          </section>
        );
      default:
        return null;
    }
  };

  return <div className="employee-home min-w-0 space-y-3 pb-4 sm:space-y-5 sm:pb-6">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs text-slate-600 sm:text-sm">{greeting},</p>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl text-slate-900">{user.name?.split(' ')[0] || 'Welcome'}</h2>
          {activeDepartment && (
            <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
              {activeDepartment}
            </span>
          )}
        </div>
      </div>
    </div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {dashboardConfig.sections.filter((s) => s.visible).map((s) => renderSection(s.key))}
  </div>;
}
