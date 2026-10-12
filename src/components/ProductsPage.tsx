import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  ArrowRight,
  Eye,
  Check,
  Plus,
  X,
  Sparkles,
  Hand,
  ShieldCheck,
  ChevronLeft,
  SlidersHorizontal,
  ArrowLeft,
  Award,
  FileText,
  Download,
} from 'lucide-react';
import { Instrument, PRODUCTS, CATEGORIES } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';
import { playSurgicalRatchetClick, playDoctorMonitorBeep } from '../utils/surgicalAudio';
import { BrochureDownloadModal } from './BrochureDownloadModal';
import { ProductDetailModal } from './ProductDetailModal';
import { downloadInstantBrochure } from '../utils/brochurePdfGenerator';

// Popular Paints Signature Horizontal Pill Backdrop Colors (Exact Match)
const POPULAR_PAINTS_PILLS = [
  { bg: 'bg-[#c89218]', shadow: 'shadow-[#c89218]/30', hex: '#c89218' }, // Ochre / Gold (Venetian Luxe)
  { bg: 'bg-[#1d2c66]', shadow: 'shadow-[#1d2c66]/30', hex: '#1d2c66' }, // Deep Navy Blue (Cock Plast)
  { bg: 'bg-[#243673]', shadow: 'shadow-[#243673]/30', hex: '#243673' }, // Cobalt Royal Blue (Signature)
  { bg: 'bg-[#2a2c34]', shadow: 'shadow-[#2a2c34]/30', hex: '#2a2c34' }, // Charcoal Dark Slate (Uni Floor)
  { bg: 'bg-[#18735b]', shadow: 'shadow-[#18735b]/30', hex: '#18735b' }, // Emerald Forest Green (Manglam)
  { bg: 'bg-[#24286d]', shadow: 'shadow-[#24286d]/30', hex: '#24286d' }, // Midnight Indigo (Active Super)
  { bg: 'bg-[#6e8932]', shadow: 'shadow-[#6e8932]/30', hex: '#6e8932' }, // Olive Sage Green (Kwick Plast)
  { bg: 'bg-[#eb5718]', shadow: 'shadow-[#eb5718]/30', hex: '#eb5718' }, // Vibrant Warm Orange (Eco Plast)
];
const PILL_COLORS = POPULAR_PAINTS_PILLS.map((p) => p.bg);

