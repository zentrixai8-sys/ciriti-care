import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Clock,
  Sparkles,
  Lightbulb,
  ShieldCheck,
  HeartHandshake,
  Users,
  CheckCircle2,
  ArrowRight,
  X,
  Send,
  PhoneCall,
  Mail,
  GraduationCap,
  TrendingUp,
  Award,
  ChevronRight,
  UploadCloud,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BUSINESS_INFO } from '../data/instrumentsData';

interface CareerPageProps {
  onBackToHome: () => void;
  onOpenEnquiry?: (subject?: string) => void;
}

export interface JobOpening {
  id: string;
  title: string;
  department: string;
  category: 'biomedical' | 'sales' | 'operations' | 'fresher';
  location: string;
  experience: string;
  type: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
}

const JOB_OPENINGS: JobOpening[] = [
  {
    id: 'sr-biomedical-service-engineer',
    title: 'Senior Biomedical Service Engineer',
    department: 'Technical & Engineering Services',
    category: 'biomedical',
    location: 'Raipur, Chhattisgarh (HQ)',
    experience: '2 - 5 Years',
    type: 'Full Time',
    description:
      'Lead hospital installations, preventive maintenance routines, sensor calibration, and emergency diagnostic troubleshooting for ICU ventilators, patient monitors, and OT lighting across premier healthcare institutions.',
    responsibilities: [
      'Perform on-site installation, commissioning, and validation of turbine ICU ventilators and multiparameter monitors.',
      'Execute periodic preventive maintenance (PPM) and NABL-traceable electrical safety checks under IEC 60601-1 standards.',
      'Diagnose hardware board-level faults, pneumatics, and sensor calibration in critical care environments.',
      'Conduct technical training sessions for hospital nursing supervisors and biomedical department staff.',
    ],
    qualifications: [
      'B.E. / B.Tech or Diploma in Biomedical Engineering / Electronics & Instrumentation.',
      '2+ years of hands-on experience in ICU ventilators or patient monitoring equipment.',
      'Strong diagnostic capability with multimeters, safety analyzers, and flow/pressure calibration benches.',
      'Valid driving license and willingness to travel for on-site hospital support across Chhattisgarh.',
    ],
  },
  {
    id: 'clinical-sales-specialist-icu',
    title: 'Clinical Sales Specialist — ICU & Critical Care',
    department: 'Institutional Healthcare Sales',
    category: 'sales',
    location: 'Raipur & Central India',
    experience: '2 - 6 Years',
    type: 'Full Time',
    description:
      'Drive institutional relationships with private hospital directors, intensivists, and healthcare procurement committees. Demonstrate life-support equipment and close competitive hospital quotations.',
    responsibilities: [
      'Identify and engage key decision-makers: Hospital Owners, Medical Superintendents, and Chief Intensivists.',
      'Conduct persuasive equipment demonstrations highlighting clinical ventilation modes, Optiflow HFNC, and shadowless OT lights.',
      'Generate institutional GST quotations and follow through from product trial to final purchase order.',
      'Maintain strong after-sales relations to secure recurring Annual Maintenance Contracts (AMC/CMC).',
    ],
    qualifications: [
      'Degree in Biomedical Engineering, Science (B.Sc), Biotechnology, or Healthcare Marketing (MBA preferred).',
      'Proven track record in hospital equipment sales or medical device distribution in Central India.',
      'Excellent verbal presentation skills in Hindi and English.',
      'Strong negotiation skills with hospital purchase committees.',
    ],
  },
  {
    id: 'field-application-specialist',
    title: 'Field Clinical Application Specialist (Respiratory)',
    department: 'Clinical Education & Training',
    category: 'biomedical',
    location: 'Chhattisgarh & Adjacent Regions',
    experience: '1 - 4 Years',
    type: 'Full Time',
    description:
      'Bridge the gap between technology and bedside medical practice. Train doctors and nurses on ventilator waveforms, trigger sensitivity, lung mechanics, and heated humidification protocols.',
    responsibilities: [
      'Deliver bedside clinical application training on turbine ICU ventilators and F&P Airvo systems.',
      'Support intensivists and anesthesiologists during initial patient clinical trials and complex weaning cases.',
      'Develop localized clinical guides, quick-reference algorithm charts, and training presentations for ICU nurses.',
      'Gather clinical feedback from doctors to report to OEM engineering teams.',
    ],
    qualifications: [
      'B.Sc Respiratory Therapy / Biomedical Engineering / Nursing with ICU experience.',
      'Deep understanding of mechanical ventilation graphics (flow-volume loops, compliance, PEEP, pressure-time curves).',
      'Patient-centric empathy and polished communication skills.',
    ],
  },
  {
    id: 'biomedical-trainee-intern',
    title: 'Biomedical Engineering Trainee (GET)',
    department: 'Technical Services & QA',
    category: 'fresher',
    location: 'Raipur HQ Workstation',
    experience: 'Fresher / 0 - 1 Year',
    type: 'Full Time (Training to Permanent)',
    description:
      'Fast-track entry into life-support medical technology. Receive rigorous mentorship under senior engineers on sensor calibration, test lung simulation, circuit testing, and hospital installations.',
    responsibilities: [
      'Assist senior engineers in workbench equipment testing, calibration documentation, and dispatch inspections.',
      'Learn routine electrical safety standards, battery impedance checks, and turbine filter replacements.',
      'Accompany senior field engineers during hospital delivery and installation rounds.',
      'Maintain digital service registers, AMC warranty dates, and equipment job cards.',
    ],
    qualifications: [
      'Recent graduate (Diploma / B.Tech) in Biomedical Engineering (2024 / 2025 / 2026 batch).',
      'Hungry to learn, tech-savvy, and passionate about life-saving medical devices.',
      'Good teamwork and disciplined work ethic.',
    ],
  },
  {
    id: 'logistics-inventory-coordinator',
    title: 'Medical Inventory & Operations Coordinator',
    department: 'Operations & Supply Chain',
    category: 'operations',
    location: 'Raipur Office',
    experience: '1 - 3 Years',
    type: 'Full Time',
    description:
      'Coordinate rapid spare-parts dispatch, emergency loaner ventilator movement, warranty tracking, and seamless OEM procurement logistics.',
    responsibilities: [
      'Manage inventory levels for critical spare parts: O2 sensors, flow sensors, patient circuits, and battery packs.',
      'Coordinate prompt dispatch of emergency loaner units to hospitals during critical breakdown calls.',
      'Liaise with OEM manufacturing partners for warranty replacement dispatches and delivery tracking.',
      'Maintain accurate ERP inventory logs, GST e-way bills, and transit documentation.',
    ],
    qualifications: [
      'Graduate in Commerce, Logistics, Supply Chain, or General Science.',
      'Experience in inventory handling, warehouse management, or medical distribution.',
      'Proficiency in Excel, inventory software, and prompt client communication.',
    ],
  },
];

