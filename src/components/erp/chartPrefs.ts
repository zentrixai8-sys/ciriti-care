import { useEffect, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Local UI preferences (stored per-browser, broadcast live to any mounted view).
// A tiny factory keeps each preference's get / set / hook consistent.
// ─────────────────────────────────────────────────────────────────────────────
function makePref<T extends string>(key: string, def: T, isValid: (v: string) => v is T) {
  const EVT = `criticare:pref:${key}`;
  const get = (): T => {
    try { const v = localStorage.getItem(key); if (v && isValid(v)) return v; } catch { /* ignore */ }
    return def;
  };
  const set = (v: T): void => {
    try { localStorage.setItem(key, v); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent(EVT, { detail: v }));
  };
  const use = (): T => {
    const [s, setS] = useState<T>(get);
    useEffect(() => {
      const onEvt = (e: Event) => setS((e as CustomEvent).detail as T);
      const onStorage = () => setS(get());
      window.addEventListener(EVT, onEvt);
      window.addEventListener('storage', onStorage);
      return () => { window.removeEventListener(EVT, onEvt); window.removeEventListener('storage', onStorage); };
    }, []);
    return s;
  };
  return { get, set, use };
}

// ── Dashboard chart style ──
export type ChartStyle = 'pie3d' | 'donut' | 'pie';
const chartStyleP = makePref<ChartStyle>('criticare.dashboardChartStyle', 'pie3d',
  (v): v is ChartStyle => v === 'pie3d' || v === 'donut' || v === 'pie');
export const CHART_STYLE_OPTIONS: { value: ChartStyle; label: string; desc: string }[] = [
  { value: 'pie3d', label: '3D Pie', desc: 'Tilted, glossy exploded pie with depth.' },
  { value: 'donut', label: 'Donut', desc: 'Clean flat ring with the rate in the centre.' },
  { value: 'pie', label: 'Flat Pie', desc: 'Simple 2D pie — minimal and crisp.' },
];
export const getChartStyle = chartStyleP.get;
export const setChartStyle = chartStyleP.set;
export function useChartStyle(): ChartStyle { return chartStyleP.use(); }

// ── Chart colour palettes ([light, mid, dark] per slice) ──
export type Palette = 'teal' | 'amber' | 'ocean' | 'berry';
export const PALETTES: Record<Palette, string[][]> = {
  teal:  [['#6fd0c2', '#2a9d8f', '#157a6e'], ['#3f918c', '#136e69', '#0a4542'], ['#8bb0c2', '#5f8aa1', '#3f6478'], ['#c7ced5', '#9aa3ad', '#727b85']],
  amber: [['#ffd98a', '#efa63a', '#c97f16'], ['#f2c14e', '#dd9227', '#a9640f'], ['#d8c9a6', '#b39b6e', '#897347'], ['#d9d3c5', '#a8a08c', '#7c7465']],
  ocean: [['#7cc6f0', '#3b82c4', '#1f5e9e'], ['#4aa3d8', '#2563a8', '#143f72'], ['#9fb8d4', '#6d8bb3', '#4a6687'], ['#c5ccd6', '#929baa', '#6b7482']],
  berry: [['#f3a0c0', '#d9548b', '#a62b64'], ['#e76fa0', '#c13a76', '#8a1f50'], ['#c9a7c4', '#9b6e97', '#6e4868'], ['#d2c4cf', '#a08c9a', '#756675']],
};

// ── Theme: a system-wide accent + matching chart palette ──
export type Theme = 'brand' | 'teal' | 'amber' | 'ocean' | 'berry';
export const THEMES: Record<Theme, { label: string; accent: string; palette: Palette }> = {
  brand: { label: 'Classic', accent: '#f6d55c', palette: 'teal' },
  teal:  { label: 'Teal',    accent: '#2a9d8f', palette: 'teal' },
  amber: { label: 'Amber',   accent: '#efa63a', palette: 'amber' },
  ocean: { label: 'Ocean',   accent: '#3b82c4', palette: 'ocean' },
  berry: { label: 'Berry',   accent: '#d9548b', palette: 'berry' },
};
const themeP = makePref<Theme>('criticare.theme', 'brand',
  (v): v is Theme => v === 'brand' || v === 'teal' || v === 'amber' || v === 'ocean' || v === 'berry');
export const THEME_OPTIONS = (Object.keys(THEMES) as Theme[]).map((value) => ({ value, ...THEMES[value] }));
export const getTheme = themeP.get;
export const setTheme = themeP.set;
export function useTheme(): Theme { return themeP.use(); }
export function usePaletteColors(): string[][] { return PALETTES[THEMES[themeP.use()].palette]; }

// Applies the system accent app-wide (sets --brand, read by CSS overrides).
export function useApplyTheme(): void {
  const theme = themeP.use();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.setProperty('--brand', THEMES[theme].accent);
  }, [theme]);
}

// ── Font style (system stacks only — no external fonts) ──
export type AppFont = 'default' | 'rounded' | 'serif' | 'mono';
export const FONTS: Record<AppFont, string> = {
  default: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  rounded: "ui-rounded, 'SF Pro Rounded', 'Segoe UI', 'Nunito', 'Quicksand', system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', ui-serif, serif",
  mono: "ui-monospace, 'SF Mono', 'Cascadia Code', Consolas, 'Courier New', monospace",
};
const fontP = makePref<AppFont>('criticare.appFont', 'default',
  (v): v is AppFont => v === 'default' || v === 'rounded' || v === 'serif' || v === 'mono');
export const FONT_OPTIONS: { value: AppFont; label: string; desc: string }[] = [
  { value: 'default', label: 'Default', desc: 'Clean modern sans-serif.' },
  { value: 'rounded', label: 'Rounded', desc: 'Soft, friendly rounded sans.' },
  { value: 'serif', label: 'Classic', desc: 'Elegant serif typeface.' },
  { value: 'mono', label: 'Mono', desc: 'Technical monospaced look.' },
];
export const getAppFont = fontP.get;
export const setAppFont = fontP.set;
export function useAppFont(): AppFont { return fontP.use(); }

// Applies the chosen font to the whole app (call once near the root).
export function useApplyFont(): void {
  const font = fontP.use();
  useEffect(() => { document.body.style.fontFamily = FONTS[font]; }, [font]);
}

// Apply a settings object fetched from the server — updates the local cache and
// broadcasts so every mounted view (and the apply hooks) pick it up live.
export function applyUiSettings(ui: { chartStyle?: string; theme?: string; font?: string }): void {
  if (ui.chartStyle && ['pie3d', 'donut', 'pie'].includes(ui.chartStyle)) setChartStyle(ui.chartStyle as ChartStyle);
  if (ui.theme && ['brand', 'teal', 'amber', 'ocean', 'berry'].includes(ui.theme)) setTheme(ui.theme as Theme);
  if (ui.font && ['default', 'rounded', 'serif', 'mono'].includes(ui.font)) setAppFont(ui.font as AppFont);
}