// Background-removed product renders in public/products/cutouts. Products without
// a clean cutout fall back to a framed photo standing on the capsule.
const CUTOUTS = new Set([
  'acuson_automated_breast_ultrasound', 'airvo2_hfnc_device_real', 'airvo3_device_real',
  'biomedical_calibration_workstation', 'bistos_bt350_fetal_monitor', 'briovent_r2_icu_ventilator_real',
  'cardiolabs_cvent1200t_ventilator_real', 'contec_cms5100_patient_monitor', 'contec_cms8000_patient_monitor',
  'contec_ecg300g_machine', 'crest_syringe_infusion_pump', 'l108_turbine_icu_ventilator_real',
  'mobile_c_arm_surgical_suite', 'mr850_heated_humidifier', 'neopuff_infant_resuscitator',
  'neuflow_85_neonatal_ventilator', 'pt_volux_infusion_pump', 'video_endoscopy_ultrasound_tower',
  'yonker_yk8000c_monitor',
]);
const getCutoutUrl = (imageUrl?: string): string | null => {
  if (!imageUrl) return null;
  const base = (imageUrl.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
  return CUTOUTS.has(base) ? `/products/cutouts/${base}.webp` : null;
};


interface ProductsPageProps {
  onBackToHome: () => void;
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
  trayProductIds?: string[];
  initialCategoryId?: string | null;
  /** Called when the visitor changes the category filter (used to keep the URL in sync) */
  onCategoryChange?: (categoryId: string) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  onBackToHome,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
  trayProductIds = [],
  initialCategoryId = null,
  onCategoryChange,
}) => {
  const [activeFilter, setActiveFilter] = useState<string>(initialCategoryId || 'all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastId, setToastId] = useState<string | null>(null);
  const [actuatedId, setActuatedId] = useState<string | null>(null);
  const [selectedBrochureProduct, setSelectedBrochureProduct] = useState<Instrument | null>(null);
  const [isBrochureModalOpen, setIsBrochureModalOpen] = useState<boolean>(false);
  const [selectedDetailProduct, setSelectedDetailProduct] = useState<Instrument | null>(null);

  // Follow category changes from outside (footer links, back/forward) — the router handles scrolling
  useEffect(() => {
    setActiveFilter(initialCategoryId || 'all');
  }, [initialCategoryId]);

  const changeFilter = (id: string) => {
    setActiveFilter(id);
    onCategoryChange?.(id);
  };

  const handleOpenProductDetails = (prod: Instrument) => {
    try {
      playDoctorMonitorBeep();
    } catch {
      // Audio fallback
    }
    setSelectedDetailProduct(prod);
    if (onViewDetails) {
      try {
        onViewDetails(prod);
      } catch {
        // Safe parent callback
      }
    }
  };

  const handleOpenPdfBrochure = (e: React.MouseEvent, prod: Instrument) => {
    e.stopPropagation();
    try {
      playDoctorMonitorBeep();
    } catch {
      // Audio fallback
    }
    downloadInstantBrochure(prod);
    setSelectedBrochureProduct(prod);
    setIsBrochureModalOpen(true);
  };

  const handleTouchActuation = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    try {
      playSurgicalRatchetClick();
    } catch {
      // Audio fallback
    }
    setActuatedId(productId);
    setTimeout(() => setActuatedId(null), 800);
  };


  const FILTER_TABS = useMemo(() => [
    { id: 'all', label: 'All Products' },
    ...CATEGORIES.map((c) => ({ id: c.id, label: c.name })),
  ], []);

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((item) => {
      let matchesFilter = true;
      if (activeFilter === 'all') {
        matchesFilter = true;
      } else {
        matchesFilter = item.categoryId === activeFilter;
      }

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        item.specifications.material.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, searchQuery]);

  const handleAddWithFeedback = (e: React.MouseEvent, product: Instrument) => {
    e.stopPropagation();
    playDoctorMonitorBeep();
    if (onAddToTray) {
      onAddToTray(product);
      setToastId(product.id);
      setTimeout(() => setToastId(null), 1400);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 animate-fadeIn">

      {/* ══════════════════════════════════════════════════════════════════
          HERO BANNER: ULTRA-PREMIUM CLINICAL TECHNOLOGY PORTAL
          ══════════════════════════════════════════════════════════════════ */}
      <div className="relative pt-28 pb-20 md:pb-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-[#071326] via-[#091b35] to-[#042426] text-white rounded-b-[36px] sm:rounded-b-[52px] shadow-2xl overflow-hidden border-b border-cyan-500/20">

        {/* Ambient Subtle Glows */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-cyan-500/15 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-10 left-1/3 w-[500px] h-[350px] bg-teal-500/10 rounded-full blur-[130px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">

          {/* Breadcrumb Navigation & Back Button */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-mono text-slate-400">
              <button
                type="button"
                onClick={onBackToHome}
                className="hover:text-cyan-400 transition-colors flex items-center gap-1 cursor-pointer font-semibold"
              >
                <span>Home</span>
              </button>
              <span className="text-slate-600">/</span>
              <span className="text-cyan-400 font-bold">Products &amp; Catalog</span>
            </div>

            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur-md transition-all cursor-pointer shadow-sm hover:scale-105"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
          </div>

          {/* Big Bold Headline */}
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-xs font-mono font-bold tracking-widest uppercase text-cyan-300 mb-4 shadow-[0_0_20px_rgba(6,182,212,0.25)]">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>CENTRAL INDIA&apos;S AUTHORIZED HEALTHCARE ARSENAL</span>
            </div>

            <h1 className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight text-white font-display leading-[0.95]">
              OUR PRODUCTS<span className="text-cyan-400">.</span>
            </h1>

            <p className="mt-4 text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Explore authorized ICU mechanical ventilators, patient vital signs monitoring telemetry, high-flow respiratory systems, neonatal life support, LED surgical operating lights, and turnkey biomedical equipment.
            </p>

            {/* Quick Hero Stats Chips */}
            <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-6 sm:gap-10 text-xs font-mono text-slate-300">
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-cyan-400 font-display">25+</span>
                <span>Certified Systems</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-teal-400 font-display">100%</span>
                <span>OEM Genuine Parts</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-amber-400 font-display">ISO 13485</span>
                <span>Quality Standard</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-emerald-400 font-display">24/7</span>
                <span>Clinical Support</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
      {/* ══════════════════════════════════════════════════════════════════
          FILTER TABS & SEARCH BAR (POPULAR PAINTS CAPSULE TAB STYLE)
          ══════════════════════════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-5 border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Horizontal Filter Tabs (Popular Paints Style) */}
          <div className="flex items-center gap-2.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
            {FILTER_TABS.map((tab) => {
              const isChecked = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => changeFilter(tab.id)}
                  className={`px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shadow-xs ${
                    isChecked
                      ? 'bg-[#f05123] text-white shadow-md shadow-[#f05123]/25 scale-[1.02]'
                      : 'bg-[#f0f1f3] hover:bg-[#e4e6ea] text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Quick Search Bar */}
          <div className="w-full md:w-72 shrink-0 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search products & specs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f05123]/30 focus:border-[#f05123] transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          PRODUCTS CATALOG GRID SECTION (POPULAR PAINTS PILL BACKDROP)
          ══════════════════════════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20">

        {/* Results Count & Reset Filter Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f05123] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#f05123]" />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800">
              Showing {filteredProducts.length} Systems &amp; Instruments
            </span>
            {activeFilter !== 'all' && (
              <span className="text-xs font-mono text-[#f05123] bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full font-bold uppercase">
                {activeFilter}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500 hidden sm:inline">
              Instant Modal Specs &amp; PDF Download
            </span>
            {activeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => changeFilter('all')}
                className="text-xs text-[#f05123] hover:text-[#d04218] font-bold cursor-pointer"
              >
                Reset Filters ✕
              </button>
            )}
          </div>
        </div>

        {/* Floating Product Gallery: product sits on a coloured capsule, no boxed card */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 sm:gap-x-8 gap-y-14 sm:gap-y-16">
            {filteredProducts.map((product, idx) => {
              const isInTray = trayProductIds.includes(product.id);
              const pill = POPULAR_PAINTS_PILLS[idx % POPULAR_PAINTS_PILLS.length];
              const hasToast = toastId === product.id;
              const cutout = getCutoutUrl(product.imageUrl);

              return (
                <div
                  key={product.id}
                  onClick={() => handleOpenProductDetails(product)}
                  className="group relative flex flex-col items-center cursor-pointer"
                >
                  {hasToast && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-white text-[11px] font-bold rounded-full shadow-lg animate-bounce pointer-events-none">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>Added to Tray</span>
                    </div>
                  )}

                  {/* Stage */}
                  <div className="relative w-full h-64 sm:h-72">
                    {/* Soft coloured floor glow */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 bottom-1 w-[70%] h-8 rounded-full blur-2xl opacity-40 transition-all duration-500 group-hover:opacity-60 group-hover:w-[80%] pointer-events-none"
                      style={{ backgroundColor: pill.hex }}
                    />

                    {/* Horizontal capsule backdrop */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 bottom-5 w-[92%] h-[44%] rounded-full transition-all duration-500 ease-out group-hover:w-[98%] group-hover:h-[47%] pointer-events-none overflow-hidden"
                      style={{
                        background: `linear-gradient(180deg, ${pill.hex}e6 0%, ${pill.hex} 55%, ${pill.hex} 100%)`,
                        boxShadow: `0 18px 30px -14px ${pill.hex}aa, inset 0 2px 0 rgba(255,255,255,0.18), inset 0 -10px 22px rgba(0,0,0,0.18)`,
                      }}
                    >
                      <div className="absolute inset-x-[12%] top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent rounded-full" />
                    </div>

                    {/* Product */}
                    <div className="absolute inset-x-0 top-0 bottom-3 flex items-end justify-center transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.04]">
                      {cutout ? (
                        <img
                          src={cutout}
                          alt={product.name}
                          loading="lazy"
                          className="max-h-[96%] max-w-[64%] object-contain object-bottom drop-shadow-[0_18px_16px_rgba(15,23,42,0.35)]"
                        />
                      ) : (
                        <div className="mb-4 w-[52%] aspect-[4/5] rounded-2xl overflow-hidden bg-white ring-4 ring-white shadow-[0_20px_30px_-10px_rgba(15,23,42,0.45)]">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Meta */}
                  <div className="mt-4 w-full max-w-[300px] text-center px-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] mb-1.5" style={{ color: pill.hex }}>
                      {product.category}
                    </div>
                    <h3 className="text-[17px] leading-snug font-bold text-slate-900 group-hover:text-[#f05123] transition-colors line-clamp-2 font-display min-h-[2.75rem]">
                      {product.name}
                    </h3>

                    {/* Actions */}
                    <div className="mt-3 flex items-center justify-center gap-2 lg:opacity-70 lg:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenProductDetails(product);
                        }}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap pl-4 pr-3 py-2 rounded-full bg-slate-900 group-hover:bg-[#f05123] text-white text-xs font-semibold transition-colors cursor-pointer"
                        title="View specifications"
                      >
                        View Details
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleOpenPdfBrochure(e, product)}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                        title="Download PDF brochure"
                        aria-label="Download PDF brochure"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      {onAddToTray && (
                        <button
                          type="button"
                          onClick={(e) => handleAddWithFeedback(e, product)}
                          className={`w-9 h-9 inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer ${
                            isInTray
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-600'
                              : 'bg-white border-slate-200 text-slate-600 hover:text-[#f05123] hover:border-orange-200'
                          }`}
                          title={isInTray ? 'Added to quote tray' : 'Add to quote tray'}
                          aria-label={isInTray ? 'Added to quote tray' : 'Add to quote tray'}
                        >
                          {isInTray ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-24 text-center bg-white rounded-3xl border border-slate-200 p-8">
            <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-4">
              <Search className="w-7 h-7" />
            </div>
            <h4 className="text-xl font-bold text-slate-900 font-display">No instruments matched your criteria</h4>
            <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
              We couldn't find anything matching "{searchQuery}". Try searching for scissors, forceps, needle holders, or DIN.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                changeFilter('all');
              }}
              className="mt-5 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              Reset All Filters
            </button>
          </div>
        )}

      </div>

      {/* ══════════════════════════════════════════════════════════════════
          BOTTOM INSTITUTIONAL STRIP
          ══════════════════════════════════════════════════════════════════ */}
      <div className="bg-slate-900 text-white py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-base font-display">Direct Hospital RFQ & Institutional Dispatch</h4>
              <p className="text-xs text-slate-400">All instruments backed by 5-year metallurgy warranty and autoclave passivation certification.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onEnquireNow(PRODUCTS[0])}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all"
            >
              Request Institutional Quotation
            </button>
            <button
              type="button"
              onClick={onBackToHome}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs uppercase tracking-wider transition-all"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>

      {/* Brochure Lead Capture & Download PDF Modal */}
      <BrochureDownloadModal
        product={selectedBrochureProduct}
        isOpen={isBrochureModalOpen}
        onClose={() => setIsBrochureModalOpen(false)}
      />

      {/* Complete Technical Specifications Product Detail Modal */}
      <ProductDetailModal
        product={selectedDetailProduct}
        onClose={() => setSelectedDetailProduct(null)}
        onEnquireNow={(prod) => {
          setSelectedDetailProduct(null);
          onEnquireNow(prod);
        }}
      />
    </div>
  );
};
