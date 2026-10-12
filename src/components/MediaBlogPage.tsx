import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Award,
  Sparkles,
  Search,
  Maximize2,
  X,
  ArrowRight,
  BookOpen,
  Clock,
  Tag,
  CheckCircle2,
  Share2,
  ChevronRight,
  PhoneCall,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BUSINESS_INFO } from '../data/instrumentsData';

// Authentic Product Images for Blog Articles
import brioventImg from '../assets/products/briovent_r2_icu_ventilator_real.webp';
import petalLightImg from '../assets/products/surgical_led_ot_light_petal.png';
import airvo3Img from '../assets/products/airvo3_device_real.png';
import cventImg from '../assets/products/cardiolabs_cvent1200t_ventilator_real.png';

export interface ExpoEvent {
  id: string;
  title: string;
  category: 'Expos & Stalls' | 'Live Demos' | 'Conferences & Awards';
  badge: string;
  image: string;
  location: string;
  date: string;
  attendees: string;
  equipment: string;
  highlights: string;
  description: string;
}

export interface BlogPost {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  image: string;
  author: string;
  authorRole: string;
  tags: string[];
  fullContent: {
    introduction: string;
    clinicalTakeaways: string[];
    bodyParagraphs: string[];
    conclusion: string;
  };
}

const EXPO_EVENTS: ExpoEvent[] = [
  {
    id: 'medicall-pavilion',
    title: 'Medicall Healthcare Expo — Criti Care Technology Pavilion',
    category: 'Expos & Stalls',
    badge: 'Flagship Expo Pavilion',
    image: '/images/events/expo_pavilion_booth.jpg',
    location: 'HITEX Exhibition Centre & Pragati Maidan',
    date: 'August 2024',
    attendees: '1,800+ Doctors & Hospital Directors',
    equipment: 'Briovent R2 Turbine Ventilator, Contec M70, 5-Petal OT Light',
    highlights: 'Official launch of next-generation critical care line with live interactive demonstration stalls.',
    description:
      'Criti Care presented its state-of-the-art exhibition pavilion at the premier national healthcare trade show. The stall featured live ICU workstations, touchscreen multi-parameter monitoring systems, and shadowless surgical lighting arrays. Hospital administrators, procurement directors, and chief intensivists experienced hands-on demonstrations of equipment responsiveness and OEM certifications.',
  },
  {
    id: 'icu-ventilator-demo',
    title: 'National Critical Care Summit — Live Ventilator Hands-on Workshop',
    category: 'Live Demos',
    badge: 'Intensive Care Workshop',
    image: '/images/events/expo_ventilator_demo.jpg',
    location: 'National Critical Care Conclave, New Delhi',
    date: 'November 2024',
    attendees: '350+ Intensivists & Anesthesiologists',
    equipment: 'Briovent R2 & Cardiolabs C-Vent 1200T with Precision Test Lung',
    highlights: 'Live waveform analysis, spontaneous breath triggers (<15ms), and leak compensation testing.',
    description:
      'A dedicated clinical engineering masterclass held alongside senior hospital intensivists. Criti Care technical specialists demonstrated real-time artificial lung simulation, showing how adaptive turbine blowers deliver up to 210 L/min instantaneous peak flow and maintain accurate tidal volumes during abrupt pulmonary compliance shifts.',
  },
  {
    id: 'surgical-ot-showcase',
    title: 'State Surgeons & Surgical Technology Conclave',
    category: 'Expos & Stalls',
    badge: 'Surgical Suite Live',
    image: '/images/events/expo_ot_light_showcase.jpg',
    location: 'Medical College Auditorium, Raipur & Central India',
    date: 'January 2025',
    attendees: '500+ General, Ortho & Neuro Surgeons',
    equipment: '5-Petal Multi-Lens LED Surgical Light & Mindray Anesthesia Station',
    highlights: '160,000 Lux deep-cavity illumination, cold optical matrix, and feather-touch arm balance.',
    description:
      'Attended by chief surgeons and operation theatre directors. Criti Care unveiled the 5-petal surgical LED light with adjustable color temperatures (3800K - 5000K) and integrated Endo luminescence mode. Surgeons personally tested the zero-drift counterbalanced suspension arms and optical shadow dilution across deep-cavity surgical models.',
  },
  {
    id: 'medtech-summit-keynote',
    title: 'MedTech Summit & Critical Care Conclave — Leadership Keynote',
    category: 'Conferences & Awards',
    badge: 'Keynote & Panel',
    image: '/images/events/expo_medtech_summit_keynote.jpg',
    location: 'National MedTech Expo Auditorium',
    date: 'March 2025',
    attendees: '1,200+ Healthcare Executives',
    equipment: 'Central Monitoring Solutions, Smart ICU Workflows',
    highlights: 'Panel discussion on "Zero-Downtime Biomedical Engineering in Tier-2 & Tier-3 Medical Institutions".',
    description:
      'Criti Care founders and technical leadership addressed medical delegates on the plenary stage. The session emphasized strategies for eliminating critical care equipment downtime through local calibration hubs, standby loaner machines, and rapid 24/7 engineer dispatch across Central India.',
  },
  {
    id: 'nicu-pediatric-demo',
    title: 'National Neonatal & Pediatric Care Expo',
    category: 'Live Demos',
    badge: 'Neonatology Showcase',
    image: '/images/events/expo_nicu_pediatric.jpg',
    location: 'Pediatric Critical Care Conclave',
    date: 'May 2025',
    attendees: '400+ Neonatologists & Pediatric Care Teams',
    equipment: 'Infant Radiant Warmer, Neopuff Resuscitator, Bubble CPAP System',
    highlights: 'Servo-controlled micro-temperature regulation and safe neonatal peak inspiratory pressures.',
    description:
      'Specialized hands-on workshop highlighting ultra-sensitive neonatal equipment. Specialists tested precision thermoregulation in infant warmers, heated bubble CPAP respiratory interfaces, and controlled resuscitation valves designed specifically for premature newborns and fragile pediatric cases.',
  },
  {
    id: 'healthcare-expo-award',
    title: 'Healthcare Expo Awards Gala 2024 — Distribution Excellence',
    category: 'Conferences & Awards',
    badge: 'Industry Recognition',
    image: '/images/events/expo_award_ceremony.jpg',
    location: 'Grand Convention Gala Pavilion',
    date: 'December 2024',
    attendees: '850+ Industry Dignitaries & Hospital Chains',
    equipment: 'Biomedical Engineering & Institutional Supply Excellence',
    highlights: 'Bestowed the "Excellence in Critical Care & Biomedical Distribution" trophy.',
    description:
      'At the annual Healthcare Expo Gala, Criti Care was honored with the prestigious crystal award for outstanding institutional supply integrity, prompt hospital calibration services, and unwavering commitment to patient safety across Chhattisgarh and adjacent states.',
  },
];

