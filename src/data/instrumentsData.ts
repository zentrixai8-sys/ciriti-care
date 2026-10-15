export interface Instrument {
  id: string;
  name: string;
  category: string;
  categoryId: string;
  /** Extra category tabs this product should also appear under */
  alsoInCategoryIds?: string[];
  shortDescription: string;
  fullDescription: string;
  features: string[];
  specifications: {
    material: string;
    finish: string;
    length: string;
    sterilization: string;
    grade: string;
    jawType?: string;
  };
  suitableFor: string[];
  featured?: boolean;
  imageAlt: string;
  imageUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  instrumentCount: number;
  featuredInstrument: string;
  accent: string;
}

export interface PartnerBrand {
  id: string;
  name: string;
  tagline: string;
  role: string;
  category: string;
  categoryTag: 'all' | 'radiology' | 'icu' | 'cardiac' | 'neonatal' | 'biomedical';
  description: string;
  accent: string;
  badge: string;
  flagshipProducts: string[];
  serviceWarranty: string;
  highlightFeature: string;
  isServicePartner?: boolean;
  logoUrl?: string;
}

export const PARTNER_BRANDS: PartnerBrand[] = [
  {
    id: "fujifilm",
    name: "FUJIFILM",
    tagline: "Value from Innovation",
    role: "Authorised Service Partner",
    category: "Medical Imaging, Radiography & Endoscopy",
    categoryTag: "radiology",
    description: "Global pioneer in advanced hospital imaging systems, point-of-care ultrasound, computed radiography (CR/DR), and ultra-high-definition video endoscopy suites.",
    accent: "#E11D48",
    badge: "Authorised Service Partner",
    flagshipProducts: [
      "FDR Smart X Digital Radiography",
      "Sonosite POCUS Ultrasound Systems",
      "ELUXEO 7000 Video Endoscopy",
      "FCR Prima Image Reader Digitizers",
    ],
    serviceWarranty: "OEM Certified Service & Warranty Depot",
    highlightFeature: "Official Factory-Trained Service Center for Chhattisgarh",
    isServicePartner: true,
    logoUrl: "/logos/fujifilm.png",
  },
  {
    id: "fisher-paykel",
    name: "Fisher & Paykel Healthcare",
    tagline: "Care by Design",
    role: "Authorised Healthcare Partner",
    category: "Respiratory, Humidification & Critical Care",
    categoryTag: "icu",
    description: "World gold standard in active heated humidification, Optiflow high-flow nasal cannula therapies, infant resuscitation, and intensive care invasive ventilation.",
    accent: "#0284C7",
    badge: "Respiratory & ICU Leader",
    flagshipProducts: [
      "F&P Airvo 3 High-Flow System with Integrated Battery",
      "AIRVO 2 High-Flow Nasal Therapy",
      "MR850 Heated Respiratory Humidifier",
      "F&P 950 System for Bubble CPAP",
      "Neopuff Infant T-Piece Resuscitation",
    ],
    serviceWarranty: "100% Genuine Clinical Consumables & Systems",
    highlightFeature: "Leading ICU & Critical Care Respiratory Technology",
    logoUrl: "/logos/fisher_paykel.webp",
  },
  {
    id: "cardiolabs",
    name: "Cardiolabs",
    tagline: "Technology matters...",
    role: "Authorised Healthcare Partner",
    category: "Cardiac Diagnostics & Critical Care Ventilators",
    categoryTag: "cardiac",
    description: "State-of-the-art non-invasive cardiology workstations, Cvent-1200T ICU mechanical ventilators, digital 12-channel electrocardiographs, and ambulatory monitoring.",
    accent: "#059669",
    badge: "Critical Care & Cardiac",
    flagshipProducts: [
      "Cvent-1200T Adult/Paediatric/Neonatal ICU Ventilator",
      "12-Channel High-Res Digital ECG",
      "Wireless Stress Test Treadmill (TMT)",
      "24/48-Hour Ambulatory Holter Monitor",
      "Multipara Central Telemetry Stations",
    ],
    serviceWarranty: "Annual Maintenance Contracts (AMC) Available",
    highlightFeature: "Precision Critical Care & Cardiac Technology Validated across Indian Hospitals",
    logoUrl: "/logos/cardiolabs.png",
  },
  {
    id: "contec",
    name: "CONTEC Medical Systems",
    tagline: "Care Health Care Life",
    role: "Authorised Healthcare Partner",
    category: "ICU Patient Monitoring & Diagnostics",
    categoryTag: "icu",
    description: "Global manufacturer of advanced patient monitors, multi-parameter vital signs telemetry, pulse oximetry, and ICU diagnostic instrumentation.",
    accent: "#DC2626",
    badge: "Patient Vital Telemetry",
    flagshipProducts: [
      "CMS8000 12.1\" Multi-Parameter Patient Monitor",
      "CMS5100 Compact Vital Signs Patient Monitor",
      "ECG 300G Digital 3-Channel Electrocardiograph",
      "CMS5000 Handheld Vital Signs Telemetry",
    ],
    serviceWarranty: "Authorized Sales, Installation & Warranty Support",
    highlightFeature: "Over 200+ Hospitals & ICUs Equipped Across Central India",
    logoUrl: "/logos/contec.webp",
  },
  {
    id: "lifeline",
    name: "Life Line Biz",
    tagline: "Intelligent Critical Care Ventilation",
    role: "Authorised Healthcare Partner",
    category: "Turbine-Driven Intensive Care Ventilators",
    categoryTag: "icu",
    description: "Pioneering Indian manufacturer of high-precision turbine ICU mechanical ventilators including Briovent R2 and L 108 systems.",
    accent: "#2563EB",
    badge: "Turbine ICU Ventilators",
    flagshipProducts: [
      "Briovent R2 15.6\" Turbine ICU Ventilator",
      "L 108 Turbine Intensive Care Ventilator",
      "High-Flow Nasal Oxygen & Non-Invasive Stations",
    ],
    serviceWarranty: "Comprehensive On-Site Technical Service & AMC",
    highlightFeature: "Engineered for Uninterrupted 24/7 Tertiary ICU Operations",
    logoUrl: "/logos/lifeline.jpg",
  },
  {
    id: "zeal-medical",
    name: "Zeal Medical",
    tagline: "Cradling Life, Enabling Growth",
    role: "Authorised Healthcare Partner",
    category: "Neonatal & Pediatric Intensive Care (NICU)",
    categoryTag: "neonatal",
    description: "Specialized pediatric and neonatal critical care solutions including microprocessor radiant warmers, infant incubators, double-surface LED phototherapy, and resuscitation trollies.",
    accent: "#D97706",
    badge: "Neonatal & NICU Care",
    flagshipProducts: [
      "Series 4000 Microprocessor Infant Radiant Warmers",
      "Intensive LED Phototherapy Units",
      "Servo-Controlled Infant Incubators",
      "Neonatal CPAP & Transport Cribs",
    ],
    serviceWarranty: "Dedicated Pediatric Hospital Installation Support",
    highlightFeature: "Cradling Over 100,000+ Newborns across Indian NICUs",
    logoUrl: "/logos/zeal.jpg",
  },
  {
    id: "plenumtek",
    name: "Plenumtek",
    tagline: "Engineering Precision Healthcare",
    role: "Authorised Healthcare Partner",
    category: "Advanced Medical Devices & Infusion Technology",
    categoryTag: "biomedical",
    description: "High-precision electronic infusion technology, PT-Volux volumetric pumps, syringe drivers, medical gas pipelines, and turnkey healthcare engineering.",
    accent: "#16A34A",
    badge: "Biomedical Engineering",
    flagshipProducts: [
      "PT-Volux Volumetric Infusion Pump",
      "High-Accuracy Micro Syringe Drivers",
      "OT Modular Ceiling Pendants & Panels",
      "Central Medical Gas Pipeline Systems",
    ],
    serviceWarranty: "Factory Calibration & Rapid On-Site Technical Service",
    highlightFeature: "Next-Gen Biomedical Engineering for Modern Operation Theaters",
    logoUrl: "/logos/plenumtek.webp",
  },
  {
    id: "medinain",
    name: "MEDINAIN",
    tagline: "Excellence in Surgical Lighting",
    role: "Authorised Healthcare Partner",
    category: "Operation Theatre Lighting & Surgical Infrastructure",
    categoryTag: "radiology",
    description: "Leading manufacturer of surgical double-dome ceiling LED lights, examination luminaires, and modular OT hospital equipment.",
    accent: "#0D9488",
    badge: "OT Surgical Lights",
    flagshipProducts: [
      "Flare 707 LED Double Dome OT Light (160,000 Lux)",
      "Single Dome Mobile Surgical Lamps",
      "Endo Mode Shadowless Deep Cavity Lights",
    ],
    serviceWarranty: "Factory Calibration & Hospital Installation",
    highlightFeature: "German LED Optics with 50,000+ Hours Bulb Longevity",
    logoUrl: "/logos/medinain.jpg",
  },
  {
    id: "yonker",
    name: "Yonker Medical",
    tagline: "Precision Vitals Monitoring",
    role: "Authorised Healthcare Partner",
    category: "Multi-Parameter Patient Monitoring & Telemetry",
    categoryTag: "icu",
    description: "Renowned provider of ICU bedside patient monitors, handheld vital signs detectors, and centralized nursing station telemetry.",
    accent: "#7C3AED",
    badge: "Patient Monitoring",
    flagshipProducts: [
      "YK-8000C Multi-Parameter ICU Patient Monitor",
      "Compact Bedside Triage Vitals Monitors",
      "Multi-Lead Arrhythmia Telemetry Systems",
    ],
    serviceWarranty: "2-Year Manufacturer Warranty & Service",
    highlightFeature: "Over 500+ Hospital Installations Worldwide",
    logoUrl: "/logos/yonker.webp",
  },
  {
    id: "shalya",
    name: "Shalya",
    tagline: "Innovation in Surgery",
    role: "Authorised Healthcare Partner",
    category: "Advanced Electrosurgery & Vessel Sealing",
    categoryTag: "biomedical",
    description: "Global pioneer in electrosurgical generators, advanced bipolar tissue fusion, and ultrasonic surgical dissection systems.",
    accent: "#EA580C",
    badge: "Electrosurgical Suites",
    flagshipProducts: [
      "Touch-Screen Electrosurgical Units",
      "Advanced Vessel Sealing Systems",
      "Smoke Evacuation & Laparoscopic Instruments",
    ],
    serviceWarranty: "OEM Certified Service & Training",
    highlightFeature: "Trusted by Top Surgeons Across 70+ Countries",
    logoUrl: "/logos/shalya.png",
  },
  {
    id: "nebula",
    name: "Nebula Surgical",
    tagline: "Advancing Surgical Care",
    role: "Authorised Healthcare Partner",
    category: "Orthopedic Implants & Surgical Equipment",
    categoryTag: "biomedical",
    description: "Pioneering biomedical and surgical equipment manufacturer specializing in high-grade surgical instruments and orthopedic systems.",
    accent: "#0284C7",
    badge: "Surgical Equipment",
    flagshipProducts: [
      "Precision Orthopedic Systems",
      "Surgical Power Tools & Consumables",
      "OR Specialized Titanium Instrumentation",
    ],
    serviceWarranty: "Authorized Sales & Service",
    highlightFeature: "High-Precision Medical Engineering ISO 13485 Certified",
    logoUrl: "/logos/nebula.webp",
  },
  {
    id: "youwell",
    name: "Youwell (Yuwell)",
    tagline: "We Care Every Family",
    role: "Authorised Healthcare Partner",
    category: "Respiratory & Critical Care Systems",
    categoryTag: "icu",
    description: "Global healthcare equipment manufacturer delivering medical oxygen concentrators, CPAP/BiPAP systems, and hospital nebulization.",
    accent: "#16A34A",
    badge: "Respiratory & ICU",
    flagshipProducts: [
      "Hospital Grade Oxygen Concentrators",
      "BiPAP / CPAP Sleep Therapy Systems",
      "Air Compressing Nebulizers & Suction Units",
    ],
    serviceWarranty: "Direct Factory Warranty & Raipur Service",
    highlightFeature: "Serving Over 110 Countries and Millions of Patients",
    logoUrl: "/logos/youwell.jpg",
  },
  {
    id: "bistos",
    name: "BISTOS Co., Ltd.",
    tagline: "Bio Signal Total Solution",
    role: "Authorised Healthcare Partner",
    category: "Fetal, Maternal & Obstetric Monitoring",
    categoryTag: "neonatal",
    description: "South Korean manufacturer of advanced obstetric fetal monitors, CTG diagnostic workstations, infant incubators, and clinical bio-signal medical equipment.",
    accent: "#E11D48",
    badge: "Fetal & Maternal Health",
    flagshipProducts: [
      "BT-350 Advanced Dual-Doppler Fetal Monitor",
      "BT-300 Compact Fetal Heart Doppler",
      "BCM-350 Central Fetal Monitoring Software",
      "Waterproof IPX8 Labor & Delivery Transducers",
    ],
    serviceWarranty: "2-Year Manufacturer Warranty & Technical Service",
    highlightFeature: "Trusted in Hospital Maternity & LDR Wards Worldwide",
  },
];

