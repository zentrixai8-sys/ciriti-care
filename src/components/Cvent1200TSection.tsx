import React, { useState } from 'react';
import {
  Activity,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Phone,
  MessageSquare,
  Cpu,
  Layers,
  Wind,
  Gauge,
  Thermometer,
  Zap,
  Box,
  Eye,
  FileText,
} from 'lucide-react';
import { Instrument, BUSINESS_INFO, PRODUCTS } from '../data/instrumentsData';
import { Cvent1200T3DCanvas } from './Cvent1200T3DCanvas';
import { Interactive3DViewer } from './Interactive3DViewer';
import { playDoctorMonitorBeep, playSurgicalRatchetClick } from '../utils/surgicalAudio';

import cventPhoto from '../assets/products/cardiolabs_cvent1200t_3d_render.jpg';

interface Cvent1200TSectionProps {
  onViewProductModal: (product: Instrument) => void;
  onEnquireProduct: (product: Instrument) => void;
}

const VENTILATION_MODES = [
  {
    id: 'PRVC',
    name: 'PRVC Mode',
    sub: 'Pressure Regulated Volume Control',
    tag: 'Lung Protective',
  },
  {
    id: 'SIMV',
    name: 'SIMV (V + PS)',
    sub: 'Synchronized Intermittent',
    tag: 'Weaning',
  },
  {
    id: 'SmartVent',
    name: 'SmartVent',
    sub: 'Adaptive Closed-Loop Automated',
    tag: 'AI Assisted',
  },
  {
    id: 'DuoVent',
    name: 'DuoVent / APRV',
    sub: 'Airway Pressure Release',
    tag: 'Severe ARDS',
  },
  {
    id: 'BiPAP',
    name: 'NIV BiPAP S/T',
    sub: 'Non-Invasive Positive Pressure',
    tag: 'Non-Invasive',
  },
];

