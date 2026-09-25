export interface Instrument {
  id: string;
  name: string;
  category: string;
  categoryId: string;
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
      "ELUXEO™ 7000 Video Endoscopy",
      "FCR Prima Image Reader Digitizers",
    ],
    serviceWarranty: "OEM Certified Service & Warranty Depot",
    highlightFeature: "Official Factory-Trained Service Center for Chhattisgarh",
    isServicePartner: true,
  },
  {
    id: "fisher-paykel",
    name: "Fisher & Paykel Healthcare",
    tagline: "Care by Design",
    role: "Authorised Healthcare Partner",
    category: "Respiratory, Humidification & Critical Care",
    categoryTag: "icu",
    description: "World gold standard in active heated humidification, Optiflow™ high-flow nasal cannula therapies, infant resuscitation, and intensive care invasive ventilation.",
    accent: "#0284C7",
    badge: "Respiratory & ICU Leader",
    flagshipProducts: [
      "AIRVO™ 2 High-Flow Nasal Therapy",
      "MR850 Heated Respiratory Humidifier",
      "Optiflow™ Nasal High-Flow Interfaces",
      "Neopuff™ Infant T-Piece Resuscitation",
    ],
    serviceWarranty: "100% Genuine Clinical Consumables & Systems",
    highlightFeature: "Leading ICU & Critical Care Respiratory Technology",
  },
  {
    id: "cardiolabs",
    name: "Cardiolabs",
    tagline: "Technology matters...",
    role: "Authorised Healthcare Partner",
    category: "Cardiac Diagnostics & Patient Monitoring",
    categoryTag: "cardiac",
    description: "State-of-the-art non-invasive cardiology workstations, digital 12-channel electrocardiographs, computerized treadmill test (TMT) systems, and ambulatory monitoring.",
    accent: "#059669",
    badge: "Cardiac Diagnostics",
    flagshipProducts: [
      "12-Channel High-Res Digital ECG",
      "Wireless Stress Test Treadmill (TMT)",
      "24/48-Hour Ambulatory Holter Monitor",
      "Multipara Central Telemetry Stations",
    ],
    serviceWarranty: "Annual Maintenance Contracts (AMC) Available",
    highlightFeature: "Precision Cardiac Diagnostics Validated across Indian Hospitals",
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
      "Microprocessor Infant Radiant Warmers",
      "Intensive LED Phototherapy Units",
      "Servo-Controlled Infant Incubators",
      "Neonatal CPAP & Transport Cribs",
    ],
    serviceWarranty: "Dedicated Pediatric Hospital Installation Support",
    highlightFeature: "Cradling Over 100,000+ Newborns across Indian NICUs",
  },
  {
    id: "plenumtek",
    name: "Plenumtek",
    tagline: "Engineering Precision Healthcare",
    role: "Authorised Healthcare Partner",
    category: "Advanced Medical Devices & OT Infrastructure",
    categoryTag: "biomedical",
    description: "High-precision electronic infusion technology, volumetric syringe pumps, medical gas pipelines, biomedical OT ceiling pendants, and turnkey healthcare engineering.",
    accent: "#16A34A",
    badge: "Biomedical Engineering",
    flagshipProducts: [
      "Dual-Channel Precision Infusion Pumps",
      "High-Accuracy Micro Syringe Drivers",
      "OT Modular Ceiling Pendants & Panels",
      "Central Medical Gas Pipeline Systems",
    ],
    serviceWarranty: "Factory Calibration & Rapid On-Site Technical Service",
    highlightFeature: "Next-Gen Biomedical Engineering for Modern Operation Theaters",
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
  displayPhone: "+91 94255 04049",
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
  whatsappMessage: "Hello Criti Care Medical Equipments, I am interested in your healthcare equipment and surgical instruments. Please share product details and quotation.",
  get whatsappUrl() {
    return `https://wa.me/91${this.phone}?text=${encodeURIComponent(this.whatsappMessage)}`;
  },
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Salasar+Commercial+Complex+Sarona+Raipur+Chhattisgarh",
};

