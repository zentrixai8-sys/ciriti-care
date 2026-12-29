import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Loader2, RotateCcw, Save, Smartphone, Sparkles,
} from 'lucide-react';
import { erpApi } from './erpApi';
import { LoadingSkeleton } from './LoadingSkeleton';
import {
  CARD_META,
  SECTION_META,
  defaultDepartmentDashboard,
  normalizeDepartmentDashboard,
  type DashboardCardKey,
  type DashboardItemConfig,
  type DashboardSectionKey,
  type DepartmentDashboardConfig,
} from './departmentDashboard';

const BASE_DEPARTMENTS = ['Sales', 'Service', 'Delivery', 'Store', 'HR', 'Accounts'];

function reorderList<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

function sameConfigMap(
  a: Record<string, DepartmentDashboardConfig>,
  b: Record<string, DepartmentDashboardConfig>,
) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export const DepartmentDashboardBuilder: React.FC = () => {
  const [departments, setDepartments] = useState<string[]>(BASE_DEPARTMENTS);
  const [activeDept, setActiveDept] = useState<string>('Sales');
  const [configs, setConfigs] = useState<Record<string, DepartmentDashboardConfig>>({});
  const [baseline, setBaseline] = useState<Record<string, DepartmentDashboardConfig>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dragSectionIdx, setDragSectionIdx] = useState<number | null>(null);
  const [dragCardIdx, setDragCardIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      erpApi.userDepartments().catch(() => ({ ok: true, rows: [] })),
      erpApi.departmentDashboards(),
    ])
      .then(([deptRes, cfgRes]) => {
        if (!active) return;
        const apiDepts = (deptRes.rows || []).map((r) => String(r.name || '').trim()).filter(Boolean);
        const mergedDepts = [...BASE_DEPARTMENTS];
        for (const d of apiDepts) {
          if (!mergedDepts.some((m) => m.toLowerCase() === d.toLowerCase())) mergedDepts.push(d);
        }
        setDepartments(mergedDepts);

        const raw = cfgRes.configs || {};
        const initialized: Record<string, DepartmentDashboardConfig> = {};
        for (const d of mergedDepts) {
          const matchKey = Object.keys(raw).find((k) => k.trim().toLowerCase() === d.toLowerCase());
          initialized[d] = matchKey
            ? normalizeDepartmentDashboard(raw[matchKey], d)
            : defaultDepartmentDashboard(d);
        }
        setConfigs(initialized);
        setBaseline(initialized);
        setError('');
      })
      .catch(() => {
        if (active) setError('Could not load department dashboard settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const current = useMemo(
    () => configs[activeDept] || defaultDepartmentDashboard(activeDept),
    [configs, activeDept],
  );

  const dirty = useMemo(() => !sameConfigMap(configs, baseline), [configs, baseline]);

  const updateCurrent = (updater: (prev: DepartmentDashboardConfig) => DepartmentDashboardConfig) => {
    setMessage('');
    setError('');
    setConfigs((prev) => ({
      ...prev,
      [activeDept]: updater(prev[activeDept] || defaultDepartmentDashboard(activeDept)),
    }));
  };

  const resetDepartment = () => {
    updateCurrent(() => defaultDepartmentDashboard(activeDept));
  };

  const saveAll = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await erpApi.saveDepartmentDashboards(configs);
      const saved: Record<string, DepartmentDashboardConfig> = {};
      for (const d of departments) {
        const matchKey = Object.keys(res.configs || {}).find((k) => k.trim().toLowerCase() === d.toLowerCase());
        saved[d] = matchKey
          ? normalizeDepartmentDashboard(res.configs[matchKey], d)
          : (configs[d] || defaultDepartmentDashboard(d));
      }
      setConfigs(saved);
      setBaseline(saved);
      setMessage('Department mobile dashboards saved.');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save department dashboards.');
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (idx: number, patch: Partial<DashboardItemConfig<DashboardSectionKey>>) => {
    updateCurrent((prev) => ({
      ...prev,
      sections: prev.sections.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const updateCard = (idx: number, patch: Partial<DashboardItemConfig<DashboardCardKey>>) => {
    updateCurrent((prev) => ({
      ...prev,
      cards: prev.cards.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  if (loading) {
    return (
      <div className="mt-5 rounded-[1.75rem] bg-white/70 p-5 ring-1 ring-black/[0.05] backdrop-blur-xl">
        <LoadingSkeleton rows={4} label="Loading department dashboard builder" />
      </div>
    );
  }

  const visibleSections = current.sections.filter((s) => s.visible);
  const visibleCards = current.cards.filter((c) => c.visible);

  return (
    <div className="mt-5 rounded-[1.75rem] bg-white/70 p-5 ring-1 ring-black/[0.05] backdrop-blur-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Smartphone className="h-4 w-4 text-teal-700" />
            Department Mobile Dashboard Builder
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Customise what each department sees on their mobile home screen — drag &amp; drop or use arrows to reorder, toggle visibility, and rename KPI count tiles.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetDepartment}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset {activeDept} default
          </button>
          <button
            type="button"
            onClick={saveAll}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2b2b2b] px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-black disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Department Layouts
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
      {message && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">{message}</p>}
      {dirty && !message && <p className="mt-2 text-xs font-medium text-amber-600">You have unsaved department layout changes.</p>}

      {/* Department Tabs */}
      <div className="mt-4 flex flex-wrap gap-2">
        {departments.map((dept) => {
          const active = dept === activeDept;
          const deptCfg = configs[dept] || defaultDepartmentDashboard(dept);
          const count = deptCfg.cards.filter((c) => c.visible).length;
          return (
            <button
              key={dept}
              type="button"
              onClick={() => setActiveDept(dept)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-[#2b2b2b] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>{dept}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {count} KPIs
              </span>
            </button>
          );
        })}
      </div>

      {/* Builder Grid + Mobile Preview */}
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          {/* Sections */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">1. Home Sections ({activeDept})</h4>
                <p className="text-[11px] text-slate-500">Drag rows to reorder how sections appear from top to bottom.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                {visibleSections.length} / {current.sections.length} visible
              </span>
            </div>

            <div className="space-y-2">
              {current.sections.map((sec, idx) => {
                const meta = SECTION_META[sec.key];
                return (
                  <div
                    key={sec.key}
                    draggable
                    onDragStart={() => setDragSectionIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragSectionIdx !== null && dragSectionIdx !== idx) {
                        updateCurrent((prev) => ({
                          ...prev,
                          sections: reorderList(prev.sections, dragSectionIdx, idx),
                        }));
                      }
                      setDragSectionIdx(null);
                    }}
                    onDragEnd={() => setDragSectionIdx(null)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition ${
                      sec.visible ? 'border-slate-200 bg-slate-50/60' : 'border-dashed border-slate-200 bg-slate-50/30 opacity-60'
                    }`}
                  >
                    <span className="cursor-grab text-slate-400 hover:text-slate-600" title="Drag to reorder">
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{meta?.defaultLabel || sec.label}</p>
                      <p className="truncate text-[11px] text-slate-500">{meta?.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => updateCurrent((prev) => ({ ...prev, sections: reorderList(prev.sections, idx, idx - 1) }))}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === current.sections.length - 1}
                        onClick={() => updateCurrent((prev) => ({ ...prev, sections: reorderList(prev.sections, idx, idx + 1) }))}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSection(idx, { visible: !sec.visible })}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          sec.visible ? 'bg-teal-100 text-teal-800 hover:bg-teal-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {sec.visible ? <><Eye className="h-3 w-3" /> Show</> : <><EyeOff className="h-3 w-3" /> Hide</>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* KPI Count Tiles */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">2. KPI Count Tiles ({activeDept})</h4>
                <p className="text-[11px] text-slate-500">Choose which counts (Total Visit Plan, Total Sale, Pending Task, etc.) are shown and rename labels if needed.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                {visibleCards.length} / {current.cards.length} visible
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {current.cards.map((card, idx) => {
                const meta = CARD_META[card.key];
                return (
                  <div
                    key={card.key}
                    draggable
                    onDragStart={() => setDragCardIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragCardIdx !== null && dragCardIdx !== idx) {
                        updateCurrent((prev) => ({
                          ...prev,
                          cards: reorderList(prev.cards, dragCardIdx, idx),
                        }));
                      }
                      setDragCardIdx(null);
                    }}
                    onDragEnd={() => setDragCardIdx(null)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
                      card.visible ? 'border-slate-200 bg-slate-50/70' : 'border-dashed border-slate-200 bg-slate-50/30 opacity-60'
                    }`}
                  >
                    <span className="cursor-grab text-slate-400 hover:text-slate-600" title="Drag to reorder">
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        value={card.label}
                        onChange={(e) => updateCard(idx, { label: e.target.value })}
                        placeholder={meta?.defaultLabel || card.key}
                        className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
                      />
                      <p className="px-1 text-[10px] text-slate-400">Default: {meta?.defaultLabel}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => updateCurrent((prev) => ({ ...prev, cards: reorderList(prev.cards, idx, idx - 1) }))}
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                        title="Move earlier"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === current.cards.length - 1}
                        onClick={() => updateCurrent((prev) => ({ ...prev, cards: reorderList(prev.cards, idx, idx + 1) }))}
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                        title="Move later"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCard(idx, { visible: !card.visible })}
                        className={`ml-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                          card.visible ? 'bg-teal-100 text-teal-800 hover:bg-teal-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {card.visible ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Mobile Preview */}
        <div className="xl:col-span-4">
          <div className="sticky top-4 rounded-[2rem] border-4 border-slate-800 bg-slate-100 p-3.5 shadow-xl">
            <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-slate-300" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">{activeDept} Mobile Preview</p>
                <p className="text-sm font-bold text-slate-900">Good morning, User</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                <Sparkles className="h-3 w-3" /> Live
              </span>
            </div>

            <div className="space-y-2.5">
              {visibleSections.length === 0 ? (
                <p className="rounded-xl bg-white p-3 text-center text-xs text-slate-500">All sections hidden.</p>
              ) : (
                visibleSections.map((sec) => {
                  if (sec.key === 'overviewCards') {
                    return (
                      <div key={sec.key} className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-slate-200/80">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">My overview</p>
                        {visibleCards.length === 0 ? (
                          <p className="text-[11px] text-slate-400">No KPI tiles enabled.</p>
                        ) : (
                          <div className="grid grid-cols-3 gap-1.5">
                            {visibleCards.map((card, i) => (
                              <div key={card.key} className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                                <span className={`inline-block h-2 w-2 rounded-full ${i % 2 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                                <p className="mt-1 text-sm font-bold text-slate-900">{CARD_META[card.key].countKey ? '12' : 'Open'}</p>
                                <p className="truncate text-[9px] font-semibold text-slate-600">{card.label}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div key={sec.key} className="rounded-xl bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200/80">
                      {SECTION_META[sec.key]?.defaultLabel || sec.label}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