export const Cvent1200TSection: React.FC<Cvent1200TSectionProps> = ({
  onViewProductModal,
  onEnquireProduct,
}) => {
  const [selectedMode, setSelectedMode] = useState<string>('PRVC');
  const [viewerType, setViewerType] = useState<'interactive-twin' | 'framer-viewer'>('interactive-twin');

  // Find the exact Cardiolabs Cvent-1200T instrument object
  const cventProduct = PRODUCTS.find(
    (i) => i.id === 'cardiolabs-cvent-1200t-ventilator'
  ) || {
    id: 'cardiolabs-cvent-1200t-ventilator',
    name: 'Cardiolabs Cvent-1200T ICU Mechanical Ventilator',
    category: 'icu-ventilators',
    fullDescription:
      'Flagship intensive care mechanical ventilator engineered for adult, pediatric, and neonatal patients (tidal volume delivery from 2 ml to 2000 ml) with Swiss CMOSens flow sensor.',
    features: [
      'Neonatal to adult invasive & non-invasive ventilation (2 ml - 2000 ml)',
      'State-of-the-art Swiss-made CMOSens flow sensor for ultra-fast trigger sensitivity',
      '12.1" rotatable color TFT touchscreen displaying 3 waveforms & 2 loops simultaneously',
      'Autoclavable (134°C) anti-condensation heated exhalation system to eliminate ICU infections',
      'Built-in ultra-quiet AF-12 medical compressor (<56 dB) and dual lithium battery backup',
    ],
    specifications: {
      material: 'Medical Polymer & Anti-Microbial Alloy Enclosure',
      finish: 'Clinic-White & Slate Satin Enclosure',
      length: '12.1" Color Touchscreen · 2ml - 2000ml Tidal Volume',
      sterilization: '134°C Autoclavable Heated Exhalation Module',
      grade: 'IEC 60601-1-2 / ISO 80601-2-12 Intensive Care Certified',
      packaging: 'Complete ICU Ventilator, Cart, Compressor, Dual Circuits & Calibration Kit',
      boxQuantity: 1,
    },
    suitableFor: [
      'Adult ICU',
      'Pediatric ICU (PICU)',
      'Neonatal Intensive Care (NICU)',
      'Trauma Resuscitation',
    ],
    inStock: true,
    imageUrl: cventPhoto,
    imageAlt: 'Cardiolabs Cvent-1200T ICU Ventilator',
  };

  const handleModeChange = (modeId: string) => {
    playDoctorMonitorBeep();
    setSelectedMode(modeId);
  };

  const handleOpenCustomerDetails = () => {
    playSurgicalRatchetClick();
    onEnquireProduct(cventProduct as Instrument);
  };

  const handleOpenSpecsModal = () => {
    playSurgicalRatchetClick();
    onViewProductModal(cventProduct as Instrument);
  };

  const quickWhatsappText = `Hello Criti Care Raipur, I would like to request an official quotation and demonstration for the "Cardiolabs Cvent-1200T ICU Mechanical Ventilator" with Swiss CMOSens sensor and AF-12 silent compressor for our hospital.`;
  const whatsappUrl = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(quickWhatsappText)}`;

  return (
    <section id="cvent-3d-showcase" className="py-20 sm:py-28 bg-[#030712] text-white relative overflow-hidden">
      
      {/* Background Ambient Glow Gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-tr from-cyan-600/15 via-blue-600/10 to-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[400px] bg-cyan-900/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* ── HEADER STRIP ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold tracking-wider uppercase">
              <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>FLAGSHIP ICU MECHANICAL VENTILATOR</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white font-display">
              Cardiolabs Cvent-1200T <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400">
                3D Interactive Digital Twin
              </span>
            </h2>

            <p className="text-slate-400 text-sm sm:text-base max-w-2xl leading-relaxed">
              Explore the pinnacle of critical care ventilation in 360° interactive 3D. 
              Featuring Swiss-made CMOSens® micro-flow sensing, 12.1" rotatable touchscreen, 
              and 134°C autoclavable heated exhalation system.
            </p>
          </div>

          {/* Right: Viewer Switcher (Interactive Twin vs Framer Google Model-Viewer) */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
            <div className="flex items-center bg-slate-900/90 p-1 rounded-2xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  playSurgicalRatchetClick();
                  setViewerType('interactive-twin');
                }}
                className={`px-3 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewerType === 'interactive-twin'
                    ? 'bg-cyan-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>3D Live Simulation</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSurgicalRatchetClick();
                  setViewerType('framer-viewer');
                }}
                className={`px-3 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewerType === 'framer-viewer'
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>Google Model-Viewer</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── VENTILATOR MODES SELECTOR STRIP ── */}
        <div className="mb-6 p-2 rounded-2xl bg-slate-900/70 border border-slate-800/90 backdrop-blur-md flex flex-wrap items-center gap-2">
          <div className="px-3 py-1 text-slate-400 text-xs font-mono uppercase font-bold flex items-center gap-1.5 border-r border-slate-800 mr-1">
            <Wind className="w-3.5 h-3.5 text-cyan-400" />
            <span>Active Mode:</span>
          </div>

          {VENTILATION_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => handleModeChange(mode.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center gap-2 ${
                selectedMode === mode.id
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20 scale-[1.02]'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50'
              }`}
            >
              <span>{mode.name}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                selectedMode === mode.id
                  ? 'bg-slate-950/20 text-slate-900 font-bold'
                  : 'bg-slate-900 text-cyan-400'
              }`}>
                {mode.tag}
              </span>
            </button>
          ))}
        </div>

        {/* ── MAIN 3D SHOWCASE GRID (SPLIT 7:5) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left: 3D Interactive Viewer Canvas (Cols 7) */}
          <div className="lg:col-span-7">
            {viewerType === 'interactive-twin' ? (
              <Cvent1200T3DCanvas selectedMode={selectedMode} />
            ) : (
              <div className="relative w-full h-[480px] sm:h-[580px] lg:h-[640px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-950 via-[#06101e] to-slate-950 border border-slate-800 shadow-2xl">
                <Interactive3DViewer
                  modelFile="/models/cvent1200t.glb"
                  poster={cventPhoto}
                  autoRotate={true}
                  cameraControls={true}
                  shadowIntensity={1.4}
                  exposure={1.1}
                  environmentImage="neutral"
                  className="w-full h-full"
                />

                {/* Info badge */}
                <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700 text-white text-xs font-mono">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  <span className="text-amber-300 font-bold">Framer 3D Viewer · Google Model-Viewer</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Technical Spec Deck & Quick Enquiry (Cols 5) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Top Product Identity Card */}
            <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800/90 backdrop-blur-xl shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-400 font-bold uppercase tracking-wider">
                  ADVANCED ICU RESUSCITATION
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-0.5 rounded-full font-bold">
                  ● IN STOCK · RAIPUR WAREHOUSE
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-white font-display">
                Cardiolabs Cvent-1200T
              </h3>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Engineered for adult, pediatric, and neonatal patients with a wide tidal volume
                spectrum from <strong className="text-cyan-400">2 ml to 2000 ml</strong>. Delivers continuous lung-protective 
                ventilation with real-time compliance tracking and automatic leak compensation up to 60 L/min.
              </p>

              {/* 4 Essential Clinical Feature Badges */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <Cpu className="w-4 h-4 text-cyan-400 mb-1" />
                  <div className="text-xs font-bold text-white">Swiss CMOSens®</div>
                  <div className="text-[11px] text-slate-400">Micro-flow response</div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <Thermometer className="w-4 h-4 text-emerald-400 mb-1" />
                  <div className="text-xs font-bold text-white">134°C Autoclavable</div>
                  <div className="text-[11px] text-slate-400">Heated exhalation valve</div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <Gauge className="w-4 h-4 text-amber-400 mb-1" />
                  <div className="text-xs font-bold text-white">12.1" Touchscreen</div>
                  <div className="text-[11px] text-slate-400">3 Waveforms + 2 Loops</div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <Wind className="w-4 h-4 text-sky-400 mb-1" />
                  <div className="text-xs font-bold text-white">AF-12 Compressor</div>
                  <div className="text-[11px] text-slate-400">Silent (&lt;56 dB) oil-free</div>
                </div>
              </div>
            </div>

            {/* Quick Specs Table */}
            <div className="rounded-2xl border border-slate-800 overflow-hidden text-xs divide-y divide-slate-800/80 bg-slate-900/60">
              <div className="grid grid-cols-3 p-3 bg-slate-900/80">
                <span className="text-slate-400 font-mono">Patient Range</span>
                <span className="col-span-2 text-white font-semibold">Neonatal (2 ml) to Adult (2000 ml)</span>
              </div>
              <div className="grid grid-cols-3 p-3">
                <span className="text-slate-400 font-mono">Breathing Modes</span>
                <span className="col-span-2 text-cyan-300 font-mono font-medium">VCV, PCV, PRVC, SIMV, APRV, BiPAP S/T</span>
              </div>
              <div className="grid grid-cols-3 p-3 bg-slate-900/80">
                <span className="text-slate-400 font-mono">Battery Backup</span>
                <span className="col-span-2 text-white font-medium">Dual Lithium-ion (Up to 4 Hours)</span>
              </div>
              <div className="grid grid-cols-3 p-3">
                <span className="text-slate-400 font-mono">Certifications</span>
                <span className="col-span-2 text-emerald-400 font-mono font-bold">IEC 60601-1-2 / ISO 80601-2-12</span>
              </div>
            </div>

            {/* DIRECT ACTION CTA BUTTONS */}
            <div className="space-y-3 pt-2">
              
              {/* PRIMARY: Fill Customer Details for Official Quotation */}
              <button
                type="button"
                onClick={handleOpenCustomerDetails}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-500 text-slate-950 text-sm font-black shadow-xl hover:shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>Fill Customer Details for Cvent-1200T Quotation</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* SECONDARY ROW: WhatsApp Instant Quote & Full Spec Modal */}
              <div className="grid grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-4 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp Quote</span>
                </a>

                <button
                  type="button"
                  onClick={handleOpenSpecsModal}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-cyan-400" />
                  <span>View Full Clinical Specs</span>
                </button>
              </div>

              {/* Authorized Warranty & Service Depot Seal */}
              <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center gap-3 text-xs text-slate-300">
                <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0" />
                <div>
                  <strong className="text-white font-semibold">Authorized Criti Care Warranty Depot:</strong>
                  <span className="text-slate-400 block text-[11px] mt-0.5">
                    Includes on-site clinical installation, biomedical staff training, and Raipur emergency spare parts support.
                  </span>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>

    </section>
  );
};

export default Cvent1200TSection;
