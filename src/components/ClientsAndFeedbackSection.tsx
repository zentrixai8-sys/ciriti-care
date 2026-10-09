import React, { useState } from 'react';
import {
  Building2,
  Star,
  Quote,
  ShieldCheck,
  CheckCircle2,
  Activity,
  Award,
  ChevronRight,
  HeartPulse,
  Stethoscope,
  Sparkles,
  ArrowUpRight,
  MessageSquareQuote
} from 'lucide-react';

interface ClientsAndFeedbackSectionProps {
  onOpenEnquiry: (topic?: string) => void;
}

interface ClientHospital {
  name: string;
  category: 'super-speciality' | 'medical-college' | 'critical-care';
  categoryLabel: string;
  city: string;
  established: string;
  equippedDepartments: string[];
  keyEquipments: string;
  accreditation: string;
}

interface Testimonial {
  id: string;
  author: string;
  role: string;
  hospital: string;
  city: string;
  category: 'icu' | 'surgery' | 'nicu' | 'biomedical';
  avatarInitials: string;
  rating: number;
  quote: string;
  highlight: string;
  equippedSuite: string;
  verifiedYear: string;
}

export const ClientsAndFeedbackSection: React.FC<ClientsAndFeedbackSectionProps> = ({
  onOpenEnquiry,
}) => {
  const [selectedHospitalFilter, setSelectedHospitalFilter] = useState<'all' | 'super-speciality' | 'medical-college' | 'critical-care'>('all');
  const [selectedFeedbackFilter, setSelectedFeedbackFilter] = useState<'all' | 'icu' | 'surgery' | 'nicu' | 'biomedical'>('all');

  const clientHospitals: ClientHospital[] = [
    {
      name: 'AIIMS Raipur',
      category: 'medical-college',
      categoryLabel: 'Apex Medical Institute',
      city: 'Raipur, CG',
      established: 'Institution of National Importance',
      equippedDepartments: ['Critical Care ICU', 'Biomedical Engineering', 'Pulmonology'],
      keyEquipments: 'ICU Ventilators & QA Calibration Standards',
      accreditation: 'INAI Certified',
    },
    {
      name: 'Ramkrishna CARE Hospitals',
      category: 'super-speciality',
      categoryLabel: 'Multi-Speciality Hospital',
      city: 'Pachpedi Naka, Raipur',
      established: '400+ Bedded Tertiary Care',
      equippedDepartments: ['Cardiac OT', 'Medical & Surgical ICU', 'Dialysis'],
      keyEquipments: 'BrioVent R2 Ventilators, F&P Airvo Systems',
      accreditation: 'NABH Accredited',
    },
    {
      name: 'Balco Medical Centre',
      category: 'super-speciality',
      categoryLabel: 'Oncology & Multi-Speciality',
      city: 'Naya Raipur, CG',
      established: 'Comprehensive Cancer Centre',
      equippedDepartments: ['Surgical Oncology OT', 'Intensive Care', 'Post-Op Recovery'],
      keyEquipments: 'Full Modular OT Towers & Anesthesia Stations',
      accreditation: 'NABH & NABL Accredited',
    },
    {
      name: 'NH MMI Narayana Multispeciality',
      category: 'super-speciality',
      categoryLabel: 'Cardiac & Multi-Speciality',
      city: 'Lalpur, Raipur',
      established: 'Flagship Cardiac & Critical Care Unit',
      equippedDepartments: ['Cath Lab ICU', 'Emergency Care', 'Coronary Care'],
      keyEquipments: 'Multipara Patient Monitors & Infusion Systems',
      accreditation: 'NABH Accredited',
    },
    {
      name: 'Apollo Hospitals',
      category: 'super-speciality',
      categoryLabel: 'Tertiary Care Hospital',
      city: 'Rajkishore Nagar, Bilaspur',
      established: 'Premier Healthcare Destination Bilaspur',
      equippedDepartments: ['Neuro & Trauma ICU', 'Orthopedic OT', 'NICU'],
      keyEquipments: 'Cardiolabs ICU Ventilators & Mobile C-Arm',
      accreditation: 'NABH Accredited',
    },
    {
      name: 'Shri Balaji Institute of Medical Science (SBIMS)',
      category: 'medical-college',
      categoryLabel: 'Medical College & Hospital',
      city: 'Mowa, Raipur',
      established: '1000+ Bedded Super-Speciality Campus',
      equippedDepartments: ['Neonatology & NICU', 'General Surgery OT', 'CTVS'],
      keyEquipments: 'Zeal Neonatal Radiant Warmers & Resuscitators',
      accreditation: 'NMC Recognized',
    },
    {
      name: 'Pt. J.N.M. Medical College & Dr. BRAM Hospital',
      category: 'medical-college',
      categoryLabel: 'Govt. Medical College Hospital',
      city: 'Jail Road, Raipur',
      established: 'Apex Government Healthcare Facility',
      equippedDepartments: ['Central Emergency', 'Pediatric ICU', 'Trauma Unit'],
      keyEquipments: 'High-Flow Nasal Cannula Systems & Ventilators',
      accreditation: 'Govt. of Chhattisgarh',
    },
    {
      name: 'Sanjeevani CBCC USA Cancer Hospital',
      category: 'critical-care',
      categoryLabel: 'Specialized Cancer Hospital',
      city: 'Pandri, Raipur',
      established: 'Advanced Oncology Treatment Center',
      equippedDepartments: ['Onco Surgery OT', 'Day Care Chemotherapy', 'ICU'],
      keyEquipments: 'Laparoscopic Tower & Precision Bipolar Diathermy',
      accreditation: 'NABH Accredited',
    },
    {
      name: 'CIMS Medical College Hospital',
      category: 'medical-college',
      categoryLabel: 'Govt. Medical College',
      city: 'Bilaspur, CG',
      established: 'Regional Tertiary Teaching Hospital',
      equippedDepartments: ['ICU Ward', 'Surgery Wards', 'Labor Room'],
      keyEquipments: 'BISTOS Fetal Monitors & Volumetric Syringe Pumps',
      accreditation: 'NMC Recognized',
    },
    {
      name: 'VY Super Speciality Hospital',
      category: 'critical-care',
      categoryLabel: 'Trauma & Super-Speciality',
      city: 'Kamal Vihar, Raipur',
      established: 'Advanced Multi-Organ Transplant Hospital',
      equippedDepartments: ['Surgical ICU', 'Neuro OT', 'Gastroenterology'],
      keyEquipments: 'Endoscopy Video Systems & Critical Monitors',
      accreditation: 'NABH Accredited',
    },
  ];

  const testimonials: Testimonial[] = [
    {
      id: '1',
      author: 'Dr. Arvind Agrawal',
      role: 'Chief of Critical Care & HOD Anesthesiology',
      hospital: 'Ramkrishna CARE Hospitals',
      city: 'Raipur',
      category: 'icu',
      avatarInitials: 'AA',
      rating: 5,
      highlight: 'Flawless Ventilator Uptime & 24/7 Clinical Support',
      quote:
        'During our ICU expansion with 30 additional critical care beds, Criti Care delivered and configured the BrioVent R2 turbine ventilators within record timelines. Their biomedical calibration compliance and 24/7 emergency response have given our clinical team absolute confidence.',
      equippedSuite: 'BrioVent R2 ICU Ventilators & F&P Airvo3 Systems',
      verifiedYear: 'Verified Client Since 2017',
    },
    {
      id: '2',
      author: 'Dr. Sunita Deshmukh',
      role: 'Senior Consultant Neonatologist & NICU Lead',
      hospital: 'Shri Balaji Medical Institute (SBIMS)',
      city: 'Raipur',
      category: 'nicu',
      avatarInitials: 'SD',
      rating: 5,
      highlight: 'Zero Downtime in High-Risk Neonatal Care',
      quote:
        'In a level-3 NICU where every fraction of a degree in thermal regulation matters, the Zeal Medical radiant warmers and Fisher & Paykel Bubble CPAP systems supplied by Criti Care have performed impeccably. Their annual maintenance service (AMC) is always proactive.',
      equippedSuite: 'Zeal Neonatal Life Support & Neopuff Infant Systems',
      verifiedYear: 'Verified Client Since 2019',
    },
    {
      id: '3',
      author: 'Er. Rajeshwar Verma',
      role: 'Chief Biomedical Engineer (HOD BME)',
      hospital: 'AIIMS & Regional Healthcare Consortium',
      city: 'Raipur',
      category: 'biomedical',
      avatarInitials: 'RV',
      rating: 5,
      highlight: 'Strict ISO 13485 Calibration & Genuine Spares',
      quote:
        'What sets Criti Care apart from conventional vendors is their strict adherence to engineering standards. Every mechanical ventilator and surgical imaging unit arrives with certified calibration certificates, complete OEM traceability, and genuine preventive maintenance kits.',
      equippedSuite: 'Biomedical QA Workstations & Cardiolabs Fleets',
      verifiedYear: 'Verified Partner Since 2016',
    },
    {
      id: '4',
      author: 'Dr. Pradeep Mishra',
      role: 'Senior Consultant Laparoscopic & GI Surgeon',
      hospital: 'Apollo Hospitals',
      city: 'Bilaspur',
      category: 'surgery',
      avatarInitials: 'PM',
      rating: 5,
      highlight: 'Exceptional Surgical Ergonomics & Fiber Optics',
      quote:
        'The precision tactile balance of tungsten-carbide surgical scissors and needle holders, combined with the wireless endoscopy cameras supplied by Criti Care, meets international operating theater standards. Zero mechanical flex and ultra-crisp optics.',
      equippedSuite: 'HD Endoscopy Towers & Titanium TC Surgical Sets',
      verifiedYear: 'Verified Client Since 2020',
    },
    {
      id: '5',
      author: 'Dr. Manoj K. Tiwari',
      role: 'Medical Director & Chief of Surgery',
      hospital: 'Sanjeevani CBCC USA Cancer Hospital',
      city: 'Raipur',
      category: 'surgery',
      avatarInitials: 'MT',
      rating: 5,
      highlight: 'Seamless Turnkey OT Integration',
      quote:
        'Criti Care seamlessly commissioned our entire high-dependency onco-surgical OT suite including LED shadowless dual-dome surgical lights and emergency monitoring stations. Their service turnaround time in Raipur is under two hours whenever called upon.',
      equippedSuite: 'Medinain Flare Dual Dome Lights & Contec CMS8000',
      verifiedYear: 'Verified Client Since 2018',
    },
    {
      id: '6',
      author: 'Dr. R. K. Singhania',
      role: 'Head of Pulmonary & Critical Care Medicine',
      hospital: 'VY Super Speciality Hospital',
      city: 'Raipur',
      category: 'icu',
      avatarInitials: 'RS',
      rating: 5,
      highlight: 'Superior Respiratory Care Performance',
      quote:
        'The Fisher & Paykel MR850 heated humidification systems and high-flow nasal therapy machines supplied by Criti Care have proven invaluable for our ARDS patients. Highly knowledgeable technical engineers who understand ICU protocol.',
      equippedSuite: 'MR850 Heated Humidifiers & Optiflow Clinical Suites',
      verifiedYear: 'Verified Client Since 2021',
    },
  ];

  const filteredHospitals =
    selectedHospitalFilter === 'all'
      ? clientHospitals
      : clientHospitals.filter((h) => h.category === selectedHospitalFilter);

  const filteredTestimonials =
    selectedFeedbackFilter === 'all'
      ? testimonials
      : testimonials.filter((t) => t.category === selectedFeedbackFilter);

  return (
    <section id="clients-feedback" className="py-20 bg-slate-950 text-white relative overflow-hidden border-y border-slate-800/80">
      {/* Background Ambient Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-cyan-600/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[500px] h-[400px] bg-blue-600/5 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-10 left-10 w-[400px] h-[300px] bg-emerald-600/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-20">
        
        {/* ── SECTION HEADER ── */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-950/70 border border-cyan-800/60 text-cyan-300 text-xs font-mono font-semibold tracking-wider uppercase shadow-inner">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>Institutional Healthcare Network</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight font-display">
            Trusted by Premier Hospitals <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-400">
              Across Central India
            </span>
          </h2>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Over <strong className="text-white">150+ hospital networks</strong>, government medical colleges, super-speciality institutes, and intensive care units rely on Criti Care for life-support mechanical ventilators, neonatal ICU suites, and certified biomedical engineering support.
          </p>
        </div>

        {/* ── HIGH-IMPACT TRUST METRIC COUNTERS ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-cyan-500/40 transition-all group backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-display group-hover:text-cyan-400 transition-colors">
                150+
              </span>
              <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-800/60 flex items-center justify-center text-cyan-400">
                <Building2 className="w-5 h-5" />
              </div>
            </div>
            <h4 className="text-sm font-bold text-slate-200">Institutional Partners</h4>
            <p className="text-xs text-slate-400 mt-1">Multi-speciality &amp; Govt. Medical Colleges across CG</p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-emerald-500/40 transition-all group backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-display group-hover:text-emerald-400 transition-colors">
                99.6%
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-800/60 flex items-center justify-center text-emerald-400">
                <Activity className="w-5 h-5" />
              </div>
            </div>
            <h4 className="text-sm font-bold text-slate-200">Equipment Uptime SLA</h4>
            <p className="text-xs text-slate-400 mt-1">Zero unplanned downtime in critical life-support ICUs</p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-amber-500/40 transition-all group backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-display group-hover:text-amber-400 transition-colors">
                &lt; 2 Hrs
              </span>
              <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-800/60 flex items-center justify-center text-amber-400">
                <HeartPulse className="w-5 h-5" />
              </div>
            </div>
            <h4 className="text-sm font-bold text-slate-200">Emergency Response</h4>
            <p className="text-xs text-slate-400 mt-1">Rapid on-site biomedical technical dispatch 24/7</p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-blue-500/40 transition-all group backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-display group-hover:text-blue-400 transition-colors">
                12+ Yrs
              </span>
              <div className="w-10 h-10 rounded-xl bg-blue-950 border border-blue-800/60 flex items-center justify-center text-blue-400">
                <Award className="w-5 h-5" />
              </div>
            </div>
            <h4 className="text-sm font-bold text-slate-200">Industry Leadership</h4>
            <p className="text-xs text-slate-400 mt-1">Authorized distribution &amp; biomedical maintenance</p>
          </div>
        </div>

        {/* ── PART 1: OUR CLIENTS INSTITUTIONAL ROSTER ── */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono uppercase text-cyan-400 tracking-wider font-semibold">
                Major Clinical Installations
              </span>
              <h3 className="text-2xl font-bold text-white font-display mt-1">
                Our Esteemed Hospital Clients
              </h3>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSelectedHospitalFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedHospitalFilter === 'all'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All Institutions ({clientHospitals.length})
              </button>
              <button
                onClick={() => setSelectedHospitalFilter('super-speciality')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedHospitalFilter === 'super-speciality'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Super-Speciality
              </button>
              <button
                onClick={() => setSelectedHospitalFilter('medical-college')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedHospitalFilter === 'medical-college'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Medical Colleges
              </button>
              <button
                onClick={() => setSelectedHospitalFilter('critical-care')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedHospitalFilter === 'critical-care'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Oncology &amp; Critical
              </button>
            </div>
          </div>

          {/* Hospital Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredHospitals.map((hospital, idx) => (
              <div
                key={idx}
                className="group p-5 rounded-2xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900 transition-all flex flex-col justify-between shadow-lg relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition-colors pointer-events-none" />

                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 group-hover:text-cyan-300 group-hover:border-cyan-500/40 transition-colors shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-medium text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded-md border border-cyan-800/50">
                      {hospital.accreditation}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {hospital.name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                    <span>{hospital.categoryLabel}</span>
                    <span>·</span>
                    <span className="text-slate-300 font-mono text-[11px]">{hospital.city}</span>
                  </div>

                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {hospital.established}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-start gap-1.5 text-xs text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-[11px]">
                      <strong className="text-slate-200">Equipped:</strong> {hospital.keyEquipments}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {hospital.equippedDepartments.map((dept, dIdx) => (
                      <span
                        key={dIdx}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400"
                      >
                        {dept}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── PART 2: CLIENT FEEDBACK & SURGEON TESTIMONIALS ── */}
        <div className="space-y-8 pt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-amber-400 tracking-wider font-semibold">
                <MessageSquareQuote className="w-4 h-4 text-amber-400" />
                <span>Surgeon &amp; Clinical Endorsements</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white font-display mt-1">
                Client Feedback &amp; Reviews
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Hear directly from the clinicians, surgeons, and biomedical directors who depend on our equipment daily.
              </p>
            </div>

            {/* Department Filter Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSelectedFeedbackFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedFeedbackFilter === 'all'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All Departments
              </button>
              <button
                onClick={() => setSelectedFeedbackFilter('icu')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedFeedbackFilter === 'icu'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                ICU &amp; Critical Care
              </button>
              <button
                onClick={() => setSelectedFeedbackFilter('surgery')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedFeedbackFilter === 'surgery'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Surgical &amp; OT
              </button>
              <button
                onClick={() => setSelectedFeedbackFilter('nicu')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedFeedbackFilter === 'nicu'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                NICU &amp; Neonatology
              </button>
              <button
                onClick={() => setSelectedFeedbackFilter('biomedical')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedFeedbackFilter === 'biomedical'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Biomedical QA
              </button>
            </div>
          </div>

          {/* Testimonial Cards Masonry / Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTestimonials.map((t) => (
              <div
                key={t.id}
                className="group p-6 rounded-2xl bg-slate-900/70 border border-slate-800/90 hover:border-amber-400/40 hover:bg-slate-900 transition-all flex flex-col justify-between shadow-xl relative backdrop-blur-sm"
              >
                <div>
                  {/* Rating Stars & Quote Icon */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1">
                      {[...Array(t.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                      <span className="ml-1.5 text-xs font-bold text-amber-300 font-mono">5.0</span>
                    </div>

                    <Quote className="w-6 h-6 text-slate-700 group-hover:text-amber-400/60 transition-colors" />
                  </div>

                  {/* Highlight Headline */}
                  <h4 className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors leading-snug">
                    "{t.highlight}"
                  </h4>

                  {/* Body Quote */}
                  <p className="mt-3 text-xs text-slate-300 leading-relaxed italic">
                    "{t.quote}"
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800 space-y-3">
                  {/* Verified Installed Suite Tag */}
                  <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800/80">
                    <span className="text-[10px] font-mono text-cyan-400 block font-semibold uppercase">
                      Installed Solution:
                    </span>
                    <span className="text-[11px] text-slate-300 font-medium line-clamp-1">
                      {t.equippedSuite}
                    </span>
                  </div>

                  {/* Author Meta */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-700 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-md border border-cyan-400/40">
                      {t.avatarInitials}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">{t.author}</span>
                        <span title="Verified Hospital Doctor">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{t.role}</p>
                      <p className="text-[10px] text-cyan-400 font-mono font-medium truncate">
                        {t.hospital}, {t.city}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── CLIENT REFERENCE CALLOUT BAR ── */}
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/50 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="space-y-1.5 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 text-cyan-400 text-xs font-mono font-semibold uppercase">
                <Sparkles className="w-4 h-4" />
                <span>Hospital Board &amp; Procurement Verification</span>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-white">
                Require Institutional References or Site Demos in Central India?
              </h4>
              <p className="text-xs text-slate-400 max-w-2xl">
                We connect prospective hospital administrators and biomedical committees directly with peer medical superintendents using our ICU fleets and surgical suites.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <button
                onClick={() => onOpenEnquiry('Request Institutional Hospital References & Site Visits')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-cyan-400/20 cursor-pointer"
              >
                <span>Request References</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
