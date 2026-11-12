import { useEffect, useState } from 'react';

// User preference for how the dashboard KPI charts render. Stored locally so it
// applies instantly and persists per browser; changes broadcast to live tiles.
export type ChartStyle = 'pie3d' | 'donut' | 'pie';

const KEY = 'criticare.dashboardChartStyle';
const EVT = 'criticare:chartstyle';

export const CHART_STYLE_OPTIONS: { value: ChartStyle; label: string; desc: string }[] = [
  { value: 'pie3d', label: '3D Pie', desc: 'Tilted, glossy exploded pie with depth.' },
  { value: 'donut', label: 'Donut', desc: 'Clean flat ring with the rate in the centre.' },
  { value: 'pie', label: 'Flat Pie', desc: 'Simple 2D pie — minimal and crisp.' },
];

export function getChartStyle(): ChartStyle {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'pie3d' || v === 'donut' || v === 'pie') return v;
  } catch { /* ignore */ }
  return 'pie3d';
}

export function setChartStyle(v: ChartStyle): void {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVT, { detail: v }));
}

export function useChartStyle(): ChartStyle {
  const [style, setStyle] = useState<ChartStyle>(getChartStyle);
  useEffect(() => {
    const onEvt = (e: Event) => setStyle((e as CustomEvent).detail as ChartStyle);
    const onStorage = () => setStyle(getChartStyle());
    window.addEventListener(EVT, onEvt);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener(EVT, onEvt); window.removeEventListener('storage', onStorage); };
  }, []);
  return style;
}
