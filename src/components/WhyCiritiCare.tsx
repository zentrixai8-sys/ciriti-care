import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Stethoscope,
  Wrench,
  HeartPulse,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface WhyCiritiCareProps {
  onOpenEnquiry?: (productName?: string) => void;
}

interface CapabilityCategory {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tagline: string;
  description: string;
  highlightMetric: { value: string; label: string };
  bulletPoints: string[];
  keyTechnologies: string[];
}

const CAPABILITIES: CapabilityCategory[] = [
  {
    id: 'icu-care',
    label: 'Critical Care & ICU Infrastructure',
    icon: HeartPulse,
    tagline: 'Life-Support Ventilation & Neonatal Ecosystems',
    description:
      'Turnkey setup of tertiary-care ICUs, HDUs, and NICUs. We supply and support flagship turbine and compressed-gas mechanical ventilators, Optiflow high-flow therapy, and precision neonatal radiant warmers designed for continuous 24/7 bedside reliability.',
    highlightMetric: { value: '99.98%', label: 'Uptime Reliability Across 500+ Installed ICU Beds' },
    bulletPoints: [
      'Adult, Paediatric & Micro-Tidal Neonatal ICU Ventilators (Swiss CMOSens Micro-Flow)',
      'F&P Optiflow+ High-Flow Nasal Cannula (HFNC) with real-time FiO2 & SpO2 tracking',
      'Advanced neonatal radiant warmers with micro-controller quartz heating & phototherapy',
      'Central telemetry patient monitors with arrhythmia diagnostics and wireless central nurse station',
    ],
    keyTechnologies: ['Swiss CMOSens Sensors', 'Turbine Micro-Blowers', 'Optiflow+ Technology', 'Central Telemetry'],
  },
  {
    id: 'ot-systems',
    label: 'Operation Theatre & Surgical Optics',
    icon: Stethoscope,
    tagline: 'Shadowless Lighting, 4K Optics & Surgical Suites',
    description:
      'Engineering modular surgical suites and modern operating rooms. Featuring 5-petal multi-lens shadowless LED surgical lights, surgical mobile C-Arms, wireless 1080p endoscopy camera systems, and titanium-reinforced surgical instrumentation.',
    highlightMetric: { value: '160k Lux', label: 'Shadowless Deep-Cavity Surgical Illumination' },
    bulletPoints: [
      'Ceiling-mounted 5-petal LED surgical lights with 160,000 Lux deep-cavity optics & Endo ambient mode',
      'High-frequency mobile surgical C-Arm fluoroscopy for trauma, spine, and ortho interventions',
      'Ultra-sensitive CMOS wireless endoscopy camera systems with universal optical couplers',
      'Micro-milled tungsten carbide (TC) scissors, needle holders, and DIN sterilization container systems',
    ],
    keyTechnologies: ['5-Petal LED Optics', 'CRI Ra ≥ 96 German LEDs', '40kHz Pulsed Fluoroscopy', 'DIN 58953 Sterilization'],
  },
  {
    id: 'biomedical-support',
    label: 'Biomedical Engineering & Lifecycle Care',
    icon: Wrench,
    tagline: '24/7 Clinical Support, Calibration & Ready Spares',
    description:
      'Medical equipment is only as dependable as the engineers behind it. Our dedicated biomedical engineering division delivers on-site calibration, preventive maintenance contracts (AMC/CMC), and immediate spare-parts availability across Chhattisgarh.',
    highlightMetric: { value: '< 2 Hours', label: 'Average Emergency On-Site Response Time' },
    bulletPoints: [
      'NABL-traceable digital calibration for ventilators, patient monitors, and volumetric syringe drivers',
      'Immediate emergency standby backup units during scheduled hospital maintenance',
      'Comprehensive on-site doctor, nursing, and biomedical technician clinical operation training',
      'Genuine OEM spare parts, exhalation valves, bacterial filters, and autoclavable patient circuits in stock',
    ],
    keyTechnologies: ['Sub-Micron Calibration', 'NABL Traceability', '24/7 On-Call Engineers', 'Ready Emergency Stock'],
  },
];


const STATS = [
  { value: '500+', label: 'Healthcare Facilities', subtext: 'Trust Criti Care across Chhattisgarh' },
  { value: '< 2 hrs', label: 'Emergency Response', subtext: 'Dedicated regional service engineers' },
  { value: '100%', label: 'Certified Genuine OEM', subtext: 'Direct factory warranty & genuine spares' },
  { value: '24 / 7', label: 'Clinical Uptime Support', subtext: 'Continuous patient safety assurance' },
];

