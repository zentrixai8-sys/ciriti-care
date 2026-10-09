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
import { ProductServiceCarousel3D } from './ProductServiceCarousel3D';
import { downloadInstantBrochure } from '../utils/brochurePdfGenerator';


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

// Capsule pill background colors matching Popular Paints visual style
const PILL_COLORS = [
  'bg-amber-500/20 border-amber-400/40 text-amber-500',
  'bg-blue-600/20 border-blue-500/40 text-blue-500',
  'bg-emerald-600/20 border-emerald-500/40 text-emerald-500',
  'bg-cyan-600/20 border-cyan-500/40 text-cyan-500',
  'bg-purple-600/20 border-purple-500/40 text-purple-500',
  'bg-rose-600/20 border-rose-500/40 text-rose-500',
  'bg-teal-600/20 border-teal-500/40 text-teal-500',
  'bg-indigo-600/20 border-indigo-500/40 text-indigo-500',
];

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
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');
  const [actuatedId, setActuatedId] = useState<string | null>(null);
  const [toastId, setToastId] = useState<string | null>(null);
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

  const handleTouchActuation = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    playSurgicalRatchetClick();
    setActuatedId(id);
    setTimeout(() => setActuatedId(null), 600);
  };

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
          HERO BANNER WITH CURVED BOTTOM CORNERS (POPULAR PAINTS STYLE)
          ══════════════════════════════════════════════════════════════════ */}
      <div className="relative pt-28 pb-20 md:pb-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-[#071326] via-[#0d223f] to-[#043330] text-white rounded-b-[36px] sm:rounded-b-[52px] shadow-2xl overflow-hidden border-b border-cyan-500/20">
        
        {/* Subtle Ambient Glow Blobs */}
        <div className="absolute top-0 right-1/4 w-[450px] h-[450px] bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-1/3 w-[500px] h-[350px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          
          {/* Breadcrumb Navigation & Back Button */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-mono text-slate-400">
              <button
                type="button"
                onClick={onBackToHome}
                className="hover:text-amber-400 transition-colors flex items-center gap-1 cursor-pointer font-semibold"
              >
                <span>Home</span>
              </button>
              <span className="text-slate-600">/</span>
              <span className="text-amber-400 font-bold">Products</span>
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

          {/* Big Bold Headline (Matching popularpaints.com/products) */}
          <div className="max-w-4xl">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight text-white font-display leading-[0.95]">
              OUR PRODUCTS<span className="text-amber-400">.</span>
            </h1>
            <p className="mt-4 text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Explore authorized ICU mechanical ventilators, patient vital signs monitoring telemetry, high-flow respiratory systems, neonatal life support, LED surgical operating lights, and turnkey biomedical equipment.
            </p>
          </div>

        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          FILTER TABS & SEARCH BAR (POPULAR PAINTS /PRODUCTS BAR)
          ══════════════════════════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20">
        
        {/* Floating Filter Panel */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xl p-4 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5">
          
          {/* Filter Buttons Group */}
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
            {FILTER_TABS.map((tab) => {
              const isChecked = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => changeFilter(tab.id)}
                  className={`px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap border ${
                    isChecked
                      ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md shadow-amber-500/30'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Quick Search Input */}
          <div className="w-full md:w-72 shrink-0 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search 400+ instruments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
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
          PRODUCTS 3D OCTAGONAL ROTATING CYLINDER (FRAMER SERVICE_SECTION REPLICA)
          ══════════════════════════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
        
        {/* Top Control Bar with Results Count & View Mode Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500" />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800">
              Showing {filteredProducts.length} Systems
            </span>
            {activeFilter !== 'all' && (
              <span className="text-xs font-mono text-cyan-800 bg-cyan-100 px-2.5 py-0.5 rounded-full font-semibold uppercase">
                {activeFilter}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => changeFilter('all')}
                className="text-xs text-amber-600 hover:text-amber-700 font-bold cursor-pointer mr-2"
              >
                Reset Filters ✕
              </button>
            )}

            {/* View Mode Toggle: 3D Cylinder Carousel vs Full Grid */}
            <div className="inline-flex items-center p-1 bg-slate-200/90 rounded-xl border border-slate-300/80 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === '3d'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>3D Cylinder Carousel</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-slate-950 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                <span>Grid Catalog</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3D Rotating Carousel Frame */}
        {viewMode === '3d' && (
          <div className="relative rounded-3xl bg-[#06060f] border border-slate-800/90 shadow-2xl overflow-hidden p-4 sm:p-8 mb-12">
            {/* Ambient Lighting */}
            <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

            <div className="text-center mb-4">
              <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-widest font-bold">
                ✦ 3D ROTATING OCTAGONAL CAROUSEL ✦
              </span>
              <p className="text-xs text-slate-400 mt-1">
                Auto-rotates every 4s · Hover to pause · Click cards to open instant details
              </p>
            </div>

            <ProductServiceCarousel3D
              products={filteredProducts}
              onViewDetails={handleOpenProductDetails}
              onEnquireNow={onEnquireNow}
              onAddToTray={(prod) => {
                if (onAddToTray) {
                  onAddToTray(prod);
                  setToastId(prod.id);
                  setTimeout(() => setToastId(null), 1400);
                }
              }}
              onOpenBrochure={(prod) => {
                downloadInstantBrochure(prod);
                setSelectedBrochureProduct(prod);
                setIsBrochureModalOpen(true);
              }}
              trayProductIds={trayProductIds}
              cardDepth={410}
              autoPlaySpeed={4000}
            />

            <div className="text-center mt-6 pt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
              >
                <span>Or view all {filteredProducts.length} items in Full Grid layout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          PRODUCTS GRID (POPULAR PAINTS COLORED CAPSULE BACKDROP STYLE)
          ══════════════════════════════════════════════════════════════════ */}
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${viewMode === '3d' ? 'pt-4 pb-16' : 'py-12'}`}>
        
        {viewMode === '3d' && (
          <div className="mb-8 flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-800">
              Complete Hospital Catalog ({filteredProducts.length} Systems)
            </h3>
            <span className="text-xs font-mono text-slate-500">Instant One-Click Modal &amp; PDF Download</span>
          </div>
        )}

        {/* 4-Column Responsive Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-7">
            {filteredProducts.map((product, idx) => {
              const isInTray = trayProductIds.includes(product.id);
              const isTC =
                product.name.includes('(TC)') ||
                product.specifications.material.toLowerCase().includes('carbide');
              const pillColor = PILL_COLORS[idx % PILL_COLORS.length];
              const isActuated = actuatedId === product.id;
              const hasToast = toastId === product.id;

              return (
                <div
                  key={product.id}
                  className="card-3d-wrapper"
                >
                  <div
                    onClick={() => {
                      handleOpenProductDetails(product);
                    }}
                    className="card-3d-box relative flex flex-col justify-between bg-white rounded-2xl border border-slate-200/90 hover:border-amber-400 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden h-full group cursor-pointer"
                  >
                    {/* 3D Dynamic Specular Glare */}
                    <div className="glare-3d" />

                    {/* Toast on Add to Tray */}
                    {hasToast && (
                      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-white text-[11px] font-bold rounded-full shadow-lg animate-bounce pointer-events-none">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>Added to Tray</span>
                      </div>
                    )}

                    <div>
                      {/* Visual Stage with 3D Depth & Popular Paints Colored Pill Backdrop */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenProductDetails(product);
                        }}
                        className="relative h-60 bg-slate-950 flex items-center justify-center overflow-hidden cursor-pointer p-4 preserve-3d"
                      >
                        {/* Popular Paints Signature Horizontal Pill Backdrop */}
                        <div
                          className={`absolute w-44 h-24 rounded-full blur-[2px] transition-all duration-500 group-hover:scale-125 opacity-70 ${pillColor.split(' ')[0]} ${pillColor.split(' ')[1]}`}
                        />

                        {/* 3D Floating Instrument Studio Artwork */}
                        <div className="layer-3d-floating relative z-10 w-full h-full flex items-center justify-center">
                          <InstrumentArtwork
                            id={product.id}
                            category={product.category}
                            imageUrl={product.imageUrl}
                            finish={isTC ? 'tc-gold' : 'satin'}
                            forceActuate={isActuated}
                            className="w-full h-full object-contain drop-shadow-[0_18px_20px_rgba(0,0,0,0.65)]"
                          />
                        </div>

                        {/* 3D Elevated Top Badges */}
                        <div className="layer-3d-badge absolute top-3 right-3 flex items-center gap-1.5 z-20">
                          <span className="text-[9.5px] font-mono font-bold uppercase bg-slate-900/90 text-slate-200 px-2 py-0.5 rounded border border-slate-700/80 shadow-xs">
                            DIN
                          </span>
                          {isTC && (
                            <span className="text-[9.5px] font-mono bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded shadow-xs">
                              TC GOLD
                            </span>
                          )}
                        </div>

                        {/* Tactile Test Grip Button */}
                        <button
                          type="button"
                          onClick={(e) => handleTouchActuation(e, product.id)}
                          className="layer-3d-badge absolute top-3 left-3 z-20 flex items-center gap-1 px-2 py-0.5 bg-slate-900/80 hover:bg-amber-500 hover:text-slate-950 text-slate-300 text-[10px] font-mono font-semibold rounded border border-slate-700 transition-all cursor-pointer backdrop-blur-sm"
                          title="Click to test surgical grip"
                        >
                          <Hand className="w-2.5 h-2.5" />
                          <span>Test Grip</span>
                        </button>

                        {/* Hover Inspect Specimen Overlay */}
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none z-20">
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-slate-900 text-xs font-bold rounded-xl shadow-xl">
                            <Eye className="w-3.5 h-3.5 text-cyan-700" />
                            <span>Inspect Specs</span>
                          </span>
                        </div>
                      </div>

                      {/* Content Details */}
                      <div className="p-5">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-700 font-bold mb-1">
                          {product.category}
                        </div>

                        <h3
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenProductDetails(product);
                          }}
                          className="text-base font-bold text-slate-900 group-hover:text-amber-600 transition-colors line-clamp-1 cursor-pointer font-display"
                        >
                          {product.name}
                        </h3>

                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {product.shortDescription}
                        </p>

                        {/* Specifications Summary */}
                        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] font-mono">
                          <div>
                            <span className="text-slate-400 text-[9px] uppercase tracking-wider block">Material:</span>
                            <span className="font-semibold text-slate-800 truncate block">
                              {product.specifications.material.split(',')[0]}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[9px] uppercase tracking-wider block">Standard:</span>
                            <span className="font-semibold text-slate-800 truncate block">
                              {product.specifications.grade}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Bottom Actions with 3D Depth */}
                    <div className="layer-3d-actions p-5 pt-0">
                      <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                        {onAddToTray && (
                          <button
                            type="button"
                            onClick={(e) => handleAddWithFeedback(e, product)}
                            className={`py-2 px-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer ${
                              isInTray
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                            title="Add to Hospital Quote Tray"
                          >
                            {isInTray ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="hidden sm:inline">Added</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Tray</span>
                              </>
                            )}
                          </button>
                        )}

                        {/* PDF Brochure Download */}
                        <button
                          type="button"
                          onClick={(e) => handleOpenPdfBrochure(e, product)}
                          className="py-2 px-2.5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-500 border border-rose-600 text-white transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs hover:scale-105 active:scale-95"
                          title="Download Official PDF Brochure"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>PDF</span>
                          <Download className="w-3 h-3" />
                        </button>

                        {/* View Details Primary Action Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenProductDetails(product);
                          }}
                          className="flex-1 py-2 px-3 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl shadow-xs cursor-pointer text-center flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02] active:scale-[0.98]"
                          title="Open Verified Product Technical Specifications"
                        >
                          <Eye className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>View Details</span>
                        </button>

                        {/* Direct Quick Quote Enquiry */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEnquireNow(product);
                          }}
                          className="py-2 px-2 text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                          title="Quick Price Enquiry"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
