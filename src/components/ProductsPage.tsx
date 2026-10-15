import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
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
  ChevronRight,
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


// Background-removed product renders in public/products/cutouts. Products without
// a clean cutout fall back to a framed photo standing on the capsule.
const CUTOUTS = new Set([
  'acuson_automated_breast_ultrasound', 'airvo2_hfnc_device_real', 'airvo3_device_real',
  'biomedical_calibration_workstation', 'bistos_bt350_fetal_monitor', 'briovent_r2_icu_ventilator_real',
  'cardiolabs_cvent1200t_ventilator_real', 'contec_cms5100_patient_monitor', 'contec_cms8000_patient_monitor',
  'contec_ecg300g_machine', 'crest_syringe_infusion_pump', 'fp_850_bubble_cpap_system', 'fp_950_bubble_cpap_system', 'l108_turbine_icu_ventilator_real',
  'mobile_c_arm_surgical_suite', 'mr850_heated_humidifier', 'neopuff_infant_resuscitator',
  'neuflow_85_neonatal_ventilator', 'pt_volux_infusion_pump', 'video_endoscopy_ultrasound_tower',
  'yonker_yk8000c_monitor', 'yonker_modular_monitor',
]);
const getCutoutUrl = (imageUrl?: string): string | null => {
  if (!imageUrl) return null;
  const base = (imageUrl.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
  return CUTOUTS.has(base) ? `/products/cutouts/${base}.webp` : null;
};


// Display order for specific category tabs
const CATEGORY_DISPLAY_ORDER: Record<string, string[]> = {
  'neonatal-nicu': [
    'fp-950-bubble-cpap-system', // 1. Bubble CPAP
    'fp-airvo2-system', // 2. AIRVO 2 (also listed under High-Flow)
    'fp-airvo3-highflow-system', // 3. Airvo 3 (also listed under High-Flow)
    'fp-850-bubble-cpap-system', // 4. F&P 850 Bubble CPAP System
    'zeal-series-4000-infant-warmer', // 3. Infant Radiant Warmer
    'fp-neopuff-infant-resuscitator', // 4. T-Piece Resuscitator
  ],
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

  // ── Category tab strip: left/right scroll buttons ──
  const tabsRef = useRef<HTMLDivElement>(null);
  const [tabScroll, setTabScroll] = useState({ left: false, right: false });

  const updateTabScroll = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setTabScroll((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  const scrollTabs = (dir: 1 | -1) => {
    const el = tabsRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(200, el.clientWidth * 0.7), behavior: 'smooth' });
  };

  useEffect(() => {
    updateTabScroll();
    window.addEventListener('resize', updateTabScroll);
    return () => window.removeEventListener('resize', updateTabScroll);
  }, [updateTabScroll]);

  // Keep the selected tab in view (horizontal scroll only, the page itself doesn't move)
  useEffect(() => {
    const el = tabsRef.current;
    const btn = el?.querySelector<HTMLElement>(`[data-tab-id="${activeFilter}"]`);
    if (!el || !btn) return;
    const target = btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [activeFilter]);

  const handleOpenProductDetails = (prod: Instrument) => {
    try {
      playDoctorMonitorBeep();
    } catch {
      // Audio fallback
    }
    // The app-level modal owns the scroll lock, so use it when available.
    // Opening a second local modal as well left the page frozen after closing it.
    if (onViewDetails) {
      onViewDetails(prod);
    } else {
      setSelectedDetailProduct(prod);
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
    const list = PRODUCTS.filter((item) => {
      let matchesFilter = true;
      if (activeFilter === 'all') {
        matchesFilter = true;
      } else {
        matchesFilter = item.categoryId === activeFilter || !!item.alsoInCategoryIds?.includes(activeFilter);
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
    // Curated order inside a category tab (listed products first, the rest keep catalogue order)
    const order = CATEGORY_DISPLAY_ORDER[activeFilter];
    if (!order) return list;
    const rank = (id: string) => {
      const i = order.indexOf(id);
      return i === -1 ? order.length : i;
    };
    return [...list].sort((a, b) => rank(a.id) - rank(b.id));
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
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-5 border border-slate-100 space-y-4">

          {/* Search (top row) */}
          <div className="relative">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search products, brands & specs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-10 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f05123]/30 focus:border-[#f05123] focus:bg-white transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category tabs with left / right scroll buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollTabs(-1)}
              disabled={!tabScroll.left}
              aria-label="Scroll categories left"
              className="shrink-0 w-10 h-10 rounded-full border border-slate-200 bg-white shadow-sm flex items-center justify-center text-slate-700 hover:bg-[#f05123] hover:text-white hover:border-[#f05123] disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-slate-700 disabled:hover:border-slate-200 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="relative flex-1 min-w-0">
              {/* Edge fades show there is more to scroll */}
              <div className={`pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent z-10 transition-opacity ${tabScroll.left ? 'opacity-100' : 'opacity-0'}`} />
              <div className={`pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent z-10 transition-opacity ${tabScroll.right ? 'opacity-100' : 'opacity-0'}`} />

              <div
                ref={tabsRef}
                onScroll={updateTabScroll}
                className="relative flex items-center gap-2.5 overflow-x-auto scrollbar-none scroll-smooth py-1"
              >
                {FILTER_TABS.map((tab) => {
                  const isChecked = activeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-tab-id={tab.id}
                      onClick={() => changeFilter(tab.id)}
                      className={`px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                        isChecked
                          ? 'bg-[#f05123] text-white shadow-md shadow-[#f05123]/25'
                          : 'bg-[#f0f1f3] hover:bg-[#e4e6ea] text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollTabs(1)}
              disabled={!tabScroll.right}
              aria-label="Scroll categories right"
              className="shrink-0 w-10 h-10 rounded-full border border-slate-200 bg-white shadow-sm flex items-center justify-center text-slate-700 hover:bg-[#f05123] hover:text-white hover:border-[#f05123] disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-slate-700 disabled:hover:border-slate-200 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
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
                    {/* Soft white spotlight behind the product (appears on hover) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-[8%] top-[6%] bottom-[10%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,1),rgba(241,245,249,0.6)_55%,transparent_80%)] opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-500 pointer-events-none"
                    />

                    {/* Contact shadow so the product stands on the floor */}
                    <div
                      aria-hidden="true"
                      className="absolute left-1/2 -translate-x-1/2 bottom-2 w-[46%] h-4 rounded-[100%] bg-slate-900/25 blur-md transition-all duration-500 group-hover:w-[40%] group-hover:bg-slate-900/15 pointer-events-none"
                    />

                    {/* Product */}
                    <div className="absolute inset-x-0 top-0 bottom-3 flex items-end justify-center transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.04]">
                      {cutout ? (
                        <img
                          src={cutout}
                          alt={product.name}
                          loading="lazy"
                          className="max-h-[96%] max-w-[80%] object-contain object-bottom drop-shadow-[0_14px_14px_rgba(15,23,42,0.22)] group-hover:drop-shadow-[0_24px_22px_rgba(15,23,42,0.28)] transition-[filter] duration-500"
                        />
                      ) : (
                        <div className="mb-4 w-[62%] aspect-[4/5] rounded-2xl overflow-hidden bg-white ring-1 ring-slate-200 shadow-[0_20px_30px_-14px_rgba(15,23,42,0.35)]">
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
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] mb-1.5 text-sky-700">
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