export const BUSINESS_INFO = {
  name: "Criti Care Medical Equipments",
  shortName: "Criti Care",
  tagline: "A Complete Healthcare Solutions",
  subheadline: "Authorised Healthcare & Medical Equipment Solutions Partner across Chhattisgarh & Central India.",
  executive: "R.K. Murty",
  designation: "Chief Executive",
  phone: "9425504049",
  whatsapp: "919425504049",
  displayPhone: "+91 94255 04049",
  officialPhone: "9303455393",
  officialDisplayPhone: "+91 93034 55393",
  email: "criticaremed@gmail.com",
  website: "criticaremedicals.com",
  headOffice: "104, Salasar Commercial Complex, Salasar Greens, Sarona, Raipur (C.G.)",
  branchOffice: "Dayalband Chowk, Opp. IDBI Bank, Bilaspur (C.G.)",
  location: "104, Salasar Commercial Complex, Salasar Greens, Sarona, Raipur (C.G.)",
  city: "Raipur",
  branchCity: "Bilaspur",
  state: "Chhattisgarh",
  country: "India",
  pincode: "492099",
  whatsappMessage: "Hello Criti Care Medical Equipments, I am interested in your healthcare equipment and medical products. Please share product details and quotation.",
  get whatsappUrl() {
    return `https://wa.me/91${this.phone}?text=${encodeURIComponent(this.whatsappMessage)}`;
  },
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Salasar+Commercial+Complex+Sarona+Raipur+Chhattisgarh",
};

export const CATEGORIES: Category[] = [
  {
    id: "icu-ventilators",
    name: "ICU Mechanical Ventilators",
    description: "Advanced adult, paediatric and neonatal invasive & turbine-driven intensive care mechanical ventilators.",
    instrumentCount: 4,
    featuredInstrument: "Cardiolabs Cvent-1200T, Briovent R2, L 108, Neuflow 85",
    accent: "from-blue-600/20 to-cyan-500/10"
  },
  {
    id: "respiratory-hfnc",
    name: "High-Flow & Respiratory Care",
    description: "Gold-standard high-flow nasal cannula (HFNC) therapy, active heated respiratory humidifiers, and Optiflow interfaces.",
    instrumentCount: 3,
    featuredInstrument: "F&P Airvo 3, AIRVO 2, MR850 Heated Humidifier",
    accent: "from-cyan-600/20 to-teal-500/10"
  },
  {
    id: "neonatal-nicu",
    name: "Neonatal & NICU Care",
    description: "Specialized infant life support, bubble CPAP workstations, microprocessor radiant warmers, and T-piece resuscitators.",
    instrumentCount: 5,
    featuredInstrument: "F&P 950 Bubble CPAP, F&P 850 Bubble CPAP, Neopuff Resuscitator, Zeal Series 4000, BISTOS BT-350",
    accent: "from-amber-600/20 to-rose-500/10"
  },
  {
    id: "patient-monitoring",
    name: "Patient Vital Signs & Telemetry",
    description: "Multi-parameter bedside vital signs monitors, arrhythmia telemetry, and compact triage monitoring stations.",
    instrumentCount: 4,
    featuredInstrument: "CONTEC CMS8000, Yonker YK-8000C, Yonker Modular Monitor, CONTEC CMS5100",
    accent: "from-emerald-600/20 to-blue-500/10"
  },
  {
    id: "cardiac-ecg",
    name: "Cardiac Diagnostics & ECG",
    description: "Digital 12-lead electrocardiograph workstations, auto-interpretation algorithms, and high-speed thermal recorders.",
    instrumentCount: 1,
    featuredInstrument: "CONTEC ECG 300G Digital 3-Channel 12-Lead ECG",
    accent: "from-rose-600/20 to-amber-500/10"
  },
  {
    id: "ot-surgical-systems",
    name: "OT Lights, Endoscopy & Systems",
    description: "Ceiling double dome LED operating lights, wireless full HD endoscopy cameras, 4K towers, and C-arms.",
    instrumentCount: 7,
    featuredInstrument: "MEDINAIN Flare 707, Sumit Full HD Camera, Robotic OT Suite, 4K Tower, C-Arm",
    accent: "from-indigo-600/20 to-purple-500/10"
  },
  {
    id: "infusion-biomedical",
    name: "Infusion & Biomedical Technology",
    description: "High-precision electronic volumetric infusion pumps, syringe drivers, and biomedical calibration stations.",
    instrumentCount: 3,
    featuredInstrument: "Plenumtek PT-Volux, Crest Syringe Pump, Calibration Workstation",
    accent: "from-teal-600/20 to-emerald-500/10"
  }
];

