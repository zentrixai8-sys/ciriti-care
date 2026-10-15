import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import {
  Activity,
  Baby,
  Scissors,
  Handshake,
  ShieldCheck,
  Layers,
  Wrench,
  Target,
  HeartPulse,
  Phone,
  Mail,
  Globe,
  MapPin,
  Award,
  BadgeCheck,
  CalendarDays,
  Building2,
  Quote,
} from 'lucide-react';

// Content from the official Criti Care company profile document
const EXPERTISE = [
  {
    icon: Activity,
    short: 'ICU',
    title: 'Intensive Care Unit Equipment',
    text: 'Ventilators, high-flow therapy, patient monitoring and infusion systems for adult critical care.',
    accent: 'from-sky-400 to-blue-600',
    glow: 'rgba(56,189,248,0.35)',
  },
  {
    icon: Baby,
    short: 'NICU',
    title: 'Neonatal Intensive Care Equipment',
    text: 'Baby warmers, phototherapy, bubble CPAP and resuscitation systems for newborn care.',
    accent: 'from-teal-400 to-emerald-600',
    glow: 'rgba(45,212,191,0.35)',
  },
  {
    icon: Scissors,
    short: 'OT',
    title: 'Operation Theatre Equipment',
    text: 'OT lights, OT tables, electrosurgical units, implants and surgical instruments.',
    accent: 'from-amber-400 to-orange-600',
    glow: 'rgba(251,191,36,0.35)',
  },
];

const ASSOCIATIONS = [
  { brand: 'Fisher & Paykel Healthcare', logo: '/logos/trimmed/fisher_paykel.webp', line: 'Respiratory Humidifiers, Bubble CPAP, HFNC & T-Piece Resuscitators' },
  { brand: 'Zeal Medical', logo: '/logos/trimmed/zeal.webp', line: 'Baby Warmers, Phototherapy & Baby Care Products' },
  { brand: 'Plenum Tek', logo: '/logos/trimmed/plenumtek.webp', line: 'Syringe Infusion Pumps & Volumetric Infusion Pumps' },
  { brand: 'Cardiolabs Healthcare', logo: '/logos/trimmed/cardiolabs.webp', line: 'Ventilators & Anaesthesia Work Stations' },
  { brand: 'Nebula Surgical', logo: '/logos/trimmed/nebula.webp', line: 'Orthopaedic Implants & Instruments' },
  { brand: 'Medinain Surgical', logo: '/logos/trimmed/medinain.webp', line: 'OT Lights & OT Tables' },
  { brand: 'Shalya', logo: '/logos/trimmed/shalya.webp', line: 'Electro Surgical Units' },
  { brand: 'Contec Medical', logo: '/logos/trimmed/contec.webp', line: "Patient Monitors, ECG Machines & CTG's" },
];

const WHY_US = [
  { icon: Handshake, title: 'Long-Term Association', text: 'We build lasting relationships with our clients through consistent performance and support.' },
  { icon: ShieldCheck, title: 'Trust & Reliability', text: 'Over 25 years of service excellence has made us a dependable partner in the healthcare sector.' },
  { icon: Layers, title: 'Complete Solutions', text: 'From supply to installation, training and after-sales service, everything under one roof.' },
  { icon: Wrench, title: 'Expert Technical Team', text: 'Our trained engineers ensure minimal downtime and maximum efficiency of your equipment.' },
];

const CONTACT = {
  ceo: 'R.K. Murty',
  mobile: '9425504049',
  landline: '0771-7133811',
  email: 'criticaremed@gmail.com',
  website: 'criticaremedicals.com',
  address: '5 & 104, Salasar Commercial Complex, Salasar Greens, Sarona, Raipur - 492010',
};

const MARQUEE = ['Sales', 'Service', 'ICU', 'NICU', 'OT', 'Installation', 'Training', 'After-Sales Support'];

const EASE = [0.2, 0.8, 0.25, 1] as const;

