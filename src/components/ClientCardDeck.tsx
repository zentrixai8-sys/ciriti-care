import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  Star,
  Quote,
  ShieldCheck,
  CheckCircle2,
  Award,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Stethoscope,
  Activity,
  HeartPulse,
  RotateCcw,
  Play,
  Pause,
  ExternalLink,
} from 'lucide-react';

export interface ClientCardData {
  id: string;
  name: string;
  city: string;
  category: 'super-speciality' | 'medical-college' | 'oncology' | 'cardiac';
  categoryLabel: string;
  accreditation: string;
  rating: number;
  doctor: string;
  role: string;
  quoteHighlight: string;
  quoteFull: string;
  equippedSuite: string;
  clientSince: string;
  gradientTheme: {
    bg: string;
    border: string;
    glow: string;
    accent: string;
    badgeBg: string;
    badgeText: string;
  };
}

export const CLIENT_CARDS_DATA: ClientCardData[] = [
  {
    id: 'aiims',
    name: 'AIIMS Raipur',
    city: 'Raipur, CG',
    category: 'medical-college',
    categoryLabel: 'Apex National Institute',
    accreditation: 'INAI Certified',
    rating: 5,
    doctor: 'Er. Rajeshwar Verma',
    role: 'Chief Biomedical Engineer (HOD BME)',
    quoteHighlight: 'Strict ISO 13485 Calibration & Certified OEM Traceability',
    quoteFull:
      'What sets Criti Care apart from conventional vendors is their engineering precision. Every ventilator and surgical imaging unit arrives with certified calibration and genuine maintenance kits.',
    equippedSuite: 'ICU Ventilators & Calibration Labs',
    clientSince: 'Partner Since 2016',
    gradientTheme: {
      bg: 'from-cyan-950/90 via-slate-900/95 to-slate-950',
      border: 'border-cyan-500/50 hover:border-cyan-400',
      glow: 'rgba(6, 182, 212, 0.35)',
      accent: 'text-cyan-400',
      badgeBg: 'bg-cyan-500/15 border-cyan-400/40',
      badgeText: 'text-cyan-300',
    },
  },
  {
    id: 'care',
    name: 'Ramkrishna CARE Hospitals',
    city: 'Pachpedi Naka, Raipur',
    category: 'super-speciality',
    categoryLabel: '400+ Bedded Tertiary Care',
    accreditation: 'NABH Accredited',
    rating: 5,
    doctor: 'Dr. Arvind Agrawal',
    role: 'Chief of Critical Care & HOD',
    quoteHighlight: 'Flawless ICU Ventilator Uptime & 24/7 Clinical Support',
    quoteFull:
      'During our 30-bed critical ICU expansion, Criti Care configured BrioVent R2 turbine ventilators within record timelines. Their 24/7 emergency response gives our clinical team absolute confidence.',
    equippedSuite: 'BrioVent R2 & F&P Airvo3 Fleets',
    clientSince: 'Partner Since 2017',
    gradientTheme: {
      bg: 'from-amber-950/90 via-slate-900/95 to-slate-950',
      border: 'border-amber-500/50 hover:border-amber-400',
      glow: 'rgba(245, 158, 11, 0.35)',
      accent: 'text-amber-400',
      badgeBg: 'bg-amber-500/15 border-amber-400/40',
      badgeText: 'text-amber-300',
    },
  },
  {
    id: 'apollo',
    name: 'Apollo Hospitals',
    city: 'Bilaspur, CG',
    category: 'super-speciality',
    categoryLabel: 'Tertiary Care Super-Speciality',
    accreditation: 'NABH Accredited',
    rating: 5,
    doctor: 'Dr. Pradeep Mishra',
    role: 'Senior Consultant Laparoscopic Surgeon',
    quoteHighlight: 'Exceptional Surgical Ergonomics & Ultra-Crisp Optics',
    quoteFull:
      'The precision balance of tungsten-carbide scissors and wireless endoscopy cameras supplied by Criti Care meets world-class operating theater benchmarks with zero mechanical flex.',
    equippedSuite: 'HD Endoscopy & Titanium TC Sets',
    clientSince: 'Partner Since 2020',
    gradientTheme: {
      bg: 'from-blue-950/90 via-slate-900/95 to-slate-950',
      border: 'border-blue-500/50 hover:border-blue-400',
      glow: 'rgba(59, 130, 246, 0.35)',
      accent: 'text-blue-400',
      badgeBg: 'bg-blue-500/15 border-blue-400/40',
      badgeText: 'text-blue-300',
    },
  },
  {
    id: 'balco',
    name: 'Balco Medical Centre',
    city: 'Naya Raipur, CG',
    category: 'oncology',
    categoryLabel: 'Comprehensive Cancer Centre',
    accreditation: 'NABH & NABL Accredited',
    rating: 5,
    doctor: 'Dr. Manoj K. Tiwari',
    role: 'Medical Director & Chief of Surgery',
    quoteHighlight: 'Seamless Turnkey Modular OT Suite Integration',
    quoteFull:
      'Criti Care commissioned our entire high-dependency onco-surgical OT suite with LED shadowless dual-dome lights. Service turnaround time in Raipur is under two hours whenever required.',
    equippedSuite: 'Modular OT Towers & Surgical Lights',
    clientSince: 'Partner Since 2018',
    gradientTheme: {
      bg: 'from-emerald-950/90 via-slate-900/95 to-slate-950',
      border: 'border-emerald-500/50 hover:border-emerald-400',
      glow: 'rgba(16, 185, 129, 0.35)',
      accent: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/15 border-emerald-400/40',
      badgeText: 'text-emerald-300',
    },
  },
  {
    id: 'balaji',
    name: 'Shri Balaji Institute (SBIMS)',
    city: 'Mowa, Raipur',
    category: 'medical-college',
    categoryLabel: '1000+ Bedded Medical College',
    accreditation: 'NMC Recognized',
    rating: 5,
    doctor: 'Dr. Sunita Deshmukh',
    role: 'Senior Consultant Neonatologist',
    quoteHighlight: 'Zero Downtime in High-Risk Neonatal Care',
    quoteFull:
      'In a level-3 NICU where every fraction of a degree in thermal regulation matters, Zeal radiant warmers and Bubble CPAP systems supplied by Criti Care have performed impeccably.',
    equippedSuite: 'Zeal Warmers & Bubble CPAP Suites',
    clientSince: 'Partner Since 2019',
    gradientTheme: {
      bg: 'from-purple-950/90 via-slate-900/95 to-slate-950',
      border: 'border-purple-500/50 hover:border-purple-400',
      glow: 'rgba(168, 85, 247, 0.35)',
      accent: 'text-purple-400',
      badgeBg: 'bg-purple-500/15 border-purple-400/40',
      badgeText: 'text-purple-300',
    },
  },
  {
    id: 'narayana',
    name: 'NH MMI Narayana Multispeciality',
    city: 'Lalpur, Raipur',
    category: 'cardiac',
    categoryLabel: 'Flagship Cardiac & Critical Care',
    accreditation: 'NABH Accredited',
    rating: 5,
    doctor: 'Dr. R. K. Singhania',
    role: 'Head of Pulmonary & Critical Care',
    quoteHighlight: 'Superior Respiratory Care & Rapid Response',
    quoteFull:
      'Fisher & Paykel heated humidification and high-flow nasal therapy machines supplied by Criti Care have proven invaluable for ARDS patients. Highly knowledgeable biomedical engineers.',
    equippedSuite: 'Multipara Monitors & Infusion Systems',
    clientSince: 'Partner Since 2021',
    gradientTheme: {
      bg: 'from-rose-950/90 via-slate-900/95 to-slate-950',
      border: 'border-rose-500/50 hover:border-rose-400',
      glow: 'rgba(244, 63, 94, 0.35)',
      accent: 'text-rose-400',
      badgeBg: 'bg-rose-500/15 border-rose-400/40',
      badgeText: 'text-rose-300',
    },
  },
  {
    id: 'cims',
    name: 'CIMS Medical College Hospital',
    city: 'Bilaspur, CG',
    category: 'medical-college',
    categoryLabel: 'Govt. Teaching Medical College',
    accreditation: 'NMC Recognized',
    rating: 5,
    doctor: 'Dr. K. N. Sahu',
    role: 'Medical Superintendent & ICU Incharge',
    quoteHighlight: 'Reliable Public Health Critical Engineering',
    quoteFull:
      'Serving thousands of patients across Bilaspur division, our critical care units stay continuously operational thanks to Criti Care reliable biomedical maintenance and calibration.',
    equippedSuite: 'BISTOS Fetal Monitors & Pumps',
    clientSince: 'Partner Since 2017',
    gradientTheme: {
      bg: 'from-teal-950/90 via-slate-900/95 to-slate-950',
      border: 'border-teal-500/50 hover:border-teal-400',
      glow: 'rgba(20, 184, 166, 0.35)',
      accent: 'text-teal-400',
      badgeBg: 'bg-teal-500/15 border-teal-400/40',
      badgeText: 'text-teal-300',
    },
  },
];