export const PRODUCTS: Instrument[] = [
  // ── ICU MECHANICAL VENTILATORS ──
  {
    id: "cardiolabs-cvent-1200t-ventilator",
    name: "Cardiolabs Cvent-1200T ICU Mechanical Ventilator",
    category: "ICU Mechanical Ventilators",
    categoryId: "icu-ventilators",
    shortDescription: "High-performance Adult-Paediatric-Neonatal ICU ventilator with Swiss CMOSens flow sensors, heated exhalation valve, and quiet medical air compressor.",
    fullDescription: "The Cardiolabs Cvent-1200T is a flagship intensive care mechanical ventilator engineered for adult, pediatric, and neonatal patients (tidal volume delivery from 2 ml to 2000 ml). Integrated with state-of-the-art Swiss-made CMOSens flow sensor technology for ultra-fast response and micro-flow accuracy. Features a 12.1\" rotatable color TFT touchscreen displaying 3 waveforms and 3 respiratory loops simultaneously. Equipped with an autoclavable (134°C) anti-condensation heated exhalation system to eliminate ICU cross-infections, alongside an ultra-quiet AF-12 medical air compressor (<56 dB) and advanced lung-protective modes including SmartVent, PRVC, DuoVent/APRV, and BiPAP S/T.",
    features: [
      "Swiss CMOSens flow sensor technology providing accurate tidal delivery from 2 ml to 2000 ml",
      "12.1\" Rotatable color TFT touchscreen displaying 3 waveforms & 3 respiratory loops simultaneously",
      "Anti-condensation heated active exhalation valve, 134°C autoclavable to eliminate ICU cross-infection",
      "Medical Air Compressor (Model AF-12) with multi-level 5µm filtering, auto-drain, and ultra-quiet <56 dB operation",
      "Intelligent Adaptive Ventilation (SmartVent Mode) with automatic body-weight parameter calculation",
      "Dual Advanced Modes: PRVC, DuoVent / APRV (open lung recruitment), and BiPAP S/T with synchrony",
      "High-Flow Oxygen Therapy (HFNC) and continuous flow neonatal VIVE ventilation down to 2 ml tidal volume",
      "72-hour numerical & graphical trends, 1500 alarm event recall, lung mechanics & PV tool evaluation",
      "LiFePO4 battery backup > 180 minutes with robust 4-caster locking mobile cart"
    ],
    specifications: {
      material: "Precision Medical Grade Alloys & Autoclavable Polymer Exhalation Valve",
      finish: "Clinical Anti-Microbial Electrostatic Powder Coating",
      length: "440 mm × 405 mm × 322 mm (HxWxD) | Base Weight: 12 kg (Cart Mounted)",
      sterilization: "Exhalation Block Autoclavable at 134°C (Cross-Infection Free)",
      grade: "IEC 60601-1 / IEC 60601-1-2 Tier-1 Critical Care Grade",
      jawType: "Adult / Pediatric / Neonatal Dual-Limb Breathing Circuits"
    },
    suitableFor: [
      "Medical & Surgical Intensive Care Units (MICU / SICU)",
      "Neonatal & Pediatric Intensive Care (NICU / PICU)",
      "Critical Care & Post-Operative Weaning",
      "Emergency Resuscitation & Trauma Centers"
    ],
    featured: true,
    imageAlt: "Cardiolabs Cvent-1200T ICU Ventilator with rotatable touchscreen and mobile cart",
    imageUrl: "/products/cardiolabs_cvent1200t_ventilator_real.png"
  },
  {
    id: "briovent-r2-icu-ventilator",
    name: "Life Line Biz Briovent R2 Turbine-Driven ICU Ventilator",
    category: "ICU Mechanical Ventilators",
    categoryId: "icu-ventilators",
    shortDescription: "High-performance turbine-driven critical care ventilator with expansive 15.6\" touch interface, high peak flow 210 L/min, and comprehensive Invasive & NIV modes.",
    fullDescription: "The Briovent R2 by Life Line Biz is a next-generation turbine-driven ICU ventilator engineered to meet the demanding requirements of adult, pediatric, and neonatal critical care. Powered by a high-efficiency medical blower delivering peak flows up to 210 L/min with zero compressor dependency. Equipped with an expansive 15.6-inch intuitive capacitive touchscreen with fully customizable UI, selectable filled or line waveforms, and reference loops with continuous dynamic compliance and airway resistance measurement. Features comprehensive invasive modes (VC-AC, VC-SIMV, PC-AC, PC-SIMV, PRVC, PRVC-SIMV, BiPHASIC, APRV, MMV, CPAP) and non-invasive modes (PC, PSV, HFNC, BiPHASIC, PRVC, CPAP, PC-SMV) with advanced 60 L/min leak compensation.",
    features: [
      "Integrated high-output blower turbine delivering up to 210 L/min peak flow with zero external air compressor needed",
      "Expansive 15.6\" color capacitive touch interface with customizable layouts and user color schemes",
      "Comprehensive Invasive Modes: VC-AC, VC-SIMV, PC-AC, PC-SIMV, PRVC, PRVC-SIMV, BiPHASIC, APRV, MMV, CPAP",
      "Advanced Non-Invasive Modes (NIV): PC, PSV, HFNC, BiPHASIC, PRVC, CPAP, PC-SMV with rapid trigger synchronization",
      "Intelligent leak compensation up to 60 L/min maintaining patient synchrony during non-invasive therapy",
      "Reference loops & continuous lung mechanics with real-time dynamic compliance (Cdyn) and airway resistance (Raw)",
      "Selectable filled or outline waveform displays with cursor measurement for precise clinical evaluation",
      "Specialized neonatal/PICU ventilation package with ultra-sensitive micro-flow triggers",
      "Hot-swappable dual internal lithium batteries providing over 4 hours of uninterrupted clinical transport"
    ],
    specifications: {
      material: "Reinforced Polycarbonate Chassis & Antimicrobial Touch Surface",
      finish: "Cleanroom Pearl White with Anodized Aluminum Mobile Trolley",
      length: "15.6\" High-Definition Console on Ergonomic 4-Wheel Locking Trolley",
      sterilization: "Autoclavable Inspiration & Exhalation Modules (134°C)",
      grade: "Class IIb Critical Care Intensive Care Mechanical Ventilator",
      jawType: "Dual-Limb and Single-Limb Valve Breathing Circuits"
    },
    suitableFor: [
      "Intensive Care Units (ICU / CCU / Neuro ICU)",
      "Pediatric & Neonatal Intensive Care (PICU / NICU)",
      "Post-Anesthesia Care Unit (PACU) & Weaning",
      "Intra-Hospital Emergency Resuscitation & Transport"
    ],
    featured: true,
    imageAlt: "Briovent R2 Turbine-Driven ICU Ventilator with 15.6 inch Touchscreen",
    imageUrl: "/products/briovent_r2_icu_ventilator_real.webp"
  },
  {
    id: "l108-turbine-icu-ventilator",
    name: "Life Line Biz L 108 Turbine-Driven ICU Ventilator",
    category: "ICU Mechanical Ventilators",
    categoryId: "icu-ventilators",
    shortDescription: "Compact high-precision turbine ICU ventilator delivering versatile invasive & non-invasive ventilation for adult, paediatric, and infant patients.",
    fullDescription: "The Life Line Biz L 108 is a compact, robust turbine-driven mechanical ventilator engineered for dependable intensive care ventilation across adult, pediatric, and infant patient populations. Built with an internal ultra-quiet high-capacity blower turbine that operates independently of compressed central air lines. Incorporates lung protective strategies, real-time pressure-volume and flow-volume loops, high-flow nasal oxygen (HFNC) capability, and intuitive touchscreen control. Its space-saving lightweight architecture makes it ideal for bedside ICU therapy, post-surgical recovery units, and intra-hospital transport.",
    features: [
      "High-speed micro-turbine technology delivering precise tidal delivery without central air pipeline dependency",
      "Versatile patient coverage from infants to adults with tailored lung protective ventilation algorithms",
      "Interactive color touchscreen displaying real-time pressure, flow, volume waveforms, and diagnostic loops",
      "Integrated High-Flow Nasal Cannula (HFNC) mode for seamless non-invasive respiratory escalation and weaning",
      "Auto-adaptive inspiratory triggering and pressure termination for optimal patient-ventilator synchrony",
      "Compact form-factor allowing seamless mounting on mobile hospital carts, pendants, or transport brackets",
      "Multi-tier visual and audible alarms with comprehensive 72-hour physiological trend logging",
      "Integrated long-life lithium battery system ensuring safe intra-hospital patient transit"
    ],
    specifications: {
      material: "Shock-Resistant Medical Polymer & Compact Aluminum Housing",
      finish: "Clinical Matte Anti-Reflective Coating",
      length: "Compact Console: 380 mm × 320 mm × 280 mm | Cart Mounted",
      sterilization: "Detachable Autoclavable Valve Block (134°C)",
      grade: "Tier-1 Hospital Intensive Care Turbine Ventilator",
      jawType: "Universal Standard 22mm / 15mm Conical Breathing Connectors"
    },
    suitableFor: [
      "Medical Intensive Care Units (MICU)",
      "Surgical Intensive Care Units (SICU)",
      "Respiratory High Dependency Units (HDU)",
      "Emergency Trauma Departments & Step-Down Wards"
    ],
    featured: true,
    imageAlt: "Life Line Biz L 108 Turbine ICU Ventilator console",
    imageUrl: "/products/l108_turbine_icu_ventilator_real.jpg"
  },
  {
    id: "neuflow-85-neonatal-ventilator",
    name: "Neuflow 85 Series Non-Invasive Neonatal & Paediatric Ventilator",
    category: "ICU Mechanical Ventilators",
    categoryId: "icu-ventilators",
    shortDescription: "Specialized Made-in-India non-invasive neonatal ventilator offering nCPAP, NIPPV, and HFNC therapies for premature infants and children.",
    fullDescription: "The Neuflow 85 Series is a dedicated non-invasive neonatal and pediatric ventilator designed on the philosophy that 'Every Breath Matters, Every Child Matters'. Engineered specifically for the fragile respiratory dynamics of preterm neonates and pediatric patients, the Neuflow 85 provides gentle, synchronized non-invasive support through nCPAP, NIPPV, SNIPPV, and High-Flow Oxygen Therapy (HFNC). Equipped with a high-accuracy electronic air-oxygen blender (FiO2 21%–100%), ultra-responsive flow trigger down to 0.1 L/min, real-time pressure/flow graphs, and intelligent leakage compensation to protect underdeveloped neonatal lungs against barotrauma and volutrauma.",
    features: [
      "Dedicated Non-Invasive Respiratory Modes: nCPAP, NIPPV, Synchronized NIPPV (SNIPPV), and HFNC",
      "Integrated precision electronic Air/O2 blender delivering exact FiO2 titration from 21% to 100%",
      "Ultra-sensitive flow trigger starting from 0.1 L/min tailored for extremely low birth weight (ELBW) neonates",
      "Gentle pressure delivery with strict safety limits to prevent barotrauma and pneumothorax",
      "Real-time graphic monitoring of PIP, PEEP, FiO2, Respiratory Frequency, and inspiratory time (Tinsp)",
      "Automatic baseline leakage compensation ensuring stable airway distending pressure",
      "Comprehensive visual and audible alarms for high/low pressure, apnea, FiO2 deviation, and circuit disconnect",
      "Compact ergonomic design with universal pole clamp and mobile stand for NICU bedsides"
    ],
    specifications: {
      material: "Medical Grade Polymer with Soft Neonatal Blue Enclosure",
      finish: "Hospital Disinfectant Resistant Enclosure",
      length: "Compact Console: 310 mm × 260 mm × 180 mm | Lightweight 4.5 kg",
      sterilization: "Compatible with Disposable & Autoclavable Neonatal Nasal Prongs",
      grade: "Specialized Neonatal Critical Care Class IIb",
      jawType: "Neonatal FlexiProngs, Infant Nasal Masks & HFNC Cannulas"
    },
    suitableFor: [
      "Neonatal Intensive Care Units (NICU Level II & Level III)",
      "Special Care Baby Units (SCBU)",
      "Pediatric Intensive Care Units (PICU)",
      "Labor & Delivery Suites for Immediate Neonatal Stabilization"
    ],
    featured: true,
    imageAlt: "Neuflow 85 Non-Invasive Neonatal & Paediatric Ventilator screen and controls",
    imageUrl: "/products/neuflow_85_neonatal_ventilator.jpg"
  },

  // ── RESPIRATORY & HIGH-FLOW NASAL THERAPY (HFNC) ──
  {
    id: "fp-airvo3-highflow-system",
    name: "Fisher & Paykel F&P Airvo 3 High-Flow Nasal Therapy System",
    category: "High-Flow & Respiratory Care",
    categoryId: "respiratory-hfnc",
    alsoInCategoryIds: ["neonatal-nicu"],
    shortDescription: "Next-generation high-flow nasal cannula (HFNC) system with integrated transport battery, interactive touchscreen, and continuous ROX index monitoring.",
    fullDescription: "The F&P Airvo 3 is Fisher & Paykel's latest flagship high-flow nasal therapy system engineered for adult and pediatric respiratory care across hospital emergency departments, ICUs, and post-operative wards. Equipped with an integrated lithium battery facilitating uninterrupted patient transport between clinical departments. Features an interactive touchscreen graphic interface with real-time ROX index calculation, integrated pulse oximetry (SpO2/PR), automated flow range delivery, and compatibility with Optiflow+ adult and Optiflow Junior 2 pediatric interfaces.",
    features: [
      "Integrated internal battery facilitating smooth intra-hospital patient transport (ED to ICU)",
      "Interactive color touchscreen GUI with standby, single-touch mode, and animated therapy guides",
      "Real-time ROX Index monitoring combining SpO2, respiratory rate, and FiO2 for clinical escalation guidance",
      "Integrated continuous pulse oximetry with plethysmograph and signal quality indicators",
      "Compatible with standardized 900PT561 / 900PT562 heated breathing tube and auto-fill water chambers",
      "Optiflow+ adult and Optiflow Junior 2 pediatric contour interfaces ensuring patient comfort",
      "Mobile pole stand with dedicated dual oxygen bottle holders and utility storage basket"
    ],
    specifications: {
      material: "Medical Grade Anti-Static Polymers & Sealed Heated Circuit Housing",
      finish: "Clinical Navy & Pearl Matte Cleanroom Coating",
      length: "Mobile IV Stand: 145 cm × 55 cm × 55 cm; Compact Device Console",
      sterilization: "Autoclavable/Disinfectable Chamber Ports, Single-Use Patient Interfaces",
      grade: "Tier-1 ICU & Critical Care Respiratory System",
      jawType: "Optiflow+ Adult & Optiflow Junior 2 High-Flow Nasal Cannula"
    },
    suitableFor: [
      "ICU & High Dependency Units",
      "Emergency & Trauma Resuscitation",
      "Pulmonology & Respiratory Wards",
      "Pediatric Critical Care"
    ],
    featured: true,
    imageAlt: "Fisher & Paykel F&P Airvo 3 High-Flow System on mobile pole stand",
    imageUrl: "/products/airvo3_device_real.png"
  },
  {
    id: "fp-airvo2-system",
    name: "Fisher & Paykel AIRVO 2 High-Flow Nasal Cannula System",
    category: "High-Flow & Respiratory Care",
    categoryId: "respiratory-hfnc",
    alsoInCategoryIds: ["neonatal-nicu"],
    shortDescription: "World-renowned high-flow system with integrated flow generator delivering warmed, humidified respiratory gases up to 60 L/min.",
    fullDescription: "The Fisher & Paykel AIRVO 2 is the global benchmark for High-Flow Nasal Cannula (HFNC) therapy. Features an internal flow generator that delivers flows from 2 to 60 L/min without requiring high-pressure wall air supplies. Delivers respiratory gas warmed to 37°C, 34°C, or 31°C and saturated with water vapor (up to 44 mg/L) to match physiological airway conditions. Equipped with dual ultrasonic flow sensing, integrated oxygen percentage (FiO2) analyzer, and the patented AirSpiral heated breathing tube that virtually eliminates condensation rainout. Widely trusted for treating hypoxemic respiratory failure, post-extubation support, COPD, and pediatric respiratory distress.",
    features: [
      "Integrated quiet flow generator delivering from 2 to 60 L/min with no medical wall air compressor required",
      "Adjustable temperature settings (37°C body temperature, 34°C, 31°C) for personalized patient comfort",
      "Patented AirSpiral heated breathing tube incorporating dual spiral heater wires to eliminate rainout",
      "Built-in ultrasonic FiO2 analyzer providing continuous display of delivered oxygen fraction (21% to 100%)",
      "Wide range of patient interfaces: Optiflow+ adult nasal prongs, Optiflow Junior pediatric, tracheostomy, and mask adapters",
      "Simple animated user interface guiding clinicians through pre-use checks and therapy setup",
      "Meets peak inspiratory demand while washing out anatomic dead space and generating dynamic PEEP",
      "Mobile compact trolley with oxygen cylinder cage and accessory mounting basket"
    ],
    specifications: {
      material: "High-Impact Clinical Grade Polymers & Heated Aluminum Hotplate",
      finish: "Antimicrobial Hospital White and Teal Blue Finish",
      length: "295 mm × 170 mm × 175 mm | Console Weight: 2.2 kg",
      sterilization: "Disinfection Kit Compatible (High-Level Thermal Disinfection)",
      grade: "Hospital & Critical Care High-Flow Nasal Therapy Standard",
      jawType: "Optiflow+ Nasal Cannula, Tracheostomy Direct Connector (OPT970)"
    },
    suitableFor: [
      "Emergency Departments & Acute Hypoxemic Respiratory Failure",
      "Intensive Care & High Dependency Units (ICU / HDU)",
      "Post-Extubation Respiratory Weaning & Atelectasis Prevention",
      "Pulmonology & Bronchoscopy Procedure Support"
    ],
    featured: true,
    imageAlt: "Fisher & Paykel AIRVO 2 High Flow Nasal Therapy System",
    imageUrl: "/products/airvo2_hfnc_device_real.webp"
  },
  {
    id: "fp-mr850-heated-humidifier",
    name: "Fisher & Paykel MR850 Heated Respiratory Humidifier",
    category: "High-Flow & Respiratory Care",
    categoryId: "respiratory-hfnc",
    shortDescription: "Dual-feedback servo-controlled respiratory humidifier delivering optimal 37°C, 44 mg/L humidity for invasive & non-invasive ventilation.",
    fullDescription: "The Fisher & Paykel MR850 Heated Humidifier is the gold-standard respiratory humidifier utilized in intensive care units worldwide. Part of a complete active humidification system designed to deliver physiologically optimal 37°C saturated gas containing 44 mg/L water vapor to intubated and spontaneously breathing patients. Incorporates an advanced dual-feedback algorithm that continuously monitors chamber outlet temperature and airway temperature via a multi-sensor probe, automatically compensating for ambient room temperature variations. Features one-button switching between Invasive Mode (37°C, 44 mg/L) and Non-Invasive Mode (31°C, 32 mg/L).",
    features: [
      "Dual-feedback servo control system continuously monitoring both chamber outlet and patient airway temperatures",
      "One-button selection between Invasive Mode (intubated patients) and Non-Invasive Mode (masks & nasal prongs)",
      "Delivers physiological humidity (37°C, 44 mg/L water vapor) preventing mucociliary transport failure and tube occlusion",
      "Ambient temperature tracking automatically compensates for fluctuating ICU air conditioning environments",
      "Visual setup indicators confirming proper probe placement and heated circuit connection",
      "Compatible with all major ICU ventilator brands, CPAP/BiPAP units, and infant resuscitation circuits",
      "Audible and visual alarms for high/low temperature, probe disconnection, and water chamber dry-out",
      "Sturdy bracket mounting for standard hospital equipment rails, carts, and ventilator stands"
    ],
    specifications: {
      material: "Die-Cast Anodized Aluminum Heating Plate & Impact-Resistant ABS",
      finish: "Clinical Matte Grey Chemical-Resistant Casing",
      length: "140 mm × 173 mm × 135 mm | Weight: 2.8 kg (without chamber)",
      sterilization: "Surface Wipe Compatible / Autoclavable MR290 & MR370 Chambers",
      grade: "IEC 60601-1 Gold Standard ICU Respiratory Humidification",
      jawType: "Dual Heated Wire Temperature & Flow Probe Connections (900MR869)"
    },
    suitableFor: [
      "Invasive Mechanical Ventilation (Endotracheal & Tracheostomy)",
      "Non-Invasive Positive Pressure Ventilation (NIV / BiPAP)",
      "High-Flow Nasal Oxygen Therapy Systems",
      "Neonatal, Pediatric, and Adult ICU Bedsides"
    ],
    featured: true,
    imageAlt: "Fisher & Paykel MR850 Heated Respiratory Humidifier front panel",
    imageUrl: "/products/mr850_heated_humidifier.jpg"
  },

  // ── NEONATAL & NICU CARE EQUIPMENT ──
  {
    id: "fp-950-bubble-cpap-system",
    name: "Fisher & Paykel F&P 950 System for Bubble CPAP Therapy",
    category: "Neonatal & NICU Care",
    categoryId: "neonatal-nicu",
    shortDescription: "Integrated neonatal bubble CPAP solution with F&P 950 humidifier, FlexiTrunk nasal interface, and oscillating bubble pressure generator.",
    fullDescription: "The Fisher & Paykel F&P 950 System for Bubble CPAP Therapy is an advanced respiratory support platform engineered specifically for neonates and premature infants suffering from Respiratory Distress Syndrome (RDS). Combines the state-of-the-art F&P 950 heated humidifier with the ergonomic FlexiTrunk nasal CPAP interface, 950N60 neonatal circuit kit, and precision bubble CPAP generator. The bubbling column produces characteristic chest vibrations that facilitate gas exchange and reduce work of breathing while delivering continuous oscillating positive airway pressure (1 to 10 cmH2O) with warm, fully saturated gas.",
    features: [
      "Continuous positive distending pressure throughout the respiratory cycle promoting functional residual capacity (FRC)",
      "Precision bubble generator producing dynamic pressure oscillations that enhance alveolar gas exchange",
      "F&P 950 advanced touch humidifier with integrated sensor technology minimizing condensate in delicate circuits",
      "Ergonomic FlexiTrunk nasal interface with flexible tubing and soft silicone prongs/masks that protect delicate infant septums",
      "Built-in safety pressure relief manifold (adjustable up to 10 cmH2O) preventing airway over-pressurization",
      "Pre-formed 950N60 heated breathing circuit optimized for incubator and radiant warmer environments",
      "Proven clinical efficacy in reducing the need for invasive mechanical intubation and surfactant re-dosing",
      "Convenient mobile cart mounting with clear water level graduation and drainage overflow bottle"
    ],
    specifications: {
      material: "Medical Grade Phthalate-Free Biocompatible Polymers & Silicone",
      finish: "Hospital Grade Smooth Sterilizable Surfaces",
      length: "Complete System on Mobile Trolley with IV Pole & Arm Bracket",
      sterilization: "Single-Use Patient Interface Kits to Eliminate Cross-Infection",
      grade: "Specialized Tier-1 NICU Respiratory Care Grade",
      jawType: "FlexiTrunk Nasal Interface: Infant Prongs (11 sizes) & Nasal Masks"
    },
    suitableFor: [
      "Neonatal Intensive Care Units (NICU Level II / III)",
      "Premature Infants with Respiratory Distress Syndrome (RDS)",
      "Post-Extubation Support for Low Birth Weight (VLBW) Neonates",
      "Special Care Baby Nurseries"
    ],
    featured: true,
    imageAlt: "Fisher & Paykel F&P 950 Bubble CPAP System in neonatal hospital setup",
    imageUrl: "/products/fp_950_bubble_cpap_system.jpg"
  },
  {
    id: "fp-850-bubble-cpap-system",
    name: "Fisher & Paykel F&P 850 System for Bubble CPAP Therapy",
    category: "Neonatal & NICU Care",
    categoryId: "neonatal-nicu",
    shortDescription: "Complete neonatal bubble CPAP setup built around the F&P MR850 heated humidifier, with heated breathing circuit and water-column bubble pressure generator.",
    fullDescription: "The Fisher & Paykel F&P 850 System for Bubble CPAP Therapy delivers continuous positive airway pressure to newborns using the proven MR850 heated respiratory humidifier. Gas from the flow source passes through the heated humidification chamber and the heated inspiratory circuit to the infant interface, while the expiratory limb ends in a graduated water-column bubble generator that sets the CPAP level. The bubbling column creates gentle pressure oscillations, and warm, humidified gas helps protect the delicate neonatal airway during non-invasive respiratory support.",
    features: [
      "Built on the F&P MR850 heated respiratory humidifier for warm, humidified gas delivery",
      "Water-column bubble CPAP generator with graduated pressure-setting tube",
      "Heated inspiratory breathing circuit to reduce condensation in the circuit",
      "Humidification chamber with continuous water feed",
      "Gentle bubbling pressure oscillations during non-invasive respiratory support",
      "Infant patient interface for nasal CPAP delivery"
    ],
    specifications: {
      material: "Medical-Grade Polymers & Heated Circuit Components",
      finish: "Clinical White Humidifier with Blue Heated Circuit",
      length: "Complete Bubble CPAP Set-Up: Humidifier, Circuit & Bubble Generator",
      sterilization: "Single-Patient-Use Circuits & Interfaces",
      grade: "Neonatal Non-Invasive Respiratory Support (NICU)",
      jawType: "Infant Nasal CPAP Interface"
    },
    suitableFor: [
      "Neonatal Intensive Care Units (NICU)",
      "Premature & Newborn Infants Needing CPAP Support",
      "Post-Extubation Respiratory Support",
      "Special Care Newborn Units (SNCU)"
    ],
    featured: true,
    imageAlt: "Fisher & Paykel F&P 850 bubble CPAP system with MR850 humidifier, heated circuit and bubble generator",
    imageUrl: "/products/fp_850_bubble_cpap_system.jpg"
  },
  {
    id: "fp-neopuff-infant-resuscitator",
    name: "Fisher & Paykel Neopuff Infant T-Piece Resuscitator",
    category: "Neonatal & NICU Care",
    categoryId: "neonatal-nicu",
    shortDescription: "Gas-powered manual neonatal T-piece resuscitator delivering accurate, controlled PIP and consistent PEEP to protect delicate infant lungs.",
    fullDescription: "The Fisher & Paykel Healthcare Neopuff Infant T-Piece Resuscitator is an easy-to-use, gas-powered resuscitator designed for Labor and Delivery Units, Postnatal Wards, Operating Rooms, transport, and NICUs. Unlike traditional self-inflating or flow-inflating bags where delivered pressure varies wildly with clinician hand fatigue, the Neopuff delivers precise, controlled Peak Inspiratory Pressure (PIP) and consistent Positive End-Expiratory Pressure (PEEP) with every breath. Features an adjustable maximum pressure relief valve to eliminate accidental lung over-distention and barotrauma during critical neonatal resuscitation.",
    features: [
      "Delivers consistent, operator-independent Peak Inspiratory Pressure (PIP) and PEEP with every breath",
      "Eliminates variable and dangerous pressure spikes associated with self-inflating bags",
      "Adjustable PIP control and calibrated PEEP valve with easy-to-read clinical manometer (-10 to 80 cmH2O)",
      "Maximum Pressure Relief Valve (factory preset to 40 cmH2O) with adjustable override safety guard",
      "Simple finger-occlusion P-Cap operation allowing precise control over inspiratory time (Tinsp)",
      "Connects seamlessly to hospital oxygen blenders delivering controlled FiO2 from 21% to 100%",
      "Compact, lightweight design easily mounted on radiant warmers, resuscitation trolleys, or wall brackets",
      "Compatible with standard infant resuscitation round and anatomical silicone face masks"
    ],
    specifications: {
      material: "High-Impact Anodized Aluminum Housing & Brass Internal Regulators",
      finish: "Precision Powder-Coated Hospital Blue Finish",
      length: "250 mm × 200 mm × 110 mm | Weight: 2.1 kg",
      sterilization: "Single-Use T-Piece Circuit Kits (900RD010) or Autoclavable Masks",
      grade: "International ILCOR / NRP Guidelines Compliant Neonatal Resuscitation Unit",
      jawType: "T-Piece Resuscitation Circuits with Anatomical Neonatal Masks"
    },
    suitableFor: [
      "Labor & Delivery Suites (LDR / LDRP)",
      "Maternity Operating Theatres (Cesarean Sections)",
      "Special Care Baby Units (SCBU) & NICUs",
      "Inter-Hospital Neonatal Transport & Triage"
    ],
    featured: true,
    imageAlt: "Fisher & Paykel Neopuff Infant T-Piece Resuscitator manometer and control dials",
    imageUrl: "/products/neopuff_infant_resuscitator.jpg"
  },
  {
    id: "zeal-series-4000-infant-warmer",
    name: "Zeal Medical Series 4000 Infant Radiant Warmer & Resuscitator",
    category: "Neonatal & NICU Care",
    categoryId: "neonatal-nicu",
    shortDescription: "Microprocessor-controlled infant radiant warmer with servo skin temperature control, motorized tilting bed, APGAR score timer, and LED phototherapy.",
    fullDescription: "The Zeal Medical Series 4000 Infant Radiant Warmer is an advanced neonatal life-support workstation engineered for delivery rooms and NICUs. Equipped with an efficient ceramic infrared heating element and parabolic reflector that delivers uniform thermal distribution over the baby bed without blind spots. Features dual microcomputer servo control (Skin 1 and Skin 2 temperature sensors), manual mode, and pre-warm mode. Includes motorized Trendelenburg and anti-Trendelenburg bed tilting, foldable acrylic side panels, integrated APGAR score timer, high-intensity LED examination light, and optional overhead LED phototherapy and integrated resuscitation module.",
    features: [
      "Ceramic infrared radiant heater with parabolic reflector providing uniform warmth across the entire mattress",
      "Dual skin temperature monitoring (Skin 1 & Skin 2) with high-precision thermistor probe (±0.1°C accuracy)",
      "Three Operating Modes: Servo (Skin Mode), Manual Mode (0–100% heater output), and Pre-Warm Mode",
      "Microprocessor controller with large digital LED display of set temperature, actual temperature, and heater power %",
      "Motorized smooth bed tilting (Trendelenburg & Anti-Trendelenburg up to ±15°) with soft-touch foot pedals",
      "Integrated APGAR Score timer providing audible tone alerts at 1, 5, and 10-minute intervals post-delivery",
      "Swiveling heater head (±90°) facilitating effortless X-ray cassette placement without removing the infant",
      "Comprehensive visual and audio safety alarms: probe failure, temp deviation (±1°C), power failure, system check"
    ],
    specifications: {
      material: "Heavy-Duty Epoxy Powder Coated Steel Chassis with Acrylic Bed Walls",
      finish: "Antimicrobial Clinical White with Smooth Round Corners",
      length: "1950 mm (H) × 1050 mm (L) × 850 mm (W) | Mattress: 700 mm × 500 mm",
      sterilization: "Autoclavable Mattress Cover & Disinfectable Acrylic Panels",
      grade: "NICU / Labor Ward Level III Neonatal Care Workstation",
      jawType: "Integrated Resuscitation T-Piece, Oxygen Suction & Phototherapy Ports"
    },
    suitableFor: [
      "Labor & Delivery Suites for Immediate Post-Natal Care",
      "Neonatal Intensive Care Units (NICU Level II / III)",
      "Pediatric Surgical Suites & Minor Operations",
      "Special Care Baby Nurseries (SCBU)"
    ],
    featured: true,
    imageAlt: "Zeal Medical Series 4000 Infant Radiant Warmer with baby bed and overhead heater",
    imageUrl: "/products/zeal_radiant_warmer.jpg"
  },
  {
    id: "bistos-bt350-fetal-monitor",
    name: "BISTOS BT-350 Advanced Dual-Doppler Fetal Monitor",
    category: "Neonatal & NICU Care",
    categoryId: "neonatal-nicu",
    shortDescription: "Advanced obstetric fetal monitor with tiltable 7\" color LCD, dual Doppler ultrasound probes for twins, automated CTG analysis, and wide thermal printer.",
    fullDescription: "The BISTOS BT-350 is an advanced fetal monitoring workstation engineered for labor and delivery suites, obstetric clinics, and high-risk antepartum assessment. Features a 7-inch tiltable color LCD displaying dual fetal heart rates (FHR1 & FHR2: 30–240 bpm) and uterine contraction (UC: 0–99). Equipped with automated CTG interpretation (baseline, acceleration, deceleration, and fetal movement), cross-channel twin verification alarm, 450 hours trend data storage, waterproof IPX8 Doppler probes, and built-in wide 150mm Z-fold thermal chart recorder with auto-print intervals.",
    features: [
      "7-Inch tiltable color LCD displaying dual FHR traces, uterine activity curves, and numerical telemetry",
      "Dual waterproof ultrasound Doppler transducers (IPX8 rated) suitable for water birth and twin monitoring",
      "Automated CTG Interpretation calculating baseline, acceleration, deceleration, and fetal movements",
      "Cross Channel Verification alarm ensuring twin fetal heart rates are never confused or miscalculated",
      "Built-in high-resolution thermal printer with 150mm Z-fold paper and multi-speed printing (1, 2, 3 cm/min)",
      "Extensive 450-hour non-volatile trend memory with USB export and BCM-350 Central Monitoring Software compatibility",
      "Dual power supply (100–240V AC) with internal rechargeable battery supporting up to 5 hours of continuous monitoring"
    ],
    specifications: {
      material: "Heavy-Duty Medical Polymer Housing with Integrated Probe Side-Holsters",
      finish: "Antimicrobial Hospital White & Soft Sky Blue Base",
      length: "240 mm (H) × 405 mm (W) × 360 mm (D) | Weight: 2.8 kg",
      sterilization: "IPX8 Waterproof Submersible Doppler Transducers",
      grade: "Obstetric & High-Risk Maternal Fetal Clinical Grade",
      jawType: "Dual Doppler FHR Probes, External UC Toco Probe, Event Marker"
    },
    suitableFor: [
      "Labor & Delivery Rooms (LDR)",
      "Obstetrics & Gynecology Departments",
      "Maternity Wards & High-Risk Antepartum",
      "Fetal Assessment & NST Clinics"
    ],
    featured: true,
    imageAlt: "BISTOS BT-350 Fetal Monitor with printed CTG chart paper and dual Doppler probes",
    imageUrl: "/products/bistos_bt350_fetal_monitor.jpg"
  },

  // ── PATIENT MONITORING & VITAL SIGNS TELEMETRY ──
  {
    id: "contec-cms8000-patient-monitor",
    name: "CONTEC CMS8000 Multi-Parameter Patient Monitor",
    category: "Patient Vital Signs & Telemetry",
    categoryId: "patient-monitoring",
    shortDescription: "12.1\" high-contrast color TFT multi-parameter vital signs monitor with 8-channel waveforms, fanless anti-cross-infection design, and 71 alarm events review.",
    fullDescription: "The CONTEC CMS8000 Patient Monitor is an advanced, high-precision bedside monitoring workstation engineered for clinical monitoring of adult, pediatric, and neonatal patients. Equipped with an anti-glare 12.1-inch color TFT display capable of simultaneous 8-channel waveform rendering and full monitoring parameters (ECG, RESP, SpO2, PR, NIBP, and dual-channel TEMP). Features digital SpO2 anti-motion filtering, 4800-group NIBP memory, 71 parameter alarms, 60 arrhythmia analysis events, and wired/wireless central monitoring networking.",
    features: [
      "12.1\" Color TFT LCD with multi-window display & multi-language interface",
      "Standard Parameters: 7-lead ECG, RESP, Digital SpO2, PR, NIBP, and Dual-channel TEMP",
      "Optional Upgrade: Dual-channel Invasive Blood Pressure (IBP) and Microstream/Mainstream EtCO2",
      "Fanless silent design engineered for quiet ICU operation and cross-infection prevention",
      "Digital SpO2 technology with anti-motion and anti-ambient light interference",
      "4,800-group NIBP non-volatile trend storage, 71 parameter alarms, and 60 arrhythmia events",
      "High-frequency electrosurgical and defibrillation-proof protection circuitry",
      "Built-in high-capacity rechargeable lithium battery for uninterrupted patient transport",
      "Central Monitoring Network capability via 3G, Wi-Fi, or wired Ethernet interface"
    ],
    specifications: {
      material: "Medical Anti-Microbial ABS Polymer with Anti-Glare Display",
      finish: "Clinical White Chemical & Disinfectant Resistant Finish",
      length: "319 mm (L) × 167 mm (W) × 268 mm (H) | Weight: <3.0 kg",
      sterilization: "Surface Disinfection Compatible with Hospital Detergents",
      grade: "ICU / CCU / Emergency Hospital Clinical Grade",
      jawType: "Defibrillation-Proof Type CF Patient Interface"
    },
    suitableFor: [
      "Intensive Care Units (ICU / CCU / NICU)",
      "Operating Theatres & PACU Recovery",
      "Emergency & Trauma Care Departments",
      "General In-Patient Wards & Neonatal Care"
    ],
    featured: true,
    imageAlt: "CONTEC CMS8000 Multi-Parameter Patient Monitor in hospital ICU room",
    imageUrl: "/products/contec_cms8000_patient_monitor.jpg"
  },
  {
    id: "yonker-yk8000c-patient-monitor",
    name: "Yonker YK-8000C Multi-Parameter Patient Monitor",
    category: "Patient Vital Signs & Telemetry",
    categoryId: "patient-monitoring",
    shortDescription: "12.1\" color TFT bedside monitor with 8-waveform display, ST segment analysis, 1000 NIBP data groups, and OxyCRG dynamic view.",
    fullDescription: "The Yonker YK-8000C is a full-featured multi-parameter bedside patient monitor designed for operating rooms, intensive care units, and clinical recovery wards. Incorporates a high-resolution 12.1-inch color TFT display with wide viewing angles and simultaneous display of up to 8 real-time waveforms. Standard monitoring package includes 5-lead ECG with arrhythmia analysis and ST-segment detection, Digital SpO2 with perfusion index, oscillometric NIBP, dual-channel temperature, and impedance respiration. Features 1000 groups NIBP memory, 128 groups arrhythmia event recall, OxyCRG dynamic view for neonatal applications, and built-in rechargeable lithium battery.",
    features: [
      "12.1\" High-resolution anti-glare color TFT LCD with multi-channel waveform display",
      "Standard Parameters: 5-Lead ECG, RESP, NIBP, Digital SpO2, PR, and Dual-channel TEMP",
      "Arrhythmia detection with 128 groups waveform review and ST-segment elevation/depression tracking",
      "1,000 groups NIBP measurement history and 720-hour tabular & graphic trend review",
      "OxyCRG dynamic view screen showing oxygenation, respiration, and heart rate for neonates",
      "Electrosurgery cut/coagulation interference protection and defibrillator sync output",
      "Audio and visual 3-level intelligent alarm system with programmable parameter limits",
      "Optional built-in dual-channel thermal recorder and central monitoring networking"
    ],
    specifications: {
      material: "High-Durability Medical ABS Housing with Folding Carry Handle",
      finish: "Hospital Anti-Microbial Neutral White Coating",
      length: "310 mm × 145 mm × 270 mm | Weight: 3.2 kg",
      sterilization: "Wipeable Surface Disinfection with Alcohol / Quaternary Sprays",
      grade: "Hospital Ward, OR & Recovery Clinical Monitoring Grade",
      jawType: "5-Lead Defib-Proof ECG Cable, Adult/Child NIBP Cuffs, SpO2 Sensor"
    },
    suitableFor: [
      "General Hospital Wards & Post-Surgical Recovery",
      "Surgical Operating Rooms (Minor & Major OT)",
      "High Dependency Units (HDU) & Step-Down Units",
      "Cardiology & Internal Medicine Wards"
    ],
    featured: true,
    imageAlt: "Yonker YK-8000C Multi-Parameter Patient Monitor display",
    imageUrl: "/products/yonker_yk8000c_monitor.jpg"
  },
  {
    id: "yonker-modular-patient-monitor",
    name: "Yonker Modular Multi-Parameter Patient Monitor",
    category: "Patient Vital Signs & Telemetry",
    categoryId: "patient-monitoring",
    shortDescription: "Large-screen modular bedside monitor with ECG, SpO2, NIBP and dual temperature built in, plus a plug-in module bay for extra parameters.",
    fullDescription: "The Yonker Modular Patient Monitor is a large-screen bedside monitor built for ICU, CCU and operating room use. ECG, SpO2, NIBP and dual-channel temperature connect directly on the front panel, while a plug-in module bay on the side lets hospitals add further parameters as clinical needs grow, without replacing the monitor. The wide display shows multiple live waveforms with large numeric values, and a rotary navigation knob with dedicated quick-keys keeps operation fast at the bedside. An integrated carry handle makes it easy to move between beds and trolleys.",
    features: [
      "Modular design: plug-in parameter module bay to expand monitoring as needs grow",
      "Built-in ECG, SpO2, NIBP and dual-channel temperature (T1 / T2) inputs",
      "Large high-contrast display with multiple simultaneous waveforms and large numerics",
      "Rotary navigation knob with dedicated quick-keys for fast bedside operation",
      "Colour-coded patient connectors for quick, error-free cable setup",
      "Integrated carry handle for easy movement between beds and trolleys",
      "Audio and visual alarm indication with adjustable parameter limits"
    ],
    specifications: {
      material: "Medical-Grade ABS Housing with Integrated Carry Handle",
      finish: "Clinical White & Grey Finish",
      length: "Large Widescreen Display | Bedside, Trolley or Wall-Bracket Mounting",
      sterilization: "Wipeable Surface Disinfection",
      grade: "Modular Multi-Parameter Bedside Monitoring (ICU / CCU / OT)",
      jawType: "ECG Cable, SpO2 Sensor, NIBP Cuff & Temperature Probes"
    },
    suitableFor: [
      "Intensive Care Units (ICU / CCU)",
      "Operating Rooms & Post-Anaesthesia Recovery",
      "High Dependency Units (HDU)",
      "Emergency & Critical Care Wards"
    ],
    featured: true,
    imageAlt: "Yonker modular multi-parameter patient monitor with plug-in module",
    imageUrl: "/products/yonker_modular_monitor.jpg"
  },
  {
    id: "contec-cms5100-patient-monitor",
    name: "CONTEC CMS5100 Compact Vital Signs Patient Monitor",
    category: "Patient Vital Signs & Telemetry",
    categoryId: "patient-monitoring",
    shortDescription: "Ultra-lightweight vital signs monitor with high-luminance LED parameter tubes, 2.8\" color TFT screen, 78,000 SpO2 trends, and NIBP memory.",
    fullDescription: "The CONTEC CMS5100 is an ultra-portable, compact vital signs monitor engineered for rapid patient triage, outpatient departments, general hospital wards, emergency ambulances, and bedside rounds. Features a dual-display interface combining high-luminance numeric LED displays for clear distance readability with a 2.8-inch color TFT screen displaying real-time SpO2 plethysmographic waveforms and trend curves. Measures NIBP (systolic, diastolic, MAP), SpO2, pulse rate (PR), and optional fast infrared temperature with non-volatile memory storing up to 4800 NIBP groups and 78,000 SpO2 entries.",
    features: [
      "Dual-Screen Architecture: High-luminance LED parameter tubes + 2.8\" Color TFT LCD",
      "Standard Vital Parameters: Blood Pressure (NIBP: SYS, DIA, MAP), SpO2, and Pulse Rate",
      "Optional quick Infrared Ear/Forehead Temperature sensor integration",
      "Massive non-volatile memory: 4,800 groups NIBP and 78,000 SpO2 trend data points",
      "Ultra-lightweight compact enclosure (only 1.6 kg) with ergonomic built-in carry handle",
      "Rechargeable high-capacity internal lithium battery providing over 4 hours continuous operation",
      "Quick one-touch automatic and manual NIBP measurement modes with over-pressure protection",
      "Suitable for adult, pediatric, and neonatal patients with tailored cuff accessories"
    ],
    specifications: {
      material: "Impact-Resistant Lightweight Medical ABS Polymer",
      finish: "Non-Glare Smooth Clinical Clean Finish",
      length: "190 mm (W) × 162 mm (D) × 240 mm (H) | Weight: 1.6 kg",
      sterilization: "Hospital Wipe-Down Protocol Compatible",
      grade: "Class I, Type BF Defibrillation-Proof Applied Part",
      jawType: "Universal NIBP Adult/Pediatric Cuff & SpO2 Finger Sensor"
    },
    suitableFor: [
      "Ambulance & Emergency Mobile Triage",
      "General In-Patient Hospital Wards",
      "Recovery Rooms & Outpatient Clinics",
      "Bedside Daily Vital Signs Telemetry"
    ],
    featured: true,
    imageAlt: "CONTEC CMS5100 Compact Patient Monitor with NIBP cuff and SpO2 sensor",
    imageUrl: "/products/contec_cms5100_patient_monitor.jpg"
  },

  // ── CARDIAC DIAGNOSTICS & ELECTROCARDIOGRAPHS (ECG) ──
  {
    id: "contec-ecg300g-machine",
    name: "CONTEC ECG 300G Digital Three-Channel ECG Workstation",
    category: "Cardiac Diagnostics & ECG",
    categoryId: "cardiac-ecg",
    shortDescription: "Digital 3-channel electrocardiograph with 3.5\" color TFT LCD, simultaneous 12-lead acquisition, auto-interpretation, and built-in thermal printer.",
    fullDescription: "The CONTEC ECG 300G is a digital three-channel electrocardiograph engineered for cardiology departments, general consulting chambers, and mobile health camps. Features simultaneous 12-lead ECG signal acquisition with multi-stage digital filtering (AC filter, baseline drift filter, and EMG artifact suppression). Equipped with a high-resolution 3.5-inch color TFT screen displaying 12-lead waveforms, lead contact status, and heart rate. Includes automatic measurement and interpretation algorithms (rhythm, PR interval, QRS duration, QT/QTc, P/QRS/T axes), built-in 80mm high-speed thermal recorder, and non-volatile memory storing over 1,000 clinical cases.",
    features: [
      "Simultaneous 12-Lead ECG signal acquisition with high common-mode rejection (>100 dB)",
      "3.5\" High-contrast color TFT LCD displaying lead connection status, sensitivity, and heart rate",
      "Built-in high-resolution thermal array printer with multiple print modes (3CH, 3CH+rhythm, 1CH)",
      "Automated measurement & auto-interpretation calculating heart rate, PR interval, QRS, QT/QTc, P/QRS/T axes",
      "Advanced digital filtering: AC interference suppression, baseline wander filter, and EMG tremor filter",
      "Massive non-volatile flash storage holding over 1,000 patient ECG cases with easy recall and re-print",
      "Dual power options: 100–240V AC and internal rechargeable lithium battery printing up to 150 ECGs per charge",
      "PC-Sync software connectivity via USB for digital archive, PDF export, and tele-cardiology sharing"
    ],
    specifications: {
      material: "Precision Molded Medical ABS with Integrated Carry Handle",
      finish: "Clinical Matte Anti-Static Hospital White Finish",
      length: "315 mm (L) × 215 mm (W) × 77 mm (H) | Weight: 2.25 kg",
      sterilization: "Wipeable Surface Disinfection Compatible with Clinical Sprays",
      grade: "Class I, Type CF Defibrillation-Proof Applied Part",
      jawType: "12-Lead Defibrillation-Protected Patient Cable, 4 Limb Clamps, 6 Chest Bulbs"
    },
    suitableFor: [
      "Cardiology & Coronary Care Units (CCU)",
      "Emergency Rooms & Medical Triage",
      "Internal Medicine Outpatient Departments (OPD)",
      "Mobile Healthcare & Diagnostic Screening Camps"
    ],
    featured: true,
    imageAlt: "CONTEC ECG 300G Three-Channel ECG Workstation with thermal print paper",
    imageUrl: "/products/contec_ecg300g_machine.jpg"
  },

  // ── OT SURGICAL LIGHTS, ENDOSCOPY & TURNKEY SYSTEMS ──
  {
    id: "medinain-flare-double-dome-light",
    name: "MEDINAIN Flare Series Double Dome Ceiling LED Surgical Operating Lights",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "Premium Flare 707+707 double dome ceiling LED surgical luminaire with 160,000+160,000 Lux, adjustable color temp, and digital touch control.",
    fullDescription: "The MEDINAIN Flare Series (Flare 707+707) Double Dome Ceiling LED Surgical Light is a premier operating theatre luminaire engineered for tertiary surgical suites. Delivers up to 160,000 + 160,000 Lux of shadowless, homogeneous cold surgical field illumination. Integrated with advanced high-definition optical lenses and German Osram LED technology providing an exceptional color rendering index (CRI Ra ≥ 96, R9 ≥ 95) for accurate distinction of subtle tissue and vascular planes. Equipped with a quick-response digital touch control panel for step-less brightness and color temperature adjustment (3800K to 5000K), endo-mode for minimally invasive surgery, aerodynamic open flowerhead design for laminar airflow, and an impressive 50,000+ hours LED lifespan.",
    features: [
      "Dual dome ceiling configuration (700mm + 700mm) delivering up to 160,000 + 160,000 Lux shadowless illumination",
      "High Color Rendering Index (Ra ≥ 96, R9 ≥ 95) revealing true anatomical tissue and vascular shades",
      "Adjustable color temperature from 3,800K to 5,000K to optimize visual contrast in deep operative cavities",
      "Quick-response digital touch panel on suspension arm for step-less dimming and color modulation",
      "Cold LED optical array with near-zero infrared (IR) and ultraviolet (UV) heat emission on surgeon's head",
      "Specialized Endo-Mode (green/low-intensity ambient light) tailored for laparoscopic and endoscopic procedures",
      "Aerodynamic petal-shaped dome contours optimized for ceiling laminar air flow and cleanroom sterilization",
      "German Osram LED clusters with an extended operating lifespan exceeding 50,000 hours",
      "360° spring-balanced articulated suspension arms allowing effortless feather-touch positioning"
    ],
    specifications: {
      material: "Aviation Anodized Aluminum Alloy & Medical Grade Polymer Petals",
      finish: "Anti-Reflective Electrostatically Powder-Coated Sterile White",
      length: "Double Dome: 700 mm + 700 mm Diameters | 360° Continuous Swivel Arms",
      sterilization: "Central Autoclavable Positioning Handles (134°C)",
      grade: "Major Operating Theater Class I Surgical Illumination System",
      jawType: "Dual Spring-Balanced Ceiling Flange Suspension System"
    },
    suitableFor: [
      "Super-Specialty Operating Theatres (Cardiac, Neuro, Ortho)",
      "Minimally Invasive & Laparoscopic Surgical Suites",
      "General Surgical Complexes & Trauma Theatres",
      "Obstetric & Gynecologic Operating Rooms"
    ],
    featured: true,
    imageAlt: "MEDINAIN Flare Series Double Dome LED Surgical Operating Lights",
    imageUrl: "/products/medinain_flare_double_dome_light.jpg"
  },
  {
    id: "sumit-full-hd-wireless-endoscopy-camera",
    name: "Sumit Surgical Full HD Wireless 1080p Medical Endoscopy Camera System",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "Full HD 1920x1080 wireless medical camera with 50X optical zoom, crystal engine PRO processor, and zero-delay 7 GBPS wireless transmission.",
    fullDescription: "The Sumit Surgical Full HD Wireless Endoscopy Camera System is a cutting-edge video endoscopy solution engineered for laparoscopic surgery, arthroscopy, ENT sinus surgery, and diagnostic cystoscopy. Features Full HD 1080p (1920 x 1080) resolution, a 50X optical zoom lens with electronic image stabilization (EIS), and a high-performance Crystal Engine PRO image processor with 1/5.5\" optical sensor. Employs ultra-wideband Wireless HD1.1 technology operating at 7 GBPS to transmit uncompressed crystal-clear live surgical video up to 30 meters with virtually zero transmission delay. Features HDMI digital interface, automatic white balance, and seamless auto-pairing.",
    features: [
      "Full HD 1920 × 1080 maximum video resolution delivering crystal-clear surgical mucosal detail",
      "Powerful 50X optical zoom lens with integrated electronic image stabilizer (EIS) for steady visualization",
      "Advanced Crystal Engine PRO medical image processor with 1/5.5\" high-sensitivity optical sensor",
      "Wireless HD1.1 technical standard with massive 7 GBPS bandwidth and transmission range up to 30 meters",
      "Zero perceptible video transmission delay (<1ms) for real-time surgical instrument manipulation",
      "Automatic wireless connection pairing eliminating complex operating theatre cable clutter",
      "Standard HDMI digital video interface compatible with all high-definition surgical medical displays",
      "One-touch automatic white balance and dynamic light compensation for varying tissue reflectivity",
      "Ergonomic lightweight camera head compatible with standard C-mount optical couplers and rigid endoscopes"
    ],
    specifications: {
      material: "Aircraft Aluminum Camera Enclosure with Hermetically Sealed Optics",
      finish: "Anodized Medical Blue & Titanium Silver",
      length: "Compact Camera Head: 165 mm × 65 mm × 65 mm | Range: 30 Meters Wireless",
      sterilization: "Camera Head Waterproof (IPX7 Submersible / Sterrad / ETO Compatible)",
      grade: "Diagnostic & Interventional Endoscopic Surgical Camera Grade",
      jawType: "Universal Optical C-Mount Endoscope Coupler (F18 - F28mm)"
    },
    suitableFor: [
      "Laparoscopic & Minimally Invasive Abdominal Surgery",
      "Arthroscopic Orthopedic Joint Surgery",
      "ENT Endoscopic Sinus Surgery (FESS)",
      "Urological Endoscopy & Cystoscopy Suites"
    ],
    featured: true,
    imageAlt: "Sumit Surgical Full HD Wireless Medical Endoscopy Camera System",
    imageUrl: "/products/sumit_wireless_endoscopy_camera.jpg"
  },
  {
    id: "robotic-integrated-ot-suite",
    name: "Smart Robotic Integrated Operation Theatre Suite",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "Turnkey digital operating suite with articulated robotic surgical arms, laminar air filtration, and central telemetry.",
    fullDescription: "Criti Care's flagship Smart Robotic Integrated Operation Theatre Suite represents the pinnacle of modern surgical engineering. Designed for tertiary hospital surgery centers, it integrates multi-articulation robotic arms, shadowless dual LED ceiling luminaires, radiolucent motorized surgical table, and quad ultra-high-definition surgical monitors with real-time DICOM and patient telemetry broadcast.",
    features: [
      "Multi-articulation robotic surgical assistance arms with micro-tremor filtration",
      "Ceiling-mounted surgical LED luminaires with shadowless depth illumination (160,000 Lux)",
      "Quad high-contrast medical surgical displays with multi-window telemetry & endoscopic feeds",
      "Heavy-duty motorized radiolucent surgical table with multi-axis motorized positioning",
      "Sterile positive-pressure laminar airflow integration and stainless steel medical cabinetry"
    ],
    specifications: {
      material: "Surgical Medical Grade 316L Stainless Steel & Antimicrobial Coatings",
      finish: "Electropolished Sterile Cleanroom Finish",
      length: "Turnkey Modular OT Custom Built to Room Dimensions",
      sterilization: "Cleanroom Class 100 / ISO 5 Laminar Air Flow Integration",
      grade: "Tertiary Hospital Surgical Complex Tier",
      jawType: "Robotic Surgical Telemetry End-Effectors"
    },
    suitableFor: ["Cardiothoracic Surgery", "Neurosurgery", "Minimally Invasive Surgery", "Robotic Laparoscopy"],
    featured: true,
    imageAlt: "Smart Robotic Integrated Operation Theatre Suite with robotic arms and medical imaging displays",
    imageUrl: "/products/robotic_integrated_ot_suite.jpg"
  },
  {
    id: "video-endoscopy-ultrasound-tower",
    name: "High-Definition Video Endoscopy & Ultrasound Imaging Tower",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "Multi-modality video endoscopy workstation with diagnostic ultrasound console and dual high-resolution medical displays.",
    fullDescription: "A turnkey diagnostic and interventional endoscopy workstation engineered for GI endoscopy suites, laparoscopy operating rooms, and diagnostic radiology centers. Features 4K Ultra-HD video endoscopy imaging processor, LED cold light illumination, digital diagnostic ultrasound system, and high-contrast dual surgical monitors on an ergonomic mobile trolley.",
    features: [
      "Ultra-HD 4K endoscopic video processing engine with enhanced mucosal contrast imaging",
      "Integrated multi-frequency diagnostic ultrasound workstation with color Doppler",
      "Dual medical-grade high-contrast flat panel displays mounted on articulated brackets",
      "High-power xenon/LED surgical cold light source with auto-brightness stabilization",
      "Hospital PACS / DICOM 3.0 network compliance with instant digital capture and video archiving"
    ],
    specifications: {
      material: "Aircraft-Grade Aluminum & Anti-Static Hospital Polymer Cart",
      finish: "Hospital-Grade Antimicrobial Powder Coating",
      length: "Mobile Ergonomic Cart: 145 cm × 68 cm × 75 cm",
      sterilization: "Waterproof IPX8 Endoscope Submersible Sterilization Compatible",
      grade: "Diagnostic & Surgical Endoscopy Premium Grade",
      jawType: "Endoscopic Biopsy & Electrosurgical Compatibility"
    },
    suitableFor: ["Gastroenterology", "Pulmonology", "Laparoscopic Surgery", "Diagnostic Radiology"],
    featured: true,
    imageAlt: "Video Endoscopy and Diagnostic Ultrasound System Tower with medical monitors",
    imageUrl: "/products/video_endoscopy_ultrasound_tower.jpg"
  },
  {
    id: "acuson-automated-breast-ultrasound",
    name: "3D Automated Breast Volume Diagnostic Ultrasound Scanner (ABVS)",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "3D automated diagnostic ultrasound volume scanner with articulated transducer arm and high-resolution touchscreen.",
    fullDescription: "The 3D Automated Diagnostic Ultrasound Scanner delivers high-definition multi-planar volumetric imaging for advanced clinical diagnostic centers. Equipped with a counter-balanced articulated scanning arm, wide-aperture high-frequency transducer, high-contrast diagnostic monitor, and responsive touch user interface for comprehensive coronal plane reconstruction.",
    features: [
      "Automated volumetric 3D acquisition providing standard reproducible scan data",
      "Counter-balanced multi-joint articulated positioning scanner arm for effortless patient positioning",
      "Dual screen system: High-resolution clinical diagnostic display + interactive touch tablet console",
      "Advanced multi-planar reconstruction (MPR) revealing coronal view of tissue architecture",
      "Full digital archive and wireless hospital DICOM PACS telemetry integration"
    ],
    specifications: {
      material: "Precision Medical Alloy & Impact-Resistant Hospital Housing",
      finish: "UV-Resistant Clinical Pearl White Finish",
      length: "Articulated Arm Reach: 110 cm, Height: 180 cm",
      sterilization: "Acoustic Transducer Disinfection Protocol & Disposable Sheaths",
      grade: "Specialized Clinical Radiology Grade",
      jawType: "High-Frequency 3D Volumetric Transducer Matrix"
    },
    suitableFor: ["Radiology & Imaging Centers", "Women's Health & Oncology", "Hospital Diagnostic Departments"],
    featured: true,
    imageAlt: "3D Automated Breast Ultrasound Scanner with articulated transducer arm and touch display",
    imageUrl: "/products/acuson_automated_breast_ultrasound.jpg"
  },
  {
    id: "hybrid-cath-lab-carm-suite",
    name: "Hybrid Cath Lab & C-Arm Interventional Fluoroscopy Suite",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "Full-scale interventional catheterization laboratory with robotic C-arm fluoroscopy, surgical pendants, and live hemodynamic cockpit.",
    fullDescription: "A world-class hybrid cath lab suite for complex cardiovascular and endovascular interventions. Incorporates ceiling-suspended robotic C-arm fluoroscopy, panoramic live imaging multi-screen cockpit, motorized floating carbon-fiber radiolucent operating table, and ceiling-mounted biomedical utility pendants for seamless multi-disciplinary clinical operations.",
    features: [
      "Robotic ceiling-suspended C-arm with high-speed digital subtraction angiography (DSA)",
      "Large-field flat panel detector delivering ultra-sharp fluoroscopy with minimal radiation exposure",
      "Panoramic multi-display cockpit displaying live fluoro, hemodynamic waveforms, and 3D roadmapping",
      "Free-floating radiolucent carbon fiber catheterization table with omnidirectional tilt",
      "Integrated surgical ceiling utility pendants with high-flow oxygen and medical gas lines"
    ],
    specifications: {
      material: "High-Strength Carbon Fiber Table + Heavy Industrial Steel C-Arm Gantry",
      finish: "Radiation Shielded Lead-Lined Housing & Anti-Glare Displays",
      length: "Full Hybrid Suite: 6.5m × 5.0m Minimum Clearance Required",
      sterilization: "OR Cleanroom Sterile Drape Compatible & Sealed Pendants",
      grade: "Advanced Interventional Cardiology Tier",
      jawType: "Interventional Vascular Guidance Tools"
    },
    suitableFor: ["Interventional Cardiology", "Vascular Surgery", "Electrophysiology", "Neuro-Intervention"],
    featured: true,
    imageAlt: "Hybrid Cath Lab and Interventional Fluoroscopy Operating Suite with live surgical team",
    imageUrl: "/products/hybrid_cath_lab_c_arm_suite.jpg"
  },
  {
    id: "mobile-carm-surgical-suite",
    name: "Mobile Digital C-Arm Surgical Fluoroscopy & Operating Suite",
    category: "OT Lights, Endoscopy & Systems",
    categoryId: "ot-surgical-systems",
    shortDescription: "High-frequency mobile C-arm X-ray fluoroscopy system with dual-monitor workstation and multi-axis radiolucent surgical table.",
    fullDescription: "A versatile mobile C-arm imaging system designed for trauma operating rooms, orthopedic surgery, and emergency surgical centers. Features high-frequency pulsed fluoroscopy, motorized orbital rotation with generous free space for surgeon comfort, and a dedicated dual-display mobile viewing cart with live and reference image comparison.",
    features: [
      "High-frequency 40kHz X-ray generator with intelligent low-dose pulsed fluoroscopy",
      "Counter-balanced orbital C-arm with 130° orbital rotation and 400mm horizontal travel",
      "Dedicated mobile workstation trolley with twin anti-glare medical LCD monitors",
      "Real-time digital image processing: recursive noise reduction, edge enhancement, and cine-loop memory",
      "Foot switch dual-pedal exposure control and laser targeting pointer for precise positioning"
    ],
    specifications: {
      material: "Heavy-Duty Hospital Chassis with Smooth Anti-Static Swivel Castors",
      finish: "Electrostatic Clinical Powder Coat with Sealed Cable Ducts",
      length: "C-Arm Gantry: 185 cm × 82 cm × 170 cm",
      sterilization: "Complete Sterile Surgical Draping Compatible",
      grade: "Operating Room Trauma & Orthopedic Grade",
      jawType: "High-Resolution Image Intensifier / Flat Panel Detector"
    },
    suitableFor: ["Orthopedic Surgery", "Trauma Care", "Spine Surgery", "Urology & Pain Management"],
    featured: true,
    imageAlt: "Mobile Digital C-Arm Surgical Fluoroscopy unit in clean hospital operating room",
    imageUrl: "/products/mobile_c_arm_surgical_suite.jpg"
  },

  // ── INFUSION & BIOMEDICAL TECHNOLOGY ──
  {
    id: "plenumtek-pt-volux-infusion-pump",
    name: "Plenumtek PT-Volux Volumetric Infusion Pump System",
    category: "Infusion & Biomedical Technology",
    categoryId: "infusion-biomedical",
    shortDescription: "High-precision peristaltic volumetric infusion pump with ultrasonic air detection, anti-bolus pressure release, and dual CPU safety.",
    fullDescription: "The Plenumtek PT-Volux is an advanced volumetric infusion pump system engineered for accurate drug delivery, parenteral nutrition, and blood transfusions across intensive care, oncology, and surgical units. Employs a precision horizontal linear peristaltic mechanism providing flow rates from 0.1 to 1200 ml/h with micro-increment calibration (±2% accuracy). Features dual microprocessors continuously monitoring operations, ultrasonic bubble detection detecting air volumes as small as 25 µL, dynamic occlusion pressure monitoring with anti-bolus pressure release, large backlit clinical display, and over 6 hours of battery backup.",
    features: [
      "High-accuracy linear peristaltic pumping mechanism delivering from 0.1 to 1200 ml/h in 0.1 ml/h increments",
      "Multiple Infusion Modes: Rate Mode, Time Mode, Body Weight Mode, and Drip/Drop Rate Mode",
      "Ultrasonic air-in-line bubble detector identifying micro-bubbles down to 25 µL for total patient safety",
      "Dynamic upstream and downstream occlusion pressure sensing with automatic anti-bolus relief",
      "Dual CPU architecture providing real-time mutual cross-checking and fail-safe redundancy",
      "Bright multi-parameter LCD display showing rate, infused volume, VTBI, pressure level, and battery status",
      "Comprehensive visual and audio alarms: Occlusion, Air-in-line, Door Open, End of Infusion, Low Battery",
      "Rechargeable internal lithium-ion battery supporting >6 hours continuous infusion at 25 ml/h"
    ],
    specifications: {
      material: "High-Strength Chemical-Resistant Medical Polymer Casing",
      finish: "Smooth Clinical Cream & Blue Disinfectant-Proof Finish",
      length: "145 mm (W) × 120 mm (D) × 210 mm (H) | Weight: 1.8 kg",
      sterilization: "Surface Disinfectable / Universal IV Infusion Sets Compatible",
      grade: "Class IIa High-Precision Hospital Infusion Standard",
      jawType: "Universal Standard PVC / Silicone IV Tubing Clamp"
    },
    suitableFor: [
      "Intensive Care Units (ICU / CCU / PICU / NICU)",
      "Oncology Chemotherapy & Precise Drug Administration",
      "Operating Rooms & Anesthesia Infusion",
      "General Hospital In-Patient Wards & Emergency"
    ],
    featured: true,
    imageAlt: "Plenumtek PT-Volux Volumetric Infusion Pump",
    imageUrl: "/products/pt_volux_infusion_pump.jpg"
  },
  {
    id: "biomedical-calibration-workstation",
    name: "Precision Biomedical Dynamic Calibration & Preset Workstation",
    category: "Infusion & Biomedical Technology",
    categoryId: "infusion-biomedical",
    shortDescription: "Microprocessor-controlled biomedical dynamic presetting, balancing, and calibration workstation with digital telemetry.",
    fullDescription: "Engineered for biomedical engineering departments, medical equipment service centers, and surgical instrument maintenance facilities. Features sub-micron optical measuring sensors, dynamic balancing spindle, high-contrast touchscreen terminal, integrated thermal report printer, and comprehensive instrument asset management database.",
    features: [
      "High-precision optical vision system with edge detection algorithms for surgical tool inspection",
      "Dynamic balancing console with laser-guided correction indication",
      "Industrial touch-terminal with custom biomedical calibration suite and barcode scanner",
      "Integrated high-speed test report printer for hospital accreditation and quality compliance",
      "Heavy vibration-damped structural base ensuring rock-solid measurement repeatability"
    ],
    specifications: {
      material: "Vibration-Damped Solid Polymer Composite and Anodized Aluminum",
      finish: "Industrial Cleanroom Chemical-Resistant Coating",
      length: "Main Column: 175 cm × 60 cm × 75 cm; Companion Trolley: 110 cm × 55 cm",
      sterilization: "External Clean Wipe Surface Protocol (ISO 13485 Compliant)",
      grade: "Hospital Biomedical Engineering Calibration Depot Tier",
      jawType: "Universal Multi-Tool Clamping Mandrel"
    },
    suitableFor: ["Biomedical Engineering Labs", "Hospital Maintenance Departments", "Instrument Quality Audits"],
    featured: true,
    imageAlt: "Biomedical dynamic calibration and tool presetter workstation with digital touch screen",
    imageUrl: "/products/biomedical_calibration_workstation.jpg"
  },
  {
    id: "crest-syringe-infusion-pump",
    name: "Crest Precision Medical Syringe Infusion Pump",
    category: "Infusion & Biomedical Technology",
    categoryId: "infusion-biomedical",
    shortDescription: "High-precision micro-step syringe driver supporting 5ml to 60ml syringes with anti-bolus protection and multi-mode infusion.",
    fullDescription: "The Crest Precision Medical Syringe Infusion Pump is an intensive care drug delivery system engineered for neonatal, pediatric, and adult micro-infusion. Supports standard 5ml, 10ml, 20ml, 30ml, and 50/60ml disposable syringes with automatic barrel identification. Features an ultra-smooth micro-stepping motor delivering infusion rates from 0.1 to 1500 ml/h with ±2% volumetric accuracy. Equipped with dynamic pressure occlusion monitoring, anti-bolus release upon occlusion clearance, intuitive numerical keypad, audio-visual alarms, and an internal lithium battery supporting over 6 hours of continuous bedside operation.",
    features: [
      "Automatic syringe size identification compatible with all standard 5ml, 10ml, 20ml, 30ml, and 50/60ml brands",
      "Ultra-smooth micro-step motor delivering 0.1 to 1500 ml/h with micro-titration accuracy of ±2%",
      "Multiple Clinical Modes: Rate Mode, Time Mode, Body Weight (mg/kg/min) Mode, and Bolus/Purge Mode",
      "Intelligent anti-bolus system preventing post-occlusion surge into delicate patient vasculature",
      "Dynamic 3-level occlusion pressure threshold detection with real-time pressure bar display",
      "Bright high-contrast LCD display displaying current rate, accumulated volume, syringe size, and battery life",
      "Comprehensive multi-tone alarms: Syringe Empty, Near End, Occlusion, Clamping Error, Battery Depleted",
      "Rechargeable internal lithium-ion battery delivering >6 hours continuous infusion"
    ],
    specifications: {
      material: "Impact-Resistant Hospital Grade ABS Polymer Enclosure",
      finish: "Disinfectant-Resistant Clinical White with Sealed Membrane Keypad",
      length: "Compact Console: 260 mm × 130 mm × 120 mm | Weight: 1.6 kg",
      sterilization: "External Surface Disinfection Compatible (NABH/ISO 13485 Standards)",
      grade: "Class IIb High-Precision Critical Care Infusion Device",
      jawType: "Universal Self-Centering Syringe Plunger & Barrel Clamp"
    },
    suitableFor: [
      "Neonatal & Pediatric Intensive Care (NICU / PICU)",
      "Medical & Surgical ICUs (MICU / SICU)",
      "Cardiac Care Units (CCU) & Anesthesia Theaters",
      "Oncology Chemotherapy & Emergency Resuscitation"
    ],
    featured: true,
    imageAlt: "Crest Precision Medical Syringe Infusion Pump with digital screen and syringe clamp",
    imageUrl: "/products/crest_syringe_infusion_pump.webp"
  }
];