const BLOG_POSTS: BlogPost[] = [
  {
    id: 'turbine-icu-ventilation',
    category: 'Clinical Technology',
    title: 'Turbine vs Compressor: The Shift to Blower-Driven ICU Ventilation',
    excerpt:
      'How high-speed micro-turbine blowers deliver up to 210 L/min peak flow without central hospital compressed air lines, revolutionizing rapid-deployment ICUs.',
    date: 'Oct 2026',
    readTime: '4 min read',
    image: brioventImg,
    author: 'Biomedical Engineering Desk',
    authorRole: 'Criti Care Clinical Research',
    tags: ['Mechanical Ventilation', 'Turbine ICU', 'Critical Care'],
    fullContent: {
      introduction:
        'Modern intensive care units demand flexibility, fast mobility, and unwavering tidal volume delivery. Traditional ventilators rely on external high-pressure central air pipelines or loud mechanical piston compressors that generate excessive heat and require frequent oil maintenance.',
      clinicalTakeaways: [
        'Zero Central Air Line Dependency: Micro-blower turbines generate up to 210 L/min instantaneous peak flow.',
        'Rapid Disaster & Emergency Deployment: Operates off high-pressure oxygen or low-pressure hospital concentrators.',
        'Adaptive Leak Compensation: Advanced algorithms compensate up to 60 L/min of non-invasive mask leakage in real-time.',
        'Lower Lifecycle Maintenance: Friction-free magnetic turbine bearings boast an MTBF exceeding 30,000 continuous hours.',
      ],
      bodyParagraphs: [
        'In multi-specialty hospitals across Chhattisgarh, retrofitting central compressed air pipelines in older buildings can be prohibitively expensive. The Briovent R2 turbine architecture resolves this clinical bottleneck by drawing atmospheric ambient air through HEPA filtration, compressing it internally to precise clinical pressures.',
        'Paired with Swiss CMOSens micro-flow sensors, the turbine ventilator responds to spontaneous patient breathing efforts in under 15 milliseconds, significantly reducing patient-ventilator dyssynchrony during critical weaning phases.',
      ],
      conclusion:
        'For hospital administrators and ICU directors, turbine-driven mechanical ventilation offers both economic agility and tier-1 clinical reliability without architectural compromise.',
    },
  },
  {
    id: 'ot-shadowless-lighting',
    category: 'OT Infrastructure',
    title: '5-Petal Multi-Lens LED Optics: Eliminating Deep-Cavity Shadows',
    excerpt:
      'Clinical case study on how multi-cluster LED surgical lights achieve 160,000 Lux illumination depth with zero thermal tissue desiccation in complex surgery.',
    date: 'Sep 2026',
    readTime: '3 min read',
    image: petalLightImg,
    author: 'Surgical Systems Division',
    authorRole: 'Criti Care OR Solutions',
    tags: ['Surgical Lighting', 'OT Engineering', 'Endo Ambient'],
    fullContent: {
      introduction:
        'In cardiovascular, orthopedic, and neurosurgical procedures, surgeons often lean directly into the surgical field, casting shadows over deep tissue cavities. Conventional single-dome halogen or standard multi-reflector lights frequently generate hot spots and tissue drying.',
      clinicalTakeaways: [
        'Shadowless Optical Overlap: 5 individually angled multi-lens petals cross-illuminate the cavity from multiple complementary vectors.',
        'Cold LED Matrix: Infrared radiation is virtually zero (< 2 mW/m²·Lux), preventing microscopic organ desiccation during multi-hour operations.',
        'Adjustable Color Temperature (3800K - 5000K): Allows surgeons to tailor color contrast between arterial blood, veins, and delicate nerve bundles.',
        'CRI Ra ≥ 96 Color Fidelity: True tissue rendition ensures subtle pathological changes remain instantly discernible.',
      ],
      bodyParagraphs: [
        'Criti Care has completed installations of 5-petal ceiling surgical fixtures across premier medical institutions in Central India. The articulated suspension arms use counterbalanced spring joints, allowing surgical nurses to reposition the light with a light feather-touch.',
        'Integrated Endo mode provides subtle ambient luminescence for laparoscopic and endoscopic procedures, maintaining optimal monitor visibility without blinding the scrub team.',
      ],
      conclusion:
        'Surgical lighting is no longer just illumination—it is an ergonomic and optical extension of the surgeon’s eyes in high-stakes environments.',
    },
  },
  {
    id: 'hfnc-respiratory-protocols',
    category: 'Respiratory Protocol',
    title: 'High-Flow Nasal Cannula (HFNC) Therapy in Adult & Paediatric ICUs',
    excerpt:
      'Evidence-based guidelines on Optiflow nasal high-flow therapy for dead-space washout, mild PEEP generation, and reducing invasive intubation rates.',
    date: 'Aug 2026',
    readTime: '5 min read',
    image: airvo3Img,
    author: 'Clinical Advisory Board',
    authorRole: 'Criti Care Respiratory Care',
    tags: ['Optiflow+', 'High-Flow HFNC', 'Non-Invasive Therapy'],
    fullContent: {
      introduction:
        'Heated and humidified high-flow nasal cannula (HFNC) therapy has emerged as a cornerstone first-line intervention for hypoxemic respiratory failure, bridging the gap between low-flow oxygen therapy and invasive mechanical ventilation.',
      clinicalTakeaways: [
        'Anatomical Dead Space Washout: Continuous flow up to 70 L/min flushes CO2 from the upper nasopharyngeal airway.',
        'Optimal Physiological Conditioning: 37°C temperature with 44 mg/L water vapor maintains mucociliary clearance and prevents mucosal crusting.',
        'Dynamic Positive Airway Pressure: Generates flow-dependent pharyngeal PEEP (approximately 1 cmH2O per 10 L/min flow with closed mouth).',
        'Patient Tolerance & Nutrition: Patients can speak, eat, drink, and take oral medications while receiving therapeutic oxygenation.',
      ],
      bodyParagraphs: [
        'With systems like the F&P Airvo 3 equipped with internal battery mobility, hospital wards can initiate early respiratory stabilization before patients decompensate into full ICU admissions.',
        'Real-time integrated FiO2 titration (21% to 100%) and continuous flow adjustments allow nursing teams to wean oxygen delivery systematically while monitoring oxygen saturation.',
      ],
      conclusion:
        'Early deployment of calibrated HFNC therapy significantly lowers ICU length-of-stay and avoids the trauma of invasive endotracheal intubation.',
    },
  },
  {
    id: 'biomedical-calibration-standards',
    category: 'Quality & Governance',
    title: 'NABL-Traceable Calibration & Electrical Safety in Hospital Equipment',
    excerpt:
      'Understanding IEC 60601-1 electrical leakage standards and annual preventive maintenance (AMC/CMC) protocols for critical care devices.',
    date: 'Jul 2026',
    readTime: '4 min read',
    image: cventImg,
    author: 'Biomedical Quality Audit',
    authorRole: 'Criti Care Standards & QA',
    tags: ['NABL Traceability', 'Biomedical QA', 'IEC 60601-1'],
    fullContent: {
      introduction:
        'In critical care environments, a 5% deviation in delivered ventilator tidal volume or an unmonitored chassis micro-leakage current can have catastrophic clinical consequences. Rigorous calibration is the foundation of patient safety.',
      clinicalTakeaways: [
        'NABL Traceable Digital Analyzers: Periodic sensor verification using certified master flow and pressure calibration benches.',
        'Electrical Safety Testing: Verification of patient leakage currents, earth resistance, and insulation breakdown under IEC 60601-1.',
        'Preventive Maintenance (PM) Kits: Timely replacement of internal O2 cells, air intake filters, and autoclaved exhalation diaphragms.',
        'Statutory NABH & ISO Compliance: Complete digital calibration logs for hospital accreditation and insurance audits.',
      ],
      bodyParagraphs: [
        'Criti Care’s in-house biomedical team conducts on-site diagnostic sweeps for partner hospitals across Chhattisgarh, providing certified calibration certificates that document as-found and as-left performance tolerances.',
        'Having standby backup ventilators and monitors on hand ensures zero bedside downtime during mandatory annual maintenance intervals.',
      ],
      conclusion:
        'Routine biomedical validation protects patients, extends equipment operational lifespan, and ensures hospital compliance with global healthcare governance.',
    },
  },
];

