import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Wind,
  Monitor,
  Gauge,
  BatteryCharging,
  Stethoscope,
  FileText,
  CheckCircle2,
  MousePointer2,
} from 'lucide-react';
import { PRODUCTS, Instrument } from '../data/instrumentsData';

const PRODUCT_ID = 'briovent-r2-icu-ventilator';

const GALLERY = [
  { id: 'angle', label: '3/4 View', src: '/products/cutouts/briovent_r2_icu_ventilator_real.webp', kind: 'product' as const },
  { id: 'front', label: 'Front View', src: '/products/cutouts/briovent_r2_front.webp', kind: 'product' as const },
  { id: 'brochure', label: 'Brochure', src: '/products/briovent_r2_brochure_2024_pdf_pdf_p1.jpg', kind: 'page' as const },
];

// Floating spec labels placed around the product at different depths
const HOTSPOTS = [
  { label: '15.6" Touch Display', side: 'left' as const, top: '14%', z: 80 },
  { label: '210 L/min Turbine', side: 'right' as const, top: '30%', z: 110 },
  { label: 'Hot-Swap Battery', side: 'left' as const, top: '52%', z: 70 },
  { label: 'Adult · Paed · Neo', side: 'right' as const, top: '64%', z: 90 },
];

const KEY_STATS = [
  { icon: Wind, value: '210 L/min', label: 'Peak Flow' },
  { icon: Monitor, value: '15.6"', label: 'Capacitive Touchscreen' },
  { icon: Gauge, value: '60 L/min', label: 'Leak Compensation' },
  { icon: BatteryCharging, value: '4+ hrs', label: 'Hot-Swap Battery' },
];

const INVASIVE_MODES = ['VC-AC', 'VC-SIMV', 'PC-AC', 'PC-SIMV', 'PRVC', 'PRVC-SIMV', 'BiPHASIC', 'APRV', 'MMV', 'CPAP'];
const NIV_MODES = ['PC', 'PSV', 'HFNC', 'BiPHASIC', 'PRVC', 'CPAP', 'PC-SMV'];

type TabId = 'features' | 'modes' | 'specs' | 'clinical';
const TABS: { id: TabId; label: string }[] = [
  { id: 'features', label: 'Key Features' },
  { id: 'modes', label: 'Ventilation Modes' },
  { id: 'specs', label: 'Specifications' },
  { id: 'clinical', label: 'Clinical Use' },
];

interface BrioventSpotlightProps {
  onViewDetails?: (product: Instrument) => void;
  onEnquire?: (product: Instrument) => void;
  onSelectCategory: (categoryId: string) => void;
}

