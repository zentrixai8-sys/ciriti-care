export type DashboardSectionKey =
  | 'todayActivity'
  | 'quickActions'
  | 'newServiceCalls'
  | 'overviewCards'
  | 'targets'
  | 'catalog'
  | 'recentTasks';

export type DashboardCardKey =
  | 'visitPlans'
  | 'visits'
  | 'salesOrders'
  | 'quotations'
  | 'pendingTasks'
  | 'serviceCalls'
  | 'workshopCalls'
  | 'deliveries'
  | 'storeItems'
  | 'amcDue'
  | 'paymentFollowUps'
  | 'attendance'
  | 'leaves'
  | 'reports';

export interface DashboardItemConfig<K extends string> {
  key: K;
  label: string;
  visible: boolean;
}

export interface DepartmentDashboardConfig {
  sections: DashboardItemConfig<DashboardSectionKey>[];
  cards: DashboardItemConfig<DashboardCardKey>[];
}

export const SECTION_META: Record<DashboardSectionKey, { defaultLabel: string; description: string }> = {
  todayActivity: { defaultLabel: "Today's Activity & Attendance", description: 'Daily check-in & task summary banner' },
  quickActions: { defaultLabel: 'Quick Actions Bar', description: 'Shortcut buttons for frequent pages' },
  newServiceCalls: { defaultLabel: 'New Service Calls Inbox', description: 'Pending acceptance & new assigned service calls' },
  overviewCards: { defaultLabel: 'Overview KPI Counts', description: 'Count tiles (Visit Plan, Total Sale, Pending Task, etc.)' },
  targets: { defaultLabel: 'Sales Targets', description: 'Target vs achieved progress cards' },
  catalog: { defaultLabel: 'Product Catalog', description: 'Quick catalog search & browse card' },
  recentTasks: { defaultLabel: 'Recent Tasks & Ongoing Calls', description: 'Active tasks and accepted service calls' },
};

export const CARD_META: Record<DashboardCardKey, { defaultLabel: string; page: string; countKey?: string }> = {
  visitPlans: { defaultLabel: 'Total Visit Plan', page: 'followup', countKey: 'visitPlans' },
  visits: { defaultLabel: 'Completed Visits', page: 'followup', countKey: 'visits' },
  salesOrders: { defaultLabel: 'Total Sale', page: 'so', countKey: 'salesOrders' },
  quotations: { defaultLabel: 'Quotations', page: 'quotation', countKey: 'quotations' },
  pendingTasks: { defaultLabel: 'Pending Task', page: 'tasks', countKey: 'pendingTasks' },
  serviceCalls: { defaultLabel: 'Service Calls', page: 'service-calls', countKey: 'serviceCalls' },
  workshopCalls: { defaultLabel: 'Workshop Calls', page: 'workshop-calls', countKey: 'workshopCalls' },
  deliveries: { defaultLabel: 'Deliveries', page: 'delivery', countKey: 'deliveries' },
  storeItems: { defaultLabel: 'Store Stock', page: 'store', countKey: 'storeItems' },
  amcDue: { defaultLabel: 'AMC Calls', page: 'amc', countKey: 'amcDue' },
  paymentFollowUps: { defaultLabel: 'Follow-ups', page: 'payments', countKey: 'paymentFollowUps' },
  attendance: { defaultLabel: 'Attendance', page: 'attendance', countKey: 'attendance' },
  leaves: { defaultLabel: 'Leaves', page: 'leaves', countKey: 'leaves' },
  reports: { defaultLabel: 'Reports', page: 'reports' },
};

const ALL_SECTIONS = Object.keys(SECTION_META) as DashboardSectionKey[];
const ALL_CARDS = Object.keys(CARD_META) as DashboardCardKey[];

