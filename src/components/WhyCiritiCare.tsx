import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Layers, 
  Headphones, 
  Truck, 
  FileText, 
  Activity, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  Microscope, 
  Gauge, 
  Flame, 
  Award, 
  Boxes,
  Zap,
  RotateCcw,
  Check,
  ChevronRight,
  Crosshair,
  BadgeCheck,
  Building2,
  TrendingUp,
  Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// High-Res Instrument Images
import scissorsImg from '../assets/images/surgical_scissors_tc_1790249619939.jpg';
import needleHolderImg from '../assets/images/needle_holder_tc_1790249639288.jpg';
import forcepsImg from '../assets/images/tissue_forceps_adson_1790249663906.jpg';
import retractorImg from '../assets/images/surgical_retractor_weitlaner_1790249714534.jpg';

interface WhyCiritiCareProps {
  onOpenEnquiry?: (productName?: string) => void;
}

interface Hotspot {
  id: string;
  x: number; // percentage
  y: number; // percentage
  title: string;
  spec: string;
  desc: string;
  metric: string;
}

interface InspectorInstrument {
  id: string;
  name: string;
  category: string;
  image: string;
  alloy: string;
  hardness: string;
  surfaceFinish: string;
  autoclaveRating: string;
  hotspots: Hotspot[];
  features: string[];
}

