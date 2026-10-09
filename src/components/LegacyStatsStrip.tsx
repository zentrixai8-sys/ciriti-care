import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

// Textured "legacy" strip: grainy grey / yellow / orange cards with a spinning
// badge, count-up numbers and arrow CTAs (popularpaints.com style).

const INK = '#111111';
const GREY = '#E3E3E3';
const YELLOW = '#F3D93B';
const ORANGE = '#F04E23';
const DISPLAY = "'Teko', 'Bebas Neue', 'Oswald', sans-serif";

const EASE = [0.2, 0.8, 0.25, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay: i * 0.1 } }),
};

/** Rotating circular text with a sparkle in the middle */
const SpinBadge: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => (
  <div className={`relative shrink-0 ${className}`}>
    <svg viewBox="0 0 200 200" className="legacy-spin absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <path id="legacy-ring" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
      </defs>
      <text fill={INK} fontSize="19" fontWeight="600" fontFamily="Inter, sans-serif" letterSpacing="2">
        <textPath href="#legacy-ring" textLength="462" lengthAdjust="spacing">
          {text}
        </textPath>
      </text>
    </svg>
    <svg viewBox="0 0 100 100" className="legacy-twinkle absolute left-1/2 top-1/2 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      <path d="M50 0 C53 36 64 47 100 50 C64 53 53 64 50 100 C47 64 36 53 0 50 C36 47 47 36 50 0Z" fill={INK} />
    </svg>
  </div>
);