const EASE = [0.2, 0.8, 0.25, 1] as const;

export const CareerPage: React.FC<CareerPageProps> = ({ onBackToHome }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeJobForModal, setActiveJobForModal] = useState<JobOpening | null>(null);
  const [isGeneralApplyOpen, setIsGeneralApplyOpen] = useState(false);

  // Application Form state
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantExp, setApplicantExp] = useState('');
  const [applicantCity, setApplicantCity] = useState('');
  const [applicantRole, setApplicantRole] = useState('');
  const [applicantMessage, setApplicantMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const openPositionsRef = useRef<HTMLDivElement>(null);

  const scrollToOpenPositions = () => {
    openPositionsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredJobs = JOB_OPENINGS.filter((job) => {
    if (selectedCategory === 'all') return true;
    return job.category === selectedCategory;
  });

  const handleOpenApply = (job: JobOpening) => {
    setActiveJobForModal(job);
    setApplicantRole(job.title);
    setIsSubmitted(false);
  };

  const handleOpenGeneralApply = () => {
    setIsGeneralApplyOpen(true);
    setApplicantRole('Spontaneous Application / General Profile');
    setIsSubmitted(false);
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  const handleSendViaWhatsApp = () => {
    const text = `*New Job Application — Criti Care Careers*%0A%0A*Name:* ${applicantName}%0A*Role:* ${applicantRole}%0A*Phone:* ${applicantPhone}%0A*Email:* ${applicantEmail}%0A*Experience:* ${applicantExp}%0A*Location:* ${applicantCity}%0A*Note:* ${applicantMessage}`;
    window.open(`https://wa.me/91${BUSINESS_INFO.phone}?text=${text}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-cyan-500 selection:text-white font-sans">
      
      {/* ── 1. HERO BANNER (Vinod Medical Style with White Background) ── */}
      <section className="relative pt-28 pb-20 sm:pt-36 sm:pb-28 bg-white text-slate-900 border-b border-slate-200 overflow-hidden">
        {/* Subtle light ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[450px] bg-cyan-100/40 blur-[130px] rounded-full -z-0"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-3 text-xs font-mono text-cyan-800 mb-6">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-cyan-700 font-bold tracking-wider uppercase">Careers &amp; Life at Criti Care</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-50 border border-cyan-200 text-xs font-mono font-bold tracking-widest uppercase text-cyan-800 mb-4 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-cyan-600 animate-pulse" />
              <span>BUILD MEANINGFUL HEALTHCARE CAREERS IN CENTRAL INDIA</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 font-display leading-[1.08]">
              Career at <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 via-teal-600 to-sky-700">
                Criti Care
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              Take a look at our workspaces where our engineering and clinical teams collaborate, innovate, and bring life-saving healthcare technology to life.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={scrollToOpenPositions}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full text-xs sm:text-sm font-bold bg-slate-900 hover:bg-cyan-700 text-white shadow-lg shadow-slate-900/10 transition-all cursor-pointer"
              >
                <span>View Open Positions</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleOpenGeneralApply}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-xs sm:text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300/80 transition-all cursor-pointer"
              >
                <span>Submit Spontaneous Resume</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── 2. OUR CULTURE SECTION (White Background & Clean Floating Icons) ── */}
      <section className="py-20 sm:py-28 border-b border-slate-200 relative overflow-hidden bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            
            {/* Left Column: Culture Narrative */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease: EASE }}
              className="lg:col-span-5 space-y-4"
            >
              <div className="text-xs font-mono font-bold tracking-[0.2em] uppercase text-cyan-700">
                HOW WE GROW &amp; COLLABORATE
              </div>

              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 font-display leading-tight">
                Our Culture<span className="text-cyan-600">.</span>
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                At Criti Care, we believe that our people are our greatest asset. We believe in working together as a team to bring out the best in each other. We encourage fresh ideas, value everyone&apos;s input, and ensure that each team member plays an essential role in our shared success.
              </p>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                We believe in providing a positive environment where employees can grow both professionally and personally. At Criti Care, you&apos;ll have the opportunity to speak up, take ownership, and see the real clinical impact of your work on patients across Central India.
              </p>

              <div className="pt-4 flex items-center gap-6 text-xs font-mono text-cyan-800">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-cyan-600" />
                  <span>No Micromanagement</span>
                </span>
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  <span>OEM Training</span>
                </span>
              </div>
            </motion.div>

            {/* Right Column: 4 Culture Pillars (Container-Free Floating Layout) */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-12 sm:gap-y-14">
              {[
                {
                  icon: Lightbulb,
                  title: 'Innovation',
                  desc: 'We encourage a culture of creativity where new clinical engineering ideas and modern hospital workflows are welcomed and embraced.',
                  iconColor: 'text-amber-500',
                  glowColor: 'from-amber-400/20 to-orange-500/0',
                },
                {
                  icon: ShieldCheck,
                  title: 'Ownership',
                  desc: 'Employees are given the responsibility and freedom to take ownership, innovate on client hospital solutions, and make impactful decisions.',
                  iconColor: 'text-cyan-600',
                  glowColor: 'from-cyan-400/20 to-blue-500/0',
                },
                {
                  icon: HeartHandshake,
                  title: 'Respect',
                  desc: 'We cultivate an open, respectful environment where every voice is heard, diverse perspectives are respected, and team contributions are valued.',
                  iconColor: 'text-rose-500',
                  glowColor: 'from-rose-400/20 to-pink-500/0',
                },
                {
                  icon: Users,
                  title: 'Teamwork',
                  desc: 'We work closely across clinical sales, biomedical calibration, and hospital dispatch, valuing ideas from everyone because good ideas come from anywhere.',
                  iconColor: 'text-teal-600',
                  glowColor: 'from-teal-400/20 to-emerald-500/0',
                },
              ].map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: idx * 0.1, ease: EASE }}
                    className="group"
                  >
                    {/* Floating Icon with Ambient Glow (Zero Box Container) */}
                    <div className="relative mb-5 inline-block">
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-3 bg-gradient-to-br ${pillar.glowColor} rounded-full blur-xl opacity-60 group-hover:opacity-100 transition-opacity duration-300`}
                      />
                      <Icon className={`relative w-11 h-11 ${pillar.iconColor} transition-transform duration-300 group-hover:scale-110`} />
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 font-display group-hover:text-cyan-700 transition-colors">
                      {pillar.title}
                    </h3>

                    <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                      {pillar.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>

          </div>
        </div>
      </section>

      {/* ── 3. WHY JOIN US? FEATURE BANNER (White Background with Team Photo) ── */}
      <section className="py-20 sm:py-28 border-b border-slate-200 relative overflow-hidden bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            {/* Left: Authentic Workplace Team Photo */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, ease: EASE }}
              className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-slate-200 shadow-xl bg-slate-100 group"
            >
              <img
                src="/images/career/career_team_collaboration.jpg"
                alt="Criti Care Biomedical Engineering Team Workspace"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 aspect-[16/10]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-mono text-white">
                <span className="flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-lg backdrop-blur-md font-medium">
                  <Award className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Criti Care Service &amp; Training Center</span>
                </span>
                <span className="text-slate-200 text-[11px] font-medium hidden sm:inline drop-shadow">Raipur HQ</span>
              </div>
            </motion.div>

            {/* Right: Why Join Us Copy & Action */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, ease: EASE }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-xs font-mono font-bold uppercase text-cyan-800">
                <span>WORK WITH PURPOSE</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 font-display leading-tight">
                Why Join Us?
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                At Criti Care, we believe in work that excites you every Monday, teammates who push you forward, and growth that extends beyond the office. This is where talent meets opportunity—where you&apos;ll be supported without being micromanaged. If you&apos;re looking to build something meaningful, your journey starts here.
              </p>

              {/* Key Benefits Grid */}
              <div className="grid grid-cols-2 gap-3.5 pt-2 font-mono text-xs text-slate-700">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 font-medium shadow-xs">
                  <TrendingUp className="w-4 h-4 text-cyan-600 shrink-0" />
                  <span>Rapid Career Progression</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 font-medium shadow-xs">
                  <GraduationCap className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Certified OEM Training</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 font-medium shadow-xs">
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Competitive Compensation</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 font-medium shadow-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Healthcare Coverage</span>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={scrollToOpenPositions}
                  className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-bold bg-slate-900 hover:bg-cyan-700 text-white shadow-lg shadow-slate-900/10 transition-all cursor-pointer"
                >
                  <span>Join Today — View Open Roles</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* ── 4. OPEN POSITIONS SECTION (Light Theme) ── */}
      <section ref={openPositionsRef} className="py-20 sm:py-28 relative bg-slate-50/70 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE }}
            className="text-center max-w-2xl mx-auto mb-14"
          >
            <div className="text-xs font-mono font-bold tracking-[0.2em] uppercase text-cyan-700 mb-2">
              DISCOVER YOUR CALLING
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 font-display">
              Open Positions
            </h2>

            <p className="mt-4 text-sm sm:text-base text-slate-600">
              Find the role that&apos;s perfect for you and take the first step toward a fulfilling career at Criti Care.
            </p>

            {/* Department Filter Pills */}
            <div className="mt-8 flex items-center justify-center gap-2 flex-wrap">
              {[
                { id: 'all', label: 'All Openings' },
                { id: 'biomedical', label: 'Biomedical & Engineering' },
                { id: 'sales', label: 'Clinical Sales' },
                { id: 'operations', label: 'Operations & Logistics' },
                { id: 'fresher', label: 'Trainees & Freshers' },
              ].map((tab) => {
                const active = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white shadow-sm font-bold'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Job Openings List */}
          <div className="space-y-6">
            {filteredJobs.map((job, idx) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE }}
                className="group p-6 sm:p-8 rounded-3xl bg-white hover:bg-white border border-slate-200/90 hover:border-cyan-500 transition-all duration-300 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-sm hover:shadow-xl"
              >
                <div className="max-w-3xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
                      {job.department}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      {job.type}
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 group-hover:text-cyan-700 transition-colors font-display">
                    {job.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                    {job.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-500 pt-1">
                    <span className="flex items-center gap-1.5 text-teal-700 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-teal-600" />
                      <span>{job.location}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-cyan-600" />
                      <span>Experience: {job.experience}</span>
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenApply(job)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold bg-slate-900 hover:bg-cyan-700 text-white shadow-sm hover:shadow-md transition-all cursor-pointer"
                  >
                    <span>Apply for Role</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── 5. CAN'T FIND YOUR ROLE? SPONTANEOUS APPLY BANNER (Clean Light Card) ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mt-16 p-8 sm:p-12 rounded-3xl bg-white border border-slate-200 text-center relative overflow-hidden shadow-lg"
          >
            <div className="max-w-2xl mx-auto relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-xs font-mono font-bold text-cyan-800 uppercase mb-3">
                <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                <span>DON&apos;T SEE THE EXACT ROLE?</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 font-display">
                Send Us Your Resume Anyway
              </h3>

              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                We are constantly growing across Chhattisgarh and Central India. If you are passionate about biomedical engineering, medical sales, or healthcare operations, we want to hear from you.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={handleOpenGeneralApply}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-xs sm:text-sm font-bold bg-slate-900 hover:bg-cyan-700 text-white shadow-md transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Profile for Future Openings</span>
                </button>

                <a
                  href={`mailto:${BUSINESS_INFO.email}?subject=Job%20Application%20—%20Criti%20Care%20Careers`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-all"
                >
                  <Mail className="w-4 h-4 text-cyan-700" />
                  <span>Email: {BUSINESS_INFO.email}</span>
                </a>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* ── 6. INTERACTIVE JOB APPLICATION MODAL (Clean Light Theme) ── */}
      <AnimatePresence>
        {(activeJobForModal || isGeneralApplyOpen) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setActiveJobForModal(null);
                setIsGeneralApplyOpen(false);
              }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-2xl z-10 my-auto text-left"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setActiveJobForModal(null);
                  setIsGeneralApplyOpen(false);
                }}
                className="absolute top-4 right-4 z-20 h-10 w-10 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 sm:p-8">
                {isSubmitted ? (
                  <div className="text-center py-10 space-y-4">
                    <div className="h-16 w-16 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 font-display">
                      Application Submitted Successfully!
                    </h3>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      Thank you, <strong className="text-slate-900">{applicantName || 'Candidate'}</strong>. Our talent acquisition and biomedical leadership team will review your application for <strong className="text-cyan-700">{applicantRole}</strong> within 48 hours.
                    </p>
                    <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleSendViaWhatsApp}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-sm"
                      >
                        <span>Send Instant Copy on WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveJobForModal(null);
                          setIsGeneralApplyOpen(false);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs cursor-pointer border border-slate-200"
                      >
                        <span>Close Window</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 text-xs font-mono font-bold mb-3">
                      <span>OFFICIAL APPLICATION FORM</span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 font-display mb-1">
                      {activeJobForModal ? activeJobForModal.title : 'Spontaneous Job Application'}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-500 mb-6 font-mono">
                      {activeJobForModal
                        ? `${activeJobForModal.department} • ${activeJobForModal.location}`
                        : 'Criti Care Medical Equipments Talent Network'}
                    </p>

                    <form onSubmit={handleSubmitApplication} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-mono text-slate-700 mb-1.5 font-medium">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Rahul Sharma"
                            value={applicantName}
                            onChange={(e) => setApplicantName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-cyan-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono text-slate-700 mb-1.5 font-medium">
                            Contact Phone Number *
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="e.g. +91 98765 43210"
                            value={applicantPhone}
                            onChange={(e) => setApplicantPhone(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-cyan-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-mono text-slate-700 mb-1.5 font-medium">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="e.g. rahul@example.com"
                            value={applicantEmail}
                            onChange={(e) => setApplicantEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-cyan-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono text-slate-700 mb-1.5 font-medium">
                            Years of Relevant Experience *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. 2 Years / Fresher"
                            value={applicantExp}
                            onChange={(e) => setApplicantExp(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-cyan-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-700 mb-1.5 font-medium">
                          Current Location / City *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Raipur / Bilaspur / Durg / Open to relocate"
                          value={applicantCity}
                          onChange={(e) => setApplicantCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-cyan-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-700 mb-1.5 font-medium">
                          Brief Introduction &amp; Skills Note
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Tell us about your background in biomedical engineering, ventilators, or clinical sales..."
                          value={applicantMessage}
                          onChange={(e) => setApplicantMessage(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-cyan-500 resize-none"
                        />
                      </div>

                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="text-[11px] font-mono text-slate-500">
                          Resumes can also be emailed to <strong className="text-cyan-700">{BUSINESS_INFO.email}</strong>
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <button
                            type="submit"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-slate-900 hover:bg-cyan-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                            <span>Submit Application</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
