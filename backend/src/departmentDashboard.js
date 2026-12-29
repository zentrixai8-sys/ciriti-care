export const SECTION_DEFS = [
  { key: 'todayActivity', label: "Today's Activity & Attendance" },
  { key: 'quickActions', label: 'Quick Actions Bar' },
  { key: 'newServiceCalls', label: 'New Service Calls Inbox' },
  { key: 'overviewCards', label: 'Overview KPI Counts' },
  { key: 'targets', label: 'Sales Targets' },
  { key: 'catalog', label: 'Product Catalog' },
  { key: 'recentTasks', label: 'Recent Tasks & Ongoing Calls' },
];

export const CARD_DEFS = [
  { key: 'visitPlans', label: 'Total Visit Plan' },
  { key: 'visits', label: 'Completed Visits' },
  { key: 'salesOrders', label: 'Total Sale' },
  { key: 'quotations', label: 'Quotations' },
  { key: 'pendingTasks', label: 'Pending Task' },
  { key: 'serviceCalls', label: 'Service Calls' },
  { key: 'workshopCalls', label: 'Workshop Calls' },
  { key: 'deliveries', label: 'Deliveries' },
  { key: 'storeItems', label: 'Store Stock' },
  { key: 'amcDue', label: 'AMC Calls' },
  { key: 'paymentFollowUps', label: 'Follow-ups' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'leaves', label: 'Leaves' },
  { key: 'reports', label: 'Reports' },
];

const DEPT_PRESETS = {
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
  sections: ['todayActivity', 'quickActions', 'newServiceCalls', 'overviewCards', 'targets', 'catalog', 'recentTasks'],
  cards: ['visitPlans', 'salesOrders', 'quotations', 'pendingTasks', 'serviceCalls', 'visits', 'amcDue', 'paymentFollowUps', 'attendance', 'reports'],
};

const VALID_SECTIONS = new Set(SECTION_DEFS.map((s) => s.key));
const VALID_CARDS = new Set(CARD_DEFS.map((c) => c.key));
const SECTION_LABELS = Object.fromEntries(SECTION_DEFS.map((s) => [s.key, s.label]));
const CARD_LABELS = Object.fromEntries(CARD_DEFS.map((c) => [c.key, c.label]));

export function defaultDepartmentDashboard(department = '') {
  const key = String(department || '').trim().toLowerCase();
  const preset = DEPT_PRESETS[key] || DEFAULT_PRESET;
  const visibleSections = new Set(preset.sections);
  const visibleCards = new Set(preset.cards);

  const sections = [
    ...preset.sections,
    ...SECTION_DEFS.map((s) => s.key).filter((k) => !visibleSections.has(k)),
  ].map((k) => ({
    key: k,
    label: SECTION_LABELS[k],
    visible: visibleSections.has(k),
  }));

  const cards = [
    ...preset.cards,
    ...CARD_DEFS.map((c) => c.key).filter((k) => !visibleCards.has(k)),
  ].map((k) => ({
    key: k,
    label: CARD_LABELS[k],
    visible: visibleCards.has(k),
  }));

  return { sections, cards };
}

export function normalizeDepartmentDashboard(raw, department = '') {
  const fallback = defaultDepartmentDashboard(department);
  if (!raw || typeof raw !== 'object') return fallback;

  const normalizeList = (input, validSet, defaultLabels, fallbackList) => {
    const seen = new Set();
    const out = [];
    if (Array.isArray(input)) {
      for (const item of input) {
        const key = String(item?.key || '').trim();
        if (!validSet.has(key) || seen.has(key)) continue;
        seen.add(key);
        const label = String(item?.label || '').trim().slice(0, 60) || defaultLabels[key];
        out.push({ key, label, visible: item?.visible !== false });
      }
    }
    for (const def of fallbackList) {
      if (!seen.has(def.key)) out.push({ ...def, visible: false });
    }
    return out;
  };

  return {
    sections: normalizeList(raw.sections, VALID_SECTIONS, SECTION_LABELS, fallback.sections),
    cards: normalizeList(raw.cards, VALID_CARDS, CARD_LABELS, fallback.cards),
  };
}

export function resolveDepartmentConfig(savedConfigs, department = '') {
  const configs = savedConfigs && typeof savedConfigs === 'object' ? savedConfigs : {};
  const rawDept = String(department || '').trim();
  const matchKey = Object.keys(configs).find((k) => k.toLowerCase() === rawDept.toLowerCase());
  if (matchKey) return normalizeDepartmentDashboard(configs[matchKey], rawDept);
  return defaultDepartmentDashboard(rawDept);
}
