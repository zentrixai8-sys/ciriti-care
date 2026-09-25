import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  ArrowRight,
  Eye,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Hand,
  ShieldCheck,
  Award,
  Layers,
  Filter,
} from 'lucide-react';
import { Instrument, PRODUCTS, CATEGORIES } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';
import { playSurgicalRatchetClick, playDoctorMonitorBeep } from '../utils/surgicalAudio';

import scissorsImg from '../assets/images/surgical_scissors_tc_1790249619939.jpg';
import needleHolderImg from '../assets/images/needle_holder_tc_1790249639288.jpg';
import forcepsImg from '../assets/images/tissue_forceps_adson_1790249663906.jpg';
import clampsImg from '../assets/images/hemostatic_kelly_forceps_1790249694238.jpg';
import retractorImg from '../assets/images/surgical_retractor_weitlaner_1790249714534.jpg';
import trayImg from '../assets/images/surgical_or_tray_stage_1790249738670.jpg';
import scalpelImg from '../assets/images/surgical_scalpel_handles_1790249797766.jpg';

// ── Flagship Medical Systems & OT Equipment Images (from Product folder) ──
import otSuiteImg from '../assets/products/robotic_integrated_ot_suite.jpg';
import endoscopyImg from '../assets/products/video_endoscopy_ultrasound_tower.jpg';
import ultrasoundImg from '../assets/products/acuson_automated_breast_ultrasound.jpg';
import cathLabImg from '../assets/products/hybrid_cath_lab_c_arm_suite.jpg';
import cArmImg from '../assets/products/mobile_c_arm_surgical_suite.jpg';
import biomedicalImg from '../assets/products/biomedical_calibration_workstation.jpg';

interface ProductShowcaseProps {
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
  trayProductIds?: string[];
  onNavigateToProducts?: () => void;
}

// ── DISCOVER ALL PRODUCTS SHOWCASE ITEMS (POPULAR PAINTS HOME SECTION STYLE) ──
interface DiscoverItem {
  id: string;
  categoryId: string;
  name: string;
  subtitle: string;
  image: string;
  tag: string;
}

const DISCOVER_ITEMS: DiscoverItem[] = [
  {
    id: 'disc-ot-suite',
    categoryId: 'medical-systems',
    name: 'Smart Robotic OT Suite',
    subtitle: 'Integrated Modular Operating Room & Robotic Arms',
    image: otSuiteImg,
    tag: 'Flagship OT',
  },
  {
    id: 'disc-endoscopy',
    categoryId: 'medical-systems',
    name: 'Endoscopy & Ultrasound Tower',
    subtitle: '4K Ultra-HD Video Endoscopy System',
    image: endoscopyImg,
    tag: 'Medical Imaging',
  },
  {
    id: 'disc-ultrasound',
    categoryId: 'medical-systems',
    name: '3D Automated Breast Ultrasound',
    subtitle: 'ABVS Volumetric Scanner with Articulated Arm',
    image: ultrasoundImg,
    tag: 'Diagnostic 3D',
  },
  {
    id: 'disc-cath-lab',
    categoryId: 'medical-systems',
    name: 'Hybrid Cath Lab Suite',
    subtitle: 'Robotic C-Arm Interventional Fluoroscopy',
    image: cathLabImg,
    tag: 'Cardiac Interventions',
  },
  {
    id: 'disc-c-arm',
    categoryId: 'medical-systems',
    name: 'Mobile Surgical C-Arm System',
    subtitle: 'High-Frequency Fluoroscopy & OT Workstation',
    image: cArmImg,
    tag: 'OR Fluoroscopy',
  },
  {
    id: 'disc-biomedical',
    categoryId: 'medical-systems',
    name: 'Biomedical Dynamic Workstation',
    subtitle: 'Precision Calibration & Dynamic Balancing Console',
    image: biomedicalImg,
    tag: 'Biomedical Depot',
  },
  {
    id: 'disc-scissors',
    categoryId: 'scissors',
    name: 'Surgical Scissors',
    subtitle: 'Metzenbaum, Mayo & Iris Micro Cutters',
    image: scissorsImg,
    tag: 'TC Gold Line',
  },
  {
    id: 'disc-holders',
    categoryId: 'needle-holders',
    name: 'Needle Holders',
    subtitle: 'Castroviejo & Mayo-Hegar Drivers',
    image: needleHolderImg,
    tag: 'Diamond TC Jaw',
  },
  {
    id: 'disc-forceps',
    categoryId: 'forceps',
    name: 'Tissue Forceps',
    subtitle: 'Adson Micro & DeBakey Atraumatic',
    image: forcepsImg,
    tag: 'Atraumatic Grip',
  },
  {
    id: 'disc-clamps',
    categoryId: 'surgical-clamps',
    name: 'Hemostatic Clamps',
    subtitle: 'Kelly, Mosquito & Crile Occlusion',
    image: clampsImg,
    tag: 'Instant Hemostasis',
  },
  {
    id: 'disc-retractors',
    categoryId: 'retractors',
    name: 'Surgical Retractors',
    subtitle: 'Weitlaner & Langenbeck Spreaders',
    image: retractorImg,
    tag: 'Field Exposure',
  },
  {
    id: 'disc-scalpels',
    categoryId: 'surgical-instruments',
    name: 'Scalpel Handles & Knives',
    subtitle: 'Bard-Parker Ergonomic Fitment',
    image: scalpelImg,
    tag: 'Precision Fit',
  },
  {
    id: 'disc-trays',
    categoryId: 'instrument-sets',
    name: 'Sterile OR Trays & Kits',
    subtitle: 'Modular DIN Trays & Perforated Boxes',
    image: trayImg,
    tag: 'Turnkey Sets',
  },
];

