import React, { useState } from 'react';
import { ArrowRight, ChevronRight, ChevronLeft, ShieldCheck, Sparkles, Award } from 'lucide-react';
import { CATEGORIES } from '../data/instrumentsData';

import scissorsImg from '../assets/images/surgical_scissors_tc_1790249619939.jpg';
import needleHolderImg from '../assets/images/needle_holder_tc_1790249639288.jpg';
import forcepsImg from '../assets/images/tissue_forceps_adson_1790249663906.jpg';
import clampsImg from '../assets/images/hemostatic_kelly_forceps_1790249694238.jpg';
import retractorImg from '../assets/images/surgical_retractor_weitlaner_1790249714534.jpg';
import trayImg from '../assets/images/surgical_or_tray_stage_1790249738670.jpg';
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
    id: 'deck-medical-systems',
    categoryId: 'medical-systems',
    number: '01',
    tabLabel: 'OT & Medical Systems',
    title: 'SMART ROBOTIC OT SUITES',
    subtitle: 'Integrated Modular Operating Theatres & 4K Imaging',
    description:
      'Empower surgical teams with state-of-the-art robotic operating rooms, 4K endoscopy towers, automated 3D breast ultrasound scanners, and mobile C-arms backed by factory-trained engineers across Chhattisgarh.',
    features: ['Turnkey Modular OT Integration', 'High-Definition 4K Endoscopy & C-Arm', 'OEM Factory Warranty & Support'],
    ctaText: 'Explore Medical Systems',
    image: otSuiteImg,
    badge: 'Flagship Systems',
  },
  {
    id: 'deck-scissors',
    categoryId: 'scissors',
    number: '02',
    tabLabel: 'Scissors',
    title: 'SURGICAL SCISSORS',
    subtitle: 'Micro, Metzenbaum, Mayo & Iris Scissors',
    description:
      'Breathe surgical precision into operative procedures with tungsten carbide (TC) bonded cutting blades, razor-sharp edges, and micro-honed profiles crafted for Indian & international hospitals.',
    features: ['German AISI 420 Martensitic Steel', 'Gold-Plated Tungsten Carbide Inserts', '500+ Autoclave Cycles Validated'],
    ctaText: 'Explore Surgical Scissors',
    image: scissorsImg,
    badge: 'TC Gold Line',
  },
  {
    id: 'deck-forceps',
    categoryId: 'forceps',
    number: '02',
    tabLabel: 'Forceps',
    title: 'TISSUE & DRESSING FORCEPS',
    subtitle: 'Adson, DeBakey, Babcock & Allis Profiles',
    description:
      'Guard delicate vascular and parenchymal tissue with high-performance atraumatic DeBakey serrations and 1x2 micro-toothed tips — engineered for slip-free grip without structural puncture.',
    features: ['Atraumatic DeBakey Serrations', 'Spring-Tension Calibrated Tweezer Body', 'Electropolished Anti-Corrosion Passivation'],
    ctaText: 'Explore Tissue Forceps',
    image: forcepsImg,
    badge: 'Atraumatic Grip',
  },
  {
    id: 'deck-needle-holders',
    categoryId: 'needle-holders',
    number: '03',
    tabLabel: 'Needle Holders',
    title: 'PRECISION NEEDLE HOLDERS',
    subtitle: 'Mayo-Hegar, Castroviejo & Crile-Wood',
    description:
      'Master every suture placement with diamond-pyramid tungsten carbide jaw cross-serrations that completely eliminate needle slippage and rotation across 3-0 to 8-0 filaments during delicate closures.',
    features: ['High-Density TC Pyramid Inlays', 'Zero Needle Twist / Torque Lock', 'Balanced Ergonomic Finger Rings'],
    ctaText: 'Explore Needle Holders',
    image: needleHolderImg,
    badge: 'Zero-Torque TC',
  },
  {
    id: 'deck-clamps',
    categoryId: 'surgical-clamps',
    number: '04',
    tabLabel: 'Clamps',
    title: 'HEMOSTATIC CLAMPS',
    subtitle: 'Kelly, Crile, Mosquito & Pean Forceps',
    description:
      'Control vascular blood flow with rapid multi-position ratchet locking mechanisms and full transverse jaw serrations — built for instant, leak-tight hemostasis in deep operating cavities.',
    features: ['3-Stage Audible Ratchet Catch', 'Anti-Reflective Matte Satin Finish', 'DIN EN ISO 13485 Certified'],
    ctaText: 'Explore Hemostatic Clamps',
    image: clampsImg,
    badge: 'Instant Hemostasis',
  },
  {
    id: 'deck-retractors',
    categoryId: 'retractors',
    number: '05',
    tabLabel: 'Retractors',
    title: 'SURGICAL RETRACTORS',
    subtitle: 'Weitlaner, Gelpi, Langenbeck & Richardson',
    description:
      'Illuminate and expose deep anatomical surgical fields with self-retaining cam-lock spreading arms and precision-curved blades that disperse wound tension evenly with zero slippage.',
    features: ['Self-Retaining Ratchet Lock Mechanism', 'Deep Cavity Illumination & Exposure', 'Satin Non-Glare Surgical Polish'],
    ctaText: 'Explore Surgical Retractors',
    image: retractorImg,
    badge: 'Max Surgical Field',
  },
  {
    id: 'deck-trays',
    categoryId: 'surgical-instruments',
    number: '06',
    tabLabel: 'Trays & Sets',
    title: 'OPERATING TRAYS & SETS',
    subtitle: 'Modular Sterilization DIN Trays & Turnkey Kits',
    description:
      'Organize and protect your complete surgical line with heavy-gauge 316L medical stainless steel perforated cassettes, steam-penetration venting, silicone mats, and custom hospital set engraving.',
    features: ['Heavy-Gauge 316L Marine/Med Steel', 'Autoclave Steam Penetration Perforations', 'Turnkey Hospital Procedure Sets'],
    ctaText: 'Explore Operating Trays',
    image: trayImg,
    badge: 'Hospital Turnkey Kits',
  },
];

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({ onSelectCategory }) => {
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

        {/* Quick Grid of All 10 Surgical Classifications Below Deck */}
        <div className="mt-20 pt-12 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <div>
              <h4 className="text-lg font-bold text-slate-900 font-display">
                All Operating Theater Classifications (10 Categories)
              </h4>
              <p className="text-xs sm:text-sm text-slate-500">
                Click any surgical category tag to jump straight into the live interactive catalog.
              </p>
            </div>
            <a
              href="#products"
              onClick={(e) => {
                e.preventDefault();
                onSelectCategory(CATEGORIES[0].id);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              <span>View Full 400+ Instruments Catalogue</span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {CATEGORIES.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group p-3.5 text-left rounded-xl bg-slate-50 border border-slate-200/80 hover:border-cyan-500/80 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px] text-slate-400 font-bold">
                    {(idx + 1).toString().padStart(2, '0')}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-800 bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-100 font-semibold">
                    {cat.instrumentCount}+
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-800 group-hover:text-cyan-700 transition-colors line-clamp-1">
                  {cat.name}
                </div>
                <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                  {cat.featuredInstrument}
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};