const INSPECTOR_INSTRUMENTS: InspectorInstrument[] = [
  {
    id: 'scissors',
    name: 'Metzenbaum SuperCut TC Scissors',
    category: 'Dissecting & Soft Tissue Shear',
    image: scissorsImg,
    alloy: 'AISI 420 Martensitic German Stainless',
    hardness: 'HRC 70 (TC Inlay) / HRC 54 (Body)',
    surfaceFinish: 'Matte Satin Anti-Glare (ASTM A967)',
    autoclaveRating: '500+ Steam Sterilizations @ 134°C',
    hotspots: [
      {
        id: 'tc-blade',
        x: 32,
        y: 28,
        title: 'Tungsten Carbide Micro-Inlay',
        spec: 'HRC 70 Hardness Matrix',
        desc: 'Vacuum-brazed gold TC inserts maintain a razor-sharp shearing edge 5x longer than standard stainless steel.',
        metric: '5x Longer Edge Life'
      },
      {
        id: 'box-joint',
        x: 48,
        y: 48,
        title: 'Sub-Micron Box-Joint Axis',
        spec: '±0.02 mm CNC Tolerance',
        desc: 'Eliminates blade play and wobble, delivering effortless scissor shear with zero scissor jaw splay.',
        metric: 'Zero Axis Play'
      },
      {
        id: 'gold-rings',
        x: 68,
        y: 75,
        title: 'Ergonomic Gold-Plated Finger Rings',
        spec: 'Gold Standard TC Identifier',
        desc: 'Chamfered inner ring radii prevent surgeon digit fatigue during lengthy cardiovascular and neuro cases.',
        metric: 'Zero-Fatigue Ergonomics'
      }
    ],
    features: [
      'Micro-serrated lower blade prevents tissue slippage',
      'Proprietary nitric bath passivation eliminates free iron',
      'Laser-etched lot barcode for OT traceability'
    ]
  },
  {
    id: 'needle-holder',
    name: 'Mayo-Hegar Tungsten Carbide Needle Holder',
    category: 'Suture Grip & Micro-Vascular Suture',
    image: needleHolderImg,
    alloy: 'AISI 316L & 420 High-Carbon Surgical Steel',
    hardness: 'HRC 70 Cross-Hatch TC Pyramids',
    surfaceFinish: 'Passivated Non-Reflective Satin',
    autoclaveRating: '600+ Standard Autoclave Cycles',
    hotspots: [
      {
        id: 'tc-jaw',
        x: 30,
        y: 25,
        title: 'Precision Cross-Hatch TC Jaws',
        spec: '0.4mm Pyramid Pitch',
        desc: 'Micro-pyramidal teeth grip needles securely without slipping or fracturing delicate surgical needles.',
        metric: '100% Needle Grip Security'
      },
      {
        id: 'ratchet',
        x: 65,
        y: 72,
        title: '3-Step Calibrated Ratchet Lock',
        spec: 'Calibrated Release Tension',
        desc: 'Smooth tactile ratchet engagement allows one-handed clamping and release without needle deflection.',
        metric: 'Smooth 1-Hand Release'
      },
      {
        id: 'shank',
        x: 48,
        y: 50,
        title: 'Tempered Resilient Shank',
        spec: 'High Flexural Fatigue Strength',
        desc: 'Absorbs clamping torque smoothly without permanent deformation or micro-fracturing.',
        metric: 'HRC 54 Flex Resilience'
      }
    ],
    features: [
      'Gold ring electroplating denotes premium TC jaws',
      'Ultra-narrow bevel for deep cavity suture access',
      'Autoclave and flash-sterilization certified'
    ]
  },
  {
    id: 'forceps',
    name: 'Adson Micro Tissue Forceps 1x2 Teeth',
    category: 'Delicate Tissue Grasping & Plastic Surgery',
    image: forcepsImg,
    alloy: 'Medical Grade AISI 316L Surgical Steel',
    hardness: 'HRC 52-54 Spring-Tempered Blades',
    surfaceFinish: 'Electro-Polished Anti-Passivation Shield',
    autoclaveRating: '500+ Hospital Sterilizations',
    hotspots: [
      {
        id: 'micro-teeth',
        x: 28,
        y: 22,
        title: '1x2 Interlocking Atraumatic Teeth',
        spec: '0.8mm Micro Tip Profile',
        desc: 'Interlocking micro-teeth provide secure grasp on delicate fascia and skin margins with minimal crush trauma.',
        metric: 'Atraumatic Tissue Hold'
      },
      {
        id: 'ribbed-grip',
        x: 52,
        y: 50,
        title: 'Wide Serrated Thumb Grip',
        spec: 'Non-Slip Transverse Flutes',
        desc: 'Wide handle flutes provide tactile stability even when gloved hands are wet or handling fluids.',
        metric: 'Tactile Stability'
      },
      {
        id: 'spring-joint',
        x: 75,
        y: 78,
        title: 'Calibrated Spring Tension Base',
        spec: 'Spring Force Balanced at 2.4N',
        desc: 'Consistent opening resistance reduces surgeon hand fatigue over hours of micro-vascular closure.',
        metric: 'Balanced 2.4N Tension'
      }
    ],
    features: [
      'Perfect tip-to-tip alignment inspected under 40x stereo optics',
      'Corrosion resistant under acidic blood & saline exposure',
      'Smooth outer edges to avoid snagging suture threads'
    ]
  },
  {
    id: 'retractor',
    name: 'Weitlaner Self-Retaining OT Retractor',
    category: 'Surgical Exposure & Wound Retraction',
    image: retractorImg,
    alloy: 'AISI 420 High-Tensile Forged Alloy',
    hardness: 'HRC 52-56 Quenched & Tempered',
    surfaceFinish: 'Matte Electroless Passivated',
    autoclaveRating: '500+ Steam Autoclaves',
    hotspots: [
      {
        id: 'prongs',
        x: 26,
        y: 26,
        title: 'Blunt 3x4 Calibrated Prongs',
        spec: 'Rounded Atraumatic Prongs',
        desc: 'Evenly distributes retraction tension across tissue planes without causing focal ischemic necrosis.',
        metric: 'Even Force Distribution'
      },
      {
        id: 'cam-lock',
        x: 58,
        y: 56,
        title: 'Precision Cam-Action Ratchet Lock',
        spec: 'Multi-Position Retraction Lock',
        desc: 'Instant self-locking mechanism holds surgical cavity open hands-free at precise millimeter widths.',
        metric: 'Instant Hands-Free Lock'
      },
      {
        id: 'hinge',
        x: 44,
        y: 44,
        title: 'Heavy-Duty CNC Pivot Joint',
        spec: 'Reinforced Box Construction',
        desc: 'Withstands maximum retraction torque in spine and orthopedic deep-wound exposures.',
        metric: 'High-Torque Resistance'
      }
    ],
    features: [
      'Smooth release trigger for rapid wound closure',
      'Satin matte coating prevents blinding OT overhead glare',
      'Supplied in sterile protective silicone tip guards'
    ]
  }
];

