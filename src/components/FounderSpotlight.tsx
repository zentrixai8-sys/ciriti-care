import React, { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, BadgeCheck, CalendarDays, Handshake, MapPin, MessageSquare, Phone, Quote, Sparkles } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

const FOUNDER_PHOTO = '/founder_stylish.jpg';

// Facts from the official company profile
const FACTS = [
  { icon: CalendarDays, value: '2000', label: 'Founded' },
  { icon: Award, value: '25+', label: 'Years of Service' },
  { icon: Handshake, value: '8', label: 'Brand Dealerships' },
  { icon: MapPin, value: 'All CG', label: 'Service Reach' },
];

const EASE = [0.2, 0.8, 0.25, 1] as const;

export const FounderSpotlight: React.FC = () => {
  const still = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  // Mouse-driven 3D tilt written to CSS variables (no re-render)
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || still) return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${((x - 0.5) * 18).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };
  const onPointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    ['--rx', '--ry', '--mx', '--my'].forEach((v) => el.style.removeProperty(v));
  };

  const reveal = (delay = 0) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-80px' },
          transition: { duration: 0.7, delay, ease: EASE },
        };

  return (
    <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
      {/* ── Portrait: gold-framed 3D card ── */}
      <motion.div {...reveal()} className="lg:col-span-5 flex justify-center">
        <div className="relative w-full max-w-[420px] [perspective:1400px]" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
          {/* Decorative offset frames + glow */}
          <div aria-hidden="true" className="absolute -inset-6 rounded-[36px] bg-amber-500/20 blur-3xl" />
          <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 sm:translate-x-5 sm:translate-y-5 rounded-[30px] border border-amber-400/30" />
          <div aria-hidden="true" className="absolute inset-0 -translate-x-2 -translate-y-2 sm:-translate-x-4 sm:-translate-y-4 rounded-[30px] border border-sky-400/20" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 text-[140px] font-black font-serif leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(251,191,36,0.18)] select-none">
            RK
          </div>

          <div ref={cardRef} className="founder-card relative">
            <div className="cp-spin-border rounded-[30px] p-[2px] shadow-[0_50px_90px_-30px_rgba(0,0,0,0.9)]">
              <div className="relative aspect-[4/5] rounded-[28px] overflow-hidden bg-slate-900">
                <img
                  src={FOUNDER_PHOTO}
                  alt={`${BUSINESS_INFO.executive}, Founder & Chief Executive`}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-top scale-[1.02]"
                />
                {/* Cinematic grade + sheen */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,transparent_45%,rgba(2,6,23,0.55)_100%)]" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#050d1f] via-[#050d1f]/70 to-transparent" />
                <div className="founder-sheen absolute inset-0 pointer-events-none" />

                {/* Top bar */}
                <div className="absolute top-4 left-5 right-5 flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-[0.2em]">
                  <span className="inline-flex items-center gap-1.5 text-amber-300">
                    <Sparkles className="w-3 h-3" /> Founder Spotlight
                  </span>
                  <span className="text-slate-300/80">Est. 2000</span>
                </div>

                {/* Name plate */}
                <div className="absolute bottom-5 left-5 right-5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-md">
                    <Award className="w-3 h-3" /> Founder &amp; Chief Executive
                  </div>
                  <div className="mt-2 text-3xl sm:text-4xl font-black font-serif text-white leading-none drop-shadow-lg">
                    {BUSINESS_INFO.executive}
                  </div>
                  <div className="mt-1.5 text-xs font-mono text-slate-300">{BUSINESS_INFO.name}</div>
                </div>
              </div>
            </div>

            {/* Floating badges at different depths */}
            <div className="founder-float founder-float--a absolute right-2 sm:-right-8 top-[14%] sm:top-[18%] scale-90 sm:scale-100 origin-right inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white text-slate-900 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.6)]">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center">
                <CalendarDays className="w-4 h-4 text-slate-950" />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-black">Since 2000</span>
                <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider">25+ Years</span>
              </span>
            </div>
            <div className="founder-float founder-float--b absolute left-2 sm:-left-10 bottom-[30%] sm:bottom-[26%] scale-90 sm:scale-100 origin-left inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#0b1f3f]/90 border border-white/10 backdrop-blur-md text-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.7)]">
              <span className="w-8 h-8 rounded-xl bg-white flex items-center justify-center p-1">
                <img src="/logos/trimmed/fujifilm.webp" alt="" className="max-w-full max-h-full object-contain" />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-bold">Fujifilm</span>
                <span className="block text-[10px] font-mono text-sky-300 uppercase tracking-wider">Authorised Service</span>
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Editorial content ── */}
      <div className="lg:col-span-7 text-left">
        <motion.div {...reveal(0.05)} className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.25em] text-amber-300">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-amber-400" />
          Meet Our Founder
        </motion.div>

        <motion.h3 {...reveal(0.1)} className="mt-4 text-5xl sm:text-6xl lg:text-7xl font-black font-serif leading-[0.95] tracking-tight">
          <span className="founder-gold-text">{BUSINESS_INFO.executive}</span>
        </motion.h3>
        <motion.p {...reveal(0.15)} className="mt-3 text-base sm:text-lg text-slate-300">
          Founder &amp; Chief Executive, <span className="text-white font-semibold">{BUSINESS_INFO.name}</span>
        </motion.p>

        <motion.p {...reveal(0.2)} className="mt-6 text-[15px] sm:text-base text-slate-400 leading-relaxed max-w-2xl">
          Under his leadership since <strong className="text-slate-200">06 June 2000</strong>, Criti Care has grown into a trusted
          name for the <strong className="text-slate-200">sales and service of advanced medical equipment</strong>, with deep
          expertise in ICU, NICU and OT, serving hospitals, nursing homes and healthcare institutions across Chhattisgarh.
        </motion.p>

        {/* Mission quote */}
        <motion.figure {...reveal(0.25)} className="relative mt-8 rounded-3xl p-[1px] bg-gradient-to-r from-amber-400/60 via-amber-400/10 to-sky-400/40 max-w-2xl">
          <div className="relative rounded-[23px] bg-[#071631]/90 px-6 py-5 sm:px-8 sm:py-6 overflow-hidden">
            <Quote aria-hidden="true" className="absolute -top-1 -left-1 w-16 h-16 text-amber-400/15" />
            <blockquote className="relative text-base sm:text-lg text-slate-100 leading-relaxed font-medium">
              Our mission is to contribute to better patient care through reliable medical technology, prompt service and
              dependable support.
            </blockquote>
            <figcaption className="relative mt-3 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-amber-300">
              Criti Care Commitment
            </figcaption>
          </div>
        </motion.figure>

        {/* Facts */}
        <motion.div {...reveal(0.3)} className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl">
          {FACTS.map(({ icon: Icon, value, label }) => (
            <div key={label} className="group rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3.5 hover:border-amber-300/50 hover:bg-white/[0.07] hover:-translate-y-1 transition-all duration-300">
              <Icon className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
              <div className="mt-2 text-2xl font-black font-display text-white leading-none">{value}</div>
              <div className="mt-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</div>
            </div>
          ))}
        </motion.div>

        {/* Actions */}
        <motion.div {...reveal(0.35)} className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={`tel:${BUSINESS_INFO.phone}`}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 text-sm font-black shadow-[0_4px_0_#b45309,0_16px_30px_-10px_rgba(245,158,11,0.7)] hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_1px_0_#b45309] transition-all"
          >
            <Phone className="w-4 h-4" /> Call Founder: {BUSINESS_INFO.displayPhone}
          </a>
          <a
            href={BUSINESS_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/40 text-emerald-300 text-sm font-bold hover:bg-emerald-500/20 transition-colors"
          >
            <MessageSquare className="w-4 h-4" /> WhatsApp
          </a>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <BadgeCheck className="w-4 h-4 text-emerald-400" /> Direct line to leadership
          </span>
        </motion.div>
      </div>
    </div>
  );
};