/** Square arrow button: arrow flies out top-right and a new one slides in from bottom-left on hover */
const ArrowButton: React.FC<{ bg: string; fg: string; label: string; onClick: () => void }> = ({
  bg,
  fg,
  label,
  onClick,
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="legacy-arrow group/arrow relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl [clip-path:inset(0_round_0.75rem)] transition-transform duration-300 hover:scale-105 active:scale-95 sm:h-14 sm:w-14"
    style={{ background: bg, color: fg }}
  >
    {[0, 1].map((n) => (
      <svg
        key={n}
        viewBox="0 0 24 24"
        className={`absolute h-6 w-6 transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.25,1)] ${
          n === 0
            ? 'group-hover/arrow:translate-x-12 group-hover/arrow:-translate-y-12'
            : '-translate-x-12 translate-y-12 group-hover/arrow:translate-x-0 group-hover/arrow:translate-y-0'
        }`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
    ))}
  </button>
);

const DIGITS = Array.from({ length: 20 }, (_, i) => i % 10); // 0-9 twice: each wheel spins a full turn

/**
 * Odometer-style number: every digit is a wheel that spins up to its value. Replays each time
 * the card scrolls back into view; the "+" pops in once the wheels settle.
 */
const RollingNumber: React.FC<{ value: number }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { margin: '-12% 0px' });
  const still = useReducedMotion();
  const show = inView || !!still;
  const digits = String(value).split('').map(Number);
  const last = digits.length - 1;

  return (
    <span ref={ref} className="inline-flex items-start" aria-label={`${value}+`}>
      <span className="inline-flex" aria-hidden="true">
        {digits.map((d, i) => (
          <span key={i} className="inline-block overflow-hidden" style={{ height: '0.9em' }}>
            <motion.span
              className="flex flex-col"
              initial={false}
              animate={{ y: show ? `${-(10 + d) * 0.9}em` : '0em' }}
              transition={
                show && !still
                  ? { duration: 1.4 + i * 0.3, ease: [0.16, 1, 0.3, 1], delay: 0.15 + i * 0.08 }
                  : { duration: 0 }
              }
            >
              {DIGITS.map((n, k) => (
                <span key={k} className="block" style={{ height: '0.9em', lineHeight: '0.9em' }}>
                  {n}
                </span>
              ))}
            </motion.span>
          </span>
        ))}
      </span>
      <motion.span
        aria-hidden="true"
        className="ml-1 text-[0.46em]"
        style={{ lineHeight: 1, marginTop: '0.12em' }}
        initial={false}
        animate={show ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
        transition={
          show && !still
            ? { type: 'spring', stiffness: 420, damping: 14, delay: 1.3 + last * 0.3 }
            : { duration: 0 }
        }
      >
        +
      </motion.span>
    </span>
  );
};

const StatCard: React.FC<{ value: number; label: string; bg: string; index: number }> = ({ value, label, bg, index }) => (
  <motion.div
    custom={index}
    variants={fadeUp}
    className="legacy-card legacy-grain flex flex-col items-center justify-center px-6 py-5 text-center"
    style={{ background: bg, color: INK }}
  >
    <div
      className="text-[84px] tracking-tight sm:text-[100px]"
      style={{ fontFamily: DISPLAY, fontWeight: 600, lineHeight: 0.9 }}
    >
      <RollingNumber value={value} />
    </div>
    <p className="mt-2 text-[13px] font-medium uppercase tracking-wide sm:text-[14px]" style={{ fontFamily: 'Inter, sans-serif' }}>
      {label}
    </p>
  </motion.div>
);

interface LegacyStatsStripProps {
  onPartner: () => void;
  onJoinNetwork: () => void;
}

export const LegacyStatsStrip: React.FC<LegacyStatsStripProps> = ({ onPartner, onJoinNetwork }) => (
  <motion.div
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, margin: '-10% 0px' }}
    className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-[2fr_1fr_1.13fr_2fr]"
  >
    {/* Partner with a legacy */}
    <motion.div
      custom={0}
      variants={fadeUp}
      className="legacy-card legacy-grain flex flex-wrap items-center justify-between gap-5 px-6 py-5 sm:col-span-2 sm:flex-nowrap sm:justify-start sm:px-10 2xl:col-span-1"
      style={{ background: GREY, color: INK }}
    >
      <SpinBadge text="WE BELIEVE IN • QUALITY CARE • " className="h-20 w-20 sm:h-[104px] sm:w-[104px]" />
      <h3
        className="order-last basis-full text-[26px] uppercase leading-[0.95] sm:order-none sm:basis-auto sm:flex-1 sm:text-[28px]"
        style={{ fontFamily: DISPLAY, fontWeight: 600 }}
      >
        Partner with a legacy.
        <br />
        Grow with a leader.
      </h3>
      <ArrowButton bg={ORANGE} fg="#FFFFFF" label="Partner with Criti Care" onClick={onPartner} />
    </motion.div>

    <StatCard index={1} value={12} label="Years of legacy" bg={YELLOW} />
    <StatCard index={2} value={150} label="Hospitals in Central India" bg={GREY} />

    {/* Join the network */}
    <motion.div
      custom={3}
      variants={fadeUp}
      className="legacy-card legacy-grain flex flex-wrap items-center justify-between gap-5 px-6 py-5 sm:col-span-2 sm:flex-nowrap sm:justify-start sm:px-10 2xl:col-span-1"
      style={{ background: ORANGE, color: '#FFFFFF' }}
    >
      <div className="legacy-float flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-[0_10px_25px_-8px_rgba(0,0,0,0.45)] sm:h-20 sm:w-20">
        <img src="/images/criti_care_emblem.jpg" alt="Criti Care" className="h-full w-full rounded-full object-cover" />
      </div>
      <h3
        className="order-last basis-full text-[26px] uppercase leading-[0.95] sm:order-none sm:basis-auto sm:flex-1 sm:text-[28px]"
        style={{ fontFamily: DISPLAY, fontWeight: 600 }}
      >
        Join our hospital
        <br />
        network today
      </h3>
      <ArrowButton bg="#FFFFFF" fg={ORANGE} label="Join the Criti Care hospital network" onClick={onJoinNetwork} />
    </motion.div>
  </motion.div>
);
