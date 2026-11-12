import React from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Check, PieChart } from 'lucide-react';
import { CHART_STYLE_OPTIONS, setChartStyle, useChartStyle, type ChartStyle } from './chartPrefs';

const EASE = [0.2, 0.8, 0.25, 1] as const;
const GLASS = 'rounded-[1.75rem] bg-white/70 ring-1 ring-black/[0.05] backdrop-blur-xl';
const COLORS = ['#2a9d8f', '#136e69', '#5f8aa1', '#9aa3ad'];
const SAMPLE = [55, 25, 12, 8];

// ── tiny previews for each chart style ──
const DonutPreview: React.FC = () => {
  const total = SAMPLE.reduce((a, b) => a + b, 0);
  let off = 0;
  return (
    <svg viewBox="0 0 42 42" className="h-16 w-16 -rotate-90">
      <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#eef1f3" strokeWidth="5" />
      {SAMPLE.map((v, i) => {
        const len = (v / total) * 100;
        const el = <circle key={i} cx="21" cy="21" r="15.9155" fill="none" stroke={COLORS[i]} strokeWidth="5" strokeDasharray={`${len - 1.5} ${100 - len + 1.5}`} strokeDashoffset={-off} strokeLinecap="round" />;
        off += len;
        return el;
      })}
    </svg>
  );
};

const wedge = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number) => {
  const p0 = { x: cx + rx * Math.cos(a0), y: cy + ry * Math.sin(a0) };
  const p1 = { x: cx + rx * Math.cos(a1), y: cy + ry * Math.sin(a1) };
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${cx} ${cy} L${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${rx} ${ry} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`;
};

const FlatPiePreview: React.FC = () => {
  const total = SAMPLE.reduce((a, b) => a + b, 0);
  let ang = -Math.PI / 2;
  return (
    <svg viewBox="0 0 48 48" className="h-16 w-16">
      {SAMPLE.map((v, i) => {
        const a0 = ang, a1 = ang + (v / total) * Math.PI * 2;
        ang = a1;
        return <path key={i} d={wedge(24, 24, 21, 21, a0, a1)} fill={COLORS[i]} stroke="#fff" strokeWidth="1.2" />;
      })}
    </svg>
  );
};

const Pie3DPreview: React.FC = () => {
  const total = SAMPLE.reduce((a, b) => a + b, 0);
  const cx = 24, cy = 20, rx = 20, ry = 12, depth = 5;
  let ang = -Math.PI / 2;
  const slices = SAMPLE.map((v, i) => { const a0 = ang, a1 = ang + (v / total) * Math.PI * 2; ang = a1; return { i, a0, a1 }; });
  const ePt = (a: number) => ({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
  const outer = (a0: number, a1: number) => {
    const p0 = ePt(a0), p1 = ePt(a1); const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${rx} ${ry} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} L${p1.x.toFixed(2)} ${(p1.y + depth).toFixed(2)} A${rx} ${ry} 0 ${large} 0 ${p0.x.toFixed(2)} ${(p0.y + depth).toFixed(2)} Z`;
  };
  const dark = ['#157a6e', '#0a4542', '#3f6478', '#727b85'];
  return (
    <svg viewBox="0 0 48 40" className="h-16 w-16">
      {slices.map((s) => <path key={`b${s.i}`} d={outer(s.a0, s.a1)} fill={dark[s.i]} />)}
      {slices.map((s) => <path key={`t${s.i}`} d={wedge(cx, cy, rx, ry, s.a0, s.a1)} fill={COLORS[s.i]} stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />)}
    </svg>
  );
};

const Preview: React.FC<{ style: ChartStyle }> = ({ style }) =>
  style === 'donut' ? <DonutPreview /> : style === 'pie' ? <FlatPiePreview /> : <Pie3DPreview />;

export const SettingsPage: React.FC = () => {
  const active = useChartStyle();
  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3a3a3a] to-[#1f1f1f] text-[#f6d55c] shadow-md ring-1 ring-white/10"><SettingsIcon className="h-5 w-5" /></span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">Settings</h2>
          <p className="text-xs text-slate-500">Personalise how your dashboard looks.</p>
        </div>
      </div>

      {/* chart style */}
      <div className={`${GLASS} p-5`}>
        <div className="mb-1 flex items-center gap-2">
          <PieChart className="h-4 w-4 text-[#2a9d8f]" />
          <h3 className="text-sm font-semibold text-slate-800">Dashboard chart style</h3>
        </div>
        <p className="mb-4 text-xs text-slate-500">Choose how the KPI tiles on your dashboard are drawn. Saved on this device.</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CHART_STYLE_OPTIONS.map((opt) => {
            const selected = active === opt.value;
            return (
              <motion.button
                key={opt.value}
                onClick={() => setChartStyle(opt.value)}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: EASE }}
                className={`relative flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-center transition-colors ${selected ? 'border-[#2a9d8f] bg-[#2a9d8f]/[0.06]' : 'border-slate-200 bg-white hover:border-slate-300'}`}
              >
                {selected && (
                  <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#2a9d8f] text-white shadow"><Check className="h-3 w-3" /></span>
                )}
                <div className="flex h-16 items-center justify-center"><Preview style={opt.value} /></div>
                <div>
                  <p className={`text-sm font-semibold ${selected ? 'text-[#0f4c4a]' : 'text-slate-800'}`}>{opt.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{opt.desc}</p>
                </div>
              </motion.button>
            );
          })}
        </div>

        <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
          Currently showing: <span className="font-semibold text-slate-700">{CHART_STYLE_OPTIONS.find((o) => o.value === active)?.label}</span>. Open the Dashboard to see it applied.
        </p>
      </div>
    </div>
  );
};

export default SettingsPage;

// Keep a non-hook accessor exported for convenience.
export { getChartStyle } from './chartPrefs';
