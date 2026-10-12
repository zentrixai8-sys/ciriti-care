import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Tag,
  X,
  Share2,
  FileText,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Authentic Product Images
import brioventImg from '../assets/products/briovent_r2_icu_ventilator_real.webp';
import petalLightImg from '../assets/products/surgical_led_ot_light_petal.png';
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

interface MediaAndBlogSectionProps {
  onOpenEnquiry?: (subject?: string) => void;
}

export const MediaAndBlogSection: React.FC<MediaAndBlogSectionProps> = ({ onOpenEnquiry }) => {
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  return (
    <section
      id="media-blog"
      className="py-24 sm:py-32 bg-white text-slate-900 relative overflow-hidden scroll-mt-16 select-none"
    >
      {/* Subtle ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 right-1/4 w-[700px] h-[350px] bg-cyan-100/40 blur-[130px] rounded-full -z-10"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── SECTION HEADER ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl mb-16"
        >
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-cyan-800 font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
            <span>CLINICAL MEDIA &amp; HEALTHCARE INSIGHTS</span>
          </div>

          <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 font-display leading-[1.1]">
            Media &amp; Blog<span className="text-cyan-600">.</span>
          </h2>

          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Clinical case studies, hospital installation news, and advanced biomedical technology guides published by the Criti Care clinical and engineering specialists.
          </p>
        </motion.div>

        {/* ── EDITORIAL GRID (4 ARTICLES) ── */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.1 },
            },
          }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {BLOG_POSTS.map((post) => (
            <motion.article
              key={post.id}
              variants={{
                hidden: { opacity: 0, y: 22 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
              }}
              whileHover={{ y: -6 }}
              onClick={() => setSelectedPost(post)}
              className="group flex flex-col justify-between cursor-pointer transition-transform duration-200"
            >
              <div>
                {/* Image Cutout Stage */}
                <div className="relative h-48 sm:h-52 w-full flex items-center justify-center p-4 bg-slate-50/70 rounded-2xl group-hover:bg-cyan-50/50 transition-colors duration-300">
                  <img
                    src={post.image}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                    className="max-h-full max-w-full object-contain drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider font-bold bg-white text-cyan-800 px-2.5 py-1 rounded-md shadow-xs border border-slate-200/60">
                      {post.category}
                    </span>
                  </div>
                </div>

                {/* Metadata */}
                <div className="mt-4 flex items-center gap-3 text-xs text-slate-400 font-mono">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{post.date}</span>
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{post.readTime}</span>
                  </span>
                </div>

                {/* Title & Excerpt */}
                <h3 className="mt-2.5 text-base sm:text-lg font-bold text-slate-900 group-hover:text-cyan-800 transition-colors leading-snug">
                  {post.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              {/* Read Action */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-700 group-hover:text-cyan-900 flex items-center gap-1.5">
                  <span>Read Clinical Study</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
                <BookOpen className="w-4 h-4 text-slate-300 group-hover:text-cyan-600 transition-colors" />
              </div>
            </motion.article>
          ))}
        </motion.div>

        {/* ── FAST SUBSCRIPTION / CASE STUDY REQUEST ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5 }}
          className="mt-20 pt-10 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6"
        >
          <div>
            <h4 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
              Need Clinical Dossiers or Hospital Case Studies?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Receive official clinical whitepapers, installation reports, and technical manuals directly in your inbox.
            </p>
          </div>

          {onOpenEnquiry && (
            <button
              type="button"
              onClick={() => onOpenEnquiry('Clinical Whitepaper & Media Dossier Request')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            >
              <span>Request Media &amp; Clinical Pack</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </motion.div>
      </div>

      {/* ── ARTICLE DETAIL MODAL ── */}
      <AnimatePresence>
        {selectedPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPost(null)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm -z-10"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25 }}
              className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="p-6 sm:p-8 border-b border-slate-100 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider font-bold text-cyan-800 bg-cyan-50 px-2.5 py-1 rounded-md">
                      {selectedPost.category}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {selectedPost.date} · {selectedPost.readTime}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 font-display leading-snug">
                    {selectedPost.title}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 mt-1">
                    By {selectedPost.author} · {selectedPost.authorRole}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-sm text-slate-700 leading-relaxed">
                <p className="text-base text-slate-800 font-medium leading-relaxed">
                  {selectedPost.fullContent.introduction}
                </p>

                {/* Key Takeaways Box */}
                <div className="bg-cyan-50/70 rounded-2xl p-5 border border-cyan-100">
                  <span className="text-xs font-mono uppercase tracking-widest text-cyan-900 font-bold block mb-3">
                    Key Clinical Highlights &amp; Findings:
                  </span>
                  <div className="space-y-2.5">
                    {selectedPost.fullContent.clinicalTakeaways.map((point, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                        <span className="text-xs sm:text-sm text-slate-800 leading-snug">
                          {point}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Paragraphs */}
                {selectedPost.fullContent.bodyParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}

                {/* Conclusion */}
                <div className="pt-4 border-t border-slate-100">
                  <span className="text-xs font-mono uppercase text-slate-500 font-bold block mb-1">
                    Clinical Conclusion:
                  </span>
                  <p className="text-sm text-slate-800 italic">
                    {selectedPost.fullContent.conclusion}
                  </p>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedPost.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-mono bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 sm:p-6 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-slate-500 font-mono">
                  Published by Criti Care Medical Solutions
                </span>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const postTitle = selectedPost.title;
                      setSelectedPost(null);
                      onOpenEnquiry?.(`Inquiry on Clinical Article: ${postTitle}`);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                  >
                    <span>Inquire About Equipment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