export const TRUST_PILLARS = [
  {
    id: "premium-quality",
    title: "Authorised OEM Quality",
    description: "Official authorized channel partner for world-leading medical brands: Fisher & Paykel, FUJIFILM, Cardiolabs, CONTEC, BISTOS, MEDINAIN & Plenumtek.",
    metric: "OEM Certified",
    label: "Authorised Dealership"
  },
  {
    id: "professional-medical",
    title: "Critical Care & Hospital Systems",
    description: "High-performance ICU mechanical ventilators, patient monitoring telemetry, neonatal bubble CPAP, radiant warmers, and OT LED operating lights.",
    metric: "Hospital Tier 1",
    label: "Clinical Technology"
  },
  {
    id: "wide-range",
    title: "Comprehensive Healthcare Range",
    description: "Complete hospital equipment solutions spanning critical care, respiratory therapy, NICU, cardiology, laparoscopy, and biomedical calibration.",
    metric: "Turnkey Solutions",
    label: "Portfolio Depth"
  },
  {
    id: "reliable-support",
    title: "Factory-Trained Service Engineers",
    description: "Direct consultative guidance, rapid on-site installation, annual maintenance contracts (AMC/CMC), and prompt depot service in Raipur & Bilaspur.",
    metric: "Rapid Response",
    label: "Raipur & CG Service"
  }
];