type FilterTab = 'all' | 'expos' | 'demos' | 'conferences' | 'articles';

interface MediaBlogPageProps {
  onBackToHome: () => void;
  onOpenEnquiry: (subject?: string) => void;
}

const EASE = [0.2, 0.8, 0.25, 1] as const;

export const MediaBlogPage: React.FC<MediaBlogPageProps> = ({ onBackToHome, onOpenEnquiry }) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<ExpoEvent | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<BlogPost | null>(null);

  // Filter events
  const filteredEvents = EXPO_EVENTS.filter((ev) => {
    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'expos' && ev.category === 'Expos & Stalls') ||
      (activeTab === 'demos' && ev.category === 'Live Demos') ||
      (activeTab === 'conferences' && ev.category === 'Conferences & Awards');

    const matchesSearch =
      !searchQuery ||
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.equipment.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  // Filter articles
  const filteredArticles = BLOG_POSTS.filter((post) => {
    const matchesTab = activeTab === 'all' || activeTab === 'articles';
    const matchesSearch =
      !searchQuery ||
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())) ||
      post.excerpt.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#050b18] text-white selection:bg-cyan-500 selection:text-white">
      {/* ── TOP HERO HEADER ── */}
      <section className="relative pt-28 pb-20 sm:pt-36 sm:pb-24 border-b border-white/10 overflow-hidden">
        {/* Ambient atmospheric glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-cyan-500/15 via-teal-500/10 to-transparent blur-[140px] -z-0"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumb & Navigation */}
          <div className="flex items-center gap-3 text-xs font-mono text-cyan-400 mb-6">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <span className="text-slate-600">/</span>
            <span className="text-cyan-400 font-semibold tracking-wider uppercase">Media &amp; Events Gallery</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE }}
              className="max-w-3xl"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-xs font-mono font-bold tracking-widest uppercase text-cyan-300 mb-4 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span>HEALTHCARE EXPOS, CLINICAL DEMOS &amp; MEDIA ARCHIVE</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white font-display leading-[1.08]">
                Expos, Live Demos &amp; <br className="hidden sm:inline" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-sky-400">
                  Clinical Innovations
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed font-normal max-w-2xl">
                Explore Criti Care across premier medical trade shows, hospital ICU hands-on workshops, state surgical conclaves, and peer-reviewed biomedical engineering insights.
              </p>
            </motion.div>

            {/* Quick Metrics Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: EASE }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/[0.03] p-4 rounded-2xl border border-white/10 backdrop-blur-md"
            >
              <div className="px-3 py-2 border-r border-white/10">
                <div className="text-xl sm:text-2xl font-black text-cyan-400 font-mono">14+</div>
                <div className="text-[11px] text-slate-400 font-mono tracking-wider uppercase mt-0.5">Medical Expos</div>
              </div>
              <div className="px-3 py-2 border-r border-white/10">
                <div className="text-xl sm:text-2xl font-black text-white font-mono">3,500+</div>
                <div className="text-[11px] text-slate-400 font-mono tracking-wider uppercase mt-0.5">Delegates Engaged</div>
              </div>
              <div className="px-3 py-2 border-r border-white/10">
                <div className="text-xl sm:text-2xl font-black text-teal-300 font-mono">45+</div>
                <div className="text-[11px] text-slate-400 font-mono tracking-wider uppercase mt-0.5">Live ICU Demos</div>
              </div>
              <div className="px-3 py-2">
                <div className="text-xl sm:text-2xl font-black text-white font-mono">100%</div>
                <div className="text-[11px] text-slate-400 font-mono tracking-wider uppercase mt-0.5">NABH &amp; OEM Ready</div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── FILTER & SEARCH CONTROLS ── */}
      <div className="sticky top-0 z-40 bg-[#050b18]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {[
              { id: 'all', label: 'All Highlights' },
              { id: 'expos', label: 'Expos & Stalls' },
              { id: 'demos', label: 'Live Clinical Demos' },
              { id: 'conferences', label: 'Conferences & Awards' },
              { id: 'articles', label: 'Clinical Articles' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as FilterTab)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search expo, city, equipment..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        
        {/* 1. EXPO & EVENT PHOTO GALLERY SECTION */}
        {(activeTab === 'all' || activeTab !== 'articles') && (
          <div className="mb-20">
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                  REAL-WORLD EVENTS &amp; HEALTHCARE EXHIBITIONS
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
                  Healthcare Expo Photo Gallery ({filteredEvents.length})
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                Click any photo to inspect full details
              </span>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="text-center py-16 bg-white/[0.02] border border-white/5 rounded-3xl">
                <p className="text-slate-400 text-sm">No exhibition events found matching your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {filteredEvents.map((ev, idx) => (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE }}
                    whileHover={{ y: -6 }}
                    onClick={() => setSelectedEvent(ev)}
                    className="group bg-white/[0.03] hover:bg-white/[0.06] rounded-3xl border border-white/10 hover:border-cyan-400/50 overflow-hidden transition-all duration-300 flex flex-col cursor-pointer shadow-lg hover:shadow-cyan-500/10"
                  >
                    {/* Event Photo with Hover Zoom */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
                      <img
                        src={ev.image}
                        alt={ev.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-transparent to-transparent opacity-80" />

                      {/* Top Badges */}
                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-slate-950/80 border border-white/20 text-cyan-300 backdrop-blur-md">
                          {ev.badge}
                        </span>
                        <div className="h-8 w-8 rounded-full bg-slate-950/70 border border-white/20 flex items-center justify-center text-white/80 group-hover:text-cyan-400 group-hover:bg-cyan-500/20 transition-colors backdrop-blur-md">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </div>
                      </div>

                      {/* Date & Location Pill on Bottom of Image */}
                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-mono text-slate-300">
                        <span className="inline-flex items-center gap-1 bg-black/60 px-2 py-0.5 rounded-md backdrop-blur-sm">
                          <Calendar className="w-3 h-3 text-cyan-400" />
                          <span>{ev.date}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 bg-black/60 px-2 py-0.5 rounded-md backdrop-blur-sm truncate max-w-[55%]">
                          <MapPin className="w-3 h-3 text-teal-400 shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-cyan-300 transition-colors leading-snug">
                          {ev.title}
                        </h3>

                        <p className="mt-2.5 text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2">
                          {ev.highlights}
                        </p>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs font-mono text-slate-400 group-hover:text-cyan-400 transition-colors">
                        <span className="flex items-center gap-1.5 truncate max-w-[70%]">
                          <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="truncate">{ev.attendees}</span>
                        </span>
                        <span className="flex items-center gap-1 font-bold">
                          <span>Details</span>
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. CLINICAL ARTICLES & INSIGHTS SECTION */}
        {(activeTab === 'all' || activeTab === 'articles') && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                  EVIDENCE-BASED PROTOCOLS &amp; ENGINEERING PAPERS
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
                  Clinical Knowledge &amp; Medical Articles ({filteredArticles.length})
                </h2>
              </div>
            </div>

            {filteredArticles.length === 0 ? (
              <div className="text-center py-16 bg-white/[0.02] border border-white/5 rounded-3xl">
                <p className="text-slate-400 text-sm">No articles found matching your query.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                {filteredArticles.map((post, idx) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE }}
                    whileHover={{ y: -4 }}
                    className="group bg-white/[0.03] hover:bg-white/[0.06] rounded-3xl p-6 sm:p-7 border border-white/10 hover:border-cyan-400/50 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                          {post.category}
                        </span>
                        <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-cyan-400" />
                            <span>{post.readTime}</span>
                          </span>
                          <span>•</span>
                          <span>{post.date}</span>
                        </div>
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-cyan-300 transition-colors leading-snug">
                        {post.title}
                      </h3>

                      <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
                        {post.excerpt}
                      </p>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mt-4">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-white/5"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                      <div className="text-xs">
                        <div className="font-semibold text-white">{post.author}</div>
                        <div className="text-[11px] text-slate-400">{post.authorRole}</div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedArticle(post)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 transition-all cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read Paper</span>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── BOTTOM INSTITUTIONAL CONSULTATION CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mt-20 p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-cyan-950/40 via-slate-900 to-slate-950 border border-cyan-400/30 text-center relative overflow-hidden shadow-2xl"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-radial from-cyan-500/10 to-transparent blur-2xl"
          />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-xs font-mono font-bold text-cyan-300 uppercase tracking-widest mb-3">
              <Award className="w-3.5 h-3.5 text-cyan-400" />
              <span>INVITE CRITI CARE TO YOUR CONCLAVE OR HOSPITAL</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-white font-display">
              Request a Live On-Site Equipment Demonstration
            </h3>

            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Planning an ICU expansion, OT upgrade, or medical conference? Our certified clinical engineering team conducts on-site clinical demonstrations and institutional presentations across Chhattisgarh and Central India.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenEnquiry('Exhibition / On-site Equipment Demo Request')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-xs sm:text-sm font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer"
              >
                <span>Request Equipment Demonstration</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={`tel:${BUSINESS_INFO.phone}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-all"
              >
                <PhoneCall className="w-4 h-4 text-cyan-400" />
                <span>Call Hotline: {BUSINESS_INFO.phone}</span>
              </a>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ── LIGHTBOX MODAL FOR EXPO EVENT PHOTO & DETAILS ── */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="fixed inset-0 bg-black/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="relative w-full max-w-4xl bg-slate-900 border border-white/20 rounded-3xl overflow-hidden shadow-2xl z-10 my-auto text-left"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="absolute top-4 right-4 z-20 h-10 w-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:bg-black/90 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {/* High-Res Photo Banner */}
              <div className="relative aspect-[16/9] max-h-[420px] w-full overflow-hidden bg-black">
                <img
                  src={selectedEvent.image}
                  alt={selectedEvent.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-6 right-6">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-bold bg-cyan-500 text-slate-950 mb-2">
                    {selectedEvent.badge}
                  </span>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-white font-display leading-tight">
                    {selectedEvent.title}
                  </h3>
                </div>
              </div>

              {/* Event Metadata & Details */}
              <div className="p-6 sm:p-8">
                {/* Info Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10 mb-6 font-mono text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Event Date</span>
                    <span className="font-bold text-white flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                      {selectedEvent.date}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Venue &amp; Location</span>
                    <span className="font-bold text-white flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span className="truncate">{selectedEvent.location}</span>
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-slate-400 block text-[10px] uppercase">Delegates Present</span>
                    <span className="font-bold text-cyan-300 flex items-center gap-1 mt-0.5">
                      <Users className="w-3.5 h-3.5 text-cyan-400" />
                      {selectedEvent.attendees}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 mb-2">
                    Equipment Showcased &amp; Live Demos
                  </h4>
                  <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-400/20 text-xs sm:text-sm text-cyan-100 font-mono mb-6">
                    {selectedEvent.equipment}
                  </div>

                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 mb-2">
                    Exhibition Summary &amp; Clinical Impact
                  </h4>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
                    {selectedEvent.description}
                  </p>
                </div>

                {/* Bottom Modal Actions */}
                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-400 font-mono">
                    Official Criti Care Exhibition Archive
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        const subj = `Inquiry regarding equipment from ${selectedEvent.title}`;
                        setSelectedEvent(null);
                        onOpenEnquiry(subj);
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all cursor-pointer"
                    >
                      <span>Enquire About This Equipment</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL FOR CLINICAL BLOG ARTICLE ── */}
      <AnimatePresence>
        {selectedArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedArticle(null)}
              className="fixed inset-0 bg-black/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="relative w-full max-w-3xl bg-slate-900 border border-white/20 rounded-3xl overflow-hidden shadow-2xl z-10 my-auto text-left"
            >
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="absolute top-4 right-4 z-20 h-10 w-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:bg-black/90 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 sm:p-10 max-h-[85vh] overflow-y-auto">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20 text-xs font-mono font-bold mb-4">
                  <span>{selectedArticle.category}</span>
                  <span>•</span>
                  <span>{selectedArticle.readTime}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-white font-display leading-tight mb-4">
                  {selectedArticle.title}
                </h2>

                <div className="flex items-center gap-3 text-xs text-slate-400 font-mono mb-8 pb-6 border-b border-white/10">
                  <span>By <strong className="text-white">{selectedArticle.author}</strong> ({selectedArticle.authorRole})</span>
                  <span>•</span>
                  <span>{selectedArticle.date}</span>
                </div>

                {/* Article Content */}
                <div className="space-y-6 text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
                  <p className="text-base text-slate-200 font-medium leading-relaxed">
                    {selectedArticle.fullContent.introduction}
                  </p>

                  <div className="p-5 rounded-2xl bg-cyan-950/20 border border-cyan-400/20">
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 mb-3">
                      Key Clinical &amp; Engineering Takeaways:
                    </h4>
                    <ul className="space-y-2">
                      {selectedArticle.fullContent.clinicalTakeaways.map((point, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-cyan-100 font-mono">
                          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {selectedArticle.fullContent.bodyParagraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}

                  <div className="p-4 rounded-xl bg-white/[0.02] border-l-2 border-cyan-400 text-xs sm:text-sm text-slate-300 italic">
                    {selectedArticle.fullContent.conclusion}
                  </div>
                </div>

                {/* Bottom Modal CTA */}
                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {selectedArticle.tags.map((tag) => (
                      <span key={tag} className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-400">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const subj = `Inquiry regarding ${selectedArticle.title}`;
                      setSelectedArticle(null);
                      onOpenEnquiry(subj);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all cursor-pointer"
                  >
                    <span>Enquire on This Technology</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