interface ClientCardDeckProps {
  onSelectClient?: (client: ClientCardData) => void;
}

export const ClientCardDeck: React.FC<ClientCardDeckProps> = ({ onSelectClient }) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'super-speciality' | 'medical-college' | 'oncology'>('all');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedClient, setSelectedClient] = useState<ClientCardData>(CLIENT_CARDS_DATA[1]); // Default Ramkrishna CARE
  const [deckOffset, setDeckOffset] = useState<number>(0);
  const [isAutoPlay, setIsAutoPlay] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Filter cards by category
  const filteredCards =
    activeCategory === 'all'
      ? CLIENT_CARDS_DATA
      : CLIENT_CARDS_DATA.filter((c) =>
          activeCategory === 'oncology'
            ? c.category === 'oncology' || c.category === 'cardiac'
            : c.category === activeCategory
        );

  // Re-order cards based on deckOffset for smooth cycling
  const displayedCards = React.useMemo(() => {
    const len = filteredCards.length;
    if (len === 0) return [];
    const normalizedOffset = ((deckOffset % len) + len) % len;
    return [...filteredCards.slice(normalizedOffset), ...filteredCards.slice(0, normalizedOffset)];
  }, [filteredCards, deckOffset]);

  // Framer CardDeck exact physics parameters
  const fanSettings = {
    spacing: 120, // default spacing between fanned cards
    rotationIntensity: 11, // degrees rotation per card from center
    arcIntensity: 12, // vertical arc drop (Math.pow(dist, 2) * arcIntensity)
    scaleDecay: 0.055, // scale reduction per step from center
  };
  const hoverBoost = 1.14; // scale multiplier on hover
  const hoverLift = 64; // vertical lift in px on hover
  const pushForce = 130; // repulsion force on adjacent cards

  const totalCards = displayedCards.length;
  const centerIndex = Math.floor(totalCards / 2);

  // Autoplay loop
  useEffect(() => {
    if (!isAutoPlay) return;
    const timer = setInterval(() => {
      setDeckOffset((prev) => prev + 1);
    }, 3800);
    return () => clearInterval(timer);
  }, [isAutoPlay, filteredCards.length]);

  const handleNext = () => {
    setDeckOffset((prev) => prev + 1);
  };

  const handlePrev = () => {
    setDeckOffset((prev) => prev - 1);
  };

  const handleCardClick = (client: ClientCardData, idx: number) => {
    setSelectedClient(client);
    if (onSelectClient) {
      onSelectClient(client);
    }
    // Shift clicked card towards center
    const diff = idx - centerIndex;
    if (diff !== 0) {
      setDeckOffset((prev) => prev + diff);
    }
  };

  return (
    <div className="w-full flex flex-col items-center select-none py-6">

      {/* ── CONTROLS & FILTER BAR ── */}
      <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-3 mb-8 px-4">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setActiveCategory('all');
              setDeckOffset(0);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
              activeCategory === 'all'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            All Hospitals ({CLIENT_CARDS_DATA.length})
          </button>
          <button
            onClick={() => {
              setActiveCategory('super-speciality');
              setDeckOffset(0);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
              activeCategory === 'super-speciality'
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            Super Speciality
          </button>
          <button
            onClick={() => {
              setActiveCategory('medical-college');
              setDeckOffset(0);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
              activeCategory === 'medical-college'
                ? 'bg-purple-500 text-slate-950 border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            Medical Colleges
          </button>
          <button
            onClick={() => {
              setActiveCategory('oncology');
              setDeckOffset(0);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
              activeCategory === 'oncology'
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            Oncology &amp; Cardiac
          </button>
        </div>

        {/* Deck Navigation & Auto-Play */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-400 border border-slate-800 transition-all cursor-pointer"
            title="Previous Card"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
              isAutoPlay
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                : 'bg-slate-900 text-slate-400 hover:text-white border-slate-800'
            }`}
            title="Toggle Deck Autoplay"
          >
            {isAutoPlay ? (
              <>
                <Pause className="w-3.5 h-3.5 text-cyan-400" />
                <span>Auto-Deck: ON</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Auto-Cycle</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-400 border border-slate-800 transition-all cursor-pointer"
            title="Next Card"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setDeckOffset(0)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-400 border border-slate-800 transition-all cursor-pointer"
            title="Reset Deck"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── 3D CARD DECK STAGE (Exact Framer CardDeck Style) ── */}
      <div
        ref={containerRef}
        className="relative w-full max-w-5xl h-[470px] sm:h-[510px] md:h-[540px] flex items-center justify-center overflow-visible"
        style={{ perspective: '1200px' }}
      >
        {/* Soft Radial Ambient Glow */}
        <div className="absolute w-[500px] h-32 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none translate-y-40" />

        {/* Fanned Cards Deck */}
        <div className="relative w-full h-full flex items-center justify-center">
          {displayedCards.map((client, idx) => {
            const distanceToCenter = Math.abs(idx - centerIndex);
            const isHovered = hoveredIndex === idx;
            const isSelected = selectedClient.id === client.id;

            // Z-Index calculation: hovered card comes to front, center cards sit above outer cards
            const zIndex = isHovered ? 60 : isSelected ? 40 : 25 - distanceToCenter;

            // Base scale decay with distance from center
            const baseScale = 1 - distanceToCenter * fanSettings.scaleDecay;

            // Base Framer calculations
            let xOffset = (idx - centerIndex) * fanSettings.spacing;
            let yOffset = Math.pow(distanceToCenter, 2) * fanSettings.arcIntensity;
            let rotation = (idx - centerIndex) * fanSettings.rotationIntensity;
            let scale = baseScale;

            // Exact Framer repulsion physics on hover
            if (hoveredIndex !== null) {
              const distFromHover = idx - hoveredIndex;
              const absDistFromHover = Math.abs(distFromHover);

              if (idx === hoveredIndex) {
                yOffset -= hoverLift;
                scale = baseScale * hoverBoost;
              } else {
                const decay = pushForce / (absDistFromHover + 0.6);
                const direction = distFromHover > 0 ? 1 : -1;
                xOffset += direction * decay;
                rotation += direction * (5 / (absDistFromHover + 0.2));
                scale = baseScale * 0.95;
              }
            }

            return (
              <div
                key={client.id}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => handleCardClick(client, idx)}
                style={{
                  width: '260px',
                  height: '380px',
                  borderRadius: '26px',
                  zIndex: zIndex,
                  transform: `translate(${xOffset}px, ${yOffset}px) rotate(${rotation}deg) scale(${scale})`,
                  transition: 'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.35s ease, border-color 0.35s ease',
                  willChange: 'transform',
                  transformOrigin: 'center center',
                  boxShadow: isHovered
                    ? `0 25px 50px rgba(0, 0, 0, 0.85), 0 0 35px ${client.gradientTheme.glow}`
                    : isSelected
                    ? `0 20px 40px rgba(0, 0, 0, 0.7), 0 0 25px ${client.gradientTheme.glow}`
                    : '0 12px 30px rgba(0, 0, 0, 0.6)',
                }}
                className={`absolute cursor-pointer rounded-[26px] p-5 flex flex-col justify-between text-left border-2 backdrop-blur-xl bg-gradient-to-b ${client.gradientTheme.bg} ${
                  isSelected ? 'border-amber-400' : client.gradientTheme.border
                } transition-all duration-300 group`}
                role="button"
                aria-label={`Client Card ${client.name}`}
              >
                {/* Top Sheen Reflection Line */}
                <div className="absolute top-0 left-6 right-6 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

                {/* Card Header: Category & City */}
                <div className="space-y-2 relative z-10">
                  <div className="flex items-center justify-between gap-1 text-[9.5px] font-mono">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${client.gradientTheme.badgeBg} ${client.gradientTheme.badgeText}`}
                    >
                      {client.categoryLabel}
                    </span>
                    <span className="text-slate-400">{client.city}</span>
                  </div>

                  {/* Hospital Name & Accreditation */}
                  <div className="pt-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-black text-white font-display leading-tight group-hover:text-amber-300 transition-colors">
                        {client.name}
                      </h4>
                      <Building2 className={`w-4 h-4 shrink-0 mt-0.5 ${client.gradientTheme.accent}`} />
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-300 font-mono">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>{client.accreditation}</span>
                    </div>
                  </div>
                </div>

                {/* Card Center: Testimonial & Rating */}
                <div className="my-auto py-2 relative z-10 space-y-2">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(client.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                    <span className="text-[10px] font-mono text-slate-300 font-bold ml-1">5.0</span>
                  </div>

                  <p className="text-[11.5px] text-slate-200 font-medium italic leading-relaxed line-clamp-3">
                    &ldquo;{client.quoteHighlight}&rdquo;
                  </p>
                </div>

                {/* Card Footer: Doctor, Role & Installed Fleet */}
                <div className="pt-2.5 border-t border-slate-800/90 relative z-10 space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-amber-300 shrink-0">
                        {client.doctor.split(' ')[1]?.[0] || 'D'}
                      </div>
                      <div className="leading-tight">
                        <div className="font-bold text-white text-[10.5px]">{client.doctor}</div>
                        <div className="text-[9px] text-slate-400 truncate max-w-[140px]">{client.role}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[9px] font-mono text-slate-400">
                    <span className="text-cyan-300/90 font-semibold truncate max-w-[170px]">
                      {client.equippedSuite}
                    </span>
                    <span className="text-[8.5px] text-amber-400 font-bold shrink-0">
                      {client.clientSince.replace('Partner Since ', '')}
                    </span>
                  </div>
                </div>

                {/* Subtle corner badge for selected card */}
                {isSelected && (
                  <div className="absolute -top-2.5 -right-2.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-mono text-[9px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1 border border-amber-300">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Selected</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Helper Interaction Hint */}
      <div className="mt-3 text-[11px] font-mono text-slate-400 flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
        <span>Hover cards to experience 3D fanned push physics &bull; Click any card to view dossier</span>
      </div>

      {/* ── SELECTED CLIENT DOSSIER & TESTIMONIAL SPOTLIGHT ── */}
      {selectedClient && (
        <div className="mt-10 w-full max-w-4xl p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl backdrop-blur-xl relative overflow-hidden transition-all duration-500">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-cyan-500/10 via-transparent to-transparent pointer-events-none" />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Left Column: Hospital Header & Quote */}
            <div className="md:col-span-8 space-y-4 text-left">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span
                  className={`px-3 py-1 rounded-full font-bold uppercase tracking-wider border ${selectedClient.gradientTheme.badgeBg} ${selectedClient.gradientTheme.badgeText}`}
                >
                  {selectedClient.categoryLabel}
                </span>
                <span className="text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {selectedClient.accreditation}
                </span>
                <span className="text-amber-400 font-bold ml-auto">{selectedClient.clientSince}</span>
              </div>

              <div>
                <h3 className="text-2xl sm:text-3xl font-black text-white font-display">
                  {selectedClient.name}
                </h3>
                <p className="text-xs font-mono text-slate-400 mt-0.5">{selectedClient.city}</p>
              </div>

              <blockquote className="relative p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-slate-200 text-xs sm:text-sm leading-relaxed italic">
                <Quote className="w-6 h-6 text-amber-400/40 absolute -top-2.5 -left-1.5" />
                &ldquo;{selectedClient.quoteFull}&rdquo;
              </blockquote>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-amber-300 text-sm">
                  {selectedClient.doctor.split(' ')[1]?.[0] || 'D'}
                </div>
                <div>
                  <h5 className="font-bold text-white text-sm">{selectedClient.doctor}</h5>
                  <p className="text-xs text-slate-400 font-mono">{selectedClient.role}</p>
                </div>
              </div>
            </div>

            {/* Right Column: Key Equipment & Stats */}
            <div className="md:col-span-4 p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 text-left">
              <div className="text-xs font-mono uppercase text-cyan-400 font-bold tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4" />
                <span>Installed Critical Fleets</span>
              </div>

              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Equipped Suite</div>
                  <div className="text-xs font-bold text-slate-200 mt-0.5">{selectedClient.equippedSuite}</div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">SLA &amp; Support</div>
                  <div className="text-xs font-bold text-emerald-400 mt-0.5">24/7 On-Call Biomedical Engineers</div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Calibration Certificate</div>
                  <div className="text-xs font-bold text-cyan-300 mt-0.5">ISO 13485 &amp; NABL Traceable</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