export const CATEGORIES: Category[] = [
  {
    id: "surgical-instruments",
    name: "Surgical Instruments",
    description: "Foundational general and specialty surgical instruments designed for high tactile precision.",
    instrumentCount: 42,
    featuredInstrument: "Scalpels, Dissectors, Trocars",
    accent: "from-blue-600/20 to-cyan-500/10"
  },
  {
    id: "operating-instruments",
    name: "Operating Instruments",
    description: "Core instruments engineered for major operative procedures across general and vascular surgery.",
    instrumentCount: 38,
    featuredInstrument: "Suction Tubes, Probes, Speculums",
    accent: "from-sky-600/20 to-indigo-500/10"
  },
  {
    id: "scissors",
    name: "Scissors",
    description: "Tungsten carbide and surgical stainless steel scissors for micro, dissecting, and suture cutting.",
    instrumentCount: 35,
    featuredInstrument: "Metzenbaum, Mayo, Iris, Stevens",
    accent: "from-teal-600/20 to-emerald-500/10"
  },
  {
    id: "forceps",
    name: "Forceps",
    description: "Atraumatic tissue, dressing, dissecting, and hemostatic forceps with ultra-fine grip profiles.",
    instrumentCount: 48,
    featuredInstrument: "Adson, DeBakey, Babcock, Allis",
    accent: "from-cyan-600/20 to-blue-500/10"
  },
  {
    id: "retractors",
    name: "Retractors",
    description: "Self-retaining and handheld retractors engineered for maximum field visibility without tissue trauma.",
    instrumentCount: 29,
    featuredInstrument: "Langenbeck, Weitlaner, Richardson, Gelpi",
    accent: "from-indigo-600/20 to-blue-500/10"
  },
  {
    id: "needle-holders",
    name: "Needle Holders",
    description: "Micro and standard needle holders equipped with tungsten carbide cross-serrated inserts.",
    instrumentCount: 26,
    featuredInstrument: "Mayo-Hegar, Castroviejo, Mathieu, Crile-Wood",
    accent: "from-slate-600/20 to-blue-500/10"
  },
  {
    id: "surgical-clamps",
    name: "Surgical Clamps",
    description: "Occlusion and hemostatic clamps with calibrated locking ratchet systems and delicate jaw serrations.",
    instrumentCount: 31,
    featuredInstrument: "Mosquito, Kelly, Crile, Kocher",
    accent: "from-blue-600/20 to-teal-500/10"
  },
  {
    id: "instrument-sets",
    name: "Instrument Sets",
    description: "Comprehensive sterilization-ready surgical trays tailored for specific surgical disciplines.",
    instrumentCount: 18,
    featuredInstrument: "Major General, Minor Surgery, Orthopedic Trays",
    accent: "from-teal-600/20 to-sky-500/10"
  },
  {
    id: "medical-accessories",
    name: "Medical Accessories",
    description: "Essential sterilization boxes, silicon mats, kidney dishes, gallipots, and cleaning care trays.",
    instrumentCount: 24,
    featuredInstrument: "Sterilization Trays, Hollowware, Wire Baskets",
    accent: "from-slate-600/20 to-cyan-500/10"
  },
  {
    id: "other-healthcare-instruments",
    name: "Other Healthcare Instruments",
    description: "Diagnostic, clinical examination, ENT, orthopedic, and laboratory tools for complete patient care.",
    instrumentCount: 30,
    featuredInstrument: "Tuning Forks, Diagnostic Sets, Mallets, Curettes",
    accent: "from-sky-600/20 to-blue-500/10"
  },
  {
    id: "medical-systems",
    name: "OT & Medical Systems",
    description: "Turnkey smart robotic OT suites, 4K video endoscopy towers, 3D breast ultrasound scanners, and digital C-arms.",
    instrumentCount: 6,
    featuredInstrument: "Robotic OT Suite, Endoscopy Tower, C-Arm Fluoroscopy, 3D Ultrasound",
    accent: "from-amber-500/20 to-cyan-500/10"
  }
];

