import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Activity,
  Play,
  Pause,
  Layers,
  Eye,
  Maximize2,
  ShieldCheck,
  CheckCircle2,
  Wind,
} from 'lucide-react';
import { playDoctorMonitorBeep, playSurgicalRatchetClick } from '../utils/surgicalAudio';

import fullRenderImg from '../assets/products/cardiolabs_cvent1200t_3d_render.jpg';
import screenCloseupImg from '../assets/products/cardiolabs_cvent1200t_screen_closeup.jpg';
import trolleyCartImg from '../assets/products/cardiolabs_cvent1200t_trolley_cart.jpg';

export interface Cvent1200T3DCanvasProps {
  className?: string;
  onSelectHotspot?: (hotspotId: string) => void;
  selectedMode?: string;
}

export interface HotspotInfo {
  id: string;
  title: string;
  desc: string;
  badgeText: string;
  targetAngle: 'overview' | 'screen' | 'cart';
  // Percent coordinates on the image
  coords: { x: number; y: number };
}

export const CVENT_HOTSPOTS: HotspotInfo[] = [
  {
    id: 'screen',
    title: '12.1" Rotatable Color Touchscreen',
    desc: 'Displays 3 real-time clinical waveforms (P-t, F-t, V-t) and 2 respiratory loops simultaneously with 180° swivel & tilt.',
    badgeText: '12.1" Display',
    targetAngle: 'screen',
    coords: { x: 48, y: 19 },
  },
  {
    id: 'sensor',
    title: 'Swiss CMOSens® Micro-Flow Sensor',
    desc: 'Ultra-fast trigger response & micro-flow accuracy from neonatal 2 ml to adult 2000 ml tidal volume delivery.',
    badgeText: 'Swiss CMOSens',
    targetAngle: 'screen',
    coords: { x: 51, y: 39 },
  },
  {
    id: 'exhalation',
    title: '134°C Autoclavable Heated Exhalation Module',
    desc: 'Integrated anti-condensation heating system fully autoclavable at 134°C to eliminate ICU cross-infections.',
    badgeText: '134°C Heated Valve',
    targetAngle: 'overview',
    coords: { x: 71, y: 51 },
  },
  {
    id: 'compressor',
    title: 'AF-12 Silent Medical Compressor',
    desc: 'Ultra-quiet (<56 dB) oil-free medical air generator providing independent bedside air supply.',
    badgeText: 'AF-12 Compressor',
    targetAngle: 'cart',
    coords: { x: 50, y: 68 },
  },
  {
    id: 'trolley',
    title: 'Heavy-Duty 4-Castor Antistatic Trolley',
    desc: 'Ergonomic mobile cart with dual locking foot brakes, cable wrap, and stainless steel accessory rail.',
    badgeText: 'Mobile Cart',
    targetAngle: 'cart',
    coords: { x: 30, y: 88 },
  },
];

