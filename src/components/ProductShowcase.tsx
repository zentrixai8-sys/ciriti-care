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
  MessageSquare,
  FileText,
  Download,
} from 'lucide-react';
import { Instrument, PRODUCTS, CATEGORIES } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';
import { playSurgicalRatchetClick, playDoctorMonitorBeep } from '../utils/surgicalAudio';
import { BrochureDownloadModal } from './BrochureDownloadModal';
import { ProductServiceCarousel3D } from './ProductServiceCarousel3D';

// ── Authentic Medical Equipment Images ──
import otSuiteImg from '../assets/products/robotic_integrated_ot_suite.jpg';
import endoscopyImg from '../assets/products/video_endoscopy_ultrasound_tower.jpg';
import ultrasoundImg from '../assets/products/acuson_automated_breast_ultrasound.jpg';
import cathLabImg from '../assets/products/hybrid_cath_lab_c_arm_suite.jpg';
import cArmImg from '../assets/products/mobile_c_arm_surgical_suite.jpg';
import biomedicalImg from '../assets/products/biomedical_calibration_workstation.jpg';
import cventImg from '../assets/products/cardiolabs_cvent1200t_ventilator_real.png';
import airvo3Img from '../assets/products/airvo3_device_real.jpg';
import cpapImg from '../assets/products/fp_950_bubble_cpap_system.jpg';
import cms8000Img from '../assets/products/contec_cms8000_patient_monitor.jpg';
import otLightImg from '../assets/products/medinain_flare_double_dome_light.jpg';
import pumpImg from '../assets/products/pt_volux_infusion_pump.jpg';
import brioventImg from '../assets/products/briovent_r2_icu_ventilator_real.webp';
import l108Img from '../assets/products/l108_turbine_icu_ventilator_real.jpg';
import neuflowImg from '../assets/products/neuflow_85_neonatal_ventilator.jpg';
import airvo2Img from '../assets/products/airvo2_hfnc_device_real.webp';
import mr850Img from '../assets/products/mr850_heated_humidifier.jpg';
import neopuffImg from '../assets/products/neopuff_infant_resuscitator.jpg';
import zealImg from '../assets/products/zeal_radiant_warmer.jpg';
import bt350Img from '../assets/products/bistos_bt350_fetal_monitor.jpg';
import yonkerImg from '../assets/products/yonker_yk8000c_monitor.jpg';
import cms5100Img from '../assets/products/contec_cms5100_patient_monitor.jpg';
import ecg300gImg from '../assets/products/contec_ecg300g_machine.jpg';
import sumitCamImg from '../assets/products/sumit_wireless_endoscopy_camera.jpg';
import crestPumpImg from '../assets/products/crest_syringe_infusion_pump.webp';
import { downloadInstantBrochure } from '../utils/brochurePdfGenerator';


interface ProductShowcaseProps {
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
  trayProductIds?: string[];
  onNavigateToProducts?: () => void;
}

// ── DISCOVER ALL PRODUCTS SHOWCASE ITEMS ──
interface DiscoverItem {
  id: string;
  productId: string;
  categoryId: string;
  name: string;
  subtitle: string;
  image: string;
  tag: string;
  primaryMetric: { label: string; value: string };
  specsPreview: string[];
}

