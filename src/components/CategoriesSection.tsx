import React, { useState } from 'react';
import { ArrowRight, ChevronRight, ChevronLeft, ShieldCheck, Award } from 'lucide-react';
import { PRODUCTS, Instrument } from '../data/instrumentsData';
import { BrioventSpotlight } from './BrioventSpotlight';

interface CategoriesSectionProps {
  onSelectCategory: (categoryId: string) => void;
  /** Opens the full specification modal for a featured product */
  onViewDetails?: (product: Instrument) => void;
  /** Opens the product modal on the enquiry / quotation tab */
  onEnquire?: (product: Instrument) => void;
}

interface ProductDeckItem {
  id: string;
  productId: string;
  categoryId: string;
  number: string;
  tabLabel: string;
  brand: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: { value: string; label: string }[];
  features: string[];
  categoryCta: string;
  image: string;
  badge: string;
  accent: string;
}

// Featured critical care systems shown in the stacked deck.
// Descriptions come from the product catalogue so they stay in sync.
const productById = (id: string) => PRODUCTS.find((p) => p.id === id);

const DECK_ITEMS: ProductDeckItem[] = [
  {
    id: 'deck-cvent-1200t',
    productId: 'cardiolabs-cvent-1200t-ventilator',
    categoryId: 'icu-ventilators',
    number: '01',
    tabLabel: 'Cvent-1200T',
    brand: 'Cardiolabs',
    title: 'CVENT-1200T',
    subtitle: 'ICU Mechanical Ventilator',
    description: productById('cardiolabs-cvent-1200t-ventilator')?.shortDescription ?? '',
    highlights: [
      { value: '2–2000 ml', label: 'Tidal Volume' },
      { value: '12.1"', label: 'Rotatable Touchscreen' },
      { value: '180+ min', label: 'Battery Backup' },
    ],
    features: [
      'Adult, paediatric & neonatal ventilation',
      'SmartVent, PRVC, APRV & BiPAP S/T modes',
      '134°C autoclavable heated exhalation valve',
    ],
    categoryCta: 'All ICU Ventilators',
    image: '/products/cutouts/cardiolabs_cvent1200t_ventilator_real.webp',
    badge: 'Flagship ICU Ventilator',
    accent: '#f59e0b',
  },
  {
    id: 'deck-briovent-r2',
    productId: 'briovent-r2-icu-ventilator',
    categoryId: 'icu-ventilators',
    number: '02',
    tabLabel: 'Briovent R2',
    brand: 'Life Line Biz',
    title: 'BRIOVENT R2',
    subtitle: 'Turbine-Driven ICU Ventilator',
    description: productById('briovent-r2-icu-ventilator')?.shortDescription ?? '',
    highlights: [
      { value: '210 L/min', label: 'Peak Flow' },
      { value: '15.6"', label: 'Touch Display' },
      { value: '4+ hrs', label: 'Hot-Swap Battery' },
    ],
    features: [
      'Built-in turbine, no external compressor needed',
      'Full invasive & non-invasive (NIV, HFNC) modes',
      '60 L/min leak compensation for NIV synchrony',
    ],
    categoryCta: 'All ICU Ventilators',
    image: '/products/cutouts/briovent_r2_icu_ventilator_real.webp',
    badge: 'Turbine Ventilator',
    accent: '#2563eb',
  },
  {
    id: 'deck-l108',
    productId: 'l108-turbine-icu-ventilator',
    categoryId: 'icu-ventilators',
    number: '03',
    tabLabel: 'L 108',
    brand: 'Life Line Biz',
    title: 'L 108',
    subtitle: 'Turbine-Driven ICU Ventilator',
    description: productById('l108-turbine-icu-ventilator')?.shortDescription ?? '',
    highlights: [
      { value: 'Infant–Adult', label: 'Patient Range' },
      { value: 'HFNC', label: 'Built-in Mode' },
      { value: '72 hr', label: 'Trend Logging' },
    ],
    features: [
      'Quiet micro-turbine, independent of wall air',
      'Real-time P-V and F-V loops on touchscreen',
      'Compact for bedside, cart or transport use',
    ],
    categoryCta: 'All ICU Ventilators',
    image: '/products/cutouts/l108_turbine_icu_ventilator_real.webp',
    badge: 'Compact Turbine ICU',
    accent: '#dc2626',
  },
  {
    id: 'deck-airvo-2',
    productId: 'fp-airvo2-system',
    categoryId: 'respiratory-hfnc',
    number: '04',
    tabLabel: 'AIRVO 2',
    brand: 'Fisher & Paykel',
    title: 'AIRVO 2',
    subtitle: 'High-Flow Nasal Cannula System',
    description: productById('fp-airvo2-system')?.shortDescription ?? '',
    highlights: [
      { value: '2–60 L/min', label: 'Flow Range' },
      { value: '37°C', label: 'Humidified Gas' },
      { value: '21–100%', label: 'FiO₂ Analyser' },
    ],
    features: [
      'Integrated flow generator, no wall air required',
      'AirSpiral heated tube virtually eliminates rainout',
      'Optiflow+ adult, junior & tracheostomy interfaces',
    ],
    categoryCta: 'All High-Flow Systems',
    image: '/products/cutouts/airvo2_hfnc_device_real.webp',
    badge: 'High-Flow Therapy',
    accent: '#0891b2',
  },
];

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSelectCategory, onViewDetails, onEnquire }) => {
  const [activeMobileIndex, setActiveMobileIndex] = useState(0);
  const handlePrevMobile = () => {
    setActiveMobileIndex((prev) => (prev > 0 ? prev - 1 : DECK_ITEMS.length - 1));
  };

  const handleNextMobile = () => {
    setActiveMobileIndex((prev) => (prev < DECK_ITEMS.length - 1 ? prev + 1 : 0));
  };

  return (
    <section id="categories" className="py-24 bg-white border-y border-slate-200 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        {/* Section Header (Popular Paints Typography & Slogan Style) */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <h6 className="text-xs sm:text-sm font-semibold tracking-wider text-slate-500 uppercase mb-3 font-mono">
            <span>02</span> &nbsp;—&nbsp; FROM SURGICAL SUITES TO OPERATING THEATERS.
          </h6>
          <h2 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-slate-950 uppercase font-display leading-[1.08]">
            AN INSTRUMENT FOR EVERY PROCEDURE, A SOLUTION FOR EVERY SURGICAL NEED<span className="text-amber-500">.</span>
          </h2>
          <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Discover precision-engineered, hospital-grade surgical instrumentation manufactured to ISO 13485 and German DIN standards for surgeons and healthcare institutions.
          </p>
        </div>

        {/* ── DESKTOP & TABLET: FEATURED PRODUCTS STACKED CARDS DECK ── */}
        <div className="hidden md:block relative popular-paints-deck-wrap">
          {DECK_ITEMS.map((item, idx) => {
            const product = productById(item.productId);
            const openDetails = () => {
              if (product && onViewDetails) onViewDetails(product);
              else onSelectCategory(item.categoryId);
            };
            return (
            <div
              key={item.id}
              className="popular-card-posi"
              style={{
                top: '100px',
                zIndex: idx + 10,
                marginBottom: idx === DECK_ITEMS.length - 1 ? '40px' : '90px',
              }}
            >
              {/* Vertical Rotated Tab on the left edge */}
              <div className="popular-card-number">
                <span className="popular-card-num-idx">{item.number}</span>
                <span className="popular-card-num-title">{item.tabLabel}</span>
              </div>

              {/* Main Card Container with Notched Polygon Silhouette */}
              <div className="popular-card group" style={{ ['--deck-accent' as string]: item.accent } as React.CSSProperties}>
                {/* Left Column: Product Stage */}
                <div
                  className="popular-card-img-wrap popular-card-img-wrap--product cursor-pointer"
                  onClick={openDetails}
                >
                  <div className="deck-stage-grid" />
                  <div className="deck-stage-floor" />
                  <img
                    src={item.image}
                    alt={product?.imageAlt ?? item.title}
                    className="popular-card-img popular-card-img--product"
                    loading="lazy"
                  />

                  {/* Badge */}
                  <div className="popular-card-badge">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>{item.badge}</span>
                  </div>

                  {/* Brand tag */}
                  <div className="deck-stage-brand">{item.brand}</div>
                </div>

                {/* Right Column: Product Details & CTA */}
                <div className="popular-card-content">
                  <div className="deck-kicker">
                    <span className="deck-kicker-dot" />
                    {item.brand} &nbsp;·&nbsp; {item.subtitle}
                  </div>

                  <h3 className="popular-card-title">
                    <a
                      href="#products"
                      onClick={(e) => {
                        e.preventDefault();
                        openDetails();
                      }}
                    >
                      {item.title}
                      <span className="popular-card-dot">.</span>
                    </a>
                  </h3>

                  <p className="popular-card-desc">{item.description}</p>

                  {/* Key Specs */}
                  <div className="deck-highlights">
                    {item.highlights.map((h) => (
                      <div key={h.label} className="deck-highlight">
                        <div className="deck-highlight-value">{h.value}</div>
                        <div className="deck-highlight-label">{h.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Feature Bullets */}
                  <div className="popular-card-features">
                    {item.features.map((feat, fIdx) => (
                      <div key={fIdx} className="popular-card-feat-item">
                        <ShieldCheck className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="popular-card-btn-box flex flex-wrap items-center gap-3">
                    <button type="button" onClick={openDetails} className="popular-card-btn">
                      <span className="popular-card-btn-text">View Full Specifications</span>
                      <ChevronRight className="w-4 h-4 stroke-[3]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(item.categoryId)}
                      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg text-sm font-bold text-slate-700 hover:text-slate-950 hover:bg-white border border-slate-300 transition-colors cursor-pointer"
                    >
                      {item.categoryCta}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>

        {/* ── MOBILE: INTERACTIVE SWIPER CAROUSEL ── */}
        <div className="block md:hidden">
          <div className="relative bg-[#F6F6F6] rounded-2xl border border-slate-200 shadow-md p-5 overflow-hidden">
            {/* Active Mobile Card */}
            {(() => {
              const current = DECK_ITEMS[activeMobileIndex];
              const product = productById(current.productId);
              const openDetails = () => {
                if (product && onViewDetails) onViewDetails(product);
                else onSelectCategory(current.categoryId);
              };
              return (
                <div className="space-y-4">
                  {/* Product Stage */}
                  <div
                    className="relative h-72 rounded-xl overflow-hidden border border-slate-200 popular-card-img-wrap--product"
                    style={{ ['--deck-accent' as string]: current.accent } as React.CSSProperties}
                    onClick={openDetails}
                  >
                    <div className="deck-stage-floor" />
                    <img loading="lazy" decoding="async"
                      src={current.image}
                      alt={product?.imageAlt ?? current.title}
                      className="relative w-full h-full object-contain p-5 drop-shadow-[0_18px_18px_rgba(15,23,42,0.28)]"
                    />
                    <div className="absolute top-3 left-3 bg-slate-900/90 text-white font-mono text-xs px-2.5 py-1 rounded-md border border-slate-700 font-bold">
                      {current.number} • {current.tabLabel}
                    </div>
                  </div>

                  {/* Content */}
                  <div>
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1">
                      {current.brand} · {current.subtitle}
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 uppercase font-display leading-tight">
                      {current.title}
                      <span className="text-amber-500">.</span>
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {current.description}
                    </p>
                  </div>

                  {/* Key Specs */}
                  <div className="grid grid-cols-3 gap-2">
                    {current.highlights.map((h) => (
                      <div key={h.label} className="rounded-lg bg-white border border-slate-200 px-2 py-2 text-center">
                        <div className="text-sm font-black text-slate-900 leading-tight">{h.value}</div>
                        <div className="text-[9.5px] font-mono uppercase tracking-wide text-slate-500 mt-0.5 leading-tight">{h.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Features */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    {current.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>

                  {/* Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={openDetails}
                      className="w-full py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
                    >
                      <span>View Full Specifications</span>
                      <ChevronRight className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Mobile Carousel Controls */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handlePrevMobile}
                className="w-10 h-10 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 active:bg-slate-100"
                aria-label="Previous card"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-1.5">
                {DECK_ITEMS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveMobileIndex(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === activeMobileIndex ? 'w-6 bg-amber-500' : 'w-2 bg-slate-300'
                    }`}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNextMobile}
                className="w-10 h-10 rounded-full border border-slate-300 bg-white flex items-center justify-center text-slate-700 active:bg-slate-100"
                aria-label="Next card"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* ── PRODUCT SPOTLIGHT: BRIOVENT R2 ── */}
        <BrioventSpotlight
          onViewDetails={onViewDetails}
          onEnquire={onEnquire}
          onSelectCategory={onSelectCategory}
        />

      </div>
    </section>
  );
};
