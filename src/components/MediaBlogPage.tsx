import React, { useEffect, useRef, useState } from 'react';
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
import { motion, AnimatePresence, animate, useInView, useReducedMotion } from 'framer-motion';
import { BUSINESS_INFO } from '../data/instrumentsData';

// Authentic Product Images for Blog Articles
import brioventImg from '../assets/products/briovent_r2_icu_ventilator_real.webp';
import petalLightImg from '../assets/products/surgical_led_ot_light_petal.png';
import { RealMomentsGallery } from './RealMomentsGallery';
import airvo3Img from '../assets/products/airvo3_device_real.png';
import cventImg from '../assets/products/cardiolabs_cvent1200t_ventilator_real.png';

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

type FilterTab = 'all' | 'photos' | 'articles';

interface MediaBlogPageProps {
  onBackToHome: () => void;
  onOpenEnquiry: (subject?: string) => void;
}

const EASE = [0.2, 0.8, 0.25, 1] as const;

/** Number that counts up from 0 (with a small pop) when it scrolls into view */
const CountUp: React.FC<{ to: number; suffix?: string; className?: string }> = ({ to, suffix = '', className }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const still = useReducedMotion();
  const [value, setValue] = useState(still ? to : 0);

  useEffect(() => {
    if (!inView || still) return;
    const controls = animate(0, to, {
      duration: to > 1000 ? 2.2 : 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, still, to]);

  return (
    <motion.div
      ref={ref}
      className={`${className ?? ''} tabular-nums`}
      initial={still ? false : { opacity: 0, y: 12, scale: 0.9 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : undefined}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {value.toLocaleString('en-IN')}
      {suffix}
    </motion.div>
  );
};

export const MediaBlogPage: React.FC<MediaBlogPageProps> = ({ onBackToHome, onOpenEnquiry }) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<BlogPost | null>(null);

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
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-cyan-500 selection:text-white">
      {/* ── TOP HERO HEADER ── */}
      <section className="relative pt-28 pb-20 sm:pt-36 sm:pb-24 border-b border-slate-200 overflow-hidden">
        {/* Ambient atmospheric glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-cyan-200/50 via-teal-100/40 to-transparent blur-[140px] -z-0"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumb & Navigation */}
          <div className="flex items-center gap-3 text-xs font-mono text-cyan-700 mb-6">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <span className="text-slate-600">/</span>
            <span className="text-cyan-700 font-semibold tracking-wider uppercase">Media &amp; Events Gallery</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE }}
              className="max-w-3xl"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-50 border border-cyan-300 text-xs font-mono font-bold tracking-widest uppercase text-cyan-700 mb-4 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-cyan-700 animate-pulse" />
                <span>HEALTHCARE EXPOS, CLINICAL DEMOS &amp; MEDIA ARCHIVE</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 font-display leading-[1.08]">
                Expos, Live Demos &amp; <br className="hidden sm:inline" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 via-teal-500 to-sky-600">
                  Clinical Innovations
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed font-normal max-w-2xl">
                Explore Criti Care across premier medical trade shows, hospital ICU hands-on workshops, state surgical conclaves, and peer-reviewed biomedical engineering insights.
              </p>
            </motion.div>

            {/* Quick Metrics Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: EASE }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm"
            >
              <div className="px-3 py-2 border-r border-slate-200">
                <CountUp to={14} suffix="+" className="text-xl sm:text-2xl font-black text-cyan-700 font-mono" />
                <div className="text-[11px] text-slate-500 font-mono tracking-wider uppercase mt-0.5">Medical Expos</div>
              </div>
              <div className="px-3 py-2 border-r border-slate-200">
                <CountUp to={3500} suffix="+" className="text-xl sm:text-2xl font-black text-slate-900 font-mono" />
                <div className="text-[11px] text-slate-500 font-mono tracking-wider uppercase mt-0.5">Delegates Engaged</div>
              </div>
              <div className="px-3 py-2 border-r border-slate-200">
                <CountUp to={45} suffix="+" className="text-xl sm:text-2xl font-black text-teal-600 font-mono" />
                <div className="text-[11px] text-slate-500 font-mono tracking-wider uppercase mt-0.5">Live ICU Demos</div>
              </div>
              <div className="px-3 py-2">
                <CountUp to={100} suffix="%" className="text-xl sm:text-2xl font-black text-slate-900 font-mono" />
                <div className="text-[11px] text-slate-500 font-mono tracking-wider uppercase mt-0.5">NABH &amp; OEM Ready</div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── FILTER & SEARCH CONTROLS ── */}
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {[
              { id: 'all', label: 'All Highlights' },
              { id: 'photos', label: 'Event Photos' },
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
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        
        {/* 0. REAL PHOTOS FROM EVENTS & HOSPITAL VISITS */}
        {activeTab !== 'articles' && !searchQuery && <RealMomentsGallery />}

        {/* 2. CLINICAL ARTICLES & INSIGHTS SECTION */}
        {(activeTab === 'all' || activeTab === 'articles') && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-700">
                  EVIDENCE-BASED PROTOCOLS &amp; ENGINEERING PAPERS
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-display mt-1">
                  Clinical Knowledge &amp; Medical Articles ({filteredArticles.length})
                </h2>
              </div>
            </div>

            {filteredArticles.length === 0 ? (
              <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl">
                <p className="text-slate-500 text-sm">No articles found matching your query.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl">
                {filteredArticles.map((post, idx) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE }}
                    whileHover={{ y: -6 }}
                    onClick={() => setSelectedArticle(post)}
                    className="group relative overflow-hidden bg-white shadow-sm hover:shadow-[0_24px_50px_-20px_rgba(8,47,73,0.55)] rounded-2xl p-5 border border-slate-200 hover:border-transparent transition-[box-shadow,border-color] duration-500 flex flex-col justify-between cursor-pointer"
                  >
                    {/* Hover fill: deep navy-to-cyan wash rising from the bottom */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] bg-gradient-to-br from-[#06213d] via-[#0b3a5c] to-[#0e7490]"
                    />
                    {/* Soft glow + light sweep */}
                    <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-cyan-400/0 group-hover:bg-cyan-400/25 blur-3xl transition-colors duration-700" />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-[1100ms] ease-out bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12" />
                    {/* Top accent line */}
                    <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-[3px] w-0 group-hover:w-full transition-all duration-500 delay-100 bg-gradient-to-r from-cyan-300 via-teal-300 to-amber-300" />

                    <div className="relative">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200 group-hover:bg-white/10 group-hover:text-cyan-200 group-hover:border-cyan-300/40 transition-colors duration-500">
                          {post.category}
                        </span>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 group-hover:text-slate-300 transition-colors duration-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-cyan-700 group-hover:text-cyan-300 transition-colors duration-500" />
                            <span>{post.readTime}</span>
                          </span>
                          <span>•</span>
                          <span>{post.date}</span>
                        </div>
                      </div>

                      <h3 className="text-base sm:text-[17px] font-bold text-slate-900 group-hover:text-white transition-colors duration-500 leading-snug">
                        {post.title}
                      </h3>

                      <p className="mt-2 text-xs sm:text-[13px] text-slate-600 group-hover:text-slate-200 transition-colors duration-500 leading-relaxed line-clamp-2">
                        {post.excerpt}
                      </p>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 group-hover:bg-white/10 group-hover:text-cyan-100 group-hover:border-white/15 transition-colors duration-500"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="relative mt-4 pt-3 border-t border-slate-200 group-hover:border-white/15 transition-colors duration-500 flex items-center justify-between">
                      <div className="text-xs">
                        <div className="font-semibold text-slate-900 group-hover:text-white transition-colors duration-500">{post.author}</div>
                        <div className="text-[10.5px] text-slate-500 group-hover:text-slate-300 transition-colors duration-500">{post.authorRole}</div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedArticle(post);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-cyan-700 bg-cyan-50 border border-cyan-300 group-hover:bg-white group-hover:text-[#0b3a5c] group-hover:border-white group-hover:shadow-[0_6px_18px_-6px_rgba(255,255,255,0.6)] transition-all duration-500 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read Paper</span>
                        <ArrowRight className="w-3 h-0 group-hover:h-3 -ml-1 group-hover:ml-0 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-500" />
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
          className="mt-20 p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-cyan-50 via-white to-sky-50 border border-cyan-300 text-center relative overflow-hidden shadow-2xl"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-radial from-cyan-200/40 to-transparent blur-2xl"
          />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-300 text-xs font-mono font-bold text-cyan-700 uppercase tracking-widest mb-3">
              <Award className="w-3.5 h-3.5 text-cyan-700" />
              <span>INVITE CRITI CARE TO YOUR CONCLAVE OR HOSPITAL</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 font-display">
              Request a Live On-Site Equipment Demonstration
            </h3>

            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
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
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs sm:text-sm font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 transition-all"
              >
                <PhoneCall className="w-4 h-4 text-cyan-700" />
                <span>Call Hotline: {BUSINESS_INFO.phone}</span>
              </a>
            </div>
          </div>
        </motion.div>

      </div>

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
              className="relative w-full max-w-3xl bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-2xl z-10 my-auto text-left"
            >
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="absolute top-4 right-4 z-20 h-10 w-10 rounded-full bg-white border border-slate-200 text-slate-700 shadow-sm flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 sm:p-10 max-h-[85vh] overflow-y-auto">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-mono font-bold mb-4">
                  <span>{selectedArticle.category}</span>
                  <span>•</span>
                  <span>{selectedArticle.readTime}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-display leading-tight mb-4">
                  {selectedArticle.title}
                </h2>

                <div className="flex items-center gap-3 text-xs text-slate-500 font-mono mb-8 pb-6 border-b border-slate-200">
                  <span>By <strong className="text-slate-900">{selectedArticle.author}</strong> ({selectedArticle.authorRole})</span>
                  <span>•</span>
                  <span>{selectedArticle.date}</span>
                </div>

                {/* Article Content */}
                <div className="space-y-6 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                  <p className="text-base text-slate-700 font-medium leading-relaxed">
                    {selectedArticle.fullContent.introduction}
                  </p>

                  <div className="p-5 rounded-2xl bg-cyan-50 border border-cyan-200">
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-700 mb-3">
                      Key Clinical &amp; Engineering Takeaways:
                    </h4>
                    <ul className="space-y-2">
                      {selectedArticle.fullContent.clinicalTakeaways.map((point, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 font-mono">
                          <CheckCircle2 className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {selectedArticle.fullContent.bodyParagraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}

                  <div className="p-4 rounded-xl bg-white border-l-2 border-cyan-400 text-xs sm:text-sm text-slate-600 italic">
                    {selectedArticle.fullContent.conclusion}
                  </div>
                </div>

                {/* Bottom Modal CTA */}
                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {selectedArticle.tags.map((tag) => (
                      <span key={tag} className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">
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
