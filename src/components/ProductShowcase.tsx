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
} from 'lucide-react';
import { Instrument, PRODUCTS, CATEGORIES } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';
import { playSurgicalRatchetClick, playDoctorMonitorBeep } from '../utils/surgicalAudio';

// ── Authentic PDF Medical Equipment Images ──
import otSuiteImg from '../assets/products/robotic_integrated_ot_suite.jpg';
import endoscopyImg from '../assets/products/video_endoscopy_ultrasound_tower.jpg';
import ultrasoundImg from '../assets/products/acuson_automated_breast_ultrasound.jpg';
import cathLabImg from '../assets/products/hybrid_cath_lab_c_arm_suite.jpg';
import cArmImg from '../assets/products/mobile_c_arm_surgical_suite.jpg';
import biomedicalImg from '../assets/products/biomedical_calibration_workstation.jpg';
import cvent1200tImg from '../assets/products/cardiolabs_cvent1200t_3d_render.jpg';
import cms8000Img from '../assets/products/contec_cms8000_patient_monitor.jpg';
import airvo3Img from '../assets/products/fisher_paykel_airvo3_system.jpg';
import bt350Img from '../assets/products/bistos_bt350_fetal_monitor.jpg';
import ecg300gImg from '../assets/products/contec_ecg300g_machine.jpg';
import cms5100Img from '../assets/products/contec_cms5100_patient_monitor.jpg';
import brioventImg from '../assets/products/briovent_r2_icu_ventilator.jpg';
import l108Img from '../assets/products/l108_turbine_icu_ventilator.jpg';
import neuflowImg from '../assets/products/neuflow_85_neonatal_ventilator.jpg';
import airvo2Img from '../assets/products/airvo2_high_flow_system.jpg';
import fp950Img from '../assets/products/fp_950_bubble_cpap_system.jpg';
import mr850Img from '../assets/products/mr850_heated_humidifier.jpg';
import neopuffImg from '../assets/products/neopuff_infant_resuscitator.jpg';
import yonkerImg from '../assets/products/yonker_yk8000c_monitor.jpg';
import medinainImg from '../assets/products/medinain_flare_double_dome_light.jpg';
import sumitCamImg from '../assets/products/sumit_wireless_endoscopy_camera.jpg';
import ptVoluxImg from '../assets/products/pt_volux_infusion_pump.jpg';
import zealImg from '../assets/products/zeal_radiant_warmer.jpg';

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
    id: 'disc-cvent1200t',
    productId: 'cardiolabs-cvent-1200t-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Cardiolabs Cvent-1200T Ventilator',
    subtitle: 'Adult-Paediatric-Neonatal ICU Mechanical Ventilator',
    image: cvent1200tImg,
    tag: 'ICU Critical Care',
    primaryMetric: { label: 'Tidal Range', value: '2ml – 2000ml' },
    specsPreview: ['Swiss CMOSens Sensor', '12.1" Touchscreen 3 Loops', '134°C Autoclavable Valve'],
  },
  {
    id: 'disc-briovent',
    productId: 'briovent-r2-icu-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Briovent R2 Turbine ICU Ventilator',
    subtitle: 'Life Line Biz 15.6" Touchscreen Intensive Care System',
    image: brioventImg,
    tag: 'Turbine ICU',
    primaryMetric: { label: 'Peak Flow', value: '210 L/min' },
    specsPreview: ['15.6" Intuitive Touchscreen', 'Invasive & Non-Invasive Modes', '60 L/min Leak Compensation'],
  },
  {
    id: 'disc-l108',
    productId: 'l108-turbine-icu-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Life Line Biz L 108 Ventilator',
    subtitle: 'Turbine-Driven Adult, Paediatric & Infant Ventilator',
    image: l108Img,
    tag: 'Turbine ICU',
    primaryMetric: { label: 'Turbine Blower', value: 'Compressor-Free' },
    specsPreview: ['Micro-Turbine Engine', 'Lung Protective Algorithms', 'Integrated HFNC Mode'],
  },
  {
    id: 'disc-neuflow',
    productId: 'neuflow-85-neonatal-ventilator',
    categoryId: 'icu-ventilators',
    name: 'Neuflow 85 Neonatal Ventilator',
    subtitle: 'Specialized Non-Invasive Neonatal & Paediatric System',
    image: neuflowImg,
    tag: 'NICU Ventilation',
    primaryMetric: { label: 'Trigger', value: '0.1 L/min Micro' },
    specsPreview: ['nCPAP, NIPPV, SNIPPV & HFNC', 'Electronic FiO2 Blender', 'Safe Lung Pressure Control'],
  },
  {
    id: 'disc-airvo3',
    productId: 'fp-airvo3-highflow-system',
    categoryId: 'respiratory-hfnc',
    name: 'F&P Airvo 3 High-Flow System',
    subtitle: 'Optiflow Nasal Cannula with Integrated Battery',
    image: airvo3Img,
    tag: 'HFNC Respiratory',
    primaryMetric: { label: 'Optiflow', value: '37°C / 60L' },
    specsPreview: ['Integrated Transport Battery', 'Touchscreen ROX Index', 'Optiflow+ / Junior 2'],
  },
  {
    id: 'disc-airvo2',
    productId: 'fp-airvo2-system',
    categoryId: 'respiratory-hfnc',
    name: 'Fisher & Paykel AIRVO 2 System',
    subtitle: 'High-Flow Nasal Cannula Therapy Workstation',
    image: airvo2Img,
    tag: 'HFNC Respiratory',
    primaryMetric: { label: 'Flow Range', value: '2 – 60 L/min' },
    specsPreview: ['AirSpiral Heated Breathing Tube', 'Integrated Ultrasonic FiO2', 'Optiflow+ Interface'],
  },
  {
    id: 'disc-mr850',
    productId: 'fp-mr850-heated-humidifier',
    categoryId: 'respiratory-hfnc',
    name: 'F&P MR850 Heated Humidifier',
    subtitle: 'Dual-Feedback Servo Respiratory Humidification System',
    image: mr850Img,
    tag: 'Active Humidification',
    primaryMetric: { label: 'Humidity', value: '44 mg/L at 37°C' },
    specsPreview: ['Dual-Feedback Algorithms', 'Invasive & Non-Invasive Modes', 'Universal Ventilator Mount'],
  },
  {
    id: 'disc-fp950',
    productId: 'fp-950-bubble-cpap-system',
    categoryId: 'neonatal-nicu',
    name: 'F&P 950 Bubble CPAP System',
    subtitle: 'Complete Neonatal Bubble CPAP with FlexiTrunk Interface',
    image: fp950Img,
    tag: 'Neonatal Bubble CPAP',
    primaryMetric: { label: 'Oscillation', value: '1–10 cmH2O' },
    specsPreview: ['F&P 950 Heated Humidifier', 'FlexiTrunk Nasal Interface', 'Preterm RDS Lung Support'],
  },
  {
    id: 'disc-neopuff',
    productId: 'fp-neopuff-infant-resuscitator',
    categoryId: 'neonatal-nicu',
    name: 'F&P Neopuff Infant Resuscitator',
    subtitle: 'Gas-Powered Precision T-Piece Resuscitation Unit',
    image: neopuffImg,
    tag: 'Neonatal Resuscitation',
    primaryMetric: { label: 'Pressure Control', value: 'Controlled PIP/PEEP' },
    specsPreview: ['Controlled PIP & Consistent PEEP', 'Max Pressure Relief Safety', 'ILCOR/NRP Compliant'],
  },
  {
    id: 'disc-zeal',
    productId: 'zeal-series-4000-infant-warmer',
    categoryId: 'neonatal-nicu',
    name: 'Zeal Series 4000 Infant Warmer',
    subtitle: 'Microprocessor Radiant Warmer with Servo Control',
    image: zealImg,
    tag: 'NICU Radiant Warmer',
    primaryMetric: { label: 'Servo Control', value: 'Dual Skin Probes' },
    specsPreview: ['Ceramic Parabolic Heater', 'Motorized Trendelenburg Tilt', 'Integrated APGAR Timer'],
  },
  {
    id: 'disc-bt350',
    productId: 'bistos-bt350-fetal-monitor',
    categoryId: 'neonatal-nicu',
    name: 'BISTOS BT-350 Fetal Monitor',
    subtitle: 'Dual-Doppler Obstetric CTG Workstation',
    image: bt350Img,
    tag: 'Obstetric CTG',
    primaryMetric: { label: 'Display', value: '7" Color LCD' },
    specsPreview: ['Dual Waterproof Probes (IPX8)', 'Automated CTG Interpretation', '150mm Z-Fold Printer'],
  },
  {
    id: 'disc-cms8000',
    productId: 'contec-cms8000-patient-monitor',
    categoryId: 'patient-monitoring',
    name: 'CONTEC CMS8000 Patient Monitor',
    subtitle: '12.1" Multi-Parameter Vital Signs Telemetry Workstation',
    image: cms8000Img,
    tag: 'Vital Signs Telemetry',
    primaryMetric: { label: 'Waveforms', value: '8 Channels' },
    specsPreview: ['12.1" Color TFT LCD', '7-Lead ECG & Arrhythmia', 'Fanless Anti-Infection'],
  },
  {
    id: 'disc-yonker',
    productId: 'yonker-yk8000c-patient-monitor',
    categoryId: 'patient-monitoring',
    name: 'Yonker YK-8000C Patient Monitor',
    subtitle: '12.1" Multi-Parameter Bedside Telemetry Station',
    image: yonkerImg,
    tag: 'Vital Signs Telemetry',
    primaryMetric: { label: 'NIBP Trends', value: '1,000 Groups' },
    specsPreview: ['12.1" Color TFT Screen', 'ST & Arrhythmia Detection', 'OxyCRG Neonatal Dynamic View'],
  },
  {
    id: 'disc-cms5100',
    productId: 'contec-cms5100-patient-monitor',
    categoryId: 'patient-monitoring',
    name: 'CONTEC CMS5100 Vital Monitor',
    subtitle: 'Compact Ambulance & Ward Vital Signs Monitor',
    image: cms5100Img,
    tag: 'Vital Signs Triage',
    primaryMetric: { label: 'Weight', value: '1.6 kg Mobile' },
    specsPreview: ['Bright LED Tube + 2.8" LCD', 'NIBP, SpO2, PR & TEMP', '78,000 SpO2 Trends'],
  },
  {
    id: 'disc-ecg300g',
    productId: 'contec-ecg300g-machine',
    categoryId: 'cardiac-ecg',
    name: 'CONTEC ECG 300G Workstation',
    subtitle: 'Digital 3-Channel 12-Lead Electrocardiograph',
    image: ecg300gImg,
    tag: '12-Lead ECG',
    primaryMetric: { label: 'Recorder', value: '3-Channel Thermal' },
    specsPreview: ['Simultaneous 12-Lead Input', '3.5" Color LCD & Auto-Report', '1,000+ Case Memory'],
  },
  {
    id: 'disc-medinain',
    productId: 'medinain-flare-double-dome-light',
    categoryId: 'ot-surgical-systems',
    name: 'MEDINAIN Flare 707 LED OT Lights',
    subtitle: 'Double Dome Ceiling LED Surgical Operating Lights',
    image: medinainImg,
    tag: 'Surgical Lighting',
    primaryMetric: { label: 'Illuminance', value: '160,000+160,000 Lux' },
    specsPreview: ['CRI Ra ≥ 96, R9 ≥ 95', 'Quick Touch Digital Panel', 'Endo-Mode Laparoscopic Light'],
  },
  {
    id: 'disc-sumit',
    productId: 'sumit-full-hd-wireless-endoscopy-camera',
    categoryId: 'ot-surgical-systems',
    name: 'Sumit Full HD Wireless Endoscopy Camera',
    subtitle: '1080p Medical Endoscopy Camera System with 50X Zoom',
    image: sumitCamImg,
    tag: 'Wireless Endoscopy',
    primaryMetric: { label: 'Resolution', value: '1080p Full HD' },
    specsPreview: ['50X Optical Zoom EIS', '7 GBPS Wireless Transmission', '30m Range Zero Delay'],
  },
  {
    id: 'disc-ptvolux',
    productId: 'plenumtek-pt-volux-infusion-pump',
    categoryId: 'infusion-biomedical',
    name: 'Plenumtek PT-Volux Infusion Pump',
    subtitle: 'High-Precision Volumetric Peristaltic Infusion System',
    image: ptVoluxImg,
    tag: 'Infusion Technology',
    primaryMetric: { label: 'Accuracy', value: '±2% Micro-Calibrated' },
    specsPreview: ['Flow Rate 0.1 to 1200 ml/h', 'Ultrasonic Micro-Bubble Sensor', 'Anti-Bolus Occlusion Safety'],
  },
  {
    id: 'disc-ot-suite',
    productId: 'robotic-integrated-ot-suite',
    categoryId: 'ot-surgical-systems',
    name: 'Smart Robotic OT Suite',
    subtitle: 'Integrated Modular Operating Room & Robotic Arms',
    image: otSuiteImg,
    tag: 'Flagship OT',
    primaryMetric: { label: 'Illumination', value: '160,000 Lux' },
    specsPreview: ['Robotic Articulated Arms', 'Quad HD Telemetry Displays', 'Cleanroom Class 100'],
  },
  {
    id: 'disc-endoscopy',
    productId: 'video-endoscopy-ultrasound-tower',
    categoryId: 'ot-surgical-systems',
    name: 'Endoscopy & Ultrasound Tower',
    subtitle: '4K Ultra-HD Video Endoscopy System',
    image: endoscopyImg,
    tag: 'Medical Imaging',
    primaryMetric: { label: 'Video Engine', value: '4K Ultra-HD' },
    specsPreview: ['Dual High-Contrast Displays', 'Cold LED Illumination', 'DICOM 3.0 PACS Ready'],
  },
  {
    id: 'disc-ultrasound',
    productId: 'acuson-automated-breast-ultrasound',
    categoryId: 'ot-surgical-systems',
    name: '3D Automated Breast Ultrasound',
    subtitle: 'ABVS Volumetric Scanner with Articulated Arm',
    image: ultrasoundImg,
    tag: 'Diagnostic 3D',
    primaryMetric: { label: 'Volume Scan', value: '3D Volumetric' },
    specsPreview: ['Counter-Balanced Arm', 'Coronal Plane MPR', 'Dual Screen Console'],
  },
  {
    id: 'disc-cath-lab',
    productId: 'hybrid-cath-lab-carm-suite',
    categoryId: 'ot-surgical-systems',
    name: 'Hybrid Cath Lab Suite',
    subtitle: 'Robotic C-Arm Interventional Fluoroscopy',
    image: cathLabImg,
    tag: 'Cardiac Interventions',
    primaryMetric: { label: 'Angiography', value: 'High-Speed DSA' },
    specsPreview: ['Robotic Ceiling C-Arm', 'Carbon Fiber Float Table', 'Integrated OR Pendants'],
  },
  {
    id: 'disc-c-arm',
    productId: 'mobile-carm-surgical-suite',
    categoryId: 'ot-surgical-systems',
    name: 'Mobile Surgical C-Arm System',
    subtitle: 'High-Frequency Fluoroscopy & OT Workstation',
    image: cArmImg,
    tag: 'OR Fluoroscopy',
    primaryMetric: { label: 'Generator', value: '40kHz Pulsed' },
    specsPreview: ['130° Orbital Rotation', 'Dual Anti-Glare LCDs', 'Laser Target Pointer'],
  },
  {
    id: 'disc-biomedical',
    productId: 'biomedical-calibration-workstation',
    categoryId: 'infusion-biomedical',
    name: 'Biomedical Dynamic Workstation',
    subtitle: 'Precision Calibration & Dynamic Balancing Console',
    image: biomedicalImg,
    tag: 'Biomedical Depot',
    primaryMetric: { label: 'Calibration', value: '±0.001 mm' },
    specsPreview: ['Sub-Micron Optical Vision', 'Dynamic Balancing Spindle', 'Thermal Report Printer'],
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
              className={`py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${isInTray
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
            {DISCOVER_ITEMS.map((item) => {
              const product =
                PRODUCTS.find((p) => p.id === item.productId) ||
                PRODUCTS.find((p) => p.categoryId === item.categoryId);

              return (
                <div
                  key={item.id}
                  onMouseMove={handleCardTilt}
                  onMouseLeave={handleCardReset}
                  onClick={() => {
                    playDoctorMonitorBeep();
                    if (product) {
                      onViewDetails(product);
                    } else {
                      handleDiscoverClick(item.categoryId);
                    }
                  }}
                  className="card-3d-wrapper group relative flex-shrink-0 w-80 sm:w-92 h-[495px] cursor-pointer snap-start"
                >
                  <div className="card-3d-box relative w-full h-full rounded-2xl overflow-hidden border border-slate-700/80 hover:border-amber-400 bg-slate-950 shadow-2xl flex flex-col justify-between transition-colors duration-300">
                    {/* Specular 3D Glare */}
                    <div className="glare-3d" />

                    {/* 3D Floating Background Image */}
                    <div className="layer-3d-floating absolute inset-0 overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 brightness-90 group-hover:brightness-100"
                      />
                      {/* Dark Depth Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/20 pointer-events-none" />
                    </div>

                    {/* 3D Floating Top Badges */}
                    <div className="layer-3d-badge relative z-20 p-4 flex justify-between items-start pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-slate-900/90 text-amber-400 font-mono text-[10px] font-bold border border-amber-400/40 uppercase tracking-wider backdrop-blur-md shadow-lg">
                        {item.tag}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 px-2.5 py-0.5 rounded-full border border-cyan-400/40 backdrop-blur-sm font-semibold">
                          {item.primaryMetric.value}
                        </span>
                        <span className="text-[10px] font-mono text-slate-300 bg-black/60 px-2 py-0.5 rounded border border-white/10 backdrop-blur-sm">
                          3D VIEW
                        </span>
                      </div>
                    </div>

                    {/* 3D Floating Bottom Content & Direct Actions */}
                    <div className="layer-3d-actions relative z-20 p-5 pt-0 flex flex-col justify-end">
                      <h4 className="text-lg sm:text-xl font-bold uppercase tracking-tight text-white group-hover:text-amber-400 transition-colors font-display line-clamp-1">
                        {item.name}
                      </h4>
                      <p className="mt-1 text-xs text-slate-300 line-clamp-1">
                        {item.subtitle}
                      </p>

                      {/* Technical Specs Highlight Pills */}
                      <div className="mt-3 flex flex-wrap gap-1.5 pointer-events-none">
                        {item.specsPreview.map((spec, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-900/80 border border-slate-700/80 text-slate-300 backdrop-blur-sm"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>

                      {/* Interactive Action Buttons */}
                      <div className="mt-4 flex items-center gap-2 pt-2 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playDoctorMonitorBeep();
                            if (product) onViewDetails(product);
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>View Details</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playDoctorMonitorBeep();
                            if (product) onEnquireNow(product);
                          }}
                          className="py-2 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 text-slate-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1 transition-all cursor-pointer"
                          title="Instant Hospital Quotation Enquiry"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                          <span>Enquire</span>
                        </button>
                      </div>

                      {/* Secondary Category Deep Link */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDiscoverClick(item.categoryId);
                        }}
                        className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
                      >
                        <span>Open full {item.categoryId} catalog</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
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
