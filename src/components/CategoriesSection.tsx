import React, { useState } from 'react';
import { ArrowRight, ChevronRight, ChevronLeft, ShieldCheck, Sparkles, Award } from 'lucide-react';
import { CATEGORIES } from '../data/instrumentsData';

import otSuiteImg from '../assets/products/robotic_integrated_ot_suite.jpg';
import cathLabImg from '../assets/products/hybrid_cath_lab_c_arm_suite.jpg';
import cArmImg from '../assets/products/mobile_c_arm_surgical_suite.jpg';
import endoscopyImg from '../assets/products/video_endoscopy_ultrasound_tower.jpg';
import ultrasoundImg from '../assets/products/acuson_automated_breast_ultrasound.jpg';
import biomedicalImg from '../assets/products/biomedical_calibration_workstation.jpg';

interface CategoriesSectionProps {
  onSelectCategory: (categoryId: string) => void;
}

interface ProductDeckItem {
  id: string;
  categoryId: string;
  number: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  ctaText: string;
  image: string;
  badge: string;
}

const DECK_ITEMS: ProductDeckItem[] = [
  {
    id: 'deck-ot-robotic-suites',
    categoryId: 'ot-surgical-systems',
    number: '01',
    tabLabel: 'Robotic OT Suites',
    title: 'OT & ROBOTIC SURGICAL SUITES',
    subtitle: 'Robotic Integrated Operating Theatre Suite',
    description:
      'Turnkey digital operating suite with robotic surgical arms, ceiling laminar airflow (HEPA H14), modular surgical booms, wall touch consoles, and multi-display real-time PACS/surgical video routing.',
    features: ['Modular Robotic Positioning', 'Ceiling Laminar Airflow (ISO Class 5)', 'Antimicrobial Hermetic Glass Walls'],
    ctaText: 'Explore Robotic OT Suites',
    image: otSuiteImg,
    badge: 'Turnkey OT Suite',
  },
  {
    id: 'deck-interventional-fluoroscopy',
    categoryId: 'ot-surgical-systems',
    number: '02',
    tabLabel: 'C-Arm & Cath Lab',
    title: 'INTERVENTIONAL C-ARM & FLUOROSCOPY',
    subtitle: 'Hybrid Cath Lab Angiography & Mobile Digital C-Arm',
    description:
      'Advanced cardiovascular and trauma imaging solutions including ceiling-suspended robotic C-arms with DSA, floating radiolucent carbon fiber catheterization tables, and mobile high-frequency fluoroscopy workstations.',
    features: ['High-Speed Digital Subtraction Angiography', '130° Orbital Rotation Mobile C-Arm', 'Dual Medical LCD Viewing Cart'],
    ctaText: 'Explore Fluoroscopy Systems',
    image: cathLabImg,
    badge: 'Cath Lab & C-Arm',
  },
  {
    id: 'deck-endoscopy-ultrasound',
    categoryId: 'ot-surgical-systems',
    number: '03',
    tabLabel: 'Endoscopy & Ultrasound',
    title: 'ENDOSCOPY & DIAGNOSTIC ULTRASOUND',
    subtitle: 'Video Endoscopy Tower & Siemens ACUSON S2000 ABVS',
    description:
      'Complete clinical gastrointestinal and endosonography tower systems with 300W Xenon illumination, alongside operator-independent automated 3D volume breast ultrasound imaging systems with multi-planar reconstruction.',
    features: ['Full HD Video Endoscopy & EUS Ultrasound', 'Automated 3D Volume Breast Scanner (ABVS)', '300W Xenon Cold Light & Articulated Arm'],
    ctaText: 'Explore Endoscopy & Ultrasound',
    image: endoscopyImg,
    badge: 'Diagnostic Systems',
  },
  {
    id: 'deck-biomedical-calibration',
    categoryId: 'infusion-biomedical',
    number: '04',
    tabLabel: 'Biomedical Depot',
    title: 'BIOMEDICAL ENGINEERING & CALIBRATION',
    subtitle: 'Precision Biomedical Dynamic Calibration & Preset Workstation',
    description:
      'Sub-micron optical measuring sensors, dynamic balancing spindles, high-contrast touch terminal, integrated thermal report printer, and comprehensive instrument asset database for biomedical engineering departments.',
    features: ['Sub-Micron Optical Vision Inspection', 'Dynamic Balancing Spindle & Laser Pointer', 'Integrated Quality Report Printer'],
    ctaText: 'Explore Biomedical Depot',
    image: biomedicalImg,
    badge: 'Biomedical Engineering',
  },
];

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSelectCategory }) => {
  const [activeMobileIndex, setActiveMobileIndex] = useState(0);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(CATEGORIES[0].id);

  const activeCategory = CATEGORIES.find(c => c.id === activeCategoryId) || CATEGORIES[0];

  const getCategoryMedia = (id: string) => {
    switch (id) {
      case 'ot-robotic-suites': return otSuiteImg;
      case 'interventional-fluoroscopy': return cathLabImg;
      case 'endoscopy-ultrasound': return endoscopyImg;
      case 'biomedical-calibration': return biomedicalImg;
      default: return otSuiteImg;
    }
  };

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

        {/* ── DESKTOP & TABLET: POPULAR PAINTS STACKED CARDS DECK (ONE OVER ANOTHER MOTION) ── */}
        <div className="hidden md:block relative popular-paints-deck-wrap">
          {DECK_ITEMS.map((item, idx) => (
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

              {/* Main Card Container with Popular Paints Notched Polygon Silhouette */}
              <div className="popular-card group">
                {/* Left Column: Visual Showcase Frame with Cutout */}
                <div className="popular-card-img-wrap">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="popular-card-img"
                    loading="lazy"
                  />
                  <div className="popular-card-img-overlay" />
                  
                  {/* Badge */}
                  <div className="popular-card-badge">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>{item.badge}</span>
                  </div>
                </div>

                {/* Right Column: Information & Interactive CTA */}
                <div className="popular-card-content">
                  <h3 className="popular-card-title">
                    <a
                      href="#products"
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectCategory(item.categoryId);
                      }}
                    >
                      {item.title}
                      <span className="popular-card-dot">.</span>
                    </a>
                  </h3>

                  <p className="popular-card-desc">
                    {item.description}
                  </p>

                  {/* Feature Bullets */}
                  <div className="popular-card-features">
                    {item.features.map((feat, fIdx) => (
                      <div key={fIdx} className="popular-card-feat-item">
                        <ShieldCheck className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>

                  {/* Action Button: Popular Paints Signature Amber/Gold CTA */}
                  <div className="popular-card-btn-box">
                    <button
                      type="button"
                      onClick={() => onSelectCategory(item.categoryId)}
                      className="popular-card-btn"
                    >
                      <span className="popular-card-btn-text">{item.ctaText}</span>
                      <ChevronRight className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>

                </div>
              </div>

            </div>
          ))}
        </div>

        {/* ── MOBILE: INTERACTIVE SWIPER CAROUSEL ── */}
        <div className="block md:hidden">
          <div className="relative bg-[#F6F6F6] rounded-2xl border border-slate-200 shadow-md p-5 overflow-hidden">
            {/* Active Mobile Card */}
            {(() => {
              const current = DECK_ITEMS[activeMobileIndex];
              return (
                <div className="space-y-4">
                  {/* Visual Image */}
                  <div className="relative h-60 rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                    <img loading="lazy" decoding="async"
                      src={current.image}
                      alt={current.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 bg-slate-900/90 text-white font-mono text-xs px-2.5 py-1 rounded-md border border-slate-700 font-bold">
                      {current.number} • {current.tabLabel}
                    </div>
                  </div>

                  {/* Content */}
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 uppercase font-display leading-tight">
                      {current.title}
                      <span className="text-amber-500">.</span>
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {current.description}
                    </p>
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
                      onClick={() => onSelectCategory(current.categoryId)}
                      className="w-full py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
                    >
                      <span>{current.ctaText}</span>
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

        {/* ── INTERACTIVE OPERATING THEATER CLASSIFICATIONS SHOWCASE ── */}
        <div className="mt-24 pt-14 border-t border-slate-200">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-mono uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                <span>Complete Hospital Inventory Architecture</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
                All Medical Equipment Classifications ({CATEGORIES.length} Specialized Lines)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Select any medical equipment category below to preview its engineering specs, authorized brand systems, and clinical applications.
              </p>
            </div>

            <a
              href="#products"
              onClick={(e) => {
                e.preventDefault();
                onSelectCategory(activeCategory.id);
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-cyan-700 px-4 py-2.5 rounded-xl shadow-sm transition-all self-start sm:self-auto"
            >
              <span>View Full Equipment Catalog</span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>

          {/* Master Interactive Category Showcase Stage */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden mb-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              
              {/* Left Side: High-Res Category Visual Stage */}
              <div className="lg:col-span-6 bg-slate-100/80 p-6 sm:p-10 flex flex-col items-center justify-center relative border-b lg:border-b-0 lg:border-r border-slate-200 min-h-[320px] sm:min-h-[400px]">
                
                {/* Category Number Watermark */}
                <div className="absolute top-4 left-6 z-10 flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-cyan-800 bg-white/90 border border-slate-200 px-2.5 py-1 rounded-md shadow-2xs">
                    CATEGORY {((CATEGORIES.findIndex(c => c.id === activeCategoryId) + 1)).toString().padStart(2, '0')} / {CATEGORIES.length.toString().padStart(2, '0')}
                  </span>
                  <span className="text-xs font-mono text-slate-600 bg-white/90 border border-slate-200 px-2.5 py-1 rounded-md shadow-2xs">
                    {activeCategory.instrumentCount}+ Verified Models
                  </span>
                </div>

                {/* Main Photo Card */}
                <div className="relative w-full max-w-md aspect-4/3 rounded-2xl overflow-hidden shadow-lg bg-white border border-slate-200 group">
                  <img loading="lazy" decoding="async"
                    src={getCategoryMedia(activeCategory.id)}
                    alt={activeCategory.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                  
                  {/* Floating Overlay Badge on Image */}
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="text-xs font-mono text-cyan-300 font-semibold uppercase tracking-wider">
                      Operating Theater Standard
                    </div>
                    <div className="text-lg font-bold text-white font-display">
                      {activeCategory.name}
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Side: Category Technical Details & Action */}
              <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between bg-white">
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-md border border-cyan-200 mb-3">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Hospital Procurement Grade</span>
                  </div>

                  <h4 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
                    {activeCategory.name}
                  </h4>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {activeCategory.description}
                  </p>

                  {/* Featured Instruments Strip */}
                  <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-mono text-slate-500 uppercase tracking-wider mb-1.5 font-semibold">
                      Featured Instruments Included:
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-800">
                      {activeCategory.featuredInstrument}
                    </div>
                  </div>

                  {/* Quick Metallurgy & QC Specs */}
                  <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
                      <span className="text-[10px] font-mono text-slate-500 block">Sterilization Standard:</span>
                      <span className="font-semibold text-slate-800">500+ Autoclave Cycles</span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
                      <span className="text-[10px] font-mono text-slate-500 block">Machining Tolerance:</span>
                      <span className="font-semibold text-cyan-700">±0.02 mm Sub-Micron</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Direct CTA */}
                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-500">
                    {activeCategory.instrumentCount} Products Available for Dispatch
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(activeCategory.id)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold shadow-md transition-all active:scale-95"
                  >
                    <span>Browse All {activeCategory.name}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>

            </div>
          </div>

          {/* Interactive Category Selector Pills Underneath */}
          <div>
            <div className="text-xs font-mono text-slate-500 uppercase tracking-wider font-semibold mb-3">
              Select Category To Preview:
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {CATEGORIES.map((cat, idx) => {
                const isSelected = activeCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={`p-3 text-left rounded-2xl border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-slate-900 border-slate-900 text-white shadow-lg scale-[1.02] ring-2 ring-cyan-400/40'
                        : 'bg-white border-slate-200/90 text-slate-700 hover:border-cyan-500/60 hover:bg-cyan-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-mono text-[10px] font-bold ${isSelected ? 'text-cyan-300' : 'text-slate-400'}`}>
                        {(idx + 1).toString().padStart(2, '0')}
                      </span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                        isSelected ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {cat.instrumentCount}+
                      </span>
                    </div>

                    <div className={`text-xs font-bold line-clamp-1 ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                      {cat.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
