import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Filter,
  ArrowRight,
  Eye,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Hand,
  CheckCircle2,
  ShieldCheck,
  Flame,
  Layers,
  Award,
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

interface ProductShowcaseProps {
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
  trayProductIds?: string[];
}

// ── JUICY SPECIMEN CARD WITH 3D TILT & SURGICAL TACTILE SPRING ──
interface JuicyCardProps {
  product: Instrument;
  isInTray: boolean;
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
}

const JuicyCard: React.FC<JuicyCardProps> = ({
  product,
  isInTray,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isActuated, setIsActuated] = useState<boolean>(false);
  const [showJuicyToast, setShowJuicyToast] = useState<boolean>(false);

  const isTC =
    product.name.includes('(TC)') ||
    product.specifications.material.toLowerCase().includes('carbide');

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotX = ((y - centerY) / centerY) * -7;
    const rotY = ((x - centerX) / centerX) * 7;
    setTilt({ x: rotX, y: rotY });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0 });
  };

  const handleTouchActuation = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSurgicalRatchetClick();
    setIsActuated(true);
    setTimeout(() => setIsActuated(false), 700);
  };

  const handleAddWithJuice = (e: React.MouseEvent) => {
    e.stopPropagation();
    playDoctorMonitorBeep();
    if (onAddToTray) {
      onAddToTray(product);
      setShowJuicyToast(true);
      setTimeout(() => setShowJuicyToast(false), 1400);
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: isHovered
          ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateY(-8px)`
          : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
        transition: isHovered
          ? 'transform 0.12s ease-out, box-shadow 0.3s ease'
          : 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease',
      }}
      className="juicy-specimen-card group relative flex flex-col justify-between bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-2xl hover:border-cyan-500/50 overflow-hidden"
    >
      {/* Specular Light Beam on Hover */}
      <div className="juicy-glint" />

      {/* Floating "+1 Added to Tray" Micro Toast */}
      {showJuicyToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-bold rounded-full shadow-xl animate-bounce pointer-events-none">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Added to Tray!</span>
        </div>
      )}

      <div>
        {/* High-Fidelity Studio Image Area */}
        <div
          onClick={() => onViewDetails(product)}
          className="relative cursor-pointer overflow-hidden bg-slate-900 group/art"
        >
          <InstrumentArtwork
            id={product.id}
            category={product.category}
            finish={isTC ? 'tc-gold' : 'satin'}
            forceActuate={isActuated}
            className="w-full h-52 group-hover/art:scale-105 transition-transform duration-500"
          />

          {/* Top Floating Badges */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            <span className="text-[10px] font-mono tracking-wider font-semibold uppercase bg-slate-900/90 backdrop-blur-sm text-slate-200 px-2 py-0.5 rounded shadow-xs border border-slate-700/80 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>DIN SPEC</span>
            </span>
            {isTC && (
              <span className="text-[10px] font-mono bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black px-2 py-0.5 rounded shadow-md border border-amber-300">
                TC GOLD
              </span>
            )}
          </div>

          {/* Quick Actuation Button */}
          <button
            onClick={handleTouchActuation}
            className="absolute top-3 left-3 z-20 flex items-center gap-1 px-2.5 py-1 bg-slate-900/85 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-[10px] font-mono font-bold rounded-lg border border-cyan-500/30 shadow-xs transition-all active:scale-90 cursor-pointer backdrop-blur-sm"
            title="Touch to test surgical tension"
          >
            <Hand className="w-3 h-3" />
            <span>Test Grip</span>
          </button>

          {/* Category Chip */}
          <div className="absolute bottom-3 left-3 z-10">
            <span className="text-[10px] font-mono tracking-wider uppercase bg-slate-950/80 backdrop-blur-sm text-slate-300 px-2.5 py-0.5 rounded border border-slate-700/60">
              {product.category}
            </span>
          </div>

          {/* Hover Inspect Overlay */}
          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none z-10">
            <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/95 text-slate-900 text-xs font-bold rounded-xl shadow-xl backdrop-blur-sm transform group-hover:scale-105 transition-transform">
              <Eye className="w-3.5 h-3.5 text-cyan-700" />
              <span>Inspect Specimen</span>
            </span>
          </div>
        </div>

        {/* Product Details Content */}
        <div className="p-5">
          {/* Metallurgy & Length Callout */}
          <div className="flex items-center gap-2 text-[11px] text-cyan-700 mb-2 font-mono font-semibold">
            <span>{product.specifications.material.split('+')[0].trim()}</span>
            <span aria-hidden="true" className="text-slate-300">•</span>
            <span>{product.specifications.length.split('/')[0].trim()}</span>
          </div>

          {/* Product Name */}
          <h3
            onClick={() => onViewDetails(product)}
            className="text-base font-bold text-slate-900 hover:text-cyan-700 transition-colors cursor-pointer line-clamp-1 font-display tracking-tight"
          >
            {product.name}
          </h3>

          {/* Short Description */}
          <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Technical Specs Strip */}
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-600 font-sans">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Sterilization:</span>
              <span className="font-mono text-slate-700 font-medium">
                {product.specifications.sterilization.split('/')[0]}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Standard Grade:</span>
              <span className="text-slate-800 font-medium">
                {product.specifications.grade}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons: Add to Tray + Request Quote */}
      <div className="p-5 pt-0">
        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
          {onAddToTray && (
            <button
              onClick={handleAddWithJuice}
              className={`juicy-btn flex-1 py-2.5 px-3 text-xs font-semibold rounded-xl cursor-pointer text-center flex items-center justify-center gap-1.5 border shadow-xs transition-all ${
                isInTray
                  ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isInTray ? (
                <>
                  <Check className="w-3.5 h-3.5 text-cyan-700" />
                  <span>In Tray</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add to Tray</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={() => onEnquireNow(product)}
            className="juicy-btn flex-1 py-2.5 px-3 text-xs font-bold text-white bg-slate-950 hover:bg-cyan-600 rounded-xl shadow-md cursor-pointer text-center flex items-center justify-center gap-1.5 transition-all"
          >
            <span>Get Best Price</span>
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
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'tc' | 'sets' | 'micro' | 'retractor'>('all');
  const [activeFeaturedCatIndex, setActiveFeaturedCatIndex] = useState<number>(0);
  const [carouselIndex, setCarouselIndex] = useState<number>(0);

  // Featured Category Showcase Data (Popular Paints Tab-Folder Style)
  const featuredCategories = [
    {
      index: "01",
      id: "scissors",
      title: "SURGICAL SCISSORS & SHEARS.",
      subtitle: "Metzenbaum, Mayo, Iris & Stevens Micro Shears",
      description: "German-engineered Tungsten Carbide (TC) and martensitic surgical steel scissors with microscopic bevel alignment. Crafted for soft tissue dissection, delicate ophthalmic work, and smooth suture division without tissue tearing.",
      image: scissorsImg,
      specs: ["German 420B Stainless Steel", "TC Gold Inlay 24k Rings", "Sub-micron Beveled Cutting Edges", "Autoclavable 134°C DIN Standard"],
      cta: "Explore Scissors Range",
    },
    {
      index: "02",
      id: "needle-holders",
      title: "PRECISION NEEDLE HOLDERS.",
      subtitle: "Mayo-Hegar, Castroviejo & Crile-Wood Drivers",
      description: "Equipped with diamond-cut Tungsten Carbide cross-serrations (0.4mm pitch) providing maximum needle retention. Features multi-position ratchet catches and contoured shanks engineered to eliminate surgeon hand tremors.",
      image: needleHolderImg,
      specs: ["Diamond-Cut Cross Serrations", "Box-Lock Smooth Hinge", "Feather-Light Micro Springs", "Zero Needle Slip Guarantee"],
      cta: "Explore Needle Holders",
    },
    {
      index: "03",
      id: "forceps",
      title: "ATRAUMATIC TISSUE FORCEPS.",
      subtitle: "Adson Micro, DeBakey Vascular & Dressing Forceps",
      description: "Non-damaging tissue handling instruments featuring DeBakey longitudinal ribbed profiles and Adson 1x2 micro-interlocking teeth. Broad serrated thumb platforms ensure positive surgeon tactile feedback with surgical gloves.",
      image: forcepsImg,
      specs: ["Genuine DeBakey Atraumatic Ridges", "Adson 1x2 Interlocking Teeth", "Ergonomic Knurled Grip Beds", "Anti-Fatigue Spring Temper"],
      cta: "Explore Forceps Range",
    },
    {
      index: "04",
      id: "retractors",
      title: "RETRACTORS & SPREADERS.",
      subtitle: "Weitlaner Self-Retaining & Langenbeck Blade Retractors",
      description: "Self-retaining cam-ratchet and handheld exposure retractors designed to maximize operative cavity visibility with zero excessive muscle crushing. Precision bevelled blades resist deflection under prolonged operative retracting tension.",
      image: retractorImg,
      specs: ["Self-Retaining Cam-Ratchet Lock", "Interdigitating 3x4 Sharp/Blunt Prongs", "Electropolished Passivated Finish", "Uninterrupted Field Exposure"],
      cta: "Explore Retractors",
    },
    {
      index: "05",
      id: "instrument-sets",
      title: "COMPLETE HOSPITAL OR TRAYS.",
      subtitle: "54-Piece Major General & Specialty Laparotomy Sets",
      description: "Full sterilization-ready surgical trays packed in anodized aluminum perforated cassettes with medical silicone fixation mats. Laser-marked DIN catalog codes ensure streamlined hospital CSSD workflow and infection control.",
      image: trayImg,
      specs: ["54-Piece Full Hospital OR Suite", "Perforated Autoclave Container", "Medical Grade Silicone Peg Mats", "Full CSSD Sterilization Passivation"],
      cta: "Explore Surgery Sets",
    },
  ];

  const currentFeatured = featuredCategories[activeFeaturedCatIndex];

  // Filter products based on search, category, and tabs
  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((item) => {
      const matchesCategory = selectedCategoryId ? item.categoryId === selectedCategoryId : true;
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.specifications.material.toLowerCase().includes(searchQuery.toLowerCase());

      let matchesTab = true;
      if (activeTab === 'tc') {
        matchesTab =
          item.name.includes('(TC)') ||
          item.specifications.material.toLowerCase().includes('carbide');
      } else if (activeTab === 'sets') {
        matchesTab = item.categoryId === 'instrument-sets' || item.categoryId === 'sets-kits';
      } else if (activeTab === 'micro') {
        matchesTab =
          item.name.toLowerCase().includes('micro') ||
          item.categoryId === 'scissors' ||
          item.categoryId === 'forceps';
      } else if (activeTab === 'retractor') {
        matchesTab =
          item.categoryId === 'retractors' || item.name.toLowerCase().includes('retractor');
      }

      return matchesCategory && matchesSearch && matchesTab;
    });
  }, [selectedCategoryId, searchQuery, activeTab]);

  // Carousel 4-items pagination
  const itemsPerView = 4;
  const maxCarouselIndex = Math.max(0, filteredProducts.length - itemsPerView);

  const visibleCarouselProducts = useMemo(() => {
    return filteredProducts.slice(carouselIndex, carouselIndex + itemsPerView);
  }, [filteredProducts, carouselIndex]);

  const handlePrev = () => {
    setCarouselIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCarouselIndex((prev) => Math.min(maxCarouselIndex, prev + 1));
  };

  const handleSelectFeaturedCategory = (catId: string) => {
    onSelectCategory(catId);
    const element = document.getElementById('product-carousel-row');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="products" className="py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── SECTION HEADER (POPULAR PAINTS FORMAT) ── */}
        <div className="mb-14">
          <p className="text-xs sm:text-sm font-mono tracking-[0.25em] text-cyan-800 font-bold uppercase mb-3 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-600 animate-pulse" />
            <span>FROM PRECISION FORGING TO OPERATING THEATRE STERILITY.</span>
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-950 font-display uppercase leading-[1.15]">
                AN INSTRUMENT FOR EVERY PROCEDURE, A SOLUTION FOR EVERY SURGEON
                <span className="inline-block w-3.5 h-3.5 bg-amber-500 ml-2 rounded-[2px] shadow-[0_0_14px_rgba(245,158,11,0.7)] align-middle" />
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
                Ciriti Care equips premier healthcare institutes across Chhattisgarh and Central India with certified German-standard surgical instruments. Engineered from medical martensitic stainless steel with bonded Tungsten Carbide inserts.
              </p>
            </div>

            {/* Quick Search Input */}
            <div className="w-full lg:w-80 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search instruments or DIN code..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCarouselIndex(0);
                  }}
                  className="w-full pl-10 pr-10 py-3 text-xs bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600 transition-all shadow-xs"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── FEATURED CATEGORY STAGE: TAB-FOLDER NOTCH CARD (POPULAR PAINTS STYLE) ── */}
        <div className="mb-20">
          <div className="flex flex-col lg:flex-row items-stretch gap-4">
            
            {/* Left Vertical Index Tabs */}
            <div className="flex lg:flex-col overflow-x-auto lg:overflow-visible gap-2 shrink-0 pb-2 lg:pb-0 scrollbar-none">
              {featuredCategories.map((cat, index) => {
                const isActive = activeFeaturedCatIndex === index;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveFeaturedCatIndex(index)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all cursor-pointer whitespace-nowrap lg:whitespace-normal ${
                      isActive
                        ? 'bg-slate-950 text-white font-bold shadow-lg shadow-slate-900/30 border-l-4 border-cyan-400'
                        : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    <span className={`font-mono text-xs font-black ${isActive ? 'text-cyan-400' : 'text-slate-400'}`}>
                      {cat.index}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold tracking-wide">
                      {cat.title.replace('.', '')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Wide Tab-Notch Showcase Card */}
            <div className="flex-1 bg-white rounded-2xl border border-slate-200/90 shadow-xl overflow-hidden flex flex-col md:flex-row">
              {/* Left Staging Photography with Clinical HUD */}
              <div className="relative md:w-1/2 min-h-[300px] md:min-h-[400px] bg-slate-950 overflow-hidden group">
                <img
                  src={currentFeatured.image}
                  alt={currentFeatured.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />

                {/* Clinical Specs HUD Floating on Image */}
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-slate-900/90 backdrop-blur-md border border-cyan-500/40 text-cyan-300 font-mono text-[10px] font-bold rounded-lg shadow-md flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>DIN EN ISO 13485</span>
                  </span>
                  <span className="px-2.5 py-1 bg-amber-500/90 text-slate-950 font-mono text-[10px] font-black rounded-lg shadow-md">
                    OR MASTER GRADE
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4">
                  <span className="text-xs font-mono text-cyan-400 tracking-wider font-semibold">
                    {currentFeatured.subtitle}
                  </span>
                  <p className="text-white font-display font-bold text-lg mt-1">
                    Central India Hospital Stock · Raipur Facility
                  </p>
                </div>
              </div>

              {/* Right Content & Specs */}
              <div className="md:w-1/2 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs font-mono font-black text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded border border-cyan-200">
                      CATEGORY {currentFeatured.index}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      German Passivated Alloy
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-black text-slate-950 font-display tracking-tight uppercase">
                    {currentFeatured.title}
                    <span className="inline-block w-2.5 h-2.5 bg-amber-500 ml-1.5 rounded-[2px]" />
                  </h3>

                  <p className="mt-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {currentFeatured.description}
                  </p>

                  {/* Bullet Highlights */}
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentFeatured.specs.map((spec, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                        <span>{spec}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-4">
                  <button
                    onClick={() => handleSelectFeaturedCategory(currentFeatured.id)}
                    className="doctor-ratchet-action inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-lg shadow-amber-900/20 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <span>{currentFeatured.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onEnquireNow(PRODUCTS.find(p => p.categoryId === currentFeatured.id) || PRODUCTS[0])}
                    className="text-xs font-bold text-slate-700 hover:text-cyan-700 underline underline-offset-4 cursor-pointer"
                  >
                    Direct RFQ Quote →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── 4-COLUMN PRODUCT GRID SECTION (POPULAR PAINTS ROWS) ── */}
        <div id="product-carousel-row" className="mb-20">
          
          {/* Header with Navigation Carousel Arrows */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono tracking-widest text-slate-500 uppercase font-semibold">
                SURGEON'S SELECTION
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-slate-950 font-display uppercase tracking-tight">
                EVERY PROCEDURE TELLS A STORY — AND THESE ARE THE INSTRUMENTS THAT DEFINE IT
                <span className="inline-block w-2.5 h-2.5 bg-cyan-500 ml-1.5 rounded-[2px]" />
              </h3>
            </div>

            {/* Filter Pills + Carousel Prev/Next */}
            <div className="flex items-center gap-3 self-start sm:self-auto">
              <div className="hidden md:flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-xs text-xs font-semibold">
                <button
                  onClick={() => { setActiveTab('all'); setCarouselIndex(0); }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTab === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({PRODUCTS.length})
                </button>
                <button
                  onClick={() => { setActiveTab('tc'); setCarouselIndex(0); }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'tc' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>TC Gold</span>
                </button>
                <button
                  onClick={() => { setActiveTab('micro'); setCarouselIndex(0); }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTab === 'micro' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Micro
                </button>
                <button
                  onClick={() => { setActiveTab('retractor'); setCarouselIndex(0); }}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTab === 'retractor' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Retractors
                </button>
              </div>

              {/* Prev / Next Arrows */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handlePrev}
                  disabled={carouselIndex === 0}
                  className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed shadow-xs cursor-pointer transition-all"
                  aria-label="Previous products"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  disabled={carouselIndex >= maxCarouselIndex}
                  className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed shadow-xs cursor-pointer transition-all"
                  aria-label="Next products"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Responsive Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleCarouselProducts.map((product) => {
              const isInTray = trayProductIds.includes(product.id);
              return (
                <JuicyCard
                  key={product.id}
                  product={product}
                  isInTray={isInTray}
                  onViewDetails={onViewDetails}
                  onEnquireNow={onEnquireNow}
                  onAddToTray={onAddToTray}
                />
              );
            })}
          </div>
        </div>

        {/* ── SPECIALIZED SURGICAL SETS & ACCESSORIES (POPULAR PAINTS BOTTOM GRID) ── */}
        <div className="mt-16 pt-16 border-t border-slate-200">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono tracking-widest text-cyan-800 uppercase font-semibold">
                CENTRAL STERILE SERVICE DEPARTMENT (CSSD)
              </p>
              <h3 className="text-2xl font-black text-slate-950 font-display uppercase tracking-tight">
                SPECIALIZED HOSPITAL TRAYS & STERILIZATION SUITES
                <span className="inline-block w-2.5 h-2.5 bg-amber-500 ml-1.5 rounded-[2px]" />
              </h3>
            </div>
            <button
              onClick={() => onEnquireNow(PRODUCTS.find(p => p.id === 'major-general-surgery-set') || PRODUCTS[0])}
              className="text-xs font-bold text-cyan-700 hover:text-cyan-800 flex items-center gap-1 cursor-pointer"
            >
              <span>Download CSSD Specifications PDF</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 4 Set Banners with Dark Bottom Labels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "MAJOR LAPAROTOMY SET",
                items: "54 Instruments · Full Autoclave Box",
                image: trayImg,
                tag: "GENERAL SURGERY",
                productRef: PRODUCTS.find(p => p.id === 'major-general-surgery-set') || PRODUCTS[0],
              },
              {
                title: "CARDIOVASCULAR TRAY",
                items: "DeBakey & Metzenbaum Precision",
                image: scissorsImg,
                tag: "VASCULAR & THORACIC",
                productRef: PRODUCTS.find(p => p.id === 'metzenbaum-scissors-tc') || PRODUCTS[0],
              },
              {
                title: "MICRO-SUTURE & PLASTIC",
                items: "Castroviejo & Adson 1x2 Teeth",
                image: forcepsImg,
                tag: "PLASTIC & RECONSTRUCTIVE",
                productRef: PRODUCTS.find(p => p.id === 'adson-tissue-forceps') || PRODUCTS[0],
              },
              {
                title: "ORTHOPEDIC RETRACTOR KIT",
                items: "Weitlaner & Langenbeck Blades",
                image: retractorImg,
                tag: "ORTHOPEDIC & TRAUMA",
                productRef: PRODUCTS.find(p => p.id === 'weitlaner-self-retaining-retractor') || PRODUCTS[0],
              },
            ].map((set, i) => (
              <div
                key={i}
                onClick={() => onViewDetails(set.productRef)}
                className="group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/90 shadow-md hover:shadow-2xl transition-all cursor-pointer h-72 flex flex-col justify-end"
              >
                <img
                  src={set.image}
                  alt={set.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                {/* Top Badge */}
                <div className="absolute top-3 left-3">
                  <span className="text-[9px] font-mono tracking-wider font-bold text-cyan-300 bg-slate-950/85 px-2 py-0.5 rounded border border-cyan-500/30">
                    {set.tag}
                  </span>
                </div>

                {/* Bottom Dark Label Ribbon */}
                <div className="relative p-4 bg-slate-950/90 backdrop-blur-md border-t border-slate-800">
                  <h4 className="text-sm font-bold text-white tracking-wide font-display group-hover:text-cyan-400 transition-colors">
                    {set.title}
                  </h4>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    {set.items}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-cyan-400">
                    <span>Inspect Contents</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};
