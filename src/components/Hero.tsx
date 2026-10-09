import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  playSurgicalRatchetClick,
  playLuminaireSwitch,
  playCardiacLubDub,
  playDoctorMonitorBeep,
} from '../utils/surgicalAudio';
import scissorsImg from '../assets/images/surgical_scissors_tc_1790249619939.jpg';
import needleHolderImg from '../assets/images/needle_holder_tc_1790249639288.jpg';
import forcepsImg from '../assets/images/tissue_forceps_adson_1790249663906.jpg';

interface HeroProps {
  onOpenEnquiry: () => void;
  onExploreProducts: () => void;
  onOpenTrayBuilder?: () => void;
}

type IllumMode = 'daylight' | 'sapphire' | 'tcgold';
type SpecimenType = 'scissors' | 'holder' | 'forceps';

export const Hero: React.FC<HeroProps> = ({
  onOpenEnquiry,
  onExploreProducts,
  onOpenTrayBuilder,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [illumMode, setIllumMode] = useState<IllumMode>('daylight');
  const [activeSpecimen, setActiveSpecimen] = useState<SpecimenType>('scissors');
  const [isActuating, setIsActuating] = useState(false);
  const [pointerPos, setPointerPos] = useState({ x: 55, y: 38 });
  const videoRef = useRef<HTMLVideoElement>(null);

  // WAAPI Motion Timeline Effect
  useEffect(() => {
    const d = document.documentElement;
    if (!d.classList.contains('pre')) return;

    const s = window.matchMedia('(max-width: 640px)').matches ? 0.86 : 1;
    const EXPO = 'cubic-bezier(.16,1,.3,1)';
    const SOFT = 'cubic-bezier(.22,.7,.25,1)';
    const GLASS = 'cubic-bezier(.2,.75,.28,1)';
    const running: Animation[] = [];

    const anim = (
      target: string | Element,
      keyframes: Keyframe[],
      delay: number,
      duration: number,
      easing: string
    ) => {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return null;
      const a = el.animate(keyframes, {
        delay: delay * s,
        duration: duration * s,
        easing,
        fill: 'both',
      });
      running.push(a);
      return a;
    };

    const rise = (el: Element | string, delay: number, dur: number) => {
      anim(
        el,
        [
          { clipPath: 'inset(100% 0 -14% 0)', translate: '0 .16em' },
          { clipPath: 'inset(-18% 0 -14% 0)', translate: '0 0' },
        ],
        delay,
        dur,
        EXPO
      );
    };

    const lift = (el: Element | string, delay: number, dist = '.7em', dur = 560) => {
      anim(
        el,
        [
          { opacity: 0, translate: `0 ${dist}` },
          { opacity: 1, translate: '0 0' },
        ],
        delay,
        dur,
        SOFT
      );
    };

    const settle = (
      el: Element | string,
      delay: number,
      dur = 760,
      from = 0.985,
      dist = '1.1em'
    ) => {
      anim(
        el,
        [
          { opacity: 0, scale: from, translate: `0 ${dist}` },
          { opacity: 1, scale: 1, translate: '0 0' },
        ],
        delay,
        dur,
        GLASS
      );
    };

    const h1Sxs = document.querySelectorAll('.hero-title .sx');
    const nums = document.querySelectorAll('.hero-num');
    const lbls = document.querySelectorAll('.hero-lbl');

    lift('.hero-brand', 60, '.55em', 600);
    settle('.hero-nav', 150, 700, 0.99, '.5em');
    settle('.hero-cta', 200, 700, 0.985, '.5em');
    settle('.hero-burger', 150, 700, 0.9, '.4em');
    lift('.hero-eyebrow', 300, '.8em', 520);

    if (h1Sxs[0]) rise(h1Sxs[0], 380, 980);
    if (h1Sxs[1]) rise(h1Sxs[1], 470, 980);

    settle('.hero-play', 720, 640, 0.88, '.3em');
    lift('.hero-tag', 770, '.7em', 560);
    settle('.hero-panel', 800, 880, 0.982, '1.4em');

    anim('.hero-shield', [{ scale: 0.86 }, { scale: 1 }], 700, 1020, EXPO);
    anim('.hero-dot', [{ scale: 0 }, { scale: 1 }], 520, 1080, EXPO);
    anim('.hero-track i', [{ scale: '0 1' }, { scale: '1 1' }], 820, 1120, EXPO);

    if (nums[0]) rise(nums[0], 920, 860);
    if (nums[1]) rise(nums[1], 990, 860);

    if (lbls[0]) lift(lbls[0], 1030, '.6em', 520);
    if (lbls[1]) lift(lbls[1], 1075, '.6em', 520);

    anim('.hero-slash', [{ scale: '1 0' }, { scale: '1 1' }], 700, 1010, EXPO);
    settle('.hero-meet', 1140, 820, 0.985, '1.2em');

    Promise.all(running.map((a) => a.finished.catch(() => { }))).then(() => {
      d.classList.remove('pre');
      running.forEach((a) => a.cancel());
      running.length = 0;
    });
  }, []);

  // Video autoplay & visibility management
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (q.matches) {
        v.pause();
        v.currentTime = 0;
      } else {
        v.play().catch(() => { });
      }
    };

    q.addEventListener('change', sync);
    const handleVis = () => {
      if (!document.hidden) sync();
    };
    document.addEventListener('visibilitychange', handleVis);
    v.addEventListener('canplay', sync);
    sync();

    return () => {
      q.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', handleVis);
      v.removeEventListener('canplay', sync);
    };
  }, []);

  const handleBurgerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  };

  const handleLinkClick = () => {
    setMenuOpen(false);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPointerPos({ x, y });
  };

  const handleIllumSelect = (mode: IllumMode) => {
    playLuminaireSwitch();
    setIllumMode(mode);
  };

  const handleTriggerActuation = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    playSurgicalRatchetClick();
    setIsActuating(true);
    setTimeout(() => {
      setIsActuating(false);
    }, 450);
  };

  // Specimen Metadata
  const specimenData = {
    scissors: {
      name: 'Metzenbaum Curved TC',
      type: 'General & Thoracic Dissection',
      length: '14.5 cm / 5.7"',
      alloy: 'DIN 1.4021 + 24K Gold Ring',
      hardness: '68 HRC Tungsten Carbide',
      edge: '15° Micro-Honed Razor Bevel',
      passivation: 'ASTM A967 Citric/Nitric Bath',
    },
    holder: {
      name: 'Castroviejo Micro TC',
      type: 'Micro-Vascular & Ophthalmic',
      length: '14.0 cm / 5.5"',
      alloy: 'AISI 316L Surgical Titanium/Steel',
      hardness: '68 HRC Micro-Pyramid TC',
      edge: '0.4mm Cross-Serrated Grip',
      passivation: '134°C Autoclavable (2500+ Cyc)',
    },
    forceps: {
      name: 'DeBakey Atraumatic 1.5mm',
      type: 'Cardiothoracic & Vascular OT',
      length: '16.0 cm / 6.3"',
      alloy: 'AISI 420 Martensitic Stainless',
      hardness: '54 HRC Non-Deforming',
      edge: 'Atraumatic Longitudinal Ribbing',
      passivation: 'Anti-Glare Satin Passivated',
    },
  }[activeSpecimen];

  return (
    <div
      id="home"
      className="hero-stage"
      data-illum={illumMode}
      onPointerMove={handleStagePointerMove}
      style={{
        ['--lum-x' as any]: `${pointerPos.x}%`,
        ['--lum-y' as any]: `${pointerPos.y}%`,
      }}
    >
      <div className="hero-card">
        {/* Background Specular Video Plate - User Selected Video */}
        <video
          ref={videoRef}
          className="hero-bg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          poster="/products/hospital_icu_background.jpg"
          src="/videos/new.mp4"
        >
          <source src="/videos/new.mp4" type="video/mp4" />
          <source src="/videos/rrr.mp4" type="video/mp4" />
        </video>
        <div className="hero-tint" />

        {/* Surgical Sterile Calibration Grid & Laser Fiducials */}
        <div className="hero-surgical-grid" aria-hidden="true" />
        <div className="hero-surgical-luminaire" aria-hidden="true" />

        {/* Sterile Field Metric Calibration Ruler */}
        <div className="hero-sterile-ruler" aria-hidden="true">
          <span>[ 000mm ]</span>
          <span>──┼──</span>
          <span>[ 050mm ]</span>
          <span>──┼──</span>
          <span>[ 100mm ]</span>
          <span>──┼──</span>
          <span>[ 150mm ]</span>
          <span>──┼──</span>
          <span>[ 200mm ]</span>
          <span className="hidden lg:inline text-slate-400 font-semibold">
            · ISO CLASS 5 OT STERILITY · DIN EN 58298 PASSIVATION
          </span>
        </div>

        {/* Corner Precision Crosshairs */}
        <svg className="hero-fiducial tl" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M0 10h20M10 0v20" stroke="#0284c7" strokeWidth="1.5" />
        </svg>
        <svg className="hero-fiducial tr" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M0 10h20M10 0v20" stroke="#0284c7" strokeWidth="1.5" />
        </svg>
        <svg className="hero-fiducial bl" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M0 10h20M10 0v20" stroke="#0284c7" strokeWidth="1.5" />
        </svg>
        <svg className="hero-fiducial br" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M0 10h20M10 0v20" stroke="#0284c7" strokeWidth="1.5" />
        </svg>

        <div className="stack">
          {/* Hero Block: Eyebrow, H1, Tagrow, Interactive Surgical Specimen Console */}
          <div className="hero-blk">
            {/* Doctor Field Vitals HUD with Live Cardiac ECG Wave */}
            <motion.div
              initial={{ opacity: 0, y: -24, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => {
                playDoctorMonitorBeep();
                playCardiacLubDub();
              }}
              className="doctor-vitals-hud l c cursor-pointer select-none group doctor-ratchet-action"
              style={{ ['--x' as any]: 65.7, ['--y' as any]: -258 }}
              title="Doctor Telemetry: Click to listen to cardiac stethoscope pulse"
            >
              <div className="doctor-cardiac-pulse flex items-center justify-center text-cyan-400">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>

              {/* Dynamic SVG ECG Cardiac Wave */}
              <div className="relative w-24 sm:w-32 h-4 overflow-hidden flex items-center">
                <svg viewBox="0 0 140 30" className="w-full h-full" fill="none">
                  <path
                    d="M0 15 L35 15 L40 15 L45 8 L50 22 L55 2 L60 28 L65 15 L70 15 L75 12 L80 18 L85 15 L140 15"
                    stroke="#06b6d4"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="doctor-ecg-line"
                  />
                </svg>
              </div>

              <div className="flex items-center gap-1.5 text-[9.5px]">
                <span className="font-bold text-cyan-300">72 BPM</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">SINUS RHYTHM</span>
                <span className="text-slate-500 hidden sm:inline">·</span>
                <span className="text-emerald-400 font-semibold hidden sm:inline">HEPA ISO-5</span>
              </div>
            </motion.div>

            {/* Grand Flagship Brand Showcase (Logo + Name + Tagline) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="hero-grand-brand l c flex flex-col items-start gap-4 sm:gap-5 select-none"
              style={{ ['--x' as any]: 62.6, ['--y' as any]: -170 }}
            >
              {/* Emblem & ECG Wave Row */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8, x: -25, filter: 'blur(10px)' }}
                animate={{ opacity: 1, scale: 1, x: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-3.5 sm:gap-5"
              >
                <div className="relative w-18 h-18 sm:w-22 sm:h-22 md:w-28 md:h-28 rounded-full overflow-hidden border-2 sm:border-3 border-white shadow-[0_0_35px_rgba(239,68,68,0.7)] ring-2 sm:ring-4 ring-red-500/40 p-0.5 sm:p-1 bg-white shrink-0 group hover:scale-105 transition-transform">
                  <img
                    src="/images/criti_care_emblem.jpg"
                    alt="Criti Care Medical Equipments Official Logo"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                {/* Connected Glowing Red ECG Wave */}
                <svg
                  className="w-16 sm:w-24 md:w-32 h-10 sm:h-12 text-red-500 stroke-current fill-none stroke-[2.8] drop-shadow-[0_0_14px_rgba(239,68,68,0.85)] animate-pulse hidden sm:block -ml-2"
                  viewBox="0 0 32 16"
                >
                  <path d="M0 8h6l3-7 4 15 4-11 3 5 3-2h9" />
                </svg>
              </motion.div>

              {/* Big Prominent Name */}
              <div className="flex flex-col">
                <motion.h1
                  initial={{ opacity: 0, y: 35, filter: 'blur(12px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ duration: 0.95, delay: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="font-['Outfit'] font-black text-4xl sm:text-6xl md:text-7xl lg:text-[82px] tracking-tight leading-none text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.95)] flex items-baseline gap-3 sm:gap-4 flex-wrap"
                >
                  <motion.span
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
                    className="text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]"
                  >
                    CRITI
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, delay: 0.58, ease: [0.16, 1, 0.3, 1] }}
                    className="text-red-500 drop-shadow-[0_0_35px_rgba(239,68,68,0.85)] flex items-center"
                  >
                    CARE
                    <span className="inline-block w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full bg-red-500 ml-2.5 sm:ml-3.5 shadow-[0_0_18px_#ef4444] animate-pulse" />
                  </motion.span>
                </motion.h1>

                {/* Taglines (Exact visiting card match) */}
                <motion.div
                  initial={{ opacity: 0, y: 22, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ duration: 0.85, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 mt-2 sm:mt-3"
                >
                  <span className="font-mono text-xs sm:text-base md:text-xl tracking-[0.26em] text-red-400 uppercase font-black drop-shadow-md">
                    MEDICAL EQUIPMENTS
                  </span>
                  <span className="text-slate-500 hidden sm:inline text-lg">·</span>
                  <span className="text-xs sm:text-sm md:text-lg text-sky-400 font-semibold italic tracking-wide drop-shadow-sm">
                    A Complete Healthcare Solutions
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 22, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.85, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-wrap items-center gap-2.5 sm:gap-3 mt-3.5 sm:mt-4 text-xs sm:text-sm text-slate-300"
                >
                  <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 font-semibold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Raipur, CG · Operating Theatre & ICU Solutions
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={onExploreProducts}
                    className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-medium transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    Explore Products
                    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </motion.button>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Stats Row: 450+ Hospitals, 2,500+ Cycles, and Meet Tray Builder Pill */}
          <div className="row">
            <div className="stats hero-stats-glass">
              {/* Stat 1: 450+ OT Suites */}
              <div className="stat">
                <span
                  className="hero-num l b sx"
                  style={{ ['--x' as any]: 64, ['--y' as any]: 60.4, ['--sx' as any]: 1 }}
                >
                  450+
                </span>
                <div
                  className="hero-lbl l b sx hero-lbl-box"
                  style={{ ['--x' as any]: 295, ['--y' as any]: 73.2, ['--sx' as any]: 0.9634 }}
                >
                  <span className="hero-stat-badge">
                    <span className="hero-pulse-dot" />
                    CENTRAL INDIA
                  </span>
                  <span className="hero-lbl-main">
                    OT Suites Equipped
                  </span>
                  <span className="hero-lbl-sub">
                    In CG &amp; Across India
                  </span>
                </div>
              </div>

              {/* Glowing Divider Slash */}
              <span
                className="hero-slash l b"
                style={{ ['--x' as any]: 418, ['--y' as any]: 76 }}
              />

              {/* Stat 2: 2,500+ Autoclave Cycles */}
              <div className="stat">
                <span
                  className="hero-num l b sx"
                  style={{ ['--x' as any]: 480, ['--y' as any]: 60.4, ['--sx' as any]: 0.9858 }}
                >
                  2,500+
                </span>
                <div
                  className="hero-lbl l b sx hero-lbl-box"
                  style={{ ['--x' as any]: 716, ['--y' as any]: 96.7, ['--sx' as any]: 0.9209 }}
                >
                  <span className="hero-stat-badge hero-stat-badge-cyan">
                    ★ ISO 13485 CERTIFIED
                  </span>
                  <span className="hero-lbl-main">
                    Autoclave Cycles
                  </span>
                  <span className="hero-lbl-sub">
                    Tested &amp; Hospital Proven
                  </span>
                </div>
              </div>
            </div>

            {/* Meet Hospital Network Pill */}
            <a
              className="hero-meet l b r group select-none"
              style={{ ['--x' as any]: 59, ['--y' as any]: 66 }}
              href="#clients-feedback"
              onClick={(e) => {
                if (onOpenTrayBuilder) {
                  e.preventDefault();
                  onOpenTrayBuilder();
                }
              }}
              title="Verified 150+ Hospital Network & Surgeon Feedback"
            >
              <span className="hero-thumb">
                <span className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 text-white shadow-inner">
                  <svg className="w-5 h-5 text-cyan-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 21V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v16" />
                    <path d="M3 21h18" />
                    <path d="M9 8h1" />
                    <path d="M9 12h1" />
                    <path d="M9 16h1" />
                    <path d="M14 8h1" />
                    <path d="M14 12h1" />
                    <path d="M14 16h1" />
                  </svg>
                </span>
              </span>
              <div className="hero-meet-content flex flex-col justify-center text-left">
                <span className="hero-meet-eyebrow">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                  INSTITUTIONAL TRUST
                </span>
                <b className="hero-meet-title">150+ Hospital Network</b>
              </div>
              <span className="hero-knob flex items-center justify-center">
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300">
                  <path
                    d="M3 13 13 3M5.5 3H13v7.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
