import React, { useMemo } from 'react';
import {
  ShieldCheck
} from 'lucide-react';
import { GlobeTestimonials, GlobeTestimonial } from './GlobeTestimonials';
import { ClientLogoWall } from './ClientLogoWall';

// Pin spots spread around the whole globe (~60° of longitude apart, alternating north/south),
// so each face sits in its own region and every switch flies a long arc. First spot is Raipur.
const GLOBE_SPOTS = [
  { lat: 21.25, lon: 81.63 },
  { lat: -26, lon: 141 },
  { lat: 40, lon: -156 },
  { lat: -14, lon: -97 },
  { lat: 30, lon: -38 },
  { lat: -30, lon: 22 },
];

interface Testimonial {
  id: string;
  author: string;
  role: string;
  hospital: string;
  city: string;
  category: 'icu' | 'surgery' | 'nicu' | 'biomedical';
  avatarInitials: string;
  /** Real client photo in public/clients/ — initials show until the file exists */
  photo?: string;
  rating: number;
  quote: string;
  highlight: string;
  equippedSuite: string;
  verifiedYear: string;
}

export const ClientsAndFeedbackSection: React.FC = () => {

  const testimonials: Testimonial[] = [
    {
      id: '1',
      author: 'Dr. Arvind Agrawal',
      role: 'Chief of Critical Care & HOD Anesthesiology',
      hospital: 'Ramkrishna CARE Hospitals',
      city: 'Raipur',
      category: 'icu',
      avatarInitials: 'AA',
      photo: '/clients/dr-arvind-agrawal.jpg',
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
      photo: '/clients/dr-sunita-deshmukh.jpg',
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
      photo: '/clients/er-rajeshwar-verma.jpg',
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
      photo: '/clients/dr-pradeep-mishra.jpg',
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
      photo: '/clients/dr-manoj-tiwari.jpg',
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
      photo: '/clients/dr-rk-singhania.jpg',
      rating: 5,
      highlight: 'Superior Respiratory Care Performance',
      quote:
        'The Fisher & Paykel MR850 heated humidification systems and high-flow nasal therapy machines supplied by Criti Care have proven invaluable for our ARDS patients. Highly knowledgeable technical engineers who understand ICU protocol.',
      equippedSuite: 'MR850 Heated Humidifiers & Optiflow Clinical Suites',
      verifiedYear: 'Verified Client Since 2021',
    },
  ];

  const globeReviews = useMemo<GlobeTestimonial[]>(
    () =>
      testimonials.map((t, i) => {
        const spot = GLOBE_SPOTS[i % GLOBE_SPOTS.length];
        return {
          id: t.id,
          name: t.author,
          role: t.role,
          company: t.hospital,
          location: t.city,
          lat: spot.lat,
          lon: spot.lon,
          quote: t.quote,
          initials: t.avatarInitials,
          photo: t.photo,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <section id="clients-feedback" className="pt-20 bg-slate-950 text-white relative overflow-hidden border-y border-slate-800/80 scroll-mt-16">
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
            Over <strong className="text-white">500+ hospital networks</strong>, government medical colleges, super-speciality institutes, and intensive care units rely on Criti Care for life-support mechanical ventilators, neonatal ICU suites, and certified biomedical engineering support.
          </p>
        </div>

        {/* ── PART 1: CLIENT LOGO WALL ── */}
        <ClientLogoWall />

      </div>

      {/* ── PART 2: CLIENT FEEDBACK & REVIEWS (INTERACTIVE GLOBE) — full-bleed band, edge to edge ── */}
      <GlobeTestimonials
        items={globeReviews}
        heading="Client Feedback & Reviews"
        subheading="Pick a face on the globe to read what clinicians across Central India told us."
        className="relative z-10 mt-20 w-full lg:min-h-screen"
      />

    </section>
  );
};