export const WHY_CIRITI_CARE = [
  {
    iconName: "ShieldCheck",
    title: "Authorised Healthcare Partner",
    description: "Direct tie-ups with global leaders: Fisher & Paykel, FUJIFILM, Cardiolabs, CONTEC, BISTOS, MEDINAIN, and Plenumtek across Chhattisgarh."
  },
  {
    iconName: "Layers",
    title: "Comprehensive Medical Range",
    description: "From ICU mechanical ventilators to fetal monitors, bubble CPAP, double dome OT lights, and ultrasound systems."
  },
  {
    iconName: "Headphones",
    title: "Factory-Trained Biomedical Support",
    description: "Our certified biomedical engineers provide installation, testing, clinician training, and routine calibration."
  },
  {
    iconName: "Truck",
    title: "Reliable Spare Parts & Consumables",
    description: "100% genuine clinical consumables, heated breathing circuits, Optiflow interfaces, SpO2 sensors, and factory spare parts in Raipur."
  },
  {
    iconName: "FileText",
    title: "Institutional Procurement Assistance",
    description: "Transparent hospital quotations, turnkey OT / ICU package pricing, and compliance documentation for government and private tenders."
  },
  {
    iconName: "Activity",
    title: "Healthcare-Focused Solutions",
    description: "Committed to advancing patient safety and clinical outcomes across Chhattisgarh and Central India with world-class technology."
  }
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Browse Equipment",
    description: "Explore our authorized medical equipment catalog or search by specialty: ICU ventilators, patient monitors, NICU care, or OT systems."
  },
  {
    step: "02",
    title: "Review Specifications",
    description: "Inspect detailed OEM engineering specifications, clinical modes, waveforms, certifications, and hospital compatibility."
  },
  {
    step: "03",
    title: "Send Enquiry",
    description: "Submit an online enquiry or connect directly via WhatsApp and phone with your hospital requirements and clinical department details."
  },
  {
    step: "04",
    title: "Get Quotation & Demo",
    description: "Receive a competitive institutional GST quotation along with prompt product demonstration, installation, and AMC proposals."
  }
];