export const BrioventSpotlight: React.FC<BrioventSpotlightProps> = ({ onViewDetails, onEnquire, onSelectCategory }) => {
  const product = PRODUCTS.find((p) => p.id === PRODUCT_ID);
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>('features');
  const stageRef = useRef<HTMLDivElement>(null);

  if (!product) return null;

  // Mouse-driven 3D tilt. Written straight to CSS variables so it never re-renders React.
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.classList.add('is-tracking');
    el.style.setProperty('--ry', `${(x * 22).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.classList.remove('is-tracking');
    el.style.removeProperty('--ry');
    el.style.removeProperty('--rx');
    el.style.removeProperty('--gx');
    el.style.removeProperty('--gy');
  };

  const specRows = [
    { label: 'Classification', value: product.specifications.grade },
    { label: 'Display & Mounting', value: product.specifications.length },
    { label: 'Construction', value: product.specifications.material },
    { label: 'Finish', value: product.specifications.finish },
    { label: 'Sterilization', value: product.specifications.sterilization },
    { label: 'Breathing Circuits', value: product.specifications.jawType ?? '' },
    { label: 'Patient Range', value: 'Adult · Pediatric · Neonatal' },
    { label: 'Manufacturer', value: 'Life Line Biz Pvt. Ltd. · Made in India' },
  ].filter((r) => r.value);

  const image = GALLERY[activeImage];
  const openSpecs = () => (onViewDetails ? onViewDetails(product) : onSelectCategory(product.categoryId));
  const openEnquiry = () => (onEnquire ? onEnquire(product) : openSpecs());

  return (
    <div className="mt-16 pt-10 border-t border-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Product Spotlight · Life Line Biz</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display leading-tight">
            Briovent R2 Turbine-Driven ICU Ventilator<span className="text-amber-500">.</span>
          </h3>
          <p className="text-sm text-slate-600 mt-1.5">
            Made in India &nbsp;·&nbsp; Adult | Pediatric | Neonatal &nbsp;·&nbsp; {product.specifications.grade}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectCategory(product.categoryId)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 px-4 py-2.5 rounded-xl shadow-sm transition-all self-start sm:self-auto cursor-pointer"
        >
          <span>All ICU Ventilators</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Stacked 3D card: two offset sheets peek out behind the main card */}
      <div className="spot3d-card-wrap">
        <div className="spot3d-sheet spot3d-sheet--2" aria-hidden="true" />
        <div className="spot3d-sheet spot3d-sheet--1" aria-hidden="true" />

        <div className="relative bg-white rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* ── Left: 3D Product Stage ── */}
            <div className="lg:col-span-5 spot3d-panel p-4 sm:p-5 flex flex-col">
              <div
                ref={stageRef}
                className="spot3d-stage flex-1"
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
              >
                <div className="spot3d-scene">
                  <div className="spot3d-watermark" aria-hidden="true">R2</div>
                  <div className="spot3d-halo" aria-hidden="true" />
                  <div className="spot3d-floor" aria-hidden="true" />

                  {/* Turntable pedestal */}
                  <div className="spot3d-pedestal" aria-hidden="true">
                    <div className="spot3d-disc" />
                    <div className="spot3d-ring" />
                    <div className="spot3d-ring spot3d-ring--outer" />
                    <div className="spot3d-contact" />
                  </div>

                  {/* Product (re-keyed so each view plays the 3D flip-in) */}
                  <div key={image.id} className="spot3d-product">
                    <div className="spot3d-float">
                      <img
                        src={image.src}
                        alt={`${product.name} ${image.label}`}
                        className={image.kind === 'page' ? 'spot3d-img spot3d-img--page' : 'spot3d-img'}
                      />
                    </div>
                  </div>

                  {/* Floating spec labels */}
                  {image.kind === 'product' &&
                    HOTSPOTS.map((h) => (
                      <div
                        key={h.label}
                        className={`spot3d-chip spot3d-chip--${h.side}`}
                        style={{ top: h.top, ['--z' as string]: `${h.z}px` } as React.CSSProperties}
                      >
                        <span className="spot3d-chip-dot" />
                        {h.label}
                      </div>
                    ))}
                </div>

                <div className="spot3d-glare" aria-hidden="true" />

                {/* Overlay labels */}
                <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-white text-[10.5px] font-mono font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Authorised Dealer
                </div>
                <div className="absolute top-3 right-3 z-20 hidden sm:block px-2.5 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-cyan-200 text-[10.5px] font-mono font-bold uppercase tracking-wider">
                  {String(activeImage + 1).padStart(2, '0')} / {String(GALLERY.length).padStart(2, '0')} · {image.label}
                </div>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 hidden lg:inline-flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider text-slate-400 pointer-events-none">
                  <MousePointer2 className="w-3 h-3" />
                  Move cursor to rotate
                </div>
              </div>

              {/* Thumbnails */}
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {GALLERY.map((g, i) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`spot3d-thumb ${i === activeImage ? 'is-active' : ''}`}
                    aria-label={`Show ${g.label}`}
                    aria-pressed={i === activeImage}
                  >
                    <div className="h-11 sm:h-12 flex items-center justify-center overflow-hidden rounded-lg">
                      <img src={g.src} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="mt-1.5 text-[10px] font-mono font-bold uppercase tracking-wider">{g.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* ── Right: Full Details ── */}
            <div className="lg:col-span-7 p-5 sm:p-6 lg:p-7 flex flex-col">
              <div className="inline-flex self-start items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200 mb-4">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>{product.category}</span>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{product.shortDescription}</p>

              {/* Key Stats as 3D tiles */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {KEY_STATS.map(({ icon: Icon, value, label }) => (
                  <div key={label} className="spot3d-stat flex items-center gap-2.5 !px-3 !py-2.5">
                    <div className="spot3d-stat-icon !mb-0 !w-8 !h-8 shrink-0">
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-black text-slate-900 font-display leading-tight">{value}</div>
                      <div className="text-[9.5px] font-mono uppercase tracking-wide text-slate-500 mt-0.5 leading-tight">{label}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tabs */}
              <div className="mt-5">
                <div className="flex gap-1 p-1 rounded-xl bg-slate-100 overflow-x-auto shadow-[inset_0_2px_4px_rgba(15,23,42,0.06)]" role="tablist">
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === t.id}
                      onClick={() => setActiveTab(t.id)}
                      className={`flex-1 whitespace-nowrap px-3 py-2 rounded-lg text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                        activeTab === t.id
                          ? 'bg-white text-slate-900 shadow-[0_4px_10px_-2px_rgba(15,23,42,0.15),0_1px_0_rgba(255,255,255,1)_inset] -translate-y-px'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div key={activeTab} className="mt-3 min-h-[196px] spot3d-tab-panel">
                  {activeTab === 'features' && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5">
                      {product.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-[12px] text-slate-700 leading-snug">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {activeTab === 'modes' && (
                    <div className="space-y-5">
                      <div>
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-2">
                          Invasive Modes ({INVASIVE_MODES.length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {INVASIVE_MODES.map((m) => (
                            <span key={m} className="spot3d-key spot3d-key--dark">{m}</span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-2">
                          Non-Invasive Modes · NIV ({NIV_MODES.length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {NIV_MODES.map((m) => (
                            <span key={m} className="spot3d-key">{m}</span>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Advanced leak compensation up to 60 L/min keeps patient-ventilator synchrony during non-invasive therapy.
                        Reference loops with continuous dynamic compliance (Cdyn) and airway resistance (Raw) are shown in real time.
                      </p>
                    </div>
                  )}

                  {activeTab === 'specs' && (
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 rounded-xl border border-slate-200 overflow-hidden shadow-[0_10px_24px_-14px_rgba(15,23,42,0.25)] px-3 py-1">
                      {specRows.map((r) => (
                        <div key={r.label} className="py-1.5 border-b border-slate-100 last:border-b-0">
                          <dt className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">{r.label}</dt>
                          <dd className="text-[12px] font-semibold text-slate-800 leading-snug">{r.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {activeTab === 'clinical' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {product.suitableFor.map((s) => (
                        <div key={s} className="spot3d-stat flex items-center gap-3 !p-3.5">
                          <div className="spot3d-stat-icon !mb-0 shrink-0">
                            <Stethoscope className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-[13px] font-semibold text-slate-800 leading-snug">{s}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                <button type="button" onClick={openEnquiry} className="spot3d-btn spot3d-btn--primary">
                  Get Quotation
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button type="button" onClick={openSpecs} className="spot3d-btn">
                  <FileText className="w-4 h-4" />
                  Full Specs &amp; Brochure
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