// ── PRODUCT CARD (POPULAR PAINTS /PRODUCTS GRID STYLE) ──
interface ProductCardProps {
  product: Instrument;
  isInTray: boolean;
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isInTray,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
}) => {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isActuated, setIsActuated] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<boolean>(false);

  const isTC =
    product.name.includes('(TC)') ||
    product.specifications.material.toLowerCase().includes('carbide');

  const handleTouchActuation = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSurgicalRatchetClick();
    setIsActuated(true);
    setTimeout(() => setIsActuated(false), 600);
  };

  const handleAddWithFeedback = (e: React.MouseEvent) => {
    e.stopPropagation();
    playDoctorMonitorBeep();
    if (onAddToTray) {
      onAddToTray(product);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 1400);
    }
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col justify-between bg-white rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden"
    >
      {/* Micro Toast on Add to Tray */}
      {showToast && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-white text-[11px] font-bold rounded-full shadow-lg animate-bounce pointer-events-none">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>Added to Tray</span>
        </div>
      )}

      <div>
        {/* Studio Image Area */}
        <div
          onClick={() => onViewDetails(product)}
          className="relative cursor-pointer overflow-hidden bg-slate-950 aspect-[4/3] flex items-center justify-center"
        >
          <InstrumentArtwork
            id={product.id}
            category={product.category}
            imageUrl={product.imageUrl}
            finish={isTC ? 'tc-gold' : 'satin'}
            forceActuate={isActuated}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
          />

          {/* Badges on Top */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
            <span className="text-[10px] font-mono font-bold uppercase bg-slate-900/90 text-slate-200 px-2 py-0.5 rounded border border-slate-700/80 shadow-xs">
              DIN SPEC
            </span>
            {isTC && (
              <span className="text-[10px] font-mono bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded shadow-xs">
                TC GOLD
              </span>
            )}
          </div>

          {/* Test Grip Button */}
          <button
            type="button"
            onClick={handleTouchActuation}
            className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1 px-2 py-0.5 bg-slate-900/80 hover:bg-amber-500 hover:text-slate-950 text-slate-300 text-[10px] font-mono font-semibold rounded border border-slate-700 transition-all cursor-pointer backdrop-blur-sm"
            title="Click to test surgical grip"
          >
            <Hand className="w-2.5 h-2.5" />
            <span>Test Grip</span>
          </button>

          {/* Category Chip */}
          <div className="absolute bottom-2.5 left-2.5 z-10">
            <span className="text-[9.5px] font-mono tracking-wider uppercase bg-slate-950/80 backdrop-blur-sm text-slate-300 px-2 py-0.5 rounded border border-slate-700/60">
              {product.category}
            </span>
          </div>

          {/* Hover Inspect Icon */}
          <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-900 text-xs font-bold rounded-lg shadow-lg">
              <Eye className="w-3.5 h-3.5 text-cyan-700" />
              <span>Inspect</span>
            </span>
          </div>
        </div>

        {/* Content Details */}
        <div className="p-4 sm:p-5">
          <h4
            onClick={() => onViewDetails(product)}
            className="text-base font-bold text-slate-900 group-hover:text-cyan-700 transition-colors line-clamp-1 cursor-pointer font-display"
          >
            {product.name}
          </h4>

          <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Specifications Pills */}
          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] font-mono">
            <div className="flex flex-col">
              <span className="text-slate-400 text-[9px] uppercase tracking-wider">Material:</span>
              <span className="font-semibold text-slate-700 truncate">{product.specifications.material.split(',')[0]}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-slate-400 text-[9px] uppercase tracking-wider">Finish:</span>
              <span className="font-semibold text-slate-700 truncate">{product.specifications.finish}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 pt-0 sm:p-5 sm:pt-0">
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {onAddToTray && (
            <button
              type="button"
              onClick={handleAddWithFeedback}
              className={`py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
                isInTray
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
              title="Add to Hospital Quote Tray"
            >
              {isInTray ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>In Tray</span>
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3" />
                  <span>Tray</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onEnquireNow(product)}
            className="flex-1 py-2 px-3 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-600 rounded-lg shadow-xs cursor-pointer text-center flex items-center justify-center gap-1.5 transition-all"
          >
            <span>Get Quote</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const ProductShowcase: React.FC<ProductShowcaseProps> = ({
  selectedCategoryId,
  onSelectCategory,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
  trayProductIds = [],
  onNavigateToProducts,
}) => {
  const discoverScrollRef = useRef<HTMLDivElement>(null);

  // 3D Interactive Tilt on Cursor Movement for Showcase Cards
  const handleCardTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -12;
    const rotateY = ((x - centerX) / centerX) * 12;
    card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-10px) scale(1.025)`;
  };

  const handleCardReset = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)';
  };

  // Scroll handler for discover carousel
  const scrollDiscover = (direction: 'left' | 'right') => {
    if (discoverScrollRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      discoverScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handleDiscoverClick = (catId: string) => {
    onSelectCategory(catId === 'all' ? null : catId);
    if (onNavigateToProducts) {
      onNavigateToProducts();
    }
  };

  return (
    <div id="products">
      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1: "DISCOVER PRODUCTS" 3D PERSPECTIVE CAROUSEL
          ══════════════════════════════════════════════════════════════════ */}
      <section className="py-20 sm:py-24 bg-[#071326] text-white relative overflow-hidden">
        {/* Spatial 3D Ambient Lighting */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-mono tracking-widest text-amber-400 font-bold uppercase mb-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span>CORE SURGICAL ARSENAL &amp; 3D SYSTEMS</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white font-display">
                DISCOVER OUR SURGICAL INSTRUMENTS<span className="text-amber-400">.</span>
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                From micro-vascular scissors to robotic OT suites, 4K endoscopy towers, and DIN sterilization containers — hover to inspect each product in interactive 3D.
              </p>
            </div>

            {/* Carousel Navigation Arrows */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollDiscover('left')}
                className="w-11 h-11 rounded-full border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-md"
                aria-label="Previous items"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollDiscover('right')}
                className="w-11 h-11 rounded-full border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-md"
                aria-label="Next items"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Horizontal Discover Carousel in 3D (Popular Paints style with Spatial 3D Depth) */}
          <div
            ref={discoverScrollRef}
            className="flex gap-6 overflow-x-auto py-8 px-2 scrollbar-none snap-x snap-mandatory perspective-1200 -my-4"
          >
            {DISCOVER_ITEMS.map((item) => (
              <div
                key={item.id}
                onMouseMove={handleCardTilt}
                onMouseLeave={handleCardReset}
                onClick={() => handleDiscoverClick(item.categoryId)}
                className="card-3d-wrapper group relative flex-shrink-0 w-72 sm:w-84 h-[430px] cursor-pointer snap-start"
              >
                <div className="card-3d-box relative w-full h-full rounded-2xl overflow-hidden border border-slate-700/80 hover:border-amber-400 bg-slate-950 shadow-2xl flex flex-col justify-between">
                  {/* Specular 3D Glare */}
                  <div className="glare-3d" />

                  {/* 3D Floating Background Image */}
                  <div className="layer-3d-floating absolute inset-0 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 brightness-95 group-hover:brightness-105"
                    />
                    {/* Dark Depth Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent pointer-events-none" />
                  </div>

                  {/* 3D Floating Top Badge */}
                  <div className="layer-3d-badge relative z-20 p-4 flex justify-between items-start pointer-events-none">
                    <span className="px-3 py-1 rounded-full bg-slate-900/90 text-amber-400 font-mono text-[10px] font-bold border border-amber-400/40 uppercase tracking-wider backdrop-blur-md shadow-lg">
                      {item.tag}
                    </span>
                    <span className="text-[10px] font-mono text-slate-300 bg-black/60 px-2 py-0.5 rounded border border-white/10 backdrop-blur-sm">
                      3D PREVIEW
                    </span>
                  </div>

                  {/* 3D Floating Bottom Content */}
                  <div className="layer-3d-actions relative z-20 p-5 pt-0 pointer-events-none">
                    <h4 className="text-xl font-bold uppercase tracking-tight text-white group-hover:text-amber-400 transition-colors font-display">
                      {item.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-300 line-clamp-1">
                      {item.subtitle}
                    </p>
                    <div className="mt-3.5 inline-flex items-center gap-2 text-xs font-bold text-amber-400 group-hover:text-amber-300 group-hover:translate-x-1.5 transition-all">
                      <span>Open in 3D Catalog</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Signature 3D Primary Action Button */}
          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={() => {
                if (onNavigateToProducts) onNavigateToProducts();
              }}
              className="inline-flex items-center gap-3 px-10 py-4.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm tracking-wider uppercase shadow-xl shadow-amber-500/25 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
            >
              <span>Explore All Products in 3D Catalog</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 2: 3D DEDICATED CATALOG GATEWAY (SEPARATE PAGE ARCHITECTURE)
          ══════════════════════════════════════════════════════════════════ */}
      <section className="py-20 sm:py-28 bg-gradient-to-b from-[#071326] via-[#050D1A] to-[#040A14] text-white border-t border-slate-800 relative overflow-hidden">
        {/* Spatial 3D Ambient Tech Grid */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          {/* 3D Gateway Container */}
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-widest uppercase text-amber-400 bg-amber-500/15 border border-amber-400/40 px-4 py-1.5 rounded-full mb-6 shadow-[0_0_24px_rgba(245,158,11,0.25)]">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>DEDICATED 3D SURGICAL &amp; MEDICAL CATALOG</span>
            </div>

            <h3 className="text-3xl sm:text-5xl font-black uppercase text-white font-display tracking-tight leading-tight">
              EXPLORE OUR COMPLETE 400+ PRODUCT LINE<span className="text-amber-400">.</span>
            </h3>

            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Explore our full inventory on our dedicated 3D interactive catalog page with real-time specs, category filtering, and instant quotation trays.
            </p>

            {/* Direct Big 3D CTA Button */}
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  if (onNavigateToProducts) onNavigateToProducts();
                }}
                className="group relative inline-flex items-center gap-3.5 px-10 py-5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm sm:text-base tracking-wider uppercase shadow-[0_20px_45px_-10px_rgba(245,158,11,0.45)] hover:shadow-[0_25px_55px_-10px_rgba(245,158,11,0.65)] hover:-translate-y-1 active:translate-y-0 transition-all duration-300 cursor-pointer"
              >
                <span>Open Full 3D Products Catalog</span>
                <ArrowRight className="w-5 h-5 stroke-[2.5] group-hover:translate-x-1.5 transition-transform" />
              </button>
            </div>

            {/* Quick Category Direct Portals */}
            <div className="mt-12 pt-10 border-t border-slate-800/80">
              <div className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-4">
                Or jump directly to a category in 3D view:
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {[
                  { id: 'medical-systems', label: 'OT & Medical Systems', count: 6 },
                  { id: 'scissors', label: 'Surgical Scissors', count: 35 },
                  { id: 'forceps', label: 'Tissue Forceps', count: 48 },
                  { id: 'needle-holders', label: 'Needle Holders', count: 26 },
                  { id: 'surgical-clamps', label: 'Hemostatic Clamps', count: 31 },
                  { id: 'retractors', label: 'Retractors', count: 29 },
                  { id: 'tc-gold', label: 'TC Gold Series', count: 24 },
                  { id: 'instrument-sets', label: 'OR Trays & Sets', count: 18 },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleDiscoverClick(cat.id)}
                    className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400 text-xs font-bold text-slate-200 hover:text-white transition-all hover:scale-105 flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <span>{cat.label}</span>
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded border border-amber-400/20">
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

          </div>

        </div>
      </section>
    </div>
  );
};