export interface SurgicalTrayPreset {
  id: string;
  name: string;
  department: string;
  pieces: number;
  description: string;
  badge: string;
  items: { name: string; qty: number; spec: string }[];
}

export const SURGICAL_TRAY_PRESETS: SurgicalTrayPreset[] = [
  {
    id: "icu-critical-care-package",
    name: "ICU Critical Care & Ventilation Package",
    department: "Intensive Care & Critical Care Units",
    pieces: 6,
    badge: "ICU Turnkey Package",
    description: "Comprehensive intensive care suite configuration including turbine mechanical ventilators, multi-parameter vital signs telemetry, and high-flow therapy.",
    items: [
      { name: "Cardiolabs Cvent-1200T ICU Ventilator", qty: 1, spec: "Swiss CMOSens Sensor, 12.1\" Touch" },
      { name: "Briovent R2 Turbine ICU Ventilator", qty: 1, spec: "15.6\" Touchscreen, 210 L/min Blower" },
      { name: "CONTEC CMS8000 Multi-Parameter Monitor", qty: 2, spec: "12.1\" Color TFT, 8 Channels" },
      { name: "Fisher & Paykel F&P Airvo 3 High-Flow System", qty: 1, spec: "Integrated Battery & ROX Index" },
      { name: "CONTEC ECG 300G Three-Channel ECG", qty: 1, spec: "12-Lead Simultaneous Acquisition" },
    ]
  },
  {
    id: "neonatal-nicu-suite",
    name: "Neonatal & NICU Life Support Package",
    department: "NICU & Maternity Wards",
    pieces: 5,
    badge: "NICU Essential Setup",
    description: "Dedicated newborn care equipment package engineered for preterm infant resuscitation, continuous bubble CPAP, and thermoregulation.",
    items: [
      { name: "F&P 950 System for Bubble CPAP", qty: 1, spec: "F&P 950 Humidifier & FlexiTrunk" },
      { name: "Fisher & Paykel Neopuff Infant Resuscitator", qty: 1, spec: "Controlled PIP & Consistent PEEP" },
      { name: "Zeal Medical Series 4000 Infant Radiant Warmer", qty: 1, spec: "Ceramic Heater, Servo Control" },
      { name: "BISTOS BT-350 Dual-Doppler Fetal Monitor", qty: 1, spec: "7\" Color LCD, Dual IPX8 Probes" },
      { name: "Neuflow 85 Non-Invasive Neonatal Ventilator", qty: 1, spec: "nCPAP, NIPPV, HFNC Support" },
    ]
  },
  {
    id: "ot-surgical-lighting-endoscopy",
    name: "Operation Theatre Lighting & Endoscopy Suite",
    department: "Surgical Operation Theatres",
    pieces: 4,
    badge: "Modern OT Standard",
    description: "Advanced surgical operating theatre configuration featuring shadowless ceiling double dome LED lights and wireless full HD endoscopy cameras.",
    items: [
      { name: "MEDINAIN Flare 707 Double Dome LED Lights", qty: 1, spec: "160,000+160,000 Lux, Digital Touch" },
      { name: "Sumit Full HD Wireless Endoscopy Camera", qty: 1, spec: "1080p, 50X Zoom, 7 GBPS Wireless" },
      { name: "Plenumtek PT-Volux Volumetric Infusion Pump", qty: 2, spec: "0.1–1200 ml/h, Ultrasonic Sensor" },
    ]
  }
];

