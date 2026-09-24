import React, { useEffect, useRef, useState } from 'react';
import {
  playSurgicalRatchetClick,
  playLuminaireSwitch,
  playCardiacLubDub,
  playDoctorMonitorBeep,
} from '../utils/surgicalAudio';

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

    Promise.all(running.map((a) => a.finished.catch(() => {}))).then(() => {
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
        v.play().catch(() => {});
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
        {/* Background Specular Video Plate */}
        <video
          ref={videoRef}
          className="hero-bg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          poster="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260912_105822_bf7c2d53-9957-4521-bbbf-7c1ab7a70130.png"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260912_105953_21ad8049-9088-4a00-bad3-aee6b5575a2b.mp4"
        />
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
          {/* Header Row: Brand, Burger, Nav Capsule, CTA */}
          <div className="row">
            <a
              className="hero-brand l t"
              style={{ ['--x' as any]: 68, ['--y' as any]: 45 }}
              href="#home"
              aria-label="Ciriti Care Surgical Home"
            >
              {/* Surgical Precision Diamond Insignia Mark */}
              <svg className="hero-mark" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="ciritiRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#071326" />
                    <stop offset="50%" stopColor="#0369a1" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                  <linearGradient id="ciritiGemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="50%" stopColor="#0284c7" />
                    <stop offset="100%" stopColor="#0369a1" />
                  </linearGradient>
                </defs>
                {/* Outer Calibrated Ring */}
                <circle cx="22" cy="22" r="20" stroke="url(#ciritiRingGrad)" strokeWidth="1.8" />
                <circle cx="22" cy="22" r="17" stroke="#06b6d4" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.65" />
                {/* Cardinal Precision Markers */}
                <line x1="22" y1="2" x2="22" y2="5.5" stroke="#06b6d4" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="22" y1="38.5" x2="22" y2="42" stroke="#06b6d4" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="2" y1="22" x2="5.5" y2="22" stroke="#06b6d4" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="38.5" y1="22" x2="42" y2="22" stroke="#06b6d4" strokeWidth="1.6" strokeLinecap="round" />
                {/* Surgical Faceted Diamond Star */}
                <path d="M22 7 L26.5 17.5 L37 22 L26.5 26.5 L22 37 L17.5 26.5 L7 22 L17.5 17.5 Z" fill="url(#ciritiGemGrad)" />
                <path d="M22 12 L24.8 19.2 L32 22 L24.8 24.8 L22 32 L19.2 24.8 L12 22 L19.2 19.2 Z" fill="#ffffff" opacity="0.85" />
                {/* TC-Gold Pivot Rivet */}
                <circle cx="22" cy="22" r="2.8" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.8" />
              </svg>

              <div className="hero-brand-text">
                <div className="hero-brand-name">
                  <span className="hero-brand-ciriti">CIRITI</span>
                  <span className="hero-brand-care">
                    CARE
                    <span className="hero-brand-dot" />
                  </span>
                </div>
                <span className="hero-brand-sub">SURGICAL INSTRUMENTS · RAIPUR</span>
              </div>
            </a>

            {/* Operative Field Lighting Mode Selector */}
            <div
              className="hero-illum-bar l t hidden sm:inline-flex"
              style={{ ['--x' as any]: 68, ['--y' as any]: 104 }}
              title="Select Operating Room Illumination Mode"
            >
              <button
                type="button"
                onClick={() => handleIllumSelect('daylight')}
                className={`hero-illum-btn ${illumMode === 'daylight' ? 'active' : ''}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                5000K Daylight
              </button>
              <button
                type="button"
                onClick={() => handleIllumSelect('sapphire')}
                className={`hero-illum-btn ${illumMode === 'sapphire' ? 'active' : ''}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                Sapphire OT
              </button>
              <button
                type="button"
                onClick={() => handleIllumSelect('tcgold')}
                className={`hero-illum-btn ${illumMode === 'tcgold' ? 'active' : ''}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                TC-Gold Contrast
              </button>
            </div>

            {/* Mobile Glass Burger */}
            <button
              className="hero-burger"
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="hero-site-menu"
              onClick={handleBurgerClick}
            >
              <i />
              <i />
            </button>

            {/* Menu Container: contains Nav Capsule & Primary CTA */}
            <div className="hero-menu" id="hero-site-menu" data-open={menuOpen ? '' : undefined}>
              <nav className="hero-nav">
                {/* Home / Spec Icon */}
                <svg className="hero-n-home" viewBox="0 0 20 21" fill="none" aria-hidden="true">
                  <path
                    d="M2 8.4 10 2l8 6.4V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"
                    stroke="#202940"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                </svg>
                <a href="#products" onClick={handleLinkClick} className="hero-n-catalog">
                  Catalogue
                </a>

                <hr className="hero-n-div" />

                {/* Grid Icon */}
                <svg className="hero-n-grid" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="1" y="1" width="7.4" height="7.4" rx="1.7" stroke="#202940" strokeWidth="1.7" />
                  <rect x="11.6" y="1" width="7.4" height="7.4" rx="1.7" stroke="#202940" strokeWidth="1.7" />
                  <rect x="1" y="11.6" width="7.4" height="7.4" rx="1.7" stroke="#202940" strokeWidth="1.7" />
                  <rect x="11.6" y="11.6" width="7.4" height="7.4" rx="1.7" stroke="#202940" strokeWidth="1.7" />
                </svg>
                <a href="#metallurgy-lab" onClick={handleLinkClick} className="hero-n-lab">
                  Metallurgy
                </a>
              </nav>

              <button
                className="hero-cta l t r cursor-pointer"
                style={{ ['--x' as any]: 58, ['--y' as any]: 30 }}
                onClick={() => {
                  handleLinkClick();
                  onOpenEnquiry();
                }}
              >
                <span className="hero-cta-lbl">Get Quotation</span>
                <span className="hero-knob">
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3 13 13 3M5.5 3H13v7.5"
                      stroke="#fff"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            </div>
          </div>

          {/* Hero Block: Eyebrow, H1, Tagrow, Interactive Surgical Specimen Console */}
          <div className="hero-blk">
            {/* Doctor Field Vitals HUD with Live Cardiac ECG Wave */}
            <div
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
            </div>

            <div
              className="hero-eyebrow l c"
              style={{ ['--x' as any]: 65.7, ['--y' as any]: -214 }}
            >
              <span className="hero-eyebrow-dot" />
              <span className="hero-eyebrow-brand">CIRITI CARE™</span>
              <span className="hero-eyebrow-sep">/</span>
              <span className="hero-eyebrow-text">Hospital Operative Infrastructure · Raipur, CG</span>
            </div>

            <h1
              className="hero-title l c doctor-focus-pull"
              style={{ ['--x' as any]: 62.6, ['--y' as any]: -167.3 }}
            >
              <span className="sx" style={{ ['--sx' as any]: 0.9431 }}>
                Precision Surgery
              </span>
              <br />
              <span className="sx" style={{ ['--sx' as any]: 0.9792 }}>
                Starts Here
              </span>
            </h1>

            <div className="tagrow">
              <span
                className="hero-play l c"
                style={{ ['--x' as any]: 66, ['--y' as any]: 34 }}
                onClick={onExploreProducts}
                title="Inspect Products"
              >
                <svg viewBox="0 0 13 14" fill="none" aria-hidden="true">
                  <path d="M1.4 1.3 11.6 7 1.4 12.7z" fill="#0b1526" />
                </svg>
              </span>
              <span
                className="hero-tag l c sx"
                style={{ ['--x' as any]: 131, ['--y' as any]: 48.7, ['--sx' as any]: 0.8973 }}
              >
                Passivated Metallurgy. Flawless Tactile Balance.
              </span>
            </div>

            {/* ── INTERACTIVE SURGICAL SPECIMEN CONSOLE ── */}
            <aside
              className="hero-panel hero-specimen-console l c r juicy-specimen-card overflow-hidden"
              style={{ ['--x' as any]: 58, ['--y' as any]: -165 }}
            >
              <div className="juicy-glint" />

              {/* Console Header */}
              <div>
                <div className="specimen-header">
                  <div className="specimen-badge">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                    <span>68 HRC TC SPECIMEN</span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                    DIN EN ISO 13485
                  </span>
                </div>

                {/* Instrument Selector Tabs */}
                <div className="specimen-nav-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSpecimen === 'scissors'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSpecimen('scissors');
                      handleTriggerActuation();
                    }}
                    className={`specimen-tab-btn ${activeSpecimen === 'scissors' ? 'active' : ''}`}
                  >
                    TC Scissors
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSpecimen === 'holder'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSpecimen('holder');
                      handleTriggerActuation();
                    }}
                    className={`specimen-tab-btn ${activeSpecimen === 'holder' ? 'active' : ''}`}
                  >
                    Micro Holder
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSpecimen === 'forceps'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSpecimen('forceps');
                      handleTriggerActuation();
                    }}
                    className={`specimen-tab-btn ${activeSpecimen === 'forceps' ? 'active' : ''}`}
                  >
                    DeBakey Forceps
                  </button>
                </div>
              </div>

              {/* Central Tactile Actuation Chamber */}
              <div
                className="specimen-chamber"
                onClick={handleTriggerActuation}
                title="Click to actuate surgical blades & test tactile spring response"
              >
                {/* Calibrated Millimeter Scale in Chamber Background */}
                <div className="absolute top-1 left-2 text-[8px] font-mono text-slate-400/60 select-none">
                  [ 0mm ────┼──── 50mm ────┼──── 100mm ]
                </div>

                {/* SVG Surgical Instrument Visual Representation */}
                {activeSpecimen === 'scissors' && (
                  <svg
                    viewBox="0 0 160 80"
                    fill="none"
                    className="specimen-instrument-svg"
                    style={{
                      transform: isActuating ? 'scale(1.04) rotate(-2deg)' : 'scale(1)',
                    }}
                  >
                    <defs>
                      <linearGradient id="steelBladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f8fafc" />
                        <stop offset="50%" stopColor="#cbd5e1" />
                        <stop offset="100%" stopColor="#94a3b8" />
                      </linearGradient>
                      <linearGradient id="goldRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fef08a" />
                        <stop offset="50%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#b45309" />
                      </linearGradient>
                    </defs>

                    {/* Upper Blade Arm (Actuating) */}
                    <g
                      style={{
                        transformOrigin: '82px 40px',
                        transform: isActuating ? 'rotate(-10deg)' : 'rotate(0deg)',
                        transition: 'transform 0.15s ease-out',
                      }}
                    >
                      {/* Upper Curved Blade */}
                      <path
                        d="M82 40 C60 38, 40 32, 16 28 C26 36, 50 42, 82 40 Z"
                        fill="url(#steelBladeGrad)"
                        stroke="#475569"
                        strokeWidth="1"
                      />
                      {/* Gold TC Edge insert */}
                      <path d="M22 30 C38 34, 55 38, 75 39" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
                      {/* Upper Handle & Finger Ring */}
                      <path d="M82 40 L120 28" stroke="#64748b" strokeWidth="4.5" strokeLinecap="round" />
                      <circle cx="138" cy="24" r="14" stroke="url(#steelBladeGrad)" strokeWidth="3.5" fill="none" />
                    </g>

                    {/* Lower Blade Arm (Actuating) */}
                    <g
                      style={{
                        transformOrigin: '82px 40px',
                        transform: isActuating ? 'rotate(10deg)' : 'rotate(0deg)',
                        transition: 'transform 0.15s ease-out',
                      }}
                    >
                      {/* Lower Curved Blade */}
                      <path
                        d="M82 40 C60 42, 40 48, 16 52 C26 44, 50 38, 82 40 Z"
                        fill="url(#steelBladeGrad)"
                        stroke="#475569"
                        strokeWidth="1"
                      />
                      {/* Lower Handle & Signature TC Gold Finger Ring */}
                      <path d="M82 40 L120 52" stroke="#64748b" strokeWidth="4.5" strokeLinecap="round" />
                      <circle cx="138" cy="56" r="14" stroke="url(#goldRingGrad)" strokeWidth="4" fill="none" />
                      {/* TC Ring Hallmark */}
                      <circle cx="138" cy="56" r="11" stroke="#fef08a" strokeWidth="0.8" strokeDasharray="1 2" fill="none" opacity="0.8" />
                    </g>

                    {/* Center Box-Lock Pivot Screw */}
                    <circle cx="82" cy="40" r="5" fill="#334155" stroke="#f8fafc" strokeWidth="1.2" />
                    <circle cx="82" cy="40" r="2.2" fill="#f59e0b" />
                  </svg>
                )}

                {activeSpecimen === 'holder' && (
                  <svg
                    viewBox="0 0 160 80"
                    fill="none"
                    className="specimen-instrument-svg"
                    style={{
                      transform: isActuating ? 'scale(1.04)' : 'scale(1)',
                    }}
                  >
                    <defs>
                      <linearGradient id="holderSteel" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f8fafc" />
                        <stop offset="50%" stopColor="#cbd5e1" />
                        <stop offset="100%" stopColor="#64748b" />
                      </linearGradient>
                    </defs>

                    {/* Castroviejo Spring Body */}
                    <path
                      d="M148 40 C148 24, 110 20, 80 24 L35 34 C30 35, 20 38, 12 38"
                      stroke="url(#holderSteel)"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M148 40 C148 56, 110 60, 80 56 L35 46 C30 45, 20 42, 12 42"
                      stroke="url(#holderSteel)"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />

                    {/* Textured Micro-Spring Grip Ribs */}
                    <line x1="88" y1="23" x2="88" y2="28" stroke="#475569" strokeWidth="1.2" />
                    <line x1="96" y1="22" x2="96" y2="27" stroke="#475569" strokeWidth="1.2" />
                    <line x1="104" y1="21" x2="104" y2="26" stroke="#475569" strokeWidth="1.2" />
                    <line x1="88" y1="57" x2="88" y2="52" stroke="#475569" strokeWidth="1.2" />
                    <line x1="96" y1="58" x2="96" y2="53" stroke="#475569" strokeWidth="1.2" />
                    <line x1="104" y1="59" x2="104" y2="54" stroke="#475569" strokeWidth="1.2" />

                    {/* Tungsten-Carbide Micro Jaw Inserts (Actuating) */}
                    <g
                      style={{
                        transformOrigin: '25px 40px',
                        transform: isActuating ? 'scaleY(0.55)' : 'scaleY(1)',
                        transition: 'transform 0.12s ease-out',
                      }}
                    >
                      <rect x="12" y="37" width="16" height="2.8" rx="1" fill="#f59e0b" stroke="#334155" strokeWidth="0.8" />
                      <rect x="12" y="40.2" width="16" height="2.8" rx="1" fill="#f59e0b" stroke="#334155" strokeWidth="0.8" />
                    </g>

                    {/* Central Catch Mechanism */}
                    <rect x="52" y="36" width="3" height="8" rx="1" fill="#f59e0b" />
                    <circle cx="148" cy="40" r="4.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  </svg>
                )}

                {activeSpecimen === 'forceps' && (
                  <svg
                    viewBox="0 0 160 80"
                    fill="none"
                    className="specimen-instrument-svg"
                    style={{
                      transform: isActuating ? 'scale(1.04)' : 'scale(1)',
                    }}
                  >
                    <defs>
                      <linearGradient id="forcepsSteel" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="50%" stopColor="#e2e8f0" />
                        <stop offset="100%" stopColor="#94a3b8" />
                      </linearGradient>
                    </defs>

                    {/* Upper Forceps Arm */}
                    <path
                      d="M148 40 L130 32 C100 24, 60 28, 20 36 L12 37"
                      stroke="url(#forcepsSteel)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    {/* Lower Forceps Arm */}
                    <path
                      d="M148 40 L130 48 C100 56, 60 52, 20 44 L12 43"
                      stroke="url(#forcepsSteel)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />

                    {/* DeBakey Atraumatic Micro-Ribbing Jaws (Actuating) */}
                    <g
                      style={{
                        transformOrigin: '20px 40px',
                        transform: isActuating ? 'scaleY(0.4)' : 'scaleY(1)',
                        transition: 'transform 0.12s ease-out',
                      }}
                    >
                      <line x1="12" y1="37" x2="26" y2="37" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
                      <line x1="12" y1="43" x2="26" y2="43" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
                      {/* Atraumatic Fluting lines */}
                      <line x1="15" y1="38" x2="15" y2="42" stroke="#06b6d4" strokeWidth="0.8" />
                      <line x1="18" y1="38" x2="18" y2="42" stroke="#06b6d4" strokeWidth="0.8" />
                      <line x1="21" y1="38" x2="21" y2="42" stroke="#06b6d4" strokeWidth="0.8" />
                    </g>

                    {/* Ribbed Finger Grip Pad */}
                    <rect x="75" y="24" width="22" height="6" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />
                    <rect x="75" y="50" width="22" height="6" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />
                    <circle cx="148" cy="40" r="4" fill="#334155" stroke="#ffffff" strokeWidth="1" />
                  </svg>
                )}

                {/* Tactile Action Prompt Badge */}
                <div className="specimen-actuate-pill">
                  {isActuating ? '⚡ BLADE ACTUATED (68 HRC)' : '⚡ CLICK / TAP TO ACTUATE JAWS'}
                </div>
              </div>

              {/* Specimen Live Metallurgical Telemetry */}
              <div className="specimen-specs-grid">
                <div className="spec-item">
                  <span className="spec-k">ALLOY GRADE</span>
                  <span className="spec-v">{specimenData.alloy.split(' ')[0]}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-k">HARDNESS</span>
                  <span className="spec-v text-cyan-600">{specimenData.hardness.split(' ')[0]} {specimenData.hardness.split(' ')[1]}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-k">PASSIVATION</span>
                  <span className="spec-v">ASTM A967</span>
                </div>
              </div>

              {/* Specimen Console Footer Actions */}
              <div className="specimen-footer-action">
                <div className="text-[10.5px] font-bold text-slate-800 tracking-tight leading-tight">
                  {specimenData.name}
                  <span className="block text-[8.5px] font-mono font-medium text-slate-500">
                    {specimenData.type}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const labEl = document.getElementById('metallurgy-lab');
                    if (labEl) labEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="specimen-action-btn"
                >
                  Inspect Lab →
                </button>
              </div>
            </aside>
          </div>

          {/* Stats Row: 450+ Hospitals, 2,500+ Cycles, and Meet Tray Builder Pill */}
          <div className="row">
            <div className="stats">
              <div className="stat">
                <span
                  className="hero-num l b sx"
                  style={{ ['--x' as any]: 64, ['--y' as any]: 60.4, ['--sx' as any]: 1 }}
                >
                  450+
                </span>
                <span
                  className="hero-lbl l b sx"
                  style={{ ['--x' as any]: 295, ['--y' as any]: 73.2, ['--sx' as any]: 0.9634 }}
                >
                  OT Suites<br />
                  Equipped<br />
                  In CG
                </span>
              </div>

              <span
                className="hero-slash l b"
                style={{ ['--x' as any]: 418, ['--y' as any]: 76 }}
              />

              <div className="stat">
                <span
                  className="hero-num l b sx"
                  style={{ ['--x' as any]: 480, ['--y' as any]: 60.4, ['--sx' as any]: 0.9858 }}
                >
                  2,500+
                </span>
                <span
                  className="hero-lbl l b sx"
                  style={{ ['--x' as any]: 716, ['--y' as any]: 96.7, ['--sx' as any]: 0.9209 }}
                >
                  Autoclave<br />
                  Cycles Certified
                </span>
              </div>
            </div>

            {/* Meet Tray Builder Pill */}
            <a
              className="hero-meet l b r"
              style={{ ['--x' as any]: 59, ['--y' as any]: 66 }}
              href="#tray-builder"
              onClick={(e) => {
                if (onOpenTrayBuilder) {
                  e.preventDefault();
                  onOpenTrayBuilder();
                }
              }}
            >
              <span className="hero-meet-lbl">Surgical Tray Builder</span>
              <span className="hero-meet-knob">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 13 13 3M5.5 3H13v7.5"
                    stroke="#fff"
                    strokeWidth="1.8"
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