export const Cvent1200T3DCanvas: React.FC<Cvent1200T3DCanvasProps> = ({
  className = '',
  onSelectHotspot,
  selectedMode = 'PRVC',
}) => {
  const [activeAngle, setActiveAngle] = useState<'overview' | 'screen' | 'cart'>('overview');
  const [activeHotspot, setActiveHotspot] = useState<HotspotInfo | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isAutoPan, setIsAutoPan] = useState<boolean>(true);
  const [waveformPhase, setWaveformPhase] = useState<number>(0);

  // 3D Parallax Tilt state
  const [tilt, setTilt] = useState<{ x: number; y: number; sheenX: number; sheenY: number }>({
    x: 0,
    y: 0,
    sheenX: 50,
    sheenY: 50,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const lastMousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Map angle to image asset
  const angleImages = {
    overview: fullRenderImg,
    screen: screenCloseupImg,
    cart: trolleyCartImg,
  };

  // Continuous subtle waveform phase & auto ambient float
  useEffect(() => {
    let animId: number;
    let t = 0;
    const loop = () => {
      t += 0.03;
      setWaveformPhase(t);

      if (isAutoPan && !isDraggingRef.current) {
        setTilt((prev) => ({
          ...prev,
          x: Math.sin(t * 0.8) * 3,
          y: Math.cos(t * 0.6) * 4,
          sheenX: 50 + Math.sin(t * 0.8) * 25,
          sheenY: 50 + Math.cos(t * 0.6) * 20,
        }));
      }

      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isAutoPan]);

  // Mouse move 3D parallax handler
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width; // 0 to 1
    const y = (e.clientY - rect.top) / rect.height; // 0 to 1

    const tiltX = (y - 0.5) * -14;
    const tiltY = (x - 0.5) * 16;

    setTilt({
      x: tiltX,
      y: tiltY,
      sheenX: x * 100,
      sheenY: y * 100,
    });
  };

  const handleMouseLeave = () => {
    if (!isAutoPan) {
      setTilt({ x: 0, y: 0, sheenX: 50, sheenY: 50 });
    }
  };

  const handleAngleChange = (angle: 'overview' | 'screen' | 'cart') => {
    playSurgicalRatchetClick();
    setActiveAngle(angle);
    setZoomLevel(1);
    setActiveHotspot(null);
  };

  const handleHotspotClick = (hs: HotspotInfo) => {
    playDoctorMonitorBeep();
    setActiveHotspot(hs);
    setActiveAngle(hs.targetAngle);
    if (onSelectHotspot) onSelectHotspot(hs.id);
  };

  const handleZoom = (dir: 'in' | 'out') => {
    playSurgicalRatchetClick();
    setZoomLevel((prev) => (dir === 'in' ? Math.min(prev + 0.35, 2.2) : Math.max(prev - 0.35, 1)));
  };

  const handleReset = () => {
    playSurgicalRatchetClick();
    setActiveAngle('overview');
    setZoomLevel(1);
    setActiveHotspot(null);
    setTilt({ x: 0, y: 0, sheenX: 50, sheenY: 50 });
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full h-[480px] sm:h-[580px] lg:h-[640px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-950 via-[#071322] to-slate-950 border border-slate-800 shadow-2xl select-none group perspective-[1200px] ${className}`}
    >
      {/* ── BACKGROUND HIGH-TECH AMBIENT LIGHTING & GRID ── */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Subtle ICU blue radial underglow */}
        <div
          className="absolute inset-0 opacity-40 transition-opacity duration-700"
          style={{
            background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(6, 182, 212, 0.25) 0%, rgba(2, 132, 199, 0.08) 45%, transparent 70%)`,
          }}
        />

        {/* Futuristic perspective grid floor */}
        <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-cyan-950/20 via-slate-950/40 to-transparent [mask-image:linear-gradient(to_top,black,transparent)]" />
      </div>

      {/* ── MAIN 3D PARALLAX STAGE CONTAINER ── */}
      <div
        className="w-full h-full flex items-center justify-center p-4 sm:p-8 transition-transform duration-200 ease-out will-change-transform"
        style={{
          transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${zoomLevel})`,
        }}
      >
        <div className="relative max-w-full max-h-full aspect-square flex items-center justify-center">
          
          {/* Main Photorealistic Render Image with Soft Shadow */}
          <img
            src={angleImages[activeAngle]}
            alt="Cardiolabs Cvent-1200T ICU Mechanical Ventilator 3D Studio Visualization"
            className="w-full h-full max-h-[520px] object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.85)] filter brightness-105 contrast-[1.03] transition-all duration-500 rounded-2xl"
          />

          {/* Dynamic Light Sheen Glint Overlay that follows cursor */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none mix-blend-overlay opacity-30 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(255,255,255,0.7) 0%, transparent 60%)`,
            }}
          />

          {/* Pinned Radar Pulse Hotspot Markers on the Overview Stage */}
          {activeAngle === 'overview' && (
            <>
              {/* Hotspot 1: 12.1" Screen */}
              <button
                type="button"
                onClick={() => handleHotspotClick(CVENT_HOTSPOTS[0])}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer group/pin hover:scale-125 transition-transform"
                style={{ left: '48%', top: '21%' }}
                title="12.1-inch Color Touchscreen"
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-cyan-500 border-2 border-white shadow-lg" />
                </span>
              </button>

              {/* Hotspot 2: Swiss CMOSens Sensor */}
              <button
                type="button"
                onClick={() => handleHotspotClick(CVENT_HOTSPOTS[1])}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer group/pin hover:scale-125 transition-transform"
                style={{ left: '51%', top: '39%' }}
                title="Swiss CMOSens Sensor"
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-400 border-2 border-white shadow-lg" />
                </span>
              </button>

              {/* Hotspot 3: Heated Exhalation Valve */}
              <button
                type="button"
                onClick={() => handleHotspotClick(CVENT_HOTSPOTS[2])}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer group/pin hover:scale-125 transition-transform"
                style={{ left: '71%', top: '51%' }}
                title="134°C Autoclavable Valve"
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white shadow-lg" />
                </span>
              </button>

              {/* Hotspot 4: AF-12 Compressor */}
              <button
                type="button"
                onClick={() => handleHotspotClick(CVENT_HOTSPOTS[3])}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer group/pin hover:scale-125 transition-transform"
                style={{ left: '55%', top: '70%' }}
                title="AF-12 Silent Compressor"
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-cyan-500 border-2 border-white shadow-lg" />
                </span>
              </button>
            </>
          )}

        </div>
      </div>

      {/* ── TOP LEFT: 3D STATUS BADGE ── */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 text-white shadow-lg">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-xs font-mono font-bold tracking-wider text-cyan-300">
            3D DIGITAL TWIN · PHOTOREALISTIC
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-400 pl-1 hidden sm:block">
          Move mouse to tilt · Click hotspots to inspect clinical parts
        </span>
      </div>

      {/* ── TOP RIGHT: CAMERA ANGLE PRESETS ── */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-slate-700/80 shadow-lg">
        {[
          { id: 'overview', label: 'Full 3D' },
          { id: 'screen', label: '12.1" Screen & Sensor' },
          { id: 'cart', label: 'AF-12 Trolley Cart' },
        ].map((pr) => (
          <button
            key={pr.id}
            type="button"
            onClick={() => handleAngleChange(pr.id as any)}
            className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-xl transition-all cursor-pointer ${
              activeAngle === pr.id
                ? 'bg-cyan-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {pr.label}
          </button>
        ))}
      </div>

      {/* ── ACTIVE HOTSPOT INSPECTOR POPUP ── */}
      {activeHotspot && (
        <div className="absolute top-16 left-4 max-w-xs z-30 p-4 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-cyan-500/50 shadow-2xl text-white animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-mono font-bold uppercase text-cyan-400 tracking-wider">
              CLINICAL COMPONENT
            </span>
            <button
              onClick={() => setActiveHotspot(null)}
              aria-label="Close component details"
              className="text-slate-400 hover:text-white text-xs cursor-pointer px-1 font-bold"
            >
              &times;
            </button>
          </div>
          <h4 className="text-sm font-bold text-white font-display">
            {activeHotspot.title}
          </h4>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            {activeHotspot.desc}
          </p>
        </div>
      )}

      {/* ── BOTTOM HOTSPOT SHORTCUT PILLS ── */}
      <div className="absolute bottom-16 sm:bottom-20 left-4 right-4 z-20 flex flex-wrap gap-2 pointer-events-auto">
        {CVENT_HOTSPOTS.map((hs) => (
          <button
            key={hs.id}
            type="button"
            onClick={() => handleHotspotClick(hs)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium backdrop-blur-md border flex items-center gap-1.5 transition-all cursor-pointer shadow-lg hover:scale-105 active:scale-95 ${
              activeHotspot?.id === hs.id
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold shadow-amber-500/20'
                : 'bg-slate-900/85 text-slate-300 border-slate-700 hover:border-cyan-500 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{hs.badgeText}</span>
          </button>
        ))}
      </div>

      {/* ── BOTTOM FLOATING ACTION CONTROLS ── */}
      <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between gap-2 pointer-events-none">
        
        {/* Left: Auto-float & Reset */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/80 shadow-lg">
          <button
            type="button"
            onClick={() => {
              playSurgicalRatchetClick();
              setIsAutoPan(!isAutoPan);
            }}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isAutoPan
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
            title={isAutoPan ? 'Pause Ambient Tilt' : 'Enable Ambient Tilt'}
          >
            {isAutoPan ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Reset Angle & Zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Center: Live ICU Telemetry Pill */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-slate-800 text-xs font-mono text-emerald-400 shadow-lg">
          <Activity className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
          <span>SIMULATING: {selectedMode} MODE · 16 BPM · 18.4 cmH2O</span>
        </div>

        {/* Right: Zoom In / Zoom Out */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/80 shadow-lg">
          <button
            type="button"
            onClick={() => handleZoom('in')}
            className="p-2 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleZoom('out')}
            className="p-2 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
};

export default Cvent1200T3DCanvas;