export const WhyCiritiCare: React.FC<WhyCiritiCareProps> = ({ onOpenEnquiry }) => {
  const [activeInstrumentId, setActiveInstrumentId] = useState<string>('scissors');
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>('tc-blade');
  const [activePillarTab, setActivePillarTab] = useState<number>(0);

  const currentInstrument = INSPECTOR_INSTRUMENTS.find(i => i.id === activeInstrumentId) || INSPECTOR_INSTRUMENTS[0];
  const activeHotspot = currentInstrument.hotspots.find(h => h.id === selectedHotspotId) || currentInstrument.hotspots[0];

  const pillars = [
    {
      id: 1,
      icon: ShieldCheck,
      title: "German-Grade Metallurgy",
      badge: "AISI 420 / 316L",
      description: "Hot-drop forged from certified medical-grade stainless steel billet matrices. Vacuum heat-treated to HRC 54-56 with gold-plated Tungsten Carbide inserts up to HRC 70.",
      metric: "HRC 70",
      metricLabel: "Tungsten Carbide Hardness",
      bulletPoints: ["Uniform grain density", "Zero micro-porosity", "Nitric bath passivated"]
    },
    {
      id: 2,
      icon: Layers,
      title: "Comprehensive OT Catalog",
      badge: "350+ Clinical SKUs",
      description: "Equipping complete hospital surgical departments: General Surgery, Orthopaedics, Neuro, Cardio-Thoracic, Laparoscopy, ENT, and Gynecology with standardized OT sets.",
      metric: "350+",
      metricLabel: "Active OT Instruments",
      bulletPoints: ["Complete OT tray sets", "Custom instrument curation", "Pediatric & bariatric options"]
    },
    {
      id: 3,
      icon: Microscope,
      title: "Sub-Micron Calibration",
      badge: "±0.02 mm Tolerance",
      description: "Box-joints, ratchet teeth, and micro-serrated scissor blades milled on multi-axis CNC machines and hand-tuned by bench artisans for effortless tactile feedback.",
      metric: "±0.02mm",
      metricLabel: "Machining Tolerance",
      bulletPoints: ["Zero scissor play", "Atraumatic tissue grip", "100% stereo-microscope QC"]
    },
    {
      id: 4,
      icon: Activity,
      title: "500+ Autoclave Cycles",
      badge: "Zero Corrosion",
      description: "Proprietary ASTM A967 chemical passivation forms an impermeable chromium-oxide shield, preventing pitting, rusting, and staining under repetitive high-pressure steam autoclaves.",
      metric: "500+",
      metricLabel: "Steam Sterilizations",
      bulletPoints: ["Anti-glare matte finish", "Corrosion resistant", "Flash sterilization safe"]
    },
    {
      id: 5,
      icon: Truck,
      title: "Direct Regional Dispatch",
      badge: "Raipur Central Hub",
      description: "Warehoused centrally in Raipur for rapid 24-48 hour dispatch across all 33 districts of Chhattisgarh and central India, preventing hospital surgical downtime.",
      metric: "24-48 hrs",
      metricLabel: "Emergency OT Delivery",
      bulletPoints: ["Express hospital delivery", "Sterile packaging", "Emergency backup stocks"]
    },
    {
      id: 6,
      icon: FileText,
      title: "Institutional Compliance",
      badge: "GeM & Audit Ready",
      description: "Transparent itemized quotations, batch test certificates, GST-compliant invoicing, and volume pricing designed specifically for healthcare procurement committees.",
      metric: "100%",
      metricLabel: "Audit & Traceability",
      bulletPoints: ["GeM tender ready", "Laser batch codes", "Itemized hospital quotes"]
    }
  ];

  const qcSteps = [
    {
      step: "01",
      title: "Martensitic Hot Drop Forging",
      desc: "AISI 420 billet hot-forged at 1,150°C for uniform structural grain density.",
      spec: "1,150°C Forge Matrix",
      icon: Flame
    },
    {
      step: "02",
      title: "5-Axis CNC Micro-Milling",
      desc: "Micro-serration blade profiling and calibrated box-joint tolerances with zero play.",
      spec: "±0.02 mm Precision",
      icon: Gauge
    },
    {
      step: "03",
      title: "Vacuum Heat Treatment",
      desc: "Atmospheric quench quenching achieving HRC 54 body & HRC 70 TC tips.",
      spec: "HRC 54–70 Hardness",
      icon: Zap
    },
    {
      step: "04",
      title: "Artisan Bench Alignment",
      desc: "Individual hand-finishing for blade shear tension, ratchet feel, and tip closure.",
      spec: "100% Hand Tuned",
      icon: Award
    },
    {
      step: "05",
      title: "Nitric Acid Passivation",
      desc: "ASTM A967 chemical bath removes free iron to form an anti-corrosion barrier.",
      spec: "ASTM A967 Standard",
      icon: ShieldCheck
    },
    {
      step: "06",
      title: "Laser Lot & Optical QC",
      desc: "Stereo-microscopic edge inspection and permanent laser batch traceability.",
      spec: "Optical Inspection",
      icon: Microscope
    }
  ];

  return (
    <section id="why-us" className="py-24 bg-[#F8FAFC] border-b border-slate-200 text-slate-900 relative overflow-hidden">
      
      {/* Background Subtle Medical Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:28px_28px] opacity-40 pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-cyan-500/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── SECTION HEADER ── */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-mono uppercase tracking-wider mb-4 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
            <span>Surgical Metallurgy & Manufacturing Standards</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 font-display leading-[1.12]">
            Why Healthcare Institutions{' '}
            <span className="bg-gradient-to-r from-cyan-700 via-sky-600 to-teal-700 bg-clip-text text-transparent">
              Choose Ciriti Care
            </span>
          </h2>

          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Delivering surgical-grade dependability, sub-micron CNC precision, and 500+ autoclave cycle durability to hospitals and operating theatres across Chhattisgarh.
          </p>

          {/* Quick Metrics Badge Strip */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs font-mono text-slate-700">
            <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-cyan-700" />
              <span>ISO 13485:2016 Compliant</span>
            </div>
            <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs">
              <Building2 className="w-4 h-4 text-cyan-700" />
              <span>50+ Partner Hospitals in CG</span>
            </div>
            <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs">
              <Award className="w-4 h-4 text-cyan-700" />
              <span>100% Optical QC Inspected</span>
            </div>
          </div>
        </div>


        {/* ── 1. INTERACTIVE 3D SURGICAL INSTRUMENT PRECISION INSPECTOR ── */}
        <div className="mb-20">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden">
            
            {/* Top Bar with Instrument Selector Tabs */}
            <div className="bg-slate-900 text-white px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-600/30 text-cyan-400 border border-cyan-500/30">
                  <Crosshair className="w-5 h-5 animate-spin" style={{ animationDuration: '10s' }} />
                </div>
                <div>
                  <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider font-semibold">
                    Interactive Metallurgy Inspector
                  </span>
                  <h3 className="text-lg font-bold text-white font-display">
                    Explore Surgical Instrument Engineering
                  </h3>
                </div>
              </div>

              {/* Selector Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                {INSPECTOR_INSTRUMENTS.map((inst) => (
                  <button
                    key={inst.id}
                    onClick={() => {
                      setActiveInstrumentId(inst.id);
                      setSelectedHotspotId(inst.hotspots[0].id);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all flex items-center gap-2 ${
                      activeInstrumentId === inst.id
                        ? 'bg-cyan-600 text-white font-semibold shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    <span>{inst.name.split(' ')[0]} {inst.name.split(' ')[1]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Inspector Body: Visual Stage + Interactive Hotspots + Metallurgy Telemetry */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              
              {/* Left Stage: High-Res Instrument Visual with Interactive Hotspot Pins */}
              <div className="lg:col-span-7 bg-slate-100/70 p-6 sm:p-10 flex flex-col items-center justify-center relative border-b lg:border-b-0 lg:border-r border-slate-200 min-h-[380px] sm:min-h-[460px]">
                
                {/* Visual Backdrop Details */}
                <div className="absolute top-4 left-4 z-10">
                  <span className="inline-block text-[11px] font-mono text-slate-500 bg-white/80 px-2.5 py-1 rounded-md border border-slate-200 shadow-xs">
                    CLICK HOTSPOTS TO INSPECT
                  </span>
                </div>

                {/* Instrument Display Frame */}
                <div className="relative w-full max-w-md aspect-4/3 rounded-2xl overflow-hidden shadow-md bg-white border border-slate-200/80 flex items-center justify-center group">
                  <img
                    src={currentInstrument.image}
                    alt={currentInstrument.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Hotspot Pins Overlay */}
                  {currentInstrument.hotspots.map((spot) => {
                    const isSelected = selectedHotspotId === spot.id;
                    return (
                      <button
                        key={spot.id}
                        onClick={() => setSelectedHotspotId(spot.id)}
                        style={{ top: `${spot.y}%`, left: `${spot.x}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group/pin focus:outline-none"
                        title={spot.title}
                      >
                        <span className="relative flex h-7 w-7 items-center justify-center">
                          <span
                            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                              isSelected ? 'bg-cyan-500' : 'bg-slate-900'
                            }`}
                          />
                          <span
                            className={`relative inline-flex rounded-full h-5 w-5 items-center justify-center text-[10px] font-bold text-white shadow-lg transition-transform ${
                              isSelected
                                ? 'bg-cyan-600 scale-125 ring-4 ring-cyan-200'
                                : 'bg-slate-900 hover:scale-110'
                            }`}
                          >
                            +
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Bottom Interactive Prompt */}
                <div className="mt-4 flex items-center gap-2 text-xs font-mono text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-cyan-600 animate-pulse" />
                  <span>Showing: {currentInstrument.name}</span>
                </div>
              </div>

              {/* Right Stage: Detailed Hotspot Telemetry & Metallurgy Specs */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white">
                
                {/* Active Hotspot Deep Dive */}
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-md border border-cyan-100 font-semibold mb-3">
                    <Microscope className="w-3.5 h-3.5" />
                    <span>Inspection Focus · {activeHotspot.spec}</span>
                  </div>

                  <h4 className="text-xl sm:text-2xl font-bold text-slate-900 font-display">
                    {activeHotspot.title}
                  </h4>

                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {activeHotspot.desc}
                  </p>

                  <div className="mt-4 inline-block bg-slate-900 text-cyan-300 font-mono text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs">
                    {activeHotspot.metric}
                  </div>

                  {/* Metallurgical Specs Table */}
                  <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
                    <div className="flex justify-between items-center text-xs py-1 border-b border-slate-50">
                      <span className="text-slate-500 font-mono">Alloy Matrix:</span>
                      <span className="font-semibold text-slate-800">{currentInstrument.alloy}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs py-1 border-b border-slate-50">
                      <span className="text-slate-500 font-mono">Hardness Index:</span>
                      <span className="font-semibold text-slate-800">{currentInstrument.hardness}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs py-1 border-b border-slate-50">
                      <span className="text-slate-500 font-mono">Surface Passivation:</span>
                      <span className="font-semibold text-slate-800">{currentInstrument.surfaceFinish}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs py-1">
                      <span className="text-slate-500 font-mono">Autoclave Cycle:</span>
                      <span className="font-semibold text-emerald-700">{currentInstrument.autoclaveRating}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Button */}
                <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-500">
                    Surgical Grade Guarantee
                  </span>
                  <button
                    onClick={() => onOpenEnquiry?.(currentInstrument.name)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold shadow-md transition-all active:scale-95"
                  >
                    <span>Enquire This Instrument</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>

            </div>

          </div>
        </div>


        {/* ── 2. SIX LUXURY SURGICAL ADVANTAGE BENTO CARDS ── */}
        <div className="mb-24">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-100/80 border border-cyan-300/80 text-cyan-900 text-xs font-mono uppercase tracking-wider mb-3 shadow-xs">
              <Award className="w-3.5 h-3.5 text-cyan-700" />
              <span>Engineered For Precision & Reliability</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-display tracking-tight">
              Built on 6 Core Manufacturing Pillars
            </h3>
            <p className="mt-3 text-sm sm:text-base text-slate-600 font-light">
              Every Ciriti Care instrument is backed by certified metallurgy, sub-micron CNC tolerances, and strict hospital supply protocols.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {pillars.map((pillar) => {
              const IconComponent = pillar.icon;
              return (
                <div
                  key={pillar.id}
                  className="group relative rounded-3xl bg-gradient-to-b from-white via-white to-slate-50/90 border border-slate-200/90 p-8 flex flex-col justify-between hover:border-cyan-500/60 hover:-translate-y-2 hover:shadow-2xl hover:shadow-cyan-950/10 transition-all duration-400 overflow-hidden shadow-sm"
                >
                  {/* Subtle Background Watermark Number */}
                  <div className="absolute top-3 right-5 text-7xl font-extrabold text-slate-900/5 select-none font-display pointer-events-none group-hover:text-cyan-600/10 transition-colors">
                    0{pillar.id}
                  </div>

                  {/* Top Ambient Card Glow on Hover */}
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400" />

                  <div className="relative z-10">
                    {/* Top Row: Floating Luminous Icon + Metallic Badge */}
                    <div className="flex items-center justify-between gap-3 mb-6">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-600 to-slate-900 text-white flex items-center justify-center shadow-lg shadow-cyan-900/20 group-hover:scale-110 group-hover:shadow-cyan-600/30 transition-all duration-300">
                        <IconComponent className="w-6 h-6 text-cyan-200" />
                      </div>

                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-800 bg-gradient-to-r from-cyan-50 to-sky-50 border border-cyan-200/90 px-3 py-1 rounded-full shadow-2xs">
                        {pillar.badge}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono font-semibold text-cyan-700 tracking-wider uppercase mb-1">
                      CAPABILITY 0{pillar.id}
                    </div>

                    <h4 className="text-xl font-bold text-slate-900 group-hover:text-cyan-900 transition-colors leading-snug font-display">
                      {pillar.title}
                    </h4>

                    <p className="mt-3 text-sm text-slate-600 leading-relaxed font-light">
                      {pillar.description}
                    </p>
                  </div>

                  {/* Bottom Telemetry Box & Checkpoints */}
                  <div className="relative z-10 mt-7 pt-6 border-t border-slate-100">
                    
                    {/* High-Tech Telemetry Pill */}
                    <div className="flex items-center justify-between bg-slate-900 text-white rounded-xl px-4 py-2.5 border border-slate-800 shadow-inner mb-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-[11px] font-mono text-slate-400">
                          {pillar.metricLabel}
                        </span>
                      </div>
                      <span className="text-sm font-bold font-mono text-cyan-300 tracking-wide">
                        {pillar.metric}
                      </span>
                    </div>

                    {/* Bullet Points */}
                    <ul className="space-y-2">
                      {pillar.bulletPoints.map((pt) => (
                        <li key={pt} className="flex items-center gap-2.5 text-xs text-slate-700 font-medium">
                          <span className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>
              );
            })}
          </div>
        </div>


        {/* ── 3. SIX-STAGE SURGICAL QUALITY ASSURANCE MANUFACTURING PIPELINE (LUXURY SURGICAL CONSOLE) ── */}
        <div className="relative rounded-3xl bg-gradient-to-br from-slate-950 via-[#071326] to-[#0a1a33] text-white p-8 sm:p-12 shadow-2xl border border-cyan-500/20 overflow-hidden">
          
          {/* Subtle Ambient Laser & Radial Lighting */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#0284c7_1px,transparent_1px)] [background-size:20px_20px] opacity-10 pointer-events-none" />

          {/* Header Bar */}
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between pb-8 border-b border-slate-800/80 gap-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 text-xs font-mono uppercase tracking-widest mb-3">
                <Microscope className="w-3.5 h-3.5 text-cyan-400" />
                <span>Foundry Traceability & Sterilization Protocols</span>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white font-display tracking-tight">
                6-Stage Surgical Quality Verification Protocol
              </h3>
              <p className="mt-2 text-sm text-slate-400 max-w-2xl font-light">
                Every single instrument travels through our calibrated 6-phase metallurgy & optical verification pipeline before hospital deployment.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 px-4 py-2 rounded-full text-xs font-mono shadow-lg shadow-emerald-950/50">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Zero-Defect Standard</span>
              </div>
              <button
                onClick={() => onOpenEnquiry?.('Complete QC Protocol Inquiry')}
                className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2 rounded-full text-xs font-semibold shadow-lg shadow-cyan-950/50 transition-all hover:scale-105 active:scale-95"
              >
                <span>Request QC Documentation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Connected 6-Stage Stepper Grid */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-10">
            {qcSteps.map((step) => {
              const StepIcon = step.icon;
              return (
                <div
                  key={step.step}
                  className="group relative p-6 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900 transition-all duration-300 flex flex-col justify-between shadow-lg"
                >
                  {/* Step Top Bar */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-300 bg-cyan-950/90 border border-cyan-500/40 px-3 py-1 rounded-md shadow-xs">
                        <span>STAGE</span>
                        <span className="text-white">{step.step}</span>
                      </div>

                      <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800">
                        {step.spec}
                      </span>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-cyan-400 shrink-0 group-hover:scale-110 group-hover:text-cyan-300 group-hover:border-cyan-500/50 transition-all shadow-md">
                        <StepIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-white group-hover:text-cyan-200 transition-colors">
                          {step.title}
                        </h4>
                        <p className="text-xs text-slate-400 mt-2 leading-relaxed font-light">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Stage Verification Badge */}
                  <div className="mt-5 pt-3.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-cyan-400/80">
                    <span>QC Calibrated</span>
                    <span className="text-slate-500">· Stage {step.step} / 06</span>
                  </div>

                </div>
              );
            })}
          </div>

          {/* Mobile Fast CTA */}
          <div className="relative z-10 mt-8 pt-6 border-t border-slate-800 text-center lg:hidden">
            <button
              onClick={() => onOpenEnquiry?.('Complete QC Protocol Inquiry')}
              className="w-full inline-flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-3 rounded-xl text-xs font-semibold shadow-lg transition-all"
            >
              <span>Download Complete Hospital QC Specifications</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>
    </section>
  );
};