export interface MetallurgyBenchmark {
  id: string;
  name: string;
  gradeCode: string;
  rockwellHardness: string;
  tensileStrength: string;
  autoclaveResistance: string;
  corrosionResistance: string;
  keyUse: string;
  composition: string;
}

export const METALLURGY_BENCHMARKS: MetallurgyBenchmark[] = [
  {
    id: "tc-inlay",
    name: "Medical Grade Alloys & Sensors",
    gradeCode: "Swiss CMOSens & ISO Standards",
    rockwellHardness: "68 – 72 HRC",
    tensileStrength: "2,200 MPa",
    autoclaveResistance: "134°C Autoclavable Components",
    corrosionResistance: "Exceptional · Medical Cleanroom Certified",
    keyUse: "High-precision flow sensors, exhalation valve blocks, and respiratory manifolds.",
    composition: "Biocompatible polymer matrices and precision medical alloys validated for ICU sterilization."
  },
  {
    id: "aisi-420",
    name: "Surgical Operating Structural Steel",
    gradeCode: "AISI 420 / DIN 1.4021",
    rockwellHardness: "52 – 56 HRC",
    tensileStrength: "1,650 MPa",
    autoclaveResistance: "2,500+ Cycles (134°C Vacuum)",
    corrosionResistance: "High · Passivated Electrostatic Coated",
    keyUse: "Rigid suspension arms, heavy-duty mobile carts, and articulating brackets.",
    composition: "Quench-hardened and tempered surgical alloy with anti-microbial cleanroom finish."
  },
  {
    id: "aisi-316l",
    name: "Marine / Biomedical Stainless Steel",
    gradeCode: "AISI 316L / DIN 1.4404",
    rockwellHardness: "28 – 32 HRC",
    tensileStrength: "850 MPa",
    autoclaveResistance: "10,000+ Cycles (Impervious to rust)",
    corrosionResistance: "Maximum · Completely Non-Magnetic",
    keyUse: "Modular OT surgical panels, IV poles, and cleanroom medical gas connectors.",
    composition: "16-18% Chromium, 10-14% Nickel, 2-3% Molybdenum, <0.03% Carbon."
  },
  {
    id: "black-ceramic",
    name: "Anti-Glare Optical Coating",
    gradeCode: "Multi-Coated Optical Glass",
    rockwellHardness: "80 – 85 HRC Surface",
    tensileStrength: "2,800 MPa Surface",
    autoclaveResistance: "Waterproof IPX7 / IPX8 Submersible",
    corrosionResistance: "Ultra-High · Anti-Reflective Optical Sapphire",
    keyUse: "Endoscopy camera objective lenses, surgical display panels, and LED optical lenses.",
    composition: "Multi-layer dielectric anti-reflective optical glass with scratch-resistant coating."
  }
];

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export const SURGICAL_FAQS: FAQItem[] = [
  {
    id: "brands-authorized",
    category: "Authorised Partnerships",
    question: "Is Criti Care Medical Equipments an authorised partner for these medical brands?",
    answer: "Yes, Criti Care Medical Equipments is an Authorised Healthcare Partner and Authorised Service Partner across Chhattisgarh and Central India for leading manufacturers including Fisher & Paykel Healthcare, FUJIFILM, Cardiolabs, CONTEC Medical Systems, BISTOS Co. Ltd., MEDINAIN, and Plenumtek."
  },
  {
    id: "installation-service",
    category: "Technical Service & AMC",
    question: "Do you provide on-site installation, clinician training, and warranty support?",
    answer: "Yes. Our team of factory-trained biomedical engineers provides complete on-site installation, commissioning, electrical safety testing, and hands-on doctor/nurse operational training. We offer genuine manufacturer warranty support and flexible Annual Maintenance Contracts (AMC/CMC)."
  },
  {
    id: "spare-parts-consumables",
    category: "Consumables & Spares",
    question: "Are genuine consumables and accessories available locally in Raipur?",
    answer: "Yes, we stock 100% genuine OEM consumables at our Raipur distribution hub, including Optiflow high-flow nasal cannulas, AirSpiral heated breathing circuits, water chambers, SpO2 patient sensors, NIBP cuffs, ECG cables, and thermal recording chart paper with same-day or 24-hour dispatch."
  },
  {
    id: "quotations-procurement",
    category: "Procurement & Billing",
    question: "How can hospitals, nursing homes, and doctors get an official quotation?",
    answer: "You can request a formal GST quotation directly via WhatsApp (+91 94255 04049), email us at criticaremed@gmail.com, or submit an enquiry through our online catalog. Our corporate office in Sarona, Raipur responds with an itemized proposal within 2 business hours."
  },
  {
    id: "demonstration",
    category: "Clinical Evaluation",
    question: "Can we arrange an on-site equipment demonstration for our ICU or OT team?",
    answer: "Yes, we frequently arrange live clinical product demonstrations for medical directors, intensivists, pediatricians, and OT in-charges at hospitals throughout Raipur, Bilaspur, Durg, Bhilai, Rajnandgaon, Korba, and Jagdalpur."
  }
];