const PRESETS: Record<string, { sections: DashboardSectionKey[]; cards: DashboardCardKey[] }> = {
  sales: {
    sections: ['todayActivity', 'quickActions', 'overviewCards', 'targets', 'recentTasks', 'catalog'],
    cards: ['visitPlans', 'salesOrders', 'quotations', 'pendingTasks', 'visits', 'paymentFollowUps', 'attendance'],
  },
  service: {
    sections: ['todayActivity', 'quickActions', 'newServiceCalls', 'overviewCards', 'recentTasks', 'catalog'],
    cards: ['serviceCalls', 'workshopCalls', 'pendingTasks', 'amcDue', 'attendance', 'reports'],
  },
  delivery: {
    sections: ['todayActivity', 'quickActions', 'overviewCards', 'recentTasks'],
    cards: ['deliveries', 'salesOrders', 'pendingTasks', 'attendance'],
  },
  store: {
    sections: ['todayActivity', 'quickActions', 'overviewCards', 'recentTasks', 'catalog'],
    cards: ['storeItems', 'deliveries', 'workshopCalls', 'pendingTasks', 'attendance'],
  },
  hr: {
    sections: ['todayActivity', 'quickActions', 'overviewCards', 'recentTasks'],
    cards: ['attendance', 'leaves', 'pendingTasks'],
  },
  accounts: {
    sections: ['todayActivity', 'quickActions', 'overviewCards', 'recentTasks'],
    cards: ['salesOrders', 'quotations', 'paymentFollowUps', 'pendingTasks', 'attendance', 'reports'],
  },
};

const DEFAULT_PRESET = {
  sections: ['todayActivity', 'quickActions', 'newServiceCalls', 'overviewCards', 'targets', 'catalog', 'recentTasks'] as DashboardSectionKey[],
  cards: ['visitPlans', 'salesOrders', 'quotations', 'pendingTasks', 'serviceCalls', 'visits', 'amcDue', 'paymentFollowUps', 'attendance', 'reports'] as DashboardCardKey[],
};

export function defaultDepartmentDashboard(department = ''): DepartmentDashboardConfig {
  const preset = PRESETS[department.trim().toLowerCase()] || DEFAULT_PRESET;
  const visibleSections = new Set(preset.sections);
  const visibleCards = new Set(preset.cards);

  return {
    sections: [
      ...preset.sections,
      ...ALL_SECTIONS.filter((k) => !visibleSections.has(k)),
    ].map((key) => ({
      key,
      label: SECTION_META[key].defaultLabel,
      visible: visibleSections.has(key),
    })),
    cards: [
      ...preset.cards,
      ...ALL_CARDS.filter((k) => !visibleCards.has(k)),
    ].map((key) => ({
      key,
      label: CARD_META[key].defaultLabel,
      visible: visibleCards.has(key),
    })),
  };
}

export function normalizeDepartmentDashboard(
  raw: Partial<DepartmentDashboardConfig> | undefined | null,
  department = '',
): DepartmentDashboardConfig {
  const fallback = defaultDepartmentDashboard(department);
  if (!raw || typeof raw !== 'object') return fallback;

  const mergeList = <K extends string>(
    input: unknown,
    validKeys: K[],
    defaultLabelOf: (k: K) => string,
    fallbackList: DashboardItemConfig<K>[],
  ): DashboardItemConfig<K>[] => {
    const valid = new Set(validKeys);
    const seen = new Set<K>();
    const out: DashboardItemConfig<K>[] = [];
    if (Array.isArray(input)) {
      for (const item of input) {
        const key = String(item?.key || '').trim() as K;
        if (!valid.has(key) || seen.has(key)) continue;
        seen.add(key);
        out.push({
          key,
          label: String(item?.label || '').trim().slice(0, 60) || defaultLabelOf(key),
          visible: item?.visible !== false,
        });
      }
    }
    for (const item of fallbackList) {
      if (!seen.has(item.key)) out.push({ ...item, visible: false });
    }
    return out;
  };

  return {
    sections: mergeList(raw.sections, ALL_SECTIONS, (k) => SECTION_META[k].defaultLabel, fallback.sections),
    cards: mergeList(raw.cards, ALL_CARDS, (k) => CARD_META[k].defaultLabel, fallback.cards),
  };
}

export function resolveDepartmentDashboard(
  configs: Record<string, DepartmentDashboardConfig> | undefined | null,
  department = '',
): DepartmentDashboardConfig {
  if (!configs || typeof configs !== 'object') return defaultDepartmentDashboard(department);
  const dept = department.trim().toLowerCase();
  const match = Object.keys(configs).find((k) => k.trim().toLowerCase() === dept);
  return match ? normalizeDepartmentDashboard(configs[match], department) : defaultDepartmentDashboard(department);
}