/** Writes pointer position into CSS variables (no React re-render) for spotlight / tilt effects */
const usePointerVars = (tilt = false) => {
  const ref = useRef<HTMLDivElement>(null);
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    if (tilt) {
      el.style.setProperty('--ry', `${((x - 0.5) * 16).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
    }
  };
  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    ['--mx', '--my', '--rx', '--ry'].forEach((v) => el.style.removeProperty(v));
  };
  return { ref, onPointerMove, onPointerLeave };
};

export const CompanyProfileSection: React.FC = () => {
  const still = useReducedMotion();
  const reveal = (delay = 0) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 26 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-80px' },
          transition: { duration: 0.65, delay, ease: EASE },
        };

  const heroCard = usePointerVars();
  const visitingCard = usePointerVars(true);

  // Partner orbit: active brand cycles automatically, hover/focus takes over
  const [activeBrand, setActiveBrand] = useState(0);
  const [orbitPaused, setOrbitPaused] = useState(false);
  useEffect(() => {
    if (orbitPaused || still) return;
    const t = window.setInterval(() => setActiveBrand((i) => (i + 1) % ASSOCIATIONS.length), 2800);
    return () => window.clearInterval(t);
  }, [orbitPaused, still]);
  const active = ASSOCIATIONS[activeBrand];

  return (
    <section id="company-profile" className="relative py-20 sm:py-28 bg-[#f4f6f9] overflow-hidden scroll-mt-16">
      {/* Background accents */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full bg-amber-300/25 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 -left-40 w-[560px] h-[560px] rounded-full bg-sky-300/25 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.35] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ═══ 1. HERO CARD — rotating gradient border + cursor spotlight ═══ */}
        <motion.div {...reveal()} className="cp-spin-border relative rounded-[32px] p-[2px] shadow-[0_40px_90px_-30px_rgba(15,23,42,0.5)]">
          <div
            ref={heroCard.ref}
            onPointerMove={heroCard.onPointerMove}
            onPointerLeave={heroCard.onPointerLeave}
            className="cp-spotlight relative rounded-[30px] bg-gradient-to-br from-[#06142b] via-[#0a1d3c] to-[#06132a] text-white overflow-hidden"
          >
            <div aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-[520px] h-[520px] bg-sky-500/15 rounded-full blur-[120px]" />
            <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-[420px] h-[420px] bg-amber-500/10 rounded-full blur-[120px]" />
            {/* ECG trace running across the card */}
            <svg aria-hidden="true" className="pointer-events-none absolute left-0 right-0 top-[52%] w-full h-24 opacity-[0.12]" viewBox="0 0 1200 100" preserveAspectRatio="none">
              <path className="cp-ecg" d="M0 50 H260 L290 50 L305 15 L325 90 L345 5 L365 70 L380 50 H700 L730 50 L745 15 L765 90 L785 5 L805 70 L820 50 H1200" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
            </svg>

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 p-6 sm:p-10 lg:p-14">
              {/* Left: identity */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-300/30 text-amber-300 text-[11px] font-mono font-bold uppercase tracking-[0.2em]">
                  <Building2 className="w-3.5 h-3.5" />
                  Company Profile
                </div>
                <h2 className="sr-only">Criti Care Medical Equipments - A Complete Healthcare Solutions</h2>
                <BrandLogo variant="dark" className="mt-6 w-[min(100%,560px)] h-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.5)]" />

                <div className="mt-8 h-px w-24 bg-gradient-to-r from-amber-400 to-transparent" />

                <h3 className="mt-6 text-xs font-mono font-bold uppercase tracking-[0.2em] text-slate-400">About Us</h3>
                <p className="mt-3 text-base sm:text-lg text-slate-200 leading-relaxed">
                  Established on <strong className="text-white">06 June 2000</strong>, Criti Care Medical Equipments has grown into a
                  trusted name in the healthcare industry, specializing in the{' '}
                  <strong className="text-white">sales and service of advanced medical equipment</strong>. With over two decades of
                  experience, we have built a strong reputation for delivering reliable solutions to hospitals, nursing homes and
                  healthcare institutions.
                </p>
              </div>

              {/* Right: seal + key facts */}
              <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-between gap-8">
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 shrink-0">
                  <div aria-hidden="true" className="absolute inset-[18%] rounded-full bg-amber-400/30 blur-2xl cp-pulse" />
                  <motion.svg
                    viewBox="0 0 200 200"
                    className="absolute inset-0 w-full h-full"
                    animate={still ? undefined : { rotate: 360 }}
                    transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                    aria-hidden="true"
                  >
                    <defs>
                      <path id="cp-seal-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
                    </defs>
                    <circle cx="100" cy="100" r="94" fill="none" stroke="rgba(251,191,36,0.25)" strokeDasharray="2 6" />
                    <text className="fill-amber-300" style={{ fontSize: 12.5, fontWeight: 700, fontFamily: 'monospace' }}>
                      <textPath href="#cp-seal-circle" textLength="486" lengthAdjust="spacing">ESTABLISHED 06 JUNE 2000 • 25+ YEARS •</textPath>
                    </text>
                  </motion.svg>
                  <div className="absolute inset-[22%] rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 shadow-[0_0_40px_rgba(251,191,36,0.45),inset_0_2px_0_rgba(255,255,255,0.6),inset_0_-6px_12px_rgba(146,64,14,0.35)] flex flex-col items-center justify-center text-slate-950">
                    <span className="text-[10px] font-mono font-black tracking-widest">SINCE</span>
                    <span className="text-3xl sm:text-4xl font-black font-display leading-none">2000</span>
                  </div>
                </div>

                <div className="w-full grid grid-cols-2 gap-3">
                  {[
                    { icon: CalendarDays, value: '25+ Years', label: 'Of Service Excellence' },
                    { icon: Handshake, value: '8 Brands', label: 'Authorised Dealerships' },
                    { icon: BadgeCheck, value: 'Fujifilm', label: 'Authorised Service Centre' },
                    { icon: MapPin, value: 'All of CG', label: 'Chhattisgarh Service Reach' },
                  ].map(({ icon: Icon, value, label }) => (
                    <div key={label} className="group rounded-2xl bg-white/[0.06] border border-white/10 p-4 backdrop-blur-sm hover:bg-white/[0.1] hover:border-amber-300/50 hover:-translate-y-0.5 transition-all">
                      <Icon className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
                      <div className="mt-2 text-lg sm:text-xl font-black font-display">{value}</div>
                      <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400 leading-tight">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Expertise strip */}
            <div className="relative border-t border-white/10 bg-black/20 p-6 sm:p-10 lg:px-14">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
                <h3 className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-slate-400">Our Expertise</h3>
                <p className="text-sm text-slate-400 max-w-xl sm:text-right">High-quality medical equipment with end-to-end service support.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {EXPERTISE.map(({ icon: Icon, short, title, text, accent, glow }, i) => (
                  <motion.div
                    key={short}
                    {...reveal(0.1 + i * 0.08)}
                    whileHover={still ? undefined : { y: -6 }}
                    className="group relative rounded-2xl bg-white/[0.04] border border-white/10 p-6 overflow-hidden hover:border-white/30 transition-colors"
                    style={{ ['--glow' as string]: glow } as React.CSSProperties}
                  >
                    <div aria-hidden="true" className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_30%_0%,var(--glow),transparent_60%)]" />
                    <div className={`absolute -right-4 -bottom-8 text-[120px] font-black font-display leading-none text-transparent bg-clip-text bg-gradient-to-br ${accent} opacity-15 group-hover:opacity-35 group-hover:-translate-y-2 transition-all duration-500 select-none`}>
                      {short}
                    </div>
                    <div className={`relative w-12 h-12 rounded-2xl bg-gradient-to-br ${accent} flex items-center justify-center shadow-lg group-hover:rotate-6 group-hover:scale-110 transition-transform duration-500`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="relative mt-4 text-[11px] font-mono font-bold uppercase tracking-widest text-amber-300">{short}</div>
                    <h4 className="relative mt-1 text-lg font-bold">{title}</h4>
                    <p className="relative mt-2 text-sm text-slate-400 leading-relaxed">{text}</p>
                  </motion.div>
                ))}
              </div>
              <p className="mt-5 text-sm text-slate-400 leading-relaxed">
                Our deep understanding of critical care requirements allows us to offer the most suitable and efficient solutions to healthcare providers.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ═══ 2. SCROLLING MARQUEE BAND ═══ */}
      <div className="relative mt-16 sm:mt-20 -rotate-[1.5deg] bg-slate-950 py-4 sm:py-5 overflow-hidden shadow-[0_20px_40px_-20px_rgba(15,23,42,0.6)]">
        <div className="cp-marquee flex w-max gap-10">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-10" aria-hidden={dup === 1}>
              {MARQUEE.map((w, i) => (
                <span key={`${dup}-${w}`} className="flex items-center gap-10 text-2xl sm:text-4xl font-black uppercase font-display tracking-tight whitespace-nowrap">
                  <span className={i % 2 === 0 ? 'text-white' : 'cp-outline-text'}>{w}</span>
                  <span className="text-amber-400 text-xl sm:text-2xl">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ═══ 3. ASSOCIATIONS — orbit constellation ═══ */}
        <motion.div {...reveal()} className="mt-16 sm:mt-24 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          {/* Text + active brand detail */}
          <div className="order-2 lg:order-1">
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-700">Our Associations</div>
            <h3 className="mt-2 text-3xl sm:text-5xl font-black text-slate-900 font-display leading-[1.05]">
              Authorised Dealers <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600">&amp; Partners.</span>
            </h3>
            <p className="mt-4 text-slate-600 max-w-lg">We are proud to be authorised dealers and partners of leading healthcare brands.</p>

            {/* Brand pills */}
            <div className="mt-6 flex flex-wrap gap-2">
              {ASSOCIATIONS.map((a, i) => (
                <button
                  key={a.brand}
                  type="button"
                  onMouseEnter={() => { setActiveBrand(i); setOrbitPaused(true); }}
                  onMouseLeave={() => setOrbitPaused(false)}
                  onFocus={() => { setActiveBrand(i); setOrbitPaused(true); }}
                  onBlur={() => setOrbitPaused(false)}
                  onClick={() => setActiveBrand(i)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    i === activeBrand
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {a.brand}
                </button>
              ))}
            </div>

            {/* Active brand card */}
            <motion.div
              key={active.brand}
              initial={still ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="mt-6 flex items-center gap-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-[0_20px_40px_-24px_rgba(15,23,42,0.45)]"
            >
              <div className="w-28 h-16 shrink-0 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2">
                <img src={active.logo} alt={active.brand} className="max-h-full max-w-full object-contain" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-slate-900">{active.brand}</span>
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                    <BadgeCheck className="w-3 h-3" /> Authorised
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600 leading-snug">{active.line}</p>
              </div>
            </motion.div>
          </div>

          {/* Orbit (desktop & tablet) */}
          <div className="order-1 lg:order-2 hidden sm:flex justify-center">
            <div
              className={`cp-orbit relative w-[min(100%,560px)] aspect-square ${orbitPaused ? 'is-paused' : ''}`}
              onMouseEnter={() => setOrbitPaused(true)}
              onMouseLeave={() => setOrbitPaused(false)}
            >
              {/* rings */}
              <div className="absolute inset-[6%] rounded-full border border-dashed border-slate-300" />
              <div className="absolute inset-[22%] rounded-full border border-slate-200 bg-white/50" />
              <div className="absolute inset-[22%] rounded-full cp-orbit-glow" />

              {/* center */}
              <div className="absolute inset-[30%] rounded-full bg-gradient-to-br from-[#06142b] to-[#0d2347] shadow-[0_30px_60px_-20px_rgba(6,20,43,0.7),inset_0_2px_0_rgba(255,255,255,0.08)] flex flex-col items-center justify-center text-center p-4">
                <img src="/images/criti_care_emblem.jpg" alt="" className="w-14 h-14 rounded-full ring-4 ring-white/10 object-cover" />
                <div className="mt-2 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-amber-300">8 Partner Brands</div>
                <div className="mt-1 text-xs text-slate-300 leading-snug px-2 line-clamp-2">{active.brand}</div>
              </div>

              {/* rotating ring of logos */}
              <div className="cp-orbit-ring absolute inset-0">
                {ASSOCIATIONS.map((a, i) => {
                  const angle = (i / ASSOCIATIONS.length) * 360;
                  return (
                    <div
                      key={a.brand}
                      className="absolute left-1/2 top-1/2 w-0 h-0"
                      style={{ transform: `rotate(${angle}deg) translateY(-42cqw)` }}
                    >
                      <div style={{ transform: `rotate(${-angle}deg)` }}>
                        <div className="cp-counter">
                        <button
                          type="button"
                          onMouseEnter={() => setActiveBrand(i)}
                          onFocus={() => { setActiveBrand(i); setOrbitPaused(true); }}
                          onBlur={() => setOrbitPaused(false)}
                          onClick={() => setActiveBrand(i)}
                          className={`cp-orbit-chip -translate-x-1/2 -translate-y-1/2 w-28 h-14 rounded-2xl bg-white border flex items-center justify-center p-2.5 cursor-pointer transition-all duration-300 ${
                            i === activeBrand
                              ? 'border-amber-400 shadow-[0_14px_30px_-10px_rgba(245,158,11,0.55)] scale-110'
                              : 'border-slate-200 shadow-[0_10px_24px_-14px_rgba(15,23,42,0.45)] hover:border-slate-400'
                          }`}
                          aria-label={a.brand}
                        >
                          <img src={a.logo} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                        </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Authorised service centre highlight */}
        <motion.div
          {...reveal(0.1)}
          className="mt-12 relative rounded-3xl overflow-hidden bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white p-6 sm:p-8 shadow-[0_30px_60px_-30px_rgba(225,29,72,0.7)]"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.25)_0_2px,transparent_2px_18px)]" />
          <div aria-hidden="true" className="cp-sheen pointer-events-none absolute inset-0" />
          <div className="relative flex flex-col md:flex-row md:items-center gap-6">
            <div className="shrink-0 rounded-2xl bg-white px-6 py-4 shadow-xl">
              <img src="/logos/trimmed/fujifilm.webp" alt="Fujifilm" className="h-9 sm:h-10 object-contain" />
            </div>
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-rose-100">
                <Award className="w-3.5 h-3.5" />
                Authorised Service Centre
              </div>
              <h4 className="mt-1 text-xl sm:text-2xl font-black font-display">Fujifilm CR &amp; DR Systems</h4>
              <p className="mt-1.5 text-sm text-rose-50/90 leading-relaxed max-w-3xl">
                Our skilled technical team ensures prompt, efficient and reliable service support for imaging systems and critical
                care equipment for the entire Chhattisgarh.
              </p>
            </div>
          </div>
        </motion.div>

        {/* ═══ 4. WHY CHOOSE US — glowing-border cards ═══ */}
        <motion.div {...reveal()} className="mt-16 sm:mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-700">Why Choose Us</div>
              <h3 className="mt-2 text-3xl sm:text-4xl font-black text-slate-900 font-display">
                Four reasons hospitals stay with us<span className="text-amber-500">.</span>
              </h3>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WHY_US.map(({ icon: Icon, title, text }, i) => (
              <motion.div
                key={title}
                {...reveal(i * 0.07)}
                className="cp-glow-card group relative rounded-2xl p-[1.5px]"
              >
                <div className="relative h-full rounded-[15px] bg-white p-6 overflow-hidden">
                  <div className="absolute -top-3 right-3 text-[72px] font-black font-display leading-none text-slate-100 group-hover:text-amber-100 transition-colors select-none">
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div className="relative w-12 h-12 rounded-2xl bg-slate-900 text-amber-300 flex items-center justify-center shadow-[0_10px_20px_-8px_rgba(15,23,42,0.6)] group-hover:bg-gradient-to-br group-hover:from-amber-400 group-hover:to-orange-500 group-hover:text-slate-950 transition-colors duration-300">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="relative mt-5 text-base font-bold text-slate-900">{title}</h4>
                  <p className="relative mt-1.5 text-sm text-slate-600 leading-relaxed">{text}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ═══ 5. COMMITMENT & MISSION ═══ */}
        <div className="mt-16 sm:mt-24 grid grid-cols-1 lg:grid-cols-5 gap-5">
          <motion.div {...reveal()} className="lg:col-span-2 relative rounded-3xl bg-white border border-slate-200 p-7 sm:p-9 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.35)] overflow-hidden">
            <Quote aria-hidden="true" className="absolute -top-2 -right-2 w-28 h-28 text-rose-50" />
            <div className="relative flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div>
              <h4 className="text-xl font-black text-slate-900 font-display">Our Commitment</h4>
            </div>
            <p className="relative mt-4 text-slate-600 leading-relaxed">
              At Criti Care Medical Equipments, we are committed to enhancing healthcare delivery by providing high-quality
              products, prompt service and dependable support. Our mission is to contribute to better patient care through
              reliable medical technology.
            </p>
          </motion.div>

          <motion.div {...reveal(0.08)} className="lg:col-span-3 relative rounded-3xl bg-slate-900 text-white p-7 sm:p-10 overflow-hidden shadow-[0_30px_60px_-30px_rgba(15,23,42,0.8)]">
            <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl" />
            <Quote aria-hidden="true" className="absolute top-6 right-6 w-16 h-16 text-white/5" />
            <div className="relative flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center">
                <Target className="w-5 h-5" />
              </div>
              <h4 className="text-xl font-black font-display">Our Mission</h4>
            </div>
            <p className="relative mt-5 text-lg sm:text-xl text-slate-200 leading-relaxed font-medium">
              To support healthcare providers by offering advanced medical equipment, expert technical service and dependable
              after-sales support, ensuring uninterrupted performance in critical areas like{' '}
              <span className="cp-gradient-text font-bold">ICU, NICU and OT</span>, while maintaining the highest standards of
              quality, reliability and customer satisfaction.
            </p>
            <p className="relative mt-4 text-sm text-slate-400 leading-relaxed">
              We believe in building long-term associations based on trust, transparency and consistent support, delivering
              solutions that healthcare professionals can rely on today and in the future.
            </p>
          </motion.div>
        </div>

        {/* ═══ 6. CONTACT — 3D visiting card ═══ */}
        <motion.div {...reveal()} className="mt-16 sm:mt-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-700">Contact Us</div>
            <h3 className="mt-2 text-3xl sm:text-4xl font-black text-slate-900 font-display leading-tight">
              Let&rsquo;s talk about your hospital&rsquo;s needs<span className="text-amber-500">.</span>
            </h3>
            <p className="mt-3 text-slate-600">Reach our CEO directly for equipment, service and quotations.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`tel:${CONTACT.mobile}`} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold shadow-[0_4px_0_#b45309,0_12px_22px_-8px_rgba(245,158,11,0.6)] active:translate-y-[3px] active:shadow-[0_1px_0_#b45309] transition-all">
                <Phone className="w-4 h-4" /> Call {CONTACT.mobile}
              </a>
              <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-bold shadow-[0_4px_0_#cbd5e1] active:translate-y-[3px] active:shadow-[0_1px_0_#cbd5e1] transition-all">
                <Mail className="w-4 h-4" /> Email Us
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 flex justify-center [perspective:1200px]">
            <div
              ref={visitingCard.ref}
              onPointerMove={visitingCard.onPointerMove}
              onPointerLeave={visitingCard.onPointerLeave}
              className="cp-visiting-card relative w-full max-w-[600px] aspect-[1.75/1] rounded-[22px] text-white overflow-hidden"
            >
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#081a36] via-[#0c2549] to-[#050e20]" />
              <div aria-hidden="true" className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl" />
              <div aria-hidden="true" className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl" />
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-red-500 via-amber-400 to-sky-400" />
              <div aria-hidden="true" className="cp-holo absolute inset-0" />

              <div className="relative h-full flex flex-col justify-between p-5 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <BrandLogo variant="dark" className="h-12 sm:h-16 w-auto" />
                  <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-widest text-amber-300 border border-amber-300/40 rounded-full px-2 py-0.5">
                    Since 2000
                  </span>
                </div>

                <div>
                  <div className="text-xl sm:text-3xl font-black font-display">{CONTACT.ceo}</div>
                  <div className="text-xs sm:text-sm font-semibold text-amber-300">Chief Executive Officer</div>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] sm:text-[13px] text-slate-200">
                  <a href={`tel:${CONTACT.mobile}`} className="flex items-center gap-2 hover:text-amber-300 transition-colors"><Phone className="w-3.5 h-3.5 text-amber-300 shrink-0" />{CONTACT.mobile}</a>
                  <a href={`tel:${CONTACT.landline.replace(/-/g, '')}`} className="flex items-center gap-2 hover:text-amber-300 transition-colors"><Phone className="w-3.5 h-3.5 text-amber-300 shrink-0" />{CONTACT.landline}</a>
                  <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 hover:text-amber-300 transition-colors min-w-0"><Mail className="w-3.5 h-3.5 text-amber-300 shrink-0" /><span className="truncate">{CONTACT.email}</span></a>
                  <a href={`https://${CONTACT.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-amber-300 transition-colors"><Globe className="w-3.5 h-3.5 text-amber-300 shrink-0" />{CONTACT.website}</a>
                  <div className="col-span-2 flex items-start gap-2 text-slate-400"><MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" /><span>{CONTACT.address}</span></div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