const DISCOVER_ITEMS: DiscoverItem[] = [
  {
    id: 'disc-cvent',
    productId: 'cardiolabs-cvent-1200t-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Cardiolabs Cvent-1200T',
    subtitle: 'High-End Adult, Paediatric & Neonatal ICU Ventilator',
    image: cventImg,
    tag: 'Flagship ICU',
    primaryMetric: { label: 'Tidal Volume', value: '2 - 2000 ml' },
    specsPreview: ['Swiss CMOSens Sensors', 'Heated Exhalation Valve', 'AF-12 Air Compressor'],
  },
  {
    id: 'disc-briovent',
    productId: 'briovent-r2-icu-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Briovent R2 Turbine ICU',
    subtitle: '15.6" Blower-Driven ICU Ventilator (No Air Line Required)',
    image: brioventImg,
    tag: 'Turbine ICU',
    primaryMetric: { label: 'Peak Flow', value: '210 L/min' },
    specsPreview: ['15.6" Capacitive Touch', 'Zero Compressor Needed', '60 L/min Leak Comp'],
  },
  {
    id: 'disc-l108',
    productId: 'l108-turbine-icu-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Life Line Biz L 108',
    subtitle: 'Compact Turbine Mechanical ICU & Transport Ventilator',
    image: l108Img,
    tag: 'Compact ICU',
    primaryMetric: { label: 'Turbine', value: 'Micro-Blower' },
    specsPreview: ['Invasive & NIV Modes', 'Real-Time PV Loops', 'Integrated HFNC Mode'],
  },
  {
    id: 'disc-neuflow',
    productId: 'neuflow-85-neonatal-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Neuflow 85 Neonatal',
    subtitle: 'High-Frequency Oscillatory & Conventional Neonatal Ventilator',
    image: neuflowImg,
    tag: 'Neonatal ICU',
    primaryMetric: { label: 'HFO Freq', value: 'Up to 20 Hz' },
    specsPreview: ['Sub-Milliliter Tidal Delivery', 'Proximal Flow Sensor', 'Active Exhalation'],
  },
  {
    id: 'disc-airvo3',
    productId: 'fp-airvo3-highflow-system',
    categoryId: 'respiratory-hfnc',
    name: 'F&P Airvo 3 High-Flow',
    subtitle: 'Optiflow Nasal High-Flow Therapy with Integrated Battery',
    image: airvo3Img,
    tag: 'Respiratory HFNC',
    primaryMetric: { label: 'Flow Range', value: '2 - 70 L/min' },
    specsPreview: ['Integrated Lithium Battery', 'Real-time FiO2 & SpO2', 'Optiflow+ Technology'],
  },
  {
    id: 'disc-airvo2',
    productId: 'fp-airvo2-system',
    categoryId: 'respiratory-hfnc',
    name: 'F&P Airvo 2 System',
    subtitle: 'Heated Humidified High-Flow Nasal Cannula System',
    image: airvo2Img,
    tag: 'HFNC Therapy',
    primaryMetric: { label: 'Flow Generator', value: '2 - 60 L/min' },
    specsPreview: ['Integrated Flow Generator', 'Heated Breathing Tube', 'Adjustable Temp & Flow'],
  },
  {
    id: 'disc-mr850',
    productId: 'fp-mr850-heated-humidifier',
    categoryId: 'respiratory-hfnc',
    name: 'F&P MR850 Humidifier',
    subtitle: 'Gold-Standard Active Respiratory Humidification System',
    image: mr850Img,
    tag: 'Active Humidifier',
    primaryMetric: { label: 'Therapy', value: 'Invasive & NIV' },
    specsPreview: ['Dual Temp Probes', 'Condensation Control', 'Universal Ventilator Adapt'],
  },
  {
    id: 'disc-cpap',
    productId: 'fp-950-bubble-cpap-system',
    categoryId: 'neonatal-nicu',
    name: 'F&P 950 Bubble CPAP',
    subtitle: 'Gentle Neonatal Non-Invasive Respiratory System',
    image: cpapImg,
    tag: 'NICU Care',
    primaryMetric: { label: 'Humidification', value: 'Heated Active' },
    specsPreview: ['Bubble Generator Probe', 'Minimizes WOB Work of Breathing', 'Neonatal Circuits'],
  },
  {
    id: 'disc-neopuff',
    productId: 'fp-neopuff-infant-resuscitator',
    categoryId: 'neonatal-nicu',
    name: 'F&P Neopuff Resuscitator',
    subtitle: 'T-Piece Infant Resuscitator with Precise PIP/PEEP Control',
    image: neopuffImg,
    tag: 'Neonatal Care',
    primaryMetric: { label: 'Pressure', value: 'Accurate PIP' },
    specsPreview: ['Protects Fragile Lungs', 'Accurate Manometer', 'Gas-Powered Portable'],
  },
  {
    id: 'disc-zeal',
    productId: 'zeal-series-4000-infant-warmer',
    categoryId: 'neonatal-nicu',
    name: 'Zeal Series 4000 Warmer',
    subtitle: 'Microprocessor Radiant Infant Warmer with Ceramic Emitter',
    image: zealImg,
    tag: 'Infant Warmer',
    primaryMetric: { label: 'Heating', value: 'Ceramic Quartz' },
    specsPreview: ['Microprocessor Servo Control', 'Tilting Bassinet Table', 'APGAR Timer & LED Light'],
  },
  {
    id: 'disc-bt350',
    productId: 'bistos-bt350-fetal-monitor',
    categoryId: 'neonatal-nicu',
    name: 'BISTOS BT-350 Monitor',
    subtitle: 'Advanced Fetal & Maternal Monitor with 7" Color Screen',
    image: bt350Img,
    tag: 'Fetal Monitor',
    primaryMetric: { label: 'Screen', value: '7" Color TFT' },
    specsPreview: ['Dual Doppler Ultrasound', 'TOCO Contraction Probe', 'Built-in Thermal Printer'],
  },
  {
    id: 'disc-cms8000',
    productId: 'contec-cms8000-patient-monitor',
    categoryId: 'patient-monitoring',
    name: 'CONTEC CMS8000 Monitor',
    subtitle: '12.1" Multi-Parameter Hospital ICU Patient Monitor',
    image: cms8000Img,
    tag: 'Patient Vitals',
    primaryMetric: { label: 'Display', value: '12.1" Color LCD' },
    specsPreview: ['ECG, SpO2, NIBP, RESP, TEMP', 'Arrhythmia Telemetry', 'Central Station Link'],
  },
  {
    id: 'disc-yonker',
    productId: 'yonker-yk8000c-patient-monitor',
    categoryId: 'patient-monitoring',
    name: 'Yonker YK-8000C Monitor',
    subtitle: 'Multi-Parameter Bedside ICU Vital Signs Monitor',
    image: yonkerImg,
    tag: 'Multipara Vitals',
    primaryMetric: { label: 'Parameters', value: '6-Lead Multipara' },
    specsPreview: ['ST Segment & Arrhythmia', 'High-Res Screen Display', 'Comprehensive Audio Alarms'],
  },
  {
    id: 'disc-cms5100',
    productId: 'contec-cms5100-patient-monitor',
    categoryId: 'patient-monitoring',
    name: 'CONTEC CMS5100 Monitor',
    subtitle: 'Compact Spot-Check & Triage Vital Signs Monitor',
    image: cms5100Img,
    tag: 'Triage Monitor',
    primaryMetric: { label: 'Triage', value: 'NIBP + SpO2 + PR' },
    specsPreview: ['Rapid Spot-Check Measurement', 'Large Bold LED Display', 'Long-Life Li-ion Battery'],
  },
  {
    id: 'disc-ecg300g',
    productId: 'contec-ecg300g-machine',
    categoryId: 'cardiac-ecg',
    name: 'CONTEC ECG 300G Machine',
    subtitle: 'Digital 3-Channel 12-Lead Electrocardiograph System',
    image: ecg300gImg,
    tag: 'Digital ECG',
    primaryMetric: { label: 'Channels', value: '3-Channel 12-Lead' },
    specsPreview: ['Auto Analysis & Measurement', 'High-Speed Thermal Print', 'Digital AC/EMG Filters'],
  },
  {
    id: 'disc-ot-light',
    productId: 'medinain-flare-double-dome-light',
    categoryId: 'ot-surgical-systems',
    name: 'MEDINAIN Flare 707 LED',
    subtitle: 'Ceiling Double Dome Surgical Operating Theatre Lights',
    image: otLightImg,
    tag: 'Surgical Lighting',
    primaryMetric: { label: 'Intensity', value: '160,000 Lux' },
    specsPreview: ['Double Dome LED Optics', 'Shadowless Deep Cavity', 'Endo Ambient Mode'],
  },
  {
    id: 'disc-sumit-camera',
    productId: 'sumit-full-hd-wireless-endoscopy-camera',
    categoryId: 'ot-surgical-systems',
    name: 'Sumit Wireless Endoscopy',
    subtitle: 'Full HD Wireless Medical Endoscopy Camera System',
    image: sumitCamImg,
    tag: 'Endoscopy Optics',
    primaryMetric: { label: 'Resolution', value: '1080p Full HD' },
    specsPreview: ['High-Sensitivity CMOS Sensor', 'Wireless Video Transmitter', 'Universal C-Mount Coupler'],
  },
  {
    id: 'disc-ot-suite',
    productId: 'robotic-integrated-ot-suite',
    categoryId: 'ot-surgical-systems',
    name: 'Smart Robotic OT Suite',
    subtitle: 'Integrated Modular Operating Room & Robotic Arms',
    image: otSuiteImg,
    tag: 'Robotic Surgery',
    primaryMetric: { label: 'Cleanroom', value: 'ISO Class 5' },
    specsPreview: ['Robotic Articulated Arms', 'Ceiling Laminar Airflow', 'Antimicrobial Glass Walls'],
  },
  {
    id: 'disc-endoscopy',
    productId: 'video-endoscopy-ultrasound-tower',
    categoryId: 'ot-surgical-systems',
    name: 'Video Endoscopy Tower',
    subtitle: 'Complete Clinical GI & Endosonography Tower System',
    image: endoscopyImg,
    tag: 'Endoscopy & EUS',
    primaryMetric: { label: 'Optics', value: 'Full HD & Xenon' },
    specsPreview: ['EUS Ultrasound Processor', '300W Xenon Cold Light', '4-Tier Medical Trolley'],
  },
  {
    id: 'disc-ultrasound',
    productId: 'acuson-automated-breast-ultrasound',
    categoryId: 'ot-surgical-systems',
    name: 'Siemens ACUSON S2000',
    subtitle: 'Automated 3D Volume Breast Ultrasound Workstation',
    image: ultrasoundImg,
    tag: 'Radiology 3D',
    primaryMetric: { label: 'Acuity', value: '3D Volumetric' },
    specsPreview: ['15.4 cm Widefield Transducer', 'Coronal Plane MPR', 'Articulated Balance Arm'],
  },
  {
    id: 'disc-cath-lab',
    productId: 'hybrid-cath-lab-carm-suite',
    categoryId: 'ot-surgical-systems',
    name: 'Hybrid Cath Lab Suite',
    subtitle: 'Robotic C-Arm Interventional Fluoroscopy & Angiography',
    image: cathLabImg,
    tag: 'Cath Lab',
    primaryMetric: { label: 'Imaging', value: 'High-Speed DSA' },
    specsPreview: ['Ceiling Robotic C-Arm', 'Carbon Fiber Float Table', 'Integrated OR Pendants'],
  },
  {
    id: 'disc-c-arm',
    productId: 'mobile-carm-surgical-suite',
    categoryId: 'ot-surgical-systems',
    name: 'Mobile Surgical C-Arm',
    subtitle: 'High-Frequency Fluoroscopy & Trauma OT Workstation',
    image: cArmImg,
    tag: 'Trauma & Ortho',
    primaryMetric: { label: 'Generator', value: '40kHz Pulsed' },
    specsPreview: ['130° Orbital Rotation', 'Dual Anti-Glare Medical LCDs', 'Laser Target Pointer'],
  },
  {
    id: 'disc-pump',
    productId: 'plenumtek-pt-volux-infusion-pump',
    categoryId: 'infusion-biomedical',
    name: 'Plenumtek PT-Volux Pump',
    subtitle: 'High-Precision Electronic Volumetric Infusion System',
    image: pumpImg,
    tag: 'Infusion Tech',
    primaryMetric: { label: 'Accuracy', value: '±2% Volumetric' },
    specsPreview: ['Dose Rate Calculator', 'Anti-Free Flow Protection', 'Dual CPU Safety'],
  },
  {
    id: 'disc-biomedical',
    productId: 'biomedical-calibration-workstation',
    categoryId: 'infusion-biomedical',
    name: 'Biomedical Workstation',
    subtitle: 'Precision Calibration & Dynamic Balancing Console',
    image: biomedicalImg,
    tag: 'Calibration',
    primaryMetric: { label: 'Calibration', value: '±0.001 mm' },
    specsPreview: ['Sub-Micron Optical Vision', 'Dynamic Balancing Spindle', 'Thermal Report Printer'],
  },
  {
    id: 'disc-crest-pump',
    productId: 'crest-syringe-infusion-pump',
    categoryId: 'infusion-biomedical',
    name: 'Crest Syringe Pump',
    subtitle: 'Micro-Flow Electronic Syringe Infusion Driver',
    image: crestPumpImg,
    tag: 'Syringe Driver',
    primaryMetric: { label: 'Flow Rate', value: '0.1 - 1500 ml/h' },
    specsPreview: ['Universal Syringe Auto-Detect', 'Dual Microprocessor Control', 'Multi-Level Occlusion Alarm'],
  },
];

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
  const [selectedBrochureProduct, setSelectedBrochureProduct] = useState<Instrument | null>(null);
  const [isBrochureModalOpen, setIsBrochureModalOpen] = useState<boolean>(false);

  const handleOpenBrochure = (prod: Instrument) => {
    playDoctorMonitorBeep();
    downloadInstantBrochure(prod);
    setSelectedBrochureProduct(prod);
    setIsBrochureModalOpen(true);
  };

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
                <span>CORE SURGICAL ARSENAL &amp; 3D SYSTEMS ({DISCOVER_ITEMS.length} CERTIFIED SYSTEMS)</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white font-display">
                DISCOVER OUR SURGICAL INSTRUMENTS<span className="text-amber-400">.</span>
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                From micro-vascular scissors to robotic OT suites, 4K endoscopy towers, and DIN sterilization containers — click any product below to inspect full clinical details or download official PDF brochures.
              </p>
            </div>

            {onNavigateToProducts && (
              <button
                type="button"
                onClick={onNavigateToProducts}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur-md transition-all cursor-pointer shadow-md hover:scale-105 shrink-0"
              >
                <span>View Full Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* 3D Octagonal Rotating Cylinder (Framer Service_section Replica) */}
          <div className="relative rounded-3xl bg-[#06060f]/90 border border-slate-800 shadow-2xl p-4 sm:p-8 overflow-hidden">
            <ProductServiceCarousel3D
              products={PRODUCTS.slice(0, 8)}
              onViewDetails={onViewDetails}
              onEnquireNow={onEnquireNow}
              onAddToTray={onAddToTray}
              onOpenBrochure={handleOpenBrochure}
              trayProductIds={trayProductIds}
              cardDepth={410}
              autoPlaySpeed={4000}
            />
          </div>

          {/* Quick Counter */}
          <div className="mt-8 text-center text-xs font-mono text-slate-400">
            3D Rotating Equipment Cylinder · Auto-rotates every 4s · Hover to inspect or click cards for full specs
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 2: 3D SURGICAL EXPERIENCE & DIRECT CATALOG PORTAL
          ══════════════════════════════════════════════════════════════════ */}
      <section className="py-20 sm:py-28 bg-gradient-to-b from-[#071326] via-[#0b1b36] to-[#061021] text-white border-t border-slate-800 relative overflow-hidden">
        {/* Spatial 3D Ambient Tech Grid */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-cyan-500/10 rounded-full blur-[160px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          
          <div className="max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-widest uppercase text-amber-400 bg-amber-500/15 border border-amber-400/40 px-4 py-1.5 rounded-full mb-6 shadow-[0_0_24px_rgba(245,158,11,0.25)]">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>EXPLORE ALL 25 CERTIFIED SURGICAL SYSTEMS</span>
            </div>

            <h3 className="text-3xl sm:text-5xl md:text-6xl font-black uppercase text-white font-display tracking-tight leading-tight">
              INTERACTIVE SURGICAL CATALOGUE<span className="text-amber-400">.</span>
            </h3>

            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Explore our comprehensive range of ICU ventilators, high-flow nasal cannula systems, patient monitors, neonatal warmers, LED surgical lights, and volumetric infusion pumps.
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
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleDiscoverClick(cat.id)}
                    className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400 text-xs font-bold text-slate-200 hover:text-white transition-all hover:scale-105 flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <span>{cat.name}</span>
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded border border-amber-400/20">
                      {cat.instrumentCount}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Brochure Lead Capture & Download PDF Modal */}
      <BrochureDownloadModal
        product={selectedBrochureProduct}
        isOpen={isBrochureModalOpen}
        onClose={() => setIsBrochureModalOpen(false)}
      />
    </div>
  );
};

