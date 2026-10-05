import React, { useState } from 'react';
import { ArrowRight, ChevronRight, ChevronLeft, ShieldCheck, Sparkles, Award } from 'lucide-react';
import { CATEGORIES } from '../data/instrumentsData';

import cvent1200tImg from '../assets/products/cardiolabs_cvent1200t_3d_render.jpg';
import airvo3Img from '../assets/products/fisher_paykel_airvo3_system.jpg';
import cms8000Img from '../assets/products/contec_cms8000_patient_monitor.jpg';
import zealImg from '../assets/products/zeal_radiant_warmer.jpg';
import medinainImg from '../assets/products/medinain_flare_double_dome_light.jpg';
import ecg300gImg from '../assets/products/contec_ecg300g_machine.jpg';
import ptVoluxImg from '../assets/products/pt_volux_infusion_pump.jpg';
import otSuiteImg from '../assets/products/robotic_integrated_ot_suite.jpg';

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
    id: 'deck-icu-ventilators',
    categoryId: 'icu-ventilators',
    number: '01',
    tabLabel: 'ICU Ventilators',
    title: 'ICU MECHANICAL VENTILATORS',
    subtitle: 'Cardiolabs Cvent-1200T, Briovent R2 & L 108 Turbine',
    description:
      'High-performance invasive and turbine-driven mechanical ventilators engineered for adult, paediatric, and neonatal critical care. Integrated with Swiss micro-flow sensors, autoclavable heated exhalation valves, and high-peak flow blowers with zero compressor dependency.',
    features: ['Swiss CMOSens Micro-Flow Sensing', '15.6" & 12.1" Interactive Touchscreens', 'Comprehensive Invasive & NIV Modes'],
    ctaText: 'Explore ICU Ventilators',
    image: cvent1200tImg,
    badge: 'Critical Care ICU',
  },
  {
    id: 'deck-respiratory-hfnc',
    categoryId: 'respiratory-hfnc',
    number: '02',
    tabLabel: 'Respiratory & HFNC',
    title: 'HIGH-FLOW NASAL THERAPY & RESPIRATORY',
    subtitle: 'Fisher & Paykel Airvo 3, AIRVO 2 & MR850 Humidifier',
    description:
      'Gold-standard high-flow nasal cannula (HFNC) and active heated humidification systems. Featuring integrated transport battery, real-time touchscreen ROX index calculation, Optiflow interfaces, and physiological 37°C / 44 mg/L humidity delivery.',
    features: ['Integrated Transport Battery & Touchscreen', 'Continuous Real-Time ROX Index', 'AirSpiral Anti-Condensation Circuit'],
    ctaText: 'Explore Respiratory Care',
    image: airvo3Img,
    badge: 'HFNC Gold Standard',
  },
  {
    id: 'deck-neonatal-nicu',
    categoryId: 'neonatal-nicu',
    number: '03',
    tabLabel: 'Neonatal & NICU',
    title: 'NEONATAL & NICU CRITICAL CARE',
    subtitle: 'F&P 950 Bubble CPAP, Neopuff & Zeal Series 4000',
    description:
      'Specialized infant life support systems engineered for fragile premature lungs. Including F&P 950 Bubble CPAP with FlexiTrunk interface, Neopuff controlled PIP/PEEP resuscitator, Zeal microprocessor radiant warmers, and BISTOS dual-Doppler fetal monitors.',
    features: ['Oscillating Bubble CPAP Protection', 'Precise Controlled PIP & Consistent PEEP', 'Microprocessor Servo Skin Temperature'],
    ctaText: 'Explore Neonatal Care',
    image: zealImg,
    badge: 'NICU Life Support',
  },
  {
    id: 'deck-patient-monitoring',
    categoryId: 'patient-monitoring',
    number: '04',
    tabLabel: 'Patient Monitors',
    title: 'PATIENT VITAL SIGNS TELEMETRY',
    subtitle: 'CONTEC CMS8000, Yonker YK-8000C & CMS5100',
    description:
      'Multi-parameter bedside vital signs workstations and portable triage telemetry. Features 12.1" anti-glare color displays, 8-channel simultaneous waveforms, arrhythmia and ST segment analysis, fanless anti-infection design, and central station networking.',
    features: ['12.1" Color TFT & 8-Channel Waveforms', '7-Lead ECG, SpO2, NIBP, Dual TEMP', 'Arrhythmia Memory & Central Network'],
    ctaText: 'Explore Patient Monitors',
    image: cms8000Img,
    badge: 'ICU Telemetry',
  },
  {
    id: 'deck-ot-surgical-systems',
    categoryId: 'ot-surgical-systems',
    number: '05',
    tabLabel: 'OT Lights & Systems',
    title: 'OT SURGICAL LIGHTS & ENDOSCOPY',
    subtitle: 'MEDINAIN Flare 707 LED, Wireless Cameras & Turnkey OT',
    description:
      'Ceiling double dome LED surgical operating lights (160,000+160,000 Lux) with adjustable color temperature, Sumit Full HD wireless 1080p endoscopy cameras with 50X zoom, 4K video endoscopy towers, and robotic modular operating rooms.',
    features: ['160,000+160,000 Lux Double Dome LED', 'Full HD 1080p Wireless Endoscopy (7 GBPS)', 'CRI Ra ≥ 96 Shadowless Deep Cavity Light'],
    ctaText: 'Explore OT Systems',
    image: medinainImg,
    badge: 'Operating Theatre',
  },
  {
    id: 'deck-cardiac-ecg',
    categoryId: 'cardiac-ecg',
    number: '06',
    tabLabel: 'Cardiac & ECG',
    title: 'CARDIAC DIAGNOSTICS & ECG',
    subtitle: 'CONTEC ECG 300G Digital Three-Channel Workstation',
    description:
      'High-precision simultaneous 12-lead electrocardiograph workstations featuring digital filtering, automatic clinical interpretation algorithms, 80mm thermal array printing, and non-volatile memory storing over 1,000 patient records.',
    features: ['Simultaneous 12-Lead ECG Acquisition', 'Automatic Clinical Rhythm Interpretation', 'Built-in High-Speed Thermal Printer'],
    ctaText: 'Explore Cardiac ECG',
    image: ecg300gImg,
    badge: '12-Lead Diagnostic',
  },
  {
    id: 'deck-infusion-biomedical',
    categoryId: 'infusion-biomedical',
    number: '07',
    tabLabel: 'Infusion & Biomedical',
    title: 'INFUSION & BIOMEDICAL TECHNOLOGY',
    subtitle: 'Plenumtek PT-Volux Volumetric Infusion Pumps',
    description:
      'High-precision linear peristaltic volumetric infusion pumps (0.1 to 1200 ml/h) with ultrasonic micro-bubble detection, dynamic anti-bolus pressure safety, and biomedical engineering dynamic calibration workstations.',
    features: ['±2% Micro-Calibrated Precision Delivery', 'Ultrasonic Micro-Bubble Detection (25 µL)', 'Dynamic Occlusion Anti-Bolus Safety'],
    ctaText: 'Explore Infusion Systems',
    image: ptVoluxImg,
    badge: 'Biomedical Tech',
  },
];

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSelectCategory }) => {
  const [activeMobileIndex, setActiveMobileIndex] = useState(0);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(CATEGORIES[0].id);

  const activeCategory = CATEGORIES.find(c => c.id === activeCategoryId) || CATEGORIES[0];

  const getCategoryMedia = (id: string) => {
    switch (id) {
      case 'icu-ventilators': return cvent1200tImg;
      case 'respiratory-hfnc': return airvo3Img;
      case 'neonatal-nicu': return zealImg;
      case 'patient-monitoring': return cms8000Img;
      case 'cardiac-ecg': return ecg300gImg;
      case 'ot-surgical-systems': return medinainImg;
      case 'infusion-biomedical': return ptVoluxImg;
      default: return cvent1200tImg;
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
                    <img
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
                  <img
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