export const WhyCiritiCare: React.FC<WhyCiritiCareProps> = ({ onOpenEnquiry }) => {
  const [activeTabId, setActiveTabId] = useState<string>('icu-care');

  const activeCapability = CAPABILITIES.find((c) => c.id === activeTabId) || CAPABILITIES[0];

  return (
    <section
      id="why-us"
      className="py-24 sm:py-32 bg-white text-slate-900 relative overflow-hidden scroll-mt-16 select-none"
    >
      {/* Subtle ambient lighting without boxes or boundaries */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 w-[900px] h-[350px] bg-sky-100/50 blur-[130px] rounded-full -z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 right-10 w-[500px] h-[300px] bg-teal-100/40 blur-[110px] rounded-full -z-10"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── 1. HEADER: CLEAN EDITORIAL TYPOGRAPHY WITH SMOOTH MOTION ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-3xl mx-auto mb-16 sm:mb-20"
        >
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-cyan-800 font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600 animate-pulse" />
            <span>CRITICAL CARE &amp; SURGICAL INFRASTRUCTURE LEADERSHIP</span>
          </div>

          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 font-display leading-[1.08]">
            Why Criti Care<span className="text-cyan-600">.</span>
          </h2>

          <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Trusted by over <span className="font-semibold text-slate-900">500+ healthcare institutions across Chhattisgarh</span>. We don’t just supply equipment — we engineer, calibrate, and support the life-saving technology your surgeons and clinicians rely on every day.
          </p>
        </motion.div>

        {/* ── 2. KEY METRICS: CONTAINER-FREE FLOATING NUMBERS WITH MOTION ── */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.1 },
            },
          }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12 pb-16 mb-20 border-b border-slate-100"
        >
          {STATS.map((stat, idx) => (
            <motion.div
              key={idx}
              variants={{
                hidden: { opacity: 0, y: 18 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
              }}
              whileHover={{ y: -4 }}
              className="flex flex-col items-center sm:items-start text-center sm:text-left transition-transform duration-200"
            >
              <span className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 font-display">
                <span className="bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-800 bg-clip-text text-transparent">
                  {stat.value}
                </span>
              </span>
              <span className="mt-2 text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                {stat.label}
              </span>
              <span className="mt-1 text-xs text-slate-500 leading-snug">
                {stat.subtext}
              </span>
            </motion.div>
          ))}
        </motion.div>

        {/* ── 3. INTERACTIVE CAPABILITY MATRIX: CLEAN MOTION TABS (NO BOX CONTAINERS) ── */}
        <div className="mb-24">
          {/* Motion Tab Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-12">
            {CAPABILITIES.map((cap) => {
              const TabIcon = cap.icon;
              const isActive = activeTabId === cap.id;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => setActiveTabId(cap.id)}
                  className={`relative px-4 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 flex items-center gap-2 cursor-pointer outline-none ${
                    isActive ? 'text-slate-950' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activePillUnderline"
                      className="absolute inset-0 rounded-full bg-slate-100 -z-10"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                  <TabIcon className={`w-4 h-4 ${isActive ? 'text-cyan-700' : 'text-slate-400'}`} />
                  <span>{cap.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Tab Content Panel (Floats cleanly directly on white canvas) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCapability.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start"
            >
              {/* Left Column: Editorial Description & Key Metric */}
              <div className="lg:col-span-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono tracking-widest uppercase text-cyan-700 font-bold">
                    {activeCapability.tagline}
                  </span>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 font-display leading-tight">
                    {activeCapability.label}
                  </h3>
                  <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                    {activeCapability.description}
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100">
                  <div className="text-2xl sm:text-3xl font-black text-cyan-800 font-display">
                    {activeCapability.highlightMetric.value}
                  </div>
                  <div className="text-xs font-medium text-slate-500 mt-1">
                    {activeCapability.highlightMetric.label}
                  </div>
                </div>

                {onOpenEnquiry && (
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => onOpenEnquiry(activeCapability.label)}
                      className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 hover:text-cyan-700 transition-colors group cursor-pointer"
                    >
                      <span>Inquire About {activeCapability.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Key Capabilities & Technology Pills */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-4">
                  {activeCapability.bulletPoints.map((point, pIdx) => (
                    <motion.div
                      key={pIdx}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: pIdx * 0.08, duration: 0.3 }}
                      className="flex items-start gap-3.5"
                    >
                      <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-cyan-700">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </div>
                      <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                        {point}
                      </p>
                    </motion.div>
                  ))}
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <span className="text-xs font-mono uppercase text-slate-400 font-semibold block mb-3">
                    Certified Medical Technologies Included:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeCapability.keyTechnologies.map((tech, tIdx) => (
                      <span
                        key={tIdx}
                        className="px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200/60"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>


        {/* ── 5. CLEAN MINIMAL CTA: DIRECT CONTACT BANNER (NO BULKY BOX) ── */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5 }}
          className="mt-24 pt-12 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6"
        >
          <div>
            <h4 className="text-xl sm:text-2xl font-bold text-slate-900 font-display">
              Equip Your Hospital with Criti Care
            </h4>
            <p className="text-sm text-slate-600 mt-1">
              Connect directly with our senior biomedical engineers for equipment planning and hospital quotations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {onOpenEnquiry && (
              <button
                type="button"
                onClick={() => onOpenEnquiry('Why Criti Care Consultation')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
              >
                <span>Request Equipment Consultation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
