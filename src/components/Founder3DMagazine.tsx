import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Phone,
  MessageSquare,
  Award,
  ShieldCheck,
  Building2,
  MapPin,
  Maximize2,
  Play,
  Pause,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';
import founderImg from '../assets/founder.png';
import { playSurgicalRatchetClick } from '../utils/surgicalAudio';

export interface FounderStyleOption {
  id: string;
  name: string;
  tag: string;
  src: string;
}

export const FOUNDER_STYLES: FounderStyleOption[] = [
  {
    id: 'executive',
    name: 'Executive Charcoal',
    tag: 'Boardroom Silk Tie',
    src: '/founder_executive.jpg',
  },
  {
    id: 'stylish',
    name: 'Modern Navy',
    tag: 'Forbes Pocket Square',
    src: '/founder_stylish.jpg',
  },
  {
    id: 'original',
    name: 'Authentic Photo',
    tag: 'Original Portrait',
    src: '/founder/founder.png',
  },
];

export const Founder3DMagazine: React.FC = () => {
  // Founder Portrait Style Selector
  const [selectedStyleId, setSelectedStyleId] = useState<string>('executive');
  const activeStyle = FOUNDER_STYLES.find((s) => s.id === selectedStyleId) || FOUNDER_STYLES[0];

  // Page state: 0 = Front Cover, 1 = Inside Editorial Spread, 2 = Back Cover
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [isAutoFlipping, setIsAutoFlipping] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // 3D Rotation angles
  const [rotation, setRotation] = useState<{ x: number; y: number }>({ x: -6, y: 12 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const autoFlipTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Floating ambient animation loop — writes a CSS variable directly (no React
  // re-render per frame) and only runs while the magazine is on screen.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let frameId = 0;
    let time = 0;
    const animate = () => {
      time += 0.03;
      el.style.setProperty('--float', `${Math.sin(time) * 8}px`);
      frameId = requestAnimationFrame(animate);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frameId);
      if (entry.isIntersecting) frameId = requestAnimationFrame(animate);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameId);
    };
  }, []);

  // Auto flip timer
  useEffect(() => {
    if (isAutoFlipping) {
      autoFlipTimerRef.current = setInterval(() => {
        handleNextPage();
      }, 4200);
    } else if (autoFlipTimerRef.current) {
      clearInterval(autoFlipTimerRef.current);
    }
    return () => {
      if (autoFlipTimerRef.current) clearInterval(autoFlipTimerRef.current);
    };
  }, [isAutoFlipping, currentPage]);

  const handleNextPage = () => {
    try {
      playSurgicalRatchetClick();
    } catch { }
    setCurrentPage((prev) => (prev >= 2 ? 0 : prev + 1));
  };

  const handlePrevPage = () => {
    try {
      playSurgicalRatchetClick();
    } catch { }
    setCurrentPage((prev) => (prev <= 0 ? 2 : prev - 1));
  };

  const handleResetAngle = () => {
    setRotation({ x: -6, y: 12 });
  };

  // Mouse move 3D tilt tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    if (isDragging) {
      const deltaX = (e.clientX - dragStart.x) * 0.4;
      const deltaY = (e.clientY - dragStart.y) * 0.4;
      setRotation({
        x: Math.max(-28, Math.min(28, rotation.x - deltaY)),
        y: Math.max(-45, Math.min(45, rotation.y + deltaX)),
      });
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const tiltY = ((x - centerX) / centerX) * 16;
    const tiltX = -((y - centerY) / centerY) * 12;

    setRotation({ x: tiltX - 4, y: tiltY + (currentPage === 1 ? 0 : 8) });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="w-full flex flex-col items-center select-none py-6">

      {/* ── FOUNDER PORTRAIT STYLE SWITCHER (Interactive Executive Showcase) ── */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-lg backdrop-blur-md">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-1.5 mr-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Founder Look:</span>
        </span>
        {FOUNDER_STYLES.map((style) => (
          <button
            key={style.id}
            type="button"
            onClick={() => setSelectedStyleId(style.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-2 border ${
              selectedStyleId === style.id
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.45)] scale-105'
                : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-amber-400/50 hover:text-white'
            }`}
          >
            <span>{style.name}</span>
            <span
              className={`text-[9.5px] px-2 py-0.5 rounded-md font-sans ${
                selectedStyleId === style.id
                  ? 'bg-black/25 text-slate-950 font-black'
                  : 'bg-slate-800 text-amber-400 font-medium'
              }`}
            >
              {style.tag}
            </span>
          </button>
        ))}
      </div>

      {/* ── 3D MAGAZINE STAGE ── */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setIsDragging(false);
          setRotation({ x: -6, y: currentPage === 1 ? 0 : 10 });
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        className="relative w-full max-w-4xl h-[480px] sm:h-[540px] md:h-[580px] flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{ perspective: '1600px' }}
      >
        {/* Soft Ambient Light Glow under 3D Magazine */}
        <div
          className="absolute w-72 sm:w-96 h-28 bg-amber-500/20 rounded-full blur-3xl pointer-events-none transition-all duration-700"
          style={{
            transform: `translateY(calc(190px + var(--float, 0px) * 0.3)) scale(${isHovered ? 1.15 : 1})`,
          }}
        />

        {/* 3D Realistic Ground Drop Shadow Plane */}
        <div
          className="absolute w-[360px] sm:w-[480px] h-12 bg-black/60 rounded-[100%] blur-xl pointer-events-none transition-transform duration-300"
          style={{
            transform: `translateY(calc(210px + var(--float, 0px) * 0.2)) rotateX(80deg) scale(${currentPage === 1 ? 1.5 : 1
              })`,
          }}
        />

        {/* ── 3D FLOATING MAGAZINE ROOT CONTAINER ── */}
        <div
          className="relative transition-transform duration-300 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `translateY(var(--float, 0px)) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          }}
        >

          {/* ============================================================== */}
          {/* CASE 1: FRONT COVER (currentPage === 0) */}
          {/* ============================================================== */}
          {currentPage === 0 && (
            <div
              onClick={handleNextPage}
              className="relative w-[300px] sm:w-[360px] md:w-[400px] h-[440px] sm:h-[510px] md:h-[550px] rounded-2xl bg-slate-950 border-2 border-amber-400/50 shadow-[0_25px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(245,158,11,0.25)] overflow-hidden cursor-pointer group transition-all duration-500"
              style={{
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Spine Highlight (Left side book ridge) */}
              <div className="absolute top-0 bottom-0 left-0 w-5 bg-gradient-to-r from-slate-950 via-slate-800 to-transparent z-30 pointer-events-none opacity-80" />
              <div className="absolute top-0 bottom-0 left-1 w-[2px] bg-amber-400/30 z-30 pointer-events-none" />

              {/* Glossy Sheen Overlay (Moves with hover) */}
              <div
                className="absolute inset-0 pointer-events-none z-20 transition-opacity duration-300 group-hover:opacity-100 opacity-60"
                style={{
                  background: `linear-gradient(${115 + rotation.y}deg, transparent 35%, rgba(255,255,255,0.18) 48%, rgba(255,255,255,0.02) 55%, transparent 65%)`,
                }}
              />

              {/* Full Cover Background: Founder Portrait - Full Hero Focus */}
              <img loading="lazy" decoding="async"
                src={activeStyle.src}
                alt={`${BUSINESS_INFO.executive} - Founder`}
                className="absolute inset-0 w-full h-full object-cover object-top filter brightness-105 contrast-105 group-hover:scale-105 transition-all duration-700"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/founder.png';
                }}
              />

              {/* Minimal Top Header - Positioned at very top edge to leave face 100% free */}
              <div className="absolute top-2.5 left-4 right-4 z-20 flex items-center justify-between pb-1 border-b border-amber-400/30 text-[9px] font-mono tracking-widest uppercase text-amber-300">
                <div className="flex items-center gap-1 font-bold">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>CRITI CARE</span>
                </div>
                <div className="text-[8.5px] text-slate-300 font-mono tracking-wider">
                  FOUNDER SPOTLIGHT
                </div>
              </div>

              {/* Soft Bottom-Only Gradient: Leaves upper 70% completely unshaded and bright */}
              <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent pointer-events-none z-10" />

              {/* ── ESSENTIAL FOUNDER INFO ONLY (Clean, Prestigious, Unobtrusive) ── */}
              <div className="absolute bottom-4 left-5 right-5 z-20 text-left">
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[9px] font-mono font-bold uppercase tracking-wider mb-1.5 shadow-sm">
                  <Award className="w-3 h-3 text-amber-400" />
                  <span>FOUNDER &amp; CHIEF EXECUTIVE</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-white font-serif leading-none tracking-tight drop-shadow-md">
                  {BUSINESS_INFO.executive}
                </h2>

                <p className="text-[11px] text-amber-200/90 font-mono mt-1">
                  {BUSINESS_INFO.name}
                </p>

                {/* Interactive Open Action Prompt */}
                <div className="mt-3 pt-2 border-t border-white/15 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-cyan-300 font-mono text-[10px] font-bold">
                    <BookOpen className="w-3 h-3" />
                    <span>Click to Open Magazine ➔</span>
                  </div>
                  <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                    Central India
                  </span>
                </div>
              </div>

              {/* Corner Fold Glow Hint */}
              <div className="absolute bottom-0 right-0 w-10 h-10 bg-gradient-to-tl from-amber-400/40 to-transparent pointer-events-none rounded-tl-xl" />
            </div>
          )}

          {/* ============================================================== */}
          {/* CASE 2: OPEN SPREAD (currentPage === 1) */}
          {/* ============================================================== */}
          {currentPage === 1 && (
            <div
              className="relative flex flex-col md:flex-row w-[320px] sm:w-[580px] md:w-[740px] lg:w-[820px] h-[480px] sm:h-[500px] md:h-[540px] rounded-2xl bg-slate-900 border-2 border-amber-400/50 shadow-[0_30px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(245,158,11,0.2)] overflow-hidden transition-all duration-500"
              style={{
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Center Spine Crease */}
              <div className="hidden md:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-black/60 via-black/80 to-black/60 z-30 pointer-events-none" />
              <div className="hidden md:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] bg-amber-400/30 z-30 pointer-events-none" />

              {/* Glossy Sheen Layer across spread */}
              <div
                className="absolute inset-0 pointer-events-none z-20 opacity-40"
                style={{
                  background: `linear-gradient(${105 + rotation.y}deg, transparent 40%, rgba(255,255,255,0.12) 50%, transparent 60%)`,
                }}
              />

              {/* ── LEFT PAGE: FOUNDER PROFILE & EDITORIAL NOTE ── */}
              <div className="flex-1 p-5 sm:p-7 md:p-8 bg-gradient-to-br from-slate-950 via-[#071326] to-slate-900 flex flex-col justify-between text-left border-b md:border-b-0 md:border-r border-slate-800 relative">
                <div>
                  <div className="flex items-center justify-between text-[9px] font-mono uppercase text-amber-400 border-b border-slate-800 pb-2 mb-4 font-bold">
                    <span>EDITORIAL COLUMN</span>
                    <span>PG. 02</span>
                  </div>

                  <div className="flex items-center gap-3 mb-4">
                    <img loading="lazy" decoding="async"
                      src={activeStyle.src}
                      alt={BUSINESS_INFO.executive}
                      className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-amber-400/80 shadow-xl shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/founder.png';
                      }}
                    />
                    <div>
                      <h3 className="text-lg font-black text-white font-serif leading-tight">
                        {BUSINESS_INFO.executive}
                      </h3>
                      <p className="text-[11px] font-mono text-amber-300 font-bold">
                        Founder &amp; Chief Executive
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {BUSINESS_INFO.name}
                      </p>
                    </div>
                  </div>

                  <blockquote className="text-xs sm:text-sm text-slate-200 italic font-medium leading-relaxed pl-3 border-l-2 border-amber-400 mb-3 bg-amber-500/5 py-1.5 rounded-r">
                    &ldquo;When critical medical systems fail, seconds matter. Our mission is to ensure every clinician in Central India has uncompromised support.&rdquo;
                  </blockquote>

                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed space-y-1.5">
                    Founded in Raipur with an active operational branch in Bilaspur, Criti Care stands as Chhattisgarh's trusted partner for high-precision hospital engineering, critical care ICU ventilation, and diagnostic imaging.
                  </p>
                </div>

                {/* Milestones timeline */}
                <div className="pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-center">
                  <div className="p-1.5 rounded bg-slate-950/70 border border-slate-800">
                    <div className="text-amber-400 font-mono font-bold text-xs">15+ Yrs</div>
                    <div className="text-[9px] text-slate-400">Leadership</div>
                  </div>
                  <div className="p-1.5 rounded bg-slate-950/70 border border-slate-800">
                    <div className="text-cyan-400 font-mono font-bold text-xs">OEM Cert</div>
                    <div className="text-[9px] text-slate-400">FUJIFILM</div>
                  </div>
                  <div className="p-1.5 rounded bg-slate-950/70 border border-slate-800">
                    <div className="text-emerald-400 font-mono font-bold text-xs">350+</div>
                    <div className="text-[9px] text-slate-400">Hospitals</div>
                  </div>
                </div>
              </div>

              {/* ── RIGHT PAGE: AUTHORISED PARTNERSHIPS & CONTACT ── */}
              <div className="flex-1 p-5 sm:p-7 md:p-8 bg-gradient-to-bl from-slate-950 via-[#0a1628] to-slate-900 flex flex-col justify-between text-left relative">
                <div>
                  <div className="flex items-center justify-between text-[9px] font-mono uppercase text-cyan-300 border-b border-slate-800 pb-2 mb-4 font-bold">
                    <span>PARTNERSHIP DISPATCH</span>
                    <span>PG. 03</span>
                  </div>

                  <h4 className="text-base font-bold text-white font-serif mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <span>Authorized OEM Ecosystem</span>
                  </h4>

                  <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                    Every product supplied is supported by certified warranty, factory calibrations, and genuine original spare parts directly from global leaders.
                  </p>

                  {/* Brand Badges */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                      <span className="font-bold text-white text-[11px]">FUJIFILM Healthcare</span>
                      <span className="text-[9px] font-mono text-cyan-300 font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800">Authorised Service Partner</span>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                      <span className="font-bold text-white text-[11px]">Fisher &amp; Paykel</span>
                      <span className="text-[9px] font-mono text-amber-300 font-bold bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800">Airvo 3 &amp; Neopuff</span>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                      <span className="font-bold text-white text-[11px]">Cardiolabs &amp; Zeal</span>
                      <span className="text-[9px] font-mono text-emerald-300 font-bold bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800">Ventilation &amp; Warmers</span>
                    </div>
                  </div>
                </div>

                {/* Direct Action Hub */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <a
                    href={`tel:${BUSINESS_INFO.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold font-mono text-[10.5px] transition-all shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Founder</span>
                  </a>

                  <button
                    onClick={handleNextPage}
                    className="inline-flex items-center gap-1 text-[10.5px] font-mono text-cyan-300 hover:text-white font-bold transition-colors cursor-pointer"
                  >
                    <span>Back Cover</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* ============================================================== */}
          {/* CASE 3: BACK COVER (currentPage === 2) */}
          {/* ============================================================== */}
          {currentPage === 2 && (
            <div
              onClick={handleNextPage}
              className="relative w-[300px] sm:w-[360px] md:w-[400px] h-[440px] sm:h-[510px] md:h-[550px] rounded-2xl bg-gradient-to-b from-slate-950 via-[#071326] to-slate-950 border-2 border-cyan-400/50 shadow-[0_25px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(6,182,212,0.25)] p-6 sm:p-8 flex flex-col justify-between text-left cursor-pointer group transition-all duration-500"
              style={{
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Right Spine Highlight */}
              <div className="absolute top-0 bottom-0 right-0 w-5 bg-gradient-to-l from-slate-950 via-slate-800 to-transparent z-30 pointer-events-none opacity-80" />
              <div className="absolute top-0 bottom-0 right-1 w-[2px] bg-cyan-400/30 z-30 pointer-events-none" />

              <div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-black text-xs">
                      Cc
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white font-display leading-tight">
                        CRITI CARE
                      </h4>
                      <span className="text-[9px] font-mono text-cyan-300">
                        MEDICAL EQUIPMENTS
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">
                    BACK COVER
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Raipur HQ */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Head Office (Raipur)</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {BUSINESS_INFO.headOffice}
                    </p>
                  </div>

                  {/* Bilaspur Branch */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Branch Office (Bilaspur)</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {BUSINESS_INFO.branchOffice}
                    </p>
                  </div>

                  {/* Quality Assurance Seal */}
                  <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-700/60 flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="text-[10.5px]">
                      <span className="font-bold text-white block">ISO 13485 Support Protocols</span>
                      <span className="text-slate-400 text-[10px]">AMC · CMC · Emergency Biomedical Support</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Return to Front CTA */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="font-mono text-amber-300 text-[11px] font-bold flex items-center gap-1">
                  <span>↺ Click to Return to Cover</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  criticaremedicals.com
                </span>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── INTERACTIVE 3D CONTROLS BAR (Framer-like Controls) ── */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 p-2.5 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 shadow-xl max-w-xl text-xs">

        {/* Prev Page Button */}
        <button
          type="button"
          onClick={handlePrevPage}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold transition-all cursor-pointer hover:border-amber-400 border border-slate-700"
          title="Previous Page"
        >
          <ChevronLeft className="w-4 h-4 text-amber-400" />
          <span className="hidden sm:inline">Prev Page</span>
        </button>

        {/* Page Indicator Pills */}
        <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-950 rounded-xl border border-slate-800">
          <button
            onClick={() => setCurrentPage(0)}
            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${currentPage === 0
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            Cover
          </button>
          <button
            onClick={() => setCurrentPage(1)}
            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${currentPage === 1
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            Spread (Pg 2-3)
          </button>
          <button
            onClick={() => setCurrentPage(2)}
            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${currentPage === 2
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            Back
          </button>
        </div>

        {/* Next Page Button */}
        <button
          type="button"
          onClick={handleNextPage}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold transition-all cursor-pointer hover:border-amber-400 border border-slate-700"
          title="Next Page"
        >
          <span className="hidden sm:inline">Next Page</span>
          <ChevronRight className="w-4 h-4 text-amber-400" />
        </button>

        {/* Auto Flip Toggle */}
        <button
          type="button"
          onClick={() => setIsAutoFlipping(!isAutoFlipping)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer border ${isAutoFlipping
              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
              : 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
            }`}
          title="Toggle Auto Flip"
        >
          {isAutoFlipping ? (
            <>
              <Pause className="w-3.5 h-3.5 text-cyan-400" />
              <span>Auto-Flip: ON</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 text-slate-400" />
              <span>Auto-Flip</span>
            </>
          )}
        </button>

        {/* Reset 3D Angle */}
        <button
          type="button"
          onClick={handleResetAngle}
          className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-400 transition-colors border border-slate-700 cursor-pointer"
          title="Reset 3D Angle"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

      </div>

      {/* Interactive Helper Hint */}
      <div className="mt-2 text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
        <Sparkles className="w-3 h-3 text-amber-400" />
        <span>Drag with mouse to rotate in 3D &bull; Click magazine or buttons to flip pages</span>
      </div>

    </div>
  );
};