export const PRODUCTS: Instrument[] = [
  {
    id: "robotic-integrated-ot-suite",
    name: "Smart Robotic Integrated Operation Theatre Suite",
    category: "Medical Systems & OT",
    categoryId: "medical-systems",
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
    category: "Medical Imaging & Endoscopy",
    categoryId: "medical-systems",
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
    category: "Medical Imaging & Radiology",
    categoryId: "medical-systems",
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
    category: "Cardiac & Interventional Fluoroscopy",
    categoryId: "medical-systems",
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
    category: "Surgical Imaging & OT",
    categoryId: "medical-systems",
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
  {
    id: "biomedical-calibration-workstation",
    name: "Precision Biomedical Dynamic Calibration & Preset Workstation",
    category: "Biomedical Systems & Calibration",
    categoryId: "medical-systems",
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
    id: "metzenbaum-scissors-tc",
    name: "Metzenbaum Dissecting Scissors (TC)",
    category: "Scissors",
    categoryId: "scissors",
    shortDescription: "Curved dissecting scissors with bonded Tungsten Carbide inserts for soft tissue cutting.",
    fullDescription: "The Ciriti Care Metzenbaum Dissecting Scissors are crafted from German-standard surgical stainless steel with gold-plated ring handles denoting Tungsten Carbide (TC) cutting edges. Designed specifically for soft tissue dissection with minimal hand fatigue and maximum precision.",
    features: [
      "Gold-plated finger rings denoting Tungsten Carbide inserts",
      "Fine curved blunt/blunt tips preventing unintended tissue punctures",
      "Satin anti-glare finish reducing surgical light reflections",
      "Smooth pivot action with balanced finger loop geometry",
      "Corrosion-resistant medical passivation treatment"
    ],
    specifications: {
      material: "AISI 420 Surgical Stainless Steel + Tungsten Carbide",
      finish: "Anti-glare Satin Matte Finish",
      length: "14.5 cm / 18 cm / 23 cm",
      sterilization: "Autoclavable up to 134°C (273°F) / ETO / Plasma",
      grade: "Operating Room (OR) Premium Grade",
      jawType: "Curved Fine Dissection"
    },
    suitableFor: ["General Surgery", "Cardiovascular", "Gynecology", "Plastic Surgery"],
    featured: true,
    imageAlt: "Metzenbaum Tungsten Carbide Dissecting Scissors with gold ring handles"
  },
  {
    id: "mayo-hegar-needle-holder",
    name: "Mayo-Hegar Needle Holder (TC)",
    category: "Needle Holders",
    categoryId: "needle-holders",
    shortDescription: "Heavy-duty needle driver with cross-serrated TC jaws and precision multi-stop ratchet.",
    fullDescription: "Ciriti Care Mayo-Hegar Needle Holders provide superior needle control during deep surgical closure. Features diamond-cut Tungsten Carbide cross-serrations that firmly grasp suture needles without rotation or slippage.",
    features: [
      "Precision pyramid cross-serrations (0.4mm pitch) for secure needle grip",
      "Triple-catch locking ratchet mechanism for controlled tension",
      "Contoured shanks providing tactile feedback and ergonomic stability",
      "Specially beveled outer edges prevent suture snagging"
    ],
    specifications: {
      material: "AISI 410 / 420 Surgical Grade Stainless Steel",
      finish: "Electropolished with Gold-Plated Handles",
      length: "16 cm / 18 cm / 20 cm",
      sterilization: "Steam Autoclave 134°C, Ethylene Oxide, Dry Heat",
      grade: "Hospital & OR Grade",
      jawType: "Tungsten Carbide Cross-Serrated"
    },
    suitableFor: ["General Surgery", "Obstetrics", "Orthopedic Suturing", "Trauma Centers"],
    featured: true,
    imageAlt: "Mayo-Hegar surgical needle holder with gold rings and cross-serrated jaws"
  },
  {
    id: "adson-tissue-forceps",
    name: "Adson Micro Tissue Forceps (1x2 Teeth)",
    category: "Forceps",
    categoryId: "forceps",
    shortDescription: "Ultra-fine thumb forceps with delicate 1x2 intermeshing teeth for delicate skin and tissue handling.",
    fullDescription: "Engineered for plastic, dermatological, and micro-surgical applications, the Ciriti Care Adson Tissue Forceps feature a broad knurled thumb platform providing supreme micro-tactile balance.",
    features: [
      "Micro 1x2 intermeshing teeth providing positive atraumatic traction",
      "Broad serrated thumb pads for confident finger grip even with wet gloves",
      "Balanced spring tension reduces surgeon thumb fatigue",
      "Fine tapered tips suitable for delicate skin edge eversion"
    ],
    specifications: {
      material: "High-grade Martensitic Stainless Steel",
      finish: "Satin Non-Reflective Finish",
      length: "12 cm (4.75 inches)",
      sterilization: "Autoclavable up to 134°C",
      grade: "Micro-Surgical OR Grade",
      jawType: "1x2 Interlocking Teeth with Cross Serrations"
    },
    suitableFor: ["Dermatology", "Plastic Surgery", "Vascular Closure", "Minor OT"],
    featured: true,
    imageAlt: "Adson micro tissue forceps with fine teeth and textured thumb grip"
  },
  {
    id: "debakey-atraumatic-forceps",
    name: "DeBakey Atraumatic Vascular Forceps",
    category: "Forceps",
    categoryId: "forceps",
    shortDescription: "Specialized vascular forceps designed with non-damaging atraumatic ribbing for sensitive vessels.",
    fullDescription: "Ciriti Care DeBakey Vascular Forceps are manufactured with genuine atraumatic opposing longitudinal ridges and recesses. Engineered to grasp delicate arterial walls, veins, and internal organs without crushing or intimal damage.",
    features: [
      "Patented DeBakey atraumatic jaw profile",
      "Slender tapered shanks allowing deep cavity visualization",
      "Ideal spring temper prevents accidental vessel shear",
      "Passivated surface against pitting and corrosion"
    ],
    specifications: {
      material: "Surgical Austenitic-Martensitic Alloy",
      finish: "Smooth Satin Finish",
      length: "15 cm / 20 cm / 24 cm",
      sterilization: "Autoclavable 134°C / Chemical Sterilization",
      grade: "Cardiovascular & Specialty OR Grade",
      jawType: "Atraumatic 1.5mm / 2.0mm Ribbed Jaw"
    },
    suitableFor: ["Cardiovascular Surgery", "Transplant Surgery", "Pediatric Surgery"],
    featured: false,
    imageAlt: "DeBakey atraumatic vascular forceps with fine ribbed tips"
  },
  {
    id: "langenbeck-retractor",
    name: "Langenbeck Surgical Retractor (Pair)",
    category: "Retractors",
    categoryId: "retractors",
    shortDescription: "Handheld L-shaped retractor with blunt right-angled blade for surgical incision exposure.",
    fullDescription: "Ciriti Care Langenbeck Retractors are essential exposure instruments used across general, abdominal, and soft tissue operations. Features a teardrop finger loop handle for steady, stable retraction.",
    features: [
      "Polished right-angled flat blade with gently rounded corners",
      "Ergonomic handle with finger fenestration for firm two-finger grip",
      "Seamless solid stainless steel forged body",
      "Available in multiple blade depths (30x10mm up to 60x20mm)"
    ],
    specifications: {
      material: "Forged Surgical Stainless Steel (AISI 304/420)",
      finish: "Dual Finish (Polished blade with satin handle)",
      length: "21.5 cm overall length",
      sterilization: "Autoclavable up to 134°C",
      grade: "Standard & Premium OR Grade",
      jawType: "Right-Angle Flat Blade"
    },
    suitableFor: ["General Surgery", "Thyroidectomy", "Hernia Repair", "Orthopedic Exposure"],
    featured: true,
    imageAlt: "Langenbeck surgical retractor pair with ergonomic finger grip"
  },
  {
    id: "weitlaner-self-retaining-retractor",
    name: "Weitlaner Self-Retaining Retractor",
    category: "Retractors",
    categoryId: "retractors",
    shortDescription: "Self-retaining retractor with 3x4 sharp or blunt prongs and multi-step ratchet lock.",
    fullDescription: "Engineered to free surgeon assistants' hands during wound exposure, the Weitlaner Retractor holds back subcutaneous tissue and muscle layers with a calibrated ratchet lock.",
    features: [
      "Sturdy 3x4 prong arrangement in curved profile",
      "Smooth ratchet catch holds blades securely at desired aperture",
      "Finger ring shanks for effortless one-handed expansion",
      "Available with either semi-sharp or blunt tips"
    ],
    specifications: {
      material: "Surgical Grade German Spec Stainless Steel",
      finish: "Electropolished Satin Matte",
      length: "13 cm / 16.5 cm",
      sterilization: "Standard Autoclave 134°C",
      grade: "OR Grade",
      jawType: "3x4 Interdigitating Prongs"
    },
    suitableFor: ["Orthopedics", "Spine Surgery", "Vascular Groin Exposure", "Plastic Surgery"],
    featured: false,
    imageAlt: "Weitlaner self-retaining surgical retractor with 3x4 prongs and ratchet lock"
  },
  {
    id: "halsted-mosquito-clamps",
    name: "Halsted Mosquito Hemostatic Clamps (Straight & Curved)",
    category: "Surgical Clamps",
    categoryId: "surgical-clamps",
    shortDescription: "Delicate hemostatic forceps for clamping small blood vessels and precise bleed arrest.",
    fullDescription: "Ciriti Care Halsted Mosquito Clamps are among the most utilized tools in any surgical theater. Fine serrated jaws meet perfectly from tip to base, providing uniform clamping pressure across micro capillaries and small vessels.",
    features: [
      "Continuous transverse jaw serrations for leak-free vascular occlusion",
      "Micro-delicate tips for exact pinpoint clamping",
      "Multi-position ratchet for graduated clamping tension",
      "Smooth box joint provides enduring jaw alignment"
    ],
    specifications: {
      material: "High Carbon Surgical Stainless Steel",
      finish: "Anti-glare Satin Chrome Finish",
      length: "12.5 cm (5 inches)",
      sterilization: "Autoclavable 134°C",
      grade: "Operating Room Grade",
      jawType: "Transverse Serrated Full Length"
    },
    suitableFor: ["General Surgery", "ENT Surgery", "Ophthalmic Surgery", "Dental Surgery"],
    featured: true,
    imageAlt: "Halsted mosquito hemostatic clamps straight and curved"
  },
  {
    id: "kocher-artery-forceps",
    name: "Kocher Hemostatic Artery Forceps",
    category: "Surgical Clamps",
    categoryId: "surgical-clamps",
    shortDescription: "Heavy hemostatic clamp with 1x2 interlocking teeth at tips to prevent slippage on tough fascia.",
    fullDescription: "Ciriti Care Kocher Artery Forceps combine hemostatic compression with aggressive 1x2 tooth tip fixation. Ideal for grasping slippery fibrous tissue, peritoneum, and tough muscular fascia without slippage.",
    features: [
      "1x2 sharp interlocking teeth at tips for non-slip traction",
      "Robust transversal jaw serrations along the blade",
      "Reinforced box joint preventing scissor action under heavy clamp loads",
      "Precise interlocking ratchet mechanism"
    ],
    specifications: {
      material: "AISI 420 Martensitic Stainless Steel",
      finish: "Satin Passivated Finish",
      length: "14 cm / 16 cm / 20 cm",
      sterilization: "Steam Sterilization 134°C",
      grade: "Hospital Grade",
      jawType: "Straight / Curved with 1x2 Teeth"
    },
    suitableFor: ["General Surgery", "Orthopedics", "Gynecology", "Trauma Centers"],
    featured: false,
    imageAlt: "Kocher hemostatic artery forceps with 1x2 interlocking teeth"
  },
  {
    id: "major-general-surgery-set",
    name: "Comprehensive Major General Surgery Set (54 Pcs)",
    category: "Instrument Sets",
    categoryId: "instrument-sets",
    shortDescription: "Hospital-grade complete surgical set packaged in custom perforated sterilization container.",
    fullDescription: "The Ciriti Care Comprehensive General Surgery Set is meticulously assembled to equip operating theaters with all essential surgical cutting, grasping, clamping, and retracting instruments. Packed in an anodized aluminum sterilization cassette with medical silicone fixation mats.",
    features: [
      "Includes 54 curated OR-grade stainless steel instruments",
      "Comes with heavy-duty perforated autoclave container & silicone mat",
      "Laser-marked identification and catalog codes on each piece",
      "Full compliance with hospital sterilization and infection control protocols"
    ],
    specifications: {
      material: "German Stainless Steel + Medical Grade Aluminum Box",
      finish: "Full OR-Spec Passivation",
      length: "Complete 54-Piece Tray Assembly",
      sterilization: "Compatible with all Hospital Autoclave Cycles",
      grade: "Master OR Operating Theater Grade",
      jawType: "Assorted Surgical Profiles"
    },
    suitableFor: ["Hospitals", "Surgical Centers", "Medical Colleges", "Emergency OT"],
    featured: true,
    imageAlt: "Complete major surgical instrument set arranged in sterilization tray"
  },
  {
    id: "minor-surgical-instrument-kit",
    name: "Minor Surgery & Dressing Instrument Kit (18 Pcs)",
    category: "Instrument Sets",
    categoryId: "instrument-sets",
    shortDescription: "Compact precision set for outpatient departments, clinics, minor procedures, and wound repair.",
    fullDescription: "Tailored specifically for clinics, day surgery units, and emergency triage rooms, the Ciriti Care Minor Surgery Kit contains high-durability essentials for incisions, excisions, and wound suturing.",
    features: [
      "18 essential tools including scalpel handle, Iris & Mayo scissors, tissue forceps, needle holder",
      "Packaged in stainless steel instrument box with lid",
      "Space-efficient and easily transportable between clinic rooms",
      "Precision finished to resist repeated chemical immersion and high-heat sterilization"
    ],
    specifications: {
      material: "AISI 410/420 Surgical Stainless Steel",
      finish: "Brushed Satin",
      length: "Standard Clinic Format",
      sterilization: "Autoclave / Hot Air Oven / Chemical",
      grade: "Clinical / Outpatient Grade",
      jawType: "Assorted Minor Procedure"
    },
    suitableFor: ["Day Clinics", "Primary Health Centers", "Surgical OPD", "Doctor Consultations"],
    featured: false,
    imageAlt: "Minor surgical procedure set in stainless steel tray"
  },
  {
    id: "castroviejo-micro-needle-holder",
    name: "Castroviejo Micro Needle Holder (TC Curved)",
    category: "Needle Holders",
    categoryId: "needle-holders",
    shortDescription: "Spring-action micro-surgical needle driver with delicate tungsten carbide tips for fine suture work.",
    fullDescription: "Engineered for ophthalmic, plastic, and micro-vascular surgery, the Castroviejo Needle Holder uses a delicate spring-action handle with a thumb catch for feather-light control over 6-0 to 10-0 suture needles.",
    features: [
      "Ultra-fine curved TC tips (0.8mm profile)",
      "Feather-touch spring action reduces hand tremors and fatigue",
      "Precision finger push catch with smooth release",
      "Flat knurled handles ensure anti-rotational stability"
    ],
    specifications: {
      material: "Surgical Stainless Steel + TC Insert",
      finish: "Gold-Plated Springs with Satin Body",
      length: "14 cm / 18 cm",
      sterilization: "Autoclave 134°C, Ethylene Oxide",
      grade: "Micro-Surgical Specialty Grade",
      jawType: "Curved Smooth or Fine Micro-Serrated"
    },
    suitableFor: ["Ophthalmology", "Plastic & Reconstructive", "Microvascular Anastomosis"],
    featured: true,
    imageAlt: "Castroviejo micro needle holder with gold spring handle"
  },
  {
    id: "surgical-scalpel-handles-blades",
    name: "Precision Surgical Scalpel Handle Set (#3 & #4)",
    category: "Surgical Instruments",
    categoryId: "surgical-instruments",
    shortDescription: "Ergonomic stainless steel surgical knife handles with millimeter scale and precision blade fitment.",
    fullDescription: "Ciriti Care Scalpel Handles are CNC-machined to exacting tolerances, ensuring secure blade lock and zero blade wobble. Handle #3 fits blades 10-15; Handle #4 fits blades 20-25.",
    features: [
      "Integrated 5cm engraved millimeter measurement scale on handle body",
      "Machined precision blade slot prevents accidental blade dislodgement",
      "Ergonomic flat grip with cross-directional anti-slip knurling",
      "Compatible with all international standard surgical blades"
    ],
    specifications: {
      material: "High Tensile AISI 316 / 420 Stainless Steel",
      finish: "Satin Anti-Reflective",
      length: "12.5 cm (#3) / 13.5 cm (#4)",
      sterilization: "Autoclavable 134°C",
      grade: "Operating Room Grade",
      jawType: "Bayonet Blade Fitment"
    },
    suitableFor: ["All Surgical Disciplines", "Pathology Labs", "Medical Training"],
    featured: false,
    imageAlt: "Pair of surgical scalpel handles #3 and #4 with ruler scale"
  },
  {
    id: "yankauer-suction-cannula",
    name: "Yankauer Suction Tube & Cannula Set",
    category: "Operating Instruments",
    categoryId: "operating-instruments",
    shortDescription: "Stainless steel rigid suction tube with detachable tip and vacuum control vent.",
    fullDescription: "The Ciriti Care Yankauer Suction Instrument is manufactured from seamless medical-grade stainless steel. Engineered for clear operative site aspiration without lumen clogging.",
    features: [
      "Detachable chrome or stainless steel bulb tip for thorough lumen cleaning",
      "Ergonomic curved barrel designed for deep cavity clearance",
      "Finger valve vacuum bypass port for manual suction modulation",
      "Standard hose connector compatible with all hospital suction units"
    ],
    specifications: {
      material: "Medical Grade Seamless Stainless Steel 304",
      finish: "High Gloss Internal Lumen, Satin Exterior",
      length: "28 cm (11 inches)",
      sterilization: "Full Autoclave and Ultrasonic Washable",
      grade: "Hospital Operating Theater Grade",
      jawType: "Suction Lumen with Multi-Hole Bulb"
    },
    suitableFor: ["General Surgery", "Cardiothoracic", "Oral & Maxillofacial", "Trauma Centers"],
    featured: false,
    imageAlt: "Stainless steel Yankauer suction tube with suction connector"
  },
  {
    id: "perforated-sterilization-tray",
    name: "Medical Grade Perforated Sterilization Tray with Lid",
    category: "Medical Accessories",
    categoryId: "medical-accessories",
    shortDescription: "Heavy-gauge stainless steel perforated basket for ultrasonic cleaning and autoclave sterilization.",
    fullDescription: "Ciriti Care Sterilization Baskets protect delicate instruments during ultrasonic cleaning, decontamination, transport, and autoclave sterilization cycles.",
    features: [
      "Precision perforated side and bottom mesh for rapid steam penetration",
      "Smooth deburred wire edges prevent glove tearing and instrument scratch",
      "Secure dual clip-lock lid mechanism",
      "Stackable corner feet for organized autoclave loading"
    ],
    specifications: {
      material: "AISI 316 Electro-polished Stainless Steel",
      finish: "Smooth Passivated Electropolish",
      length: "300 x 200 x 50 mm / 480 x 250 x 60 mm",
      sterilization: "Autoclavable up to 138°C",
      grade: "CSSD / Infection Control Hospital Grade",
      jawType: "Perforated Mesh"
    },
    suitableFor: ["Central Sterile Services (CSSD)", "Hospital OT", "Dental Clinics"],
    featured: false,
    imageAlt: "Stainless steel perforated sterilization container with latch lid"
  },
  {
    id: "bone-mallet-orthopedic",
    name: "Hajek Orthopedic Bone Mallet (Solid Lead-Filled)",
    category: "Other Healthcare Instruments",
    categoryId: "other-healthcare-instruments",
    shortDescription: "Balanced orthopedic surgical mallet for osteotomy, chiseling, and pin placement.",
    fullDescription: "Ciriti Care Hajek Mallets feature solid weighted head construction to deliver controlled kinetic force with minimal recoil strain on the surgeon's wrist.",
    features: [
      "Dual flat striking faces crafted from hardened surgical steel",
      "Solid internal weight balance minimizes shock feedback",
      "Textured non-slip cylindrical handle with comfortable bottom flare",
      "Monolithic forged design ensures long-term structural integrity"
    ],
    specifications: {
      material: "Tempered Surgical Stainless Steel",
      finish: "Fine Satin Finish",
      length: "22 cm / Weight: 250g & 400g options",
      sterilization: "Steam Autoclave 134°C",
      grade: "Orthopedic Surgical Grade",
      jawType: "Dual Flat Striking Faces"
    },
    suitableFor: ["Orthopedics", "Trauma Reconstruction", "Spine Surgery"],
    featured: false,
    imageAlt: "Orthopedic bone mallet with solid stainless steel head"
  }
];

export const TRUST_PILLARS = [
  {
    id: "premium-quality",
    title: "Premium Quality Instruments",
    description: "Crafted from German & high-grade AISI surgical stainless steel with tungsten carbide reinforcements for maximum durability and precision.",
    metric: "ISO & CE Spec",
    label: "Material Integrity"
  },
  {
    id: "professional-medical",
    title: "Professional Medical Products",
    description: "Engineered strictly for operating rooms, surgeons, specialty clinics, laboratories, and tertiary healthcare institutions.",
    metric: "Hospital Grade",
    label: "Clinical Standard"
  },
  {
    id: "wide-range",
    title: "Wide Product Range",
    description: "Extensive catalog spanning general surgery, orthopedics, gynecology, ENT, retractors, forceps, clamps, and complete instrument sets.",
    metric: "500+ Items",
    label: "Catalog Depth"
  },
  {
    id: "reliable-support",
    title: "Reliable Customer Support",
    description: "Direct consultative guidance, rapid price quotation, prompt dispatch, and dedicated after-sales support based in Raipur.",
    metric: "Direct Contact",
    label: "Raipur & CG Service"
  }
];

export const WHY_CIRITI_CARE = [
  {
    iconName: "ShieldCheck",
    title: "Quality-Focused Products",
    description: "Every instrument undergoes strict dimensional calibration, passivation testing, and surface inspection before dispatch."
  },
  {
    iconName: "Layers",
    title: "Wide Range of Instruments",
    description: "From micro-surgical scissors to heavy orthopedic retractors and complete OT sets, we supply all clinical departments."
  },
  {
    iconName: "Headphones",
    title: "Professional Support",
    description: "Our knowledgeable instrument specialists assist surgical directors, purchase managers, and doctors with exact technical specifications."
  },
  {
    iconName: "Truck",
    title: "Reliable Supply",
    description: "Consistent inventory and reliable distribution networks ensure timely fulfillment across Raipur, Chhattisgarh, and neighboring regions."
  },
  {
    iconName: "FileText",
    title: "Product Enquiry Assistance",
    description: "Clear, itemized institutional quotations with transparent specifications, bulk ordering discounts, and customized set assembly."
  },
  {
    iconName: "Activity",
    title: "Healthcare-Focused Solutions",
    description: "Focused exclusively on the medical ecosystem, understanding the critical importance of instrument sharpness, balance, and sterility."
  }
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Browse Products",
    description: "Explore our categorized surgical instrument catalog or search by specialty, instrument type, or clinical code."
  },
  {
    step: "02",
    title: "Select Instrument",
    description: "Review detailed metallurgical specifications, sizes, features, and grade suitability for your surgical requirements."
  },
  {
    step: "03",
    title: "Send Enquiry",
    description: "Submit an online enquiry or connect directly via WhatsApp and phone with your desired quantities and clinic details."
  },
  {
    step: "04",
    title: "Get Quotation",
    description: "Receive a professional, competitive quotation with delivery schedules tailored to your hospital or institution."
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
    id: "major-laparotomy",
    name: "Major General Laparotomy Set",
    department: "General & Abdominal Surgery",
    pieces: 28,
    badge: "Most Requested OT Set",
    description: "Complete surgical suite configuration for major laparotomy, abdominal, and general visceral procedures.",
    items: [
      { name: "Metzenbaum Dissecting Scissors TC 18cm", qty: 2, spec: "Curved, Tungsten Carbide" },
      { name: "Mayo Straight Operating Scissors 17cm", qty: 2, spec: "Straight, AISI 420" },
      { name: "Mayo-Hegar Needle Holder TC 18cm & 20cm", qty: 3, spec: "Cross-serrated, Gold Rings" },
      { name: "DeBakey Atraumatic Tissue Forceps 20cm", qty: 2, spec: "2.0mm tip, non-traumatic" },
      { name: "Adson Tissue Forceps 1x2 Teeth 12cm", qty: 2, spec: "Micro-tooth interlocking" },
      { name: "Halsted Mosquito Hemostatic Forceps 12.5cm", qty: 6, spec: "Curved & Straight" },
      { name: "Kocher Artery Forceps 14cm 1x2 Teeth", qty: 4, spec: "Deep vascular clamp" },
      { name: "Langenbeck Retractor 45x15mm & 60x20mm", qty: 2, spec: "Right-angled blade pair" },
      { name: "Scalpel Handles No. 3 & No. 4", qty: 3, spec: "Standard surgical fitting" },
      { name: "Perforated Autoclave Tray with Silicone Mat", qty: 2, spec: "DIN 300x200x50mm" },
    ]
  },
  {
    id: "minor-suturing-plastic",
    name: "Minor Suturing & Plastic Surgery Kit",
    department: "Day Care Surgery, Plastic & ER",
    pieces: 14,
    badge: "Compact Day Care Kit",
    description: "Ultra-fine precision instruments calibrated for delicate wound closure, aesthetic procedures, and trauma ER.",
    items: [
      { name: "Iris Dissecting Scissors Delicate 11.5cm", qty: 2, spec: "Supercut Curved" },
      { name: "Castroviejo Micro Needle Holder TC 14cm", qty: 1, spec: "Spring action, fine TC jaw" },
      { name: "Adson Micro Dressing Forceps 12cm", qty: 2, spec: "Serrated serrations" },
      { name: "Adson Tissue Forceps 1x2 Micro 12cm", qty: 2, spec: "0.8mm teeth" },
      { name: "Micro Mosquito Hemostatic Clamps 10cm", qty: 4, spec: "Ultra-fine point" },
      { name: "Senn-Miller Retractor 16cm (Prong/Blade)", qty: 2, spec: "Double-ended" },
      { name: "Mini Sterilization Cassette", qty: 1, spec: "Stainless steel clip tray" },
    ]
  },
  {
    id: "orthopedic-bone-joint",
    name: "Orthopedic Bone & Joint Exposure Set",
    department: "Orthopedic & Trauma Surgery",
    pieces: 22,
    badge: "High-Tensile Rigidity",
    description: "High-torque, heavy-duty surgical tools designed for bone exposure, periosteal elevation, and fracture fixation.",
    items: [
      { name: "Langenbeck Retractor Deep Blade 85x20mm", qty: 2, spec: "Heavy exposure" },
      { name: "Weitlaner Self-Retaining Retractor 3x4 Sharp", qty: 2, spec: "Ratchet lock, 16.5cm" },
      { name: "Heavy Mayo Suture & Wire Scissors 19cm", qty: 2, spec: "Notched TC jaw" },
      { name: "Bone Holding Forceps Verbrugge 24cm", qty: 2, spec: "Quick-release lever" },
      { name: "Crile-Wood Heavy Needle Holder 20cm", qty: 2, spec: "Gold handle TC" },
      { name: "Periosteal Elevator Farabeuf Curved", qty: 2, spec: "12mm sharp bevel" },
      { name: "Heavy Kocher Clamps 20cm", qty: 6, spec: "Deep grip 1x2 teeth" },
      { name: "Heavy DIN Sterilization Basket", qty: 4, spec: "Electro-polished 316L" },
    ]
  },
  {
    id: "micro-ophthalmic-ent",
    name: "ENT & Ophthalmic Micro-Dissection Set",
    department: "ENT, Ophthalmology & Neuro",
    pieces: 12,
    badge: "Sub-Millimeter Accuracy",
    description: "Featherweight instruments with microscope-compatible satin finish to minimize glare during micro-surgery.",
    items: [
      { name: "Castroviejo Micro Caliper 0-20mm", qty: 1, spec: "High-precision vernier" },
      { name: "Castroviejo Needle Holder Straight TC 14cm", qty: 1, spec: "Without lock for micro-suture" },
      { name: "Stevens Tenotomy Scissors Curved 11cm", qty: 2, spec: "Blunt tips, micro blade" },
      { name: "Micro Bipolar / Monopolar Forceps 15cm", qty: 2, spec: "0.5mm tip, non-stick" },
      { name: "Hartmann Alligator Ear/Nasal Forceps", qty: 2, spec: "Mini serrated jaw" },
      { name: "Graefe Fixation Forceps", qty: 2, spec: "Atraumatic fine grip" },
      { name: "Silicone Micro-Mat Instrument Box", qty: 2, spec: "Autoclavable lid" },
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
    name: "Tungsten Carbide (TC) Inlays",
    gradeCode: "ISO 513 Grade K20 / K30",
    rockwellHardness: "68 – 72 HRC",
    tensileStrength: "2,200 MPa",
    autoclaveResistance: "5,000+ Cycles (134°C Vacuum)",
    corrosionResistance: "Exceptional · Vacuum Brazed Gold Ring",
    keyUse: "Precision cutting edges (Metzenbaum/Mayo) and cross-serrated needle holder jaws.",
    composition: "94% Tungsten Carbide + 6% Cobalt Matrix, vacuum sinter-brazed into surgical steel."
  },
  {
    id: "aisi-420",
    name: "Martensitic Stainless Steel",
    gradeCode: "AISI 420 / DIN 1.4021 / 1.4034",
    rockwellHardness: "52 – 56 HRC",
    tensileStrength: "1,650 MPa",
    autoclaveResistance: "2,500+ Cycles (134°C Vacuum)",
    corrosionResistance: "High · Passivated Nitric Acid Treated",
    keyUse: "Primary construction for scissors, hemostats, artery forceps, and bone elevators.",
    composition: "0.20-0.40% Carbon, 12-14% Chromium, balanced Iron; quench-hardened and tempered."
  },
  {
    id: "aisi-316l",
    name: "Austenitic Stainless Steel (Marine/Bio)",
    gradeCode: "AISI 316L / DIN 1.4404",
    rockwellHardness: "28 – 32 HRC",
    tensileStrength: "850 MPa",
    autoclaveResistance: "10,000+ Cycles (Impervious to rust)",
    corrosionResistance: "Maximum · Completely Non-Magnetic",
    keyUse: "Retractor blades, sterilization containers, hollowware, and surgical trays.",
    composition: "16-18% Chromium, 10-14% Nickel, 2-3% Molybdenum, <0.03% Carbon."
  },
  {
    id: "black-ceramic",
    name: "Black Ceramic PVD (Anti-Glare)",
    gradeCode: "Titanium Aluminum Nitride (TiAlN)",
    rockwellHardness: "80 – 85 HRC Surface",
    tensileStrength: "2,800 MPa Surface",
    autoclaveResistance: "4,000+ Cycles (Chemical & thermal inert)",
    corrosionResistance: "Ultra-High · Zero light bounce under OR LEDs",
    keyUse: "Laser surgery, microsurgery, and high-intensity overhead surgical field instruments.",
    composition: "3-5 micron dense ceramic PVD molecular vapor deposition on surgical stainless steel."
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
    id: "steel-grades",
    category: "Metallurgy & Standards",
    question: "What medical stainless steel grades are used in Ciriti Care instruments?",
    answer: "Ciriti Care instruments are manufactured using surgical-grade AISI 420 (DIN 1.4021/1.4034) martensitic stainless steel for high hardness and cutting sharpness, AISI 316L (DIN 1.4404) austenitic stainless steel for retractor blades and hollowware, and specialized Tungsten Carbide (TC) inlays (68-72 HRC) vacuum sinter-brazed into needle holders and dissecting scissors."
  },
  {
    id: "autoclave-sterilization",
    category: "Sterilization & Maintenance",
    question: "Are your instruments compatible with 134°C pre-vacuum steam autoclaves?",
    answer: "Yes. All Ciriti Care instruments undergo multi-stage nitric passivation per ASTM F899 and ISO 7153-1 standards to prevent pitting and discoloration. They withstand standard hospital autoclaving at 121°C and high-vacuum flash sterilization at 134°C for over 2,500+ operational cycles."
  },
  {
    id: "custom-hospital-marking",
    category: "Procurement & Customization",
    question: "Can hospitals and surgical suites request custom laser-marking or department coding?",
    answer: "Absolutely. We provide high-precision fiber laser marking for hospital names, OT wing identifiers, departmental color coding rings, and GS1-compliant Datamatrix / QR barcoding for sterile processing tracking (CSSD)."
  },
  {
    id: "quote-tray-ordering",
    category: "Procurement & Customization",
    question: "How do I request an official written quotation or GST invoice?",
    answer: "You can assemble your desired instruments using our 'Add to Tray' feature or the 'Surgical Tray Configurator' and dispatch the RFQ directly via WhatsApp (9425504049) or submit our institutional enquiry form. Our sales desk in Sarona, Raipur responds with an itemized formal GST quotation within 2 business hours."
  },
  {
    id: "raipur-chhattisgarh-delivery",
    category: "Logistics & Supply",
    question: "What is the turnaround time for delivery to hospitals in Raipur and across Chhattisgarh?",
    answer: "For standard OT catalog instruments and sets stocked at our Wallfort Salasar, Sarona hub in Raipur, same-day or 24-hour express courier delivery is available throughout Raipur, Durg, Bhilai, Bilaspur, and Rajnandgaon. Specialized custom trays typically ship within 3 to 5 business days."
  },
  {
    id: "warranty-and-sharpening",
    category: "Warranty & Servicing",
    question: "Do you offer sharpening support or replacement guarantee against manufacturing defects?",
    answer: "Every Ciriti Care instrument is backed by our Comprehensive Quality Assurance Warranty against material fatigue, jaw misalignment, or rust under standard operating protocols. We also assist institutional clients with recalibration and TC jaw refurbishment support."
  }
];

