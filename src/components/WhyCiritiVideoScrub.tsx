import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, ArrowRight, ShieldCheck, Microscope, Cpu } from 'lucide-react';

const VIDEO_URL = "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/45567745-d826-44a2-a5ce-7ef670944e60.mp4";

// Cue table: [fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd] in 0..1 section scroll progress
const CUES = [
  [0.00, 0.00, 0.22, 0.32],
  [0.38, 0.48, 0.62, 0.72],
  [0.78, 0.88, 1.10, 1.20],
];
const DRIFT = 26; // px travel per panel

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function ramp(p: number, a: number, b: number) {
  if (b <= a) return p >= b ? 1 : 0;
  return smooth(clamp((p - a) / (b - a), 0, 1));
}

interface WhyCiritiVideoScrubProps {
  onOpenEnquiry?: () => void;
}

export const WhyCiritiVideoScrub: React.FC<WhyCiritiVideoScrubProps> = ({ onOpenEnquiry }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const meterRef = useRef<HTMLElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [loadingPct, setLoadingPct] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    let progress = 0;
    let seekTo = 0;
    let seekAt = 0;
    let duration = 0;
    let ready = false;
    let attached = false;
    let animId: number;

    const readScroll = () => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const totalScrollable = rect.height - window.innerHeight;
      if (totalScrollable <= 0) return;

      const scrolled = -rect.top;
      progress = clamp(scrolled / totalScrollable, 0, 1);
      if (duration) seekTo = progress * duration;
    };

    const paint = () => {
      if (meterRef.current) {
        meterRef.current.style.transform = `scaleX(${progress})`;
      }

      panelRefs.current.forEach((el, i) => {
        if (!el) return;
        const c = CUES[i];
        const enter = ramp(progress, c[0], c[1]);
        const leave = ramp(progress, c[2], c[3]);
        const o = enter * (1 - leave);
        const y = (1 - enter) * DRIFT - leave * DRIFT;

        el.style.opacity = o.toString();
        el.style.transform = `translate3d(0, ${y}px, 0)`;
        el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
      });
    };

    const frame = () => {
      if (ready && duration && video) {
        const gap = seekTo - seekAt;
        if (Math.abs(gap) > 0.0008) {
          seekAt += gap * 0.115; // butter-smooth easing
          if (video.readyState >= 2 && !video.seeking) {
            try {
              video.currentTime = seekAt;
            } catch (e) {
              // ignore seek interruptions
            }
          }
        }
      }
      paint();
      animId = requestAnimationFrame(frame);
    };

    const start = () => {
      ready = true;
      setIsLoaded(true);
      readScroll();
      seekAt = seekTo;
    };

    const attach = (src: string) => {
      if (attached) return;
      attached = true;

      const onMeta = () => {
        duration = video.duration || 0;
        video.pause();
        readScroll();
        seekAt = seekTo;
        try {
          video.currentTime = seekAt;
        } catch (e) {}
      };

      video.addEventListener('loadedmetadata', onMeta);
      video.addEventListener('loadeddata', start);
      video.addEventListener('canplaythrough', start);
      video.addEventListener('error', start);

      video.src = src;
      video.load();
      setTimeout(start, 8000); // Fail-safe
    };

    // Preload blob for zero-latency frame scrubbing
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const bail = setTimeout(() => {
      if (!attached) {
        if (controller) controller.abort();
        setLoadingPct(100);
        attach(VIDEO_URL);
      }
    }, 12000);

    fetch(VIDEO_URL, { signal: controller ? controller.signal : undefined })
      .then((res) => {
        if (!res.ok || !res.body) throw new Error('Blob fetch failed');
        const total = Number(res.headers.get('content-length')) || 0;
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let got = 0;

        function pump(): Promise<Blob> {
          return reader.read().then((r) => {
            if (r.done) {
              return new Blob(chunks, { type: 'video/mp4' });
            }
            chunks.push(r.value.buffer as ArrayBuffer);
            got += r.value.length;
            const pct = total ? got / total : Math.min(got / 11e6, 0.95);
            setLoadingPct(Math.round(pct * 100));
            return pump();
          });
        }
        return pump();
      })
      .then((blob) => {
        clearTimeout(bail);
        setLoadingPct(100);
        attach(URL.createObjectURL(blob));
      })
      .catch(() => {
        clearTimeout(bail);
        setLoadingPct(100);
        attach(VIDEO_URL);
      });

    // iOS unlock nudge
    const unlock = () => {
      const p = video.play();
      if (p && p.then) {
        p.then(() => video.pause()).catch(() => {});
      } else {
        video.pause();
      }
    };
    ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, unlock, { once: true, passive: true });
    });

    window.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('resize', readScroll);

    readScroll();
    paint();
    animId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('resize', readScroll);
      if (controller) controller.abort();
      clearTimeout(bail);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[420vh] bg-[#f2f0ec] text-[#0d0c0b] selection:bg-[#0d0c0b] selection:text-white"
    >
      {/* Sticky Fullscreen Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between">
        
        {/* Preloader Indicator */}
        {!isLoaded && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#f2f0ec] transition-opacity duration-700">
            <div className="w-36 h-[2px] bg-slate-300 overflow-hidden mb-3">
              <div
                className="h-full bg-[#0d0c0b] transition-all duration-150"
                style={{ width: `${loadingPct}%` }}
              />
            </div>
            <p className="text-[11px] font-mono tracking-widest text-[#0d0c0b]/60 uppercase">
              CALIBRATING 3D REEL {loadingPct}%
            </p>
          </div>
        )}

        {/* Video Canvas Layer */}
        <div className="absolute inset-0 z-0 overflow-hidden bg-[#f2f0ec]">
          <video
            ref={videoRef}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            className="absolute top-1/2 left-1/2 w-full h-full -translate-x-1/2 -translate-y-1/2 object-cover scale-[1.02] filter contrast-[1.02] will-change-transform"
          />

          {/* High-Key Architectural Veil */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `
                linear-gradient(to bottom, rgba(242,240,236,0.68) 0%, rgba(242,240,236,0.15) 24%, rgba(242,240,236,0.15) 76%, rgba(242,240,236,0.72) 100%),
                radial-gradient(100% 80% at 50% 48%, rgba(242,240,236,0) 0%, rgba(242,240,236,0.36) 100%),
                rgba(242,240,236,0.22)
              `,
            }}
          />

          {/* Micro-Turbulence SVG Grain */}
          <div
            className="absolute -inset-[50%] opacity-[0.13] mix-blend-multiply pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/></filter><rect width='140' height='140' filter='url(%23n)' opacity='.5'/></svg>")`,
            }}
          />
        </div>

        {/* Top Hairline Scroll Meter */}
        <i
          ref={meterRef}
          className="absolute top-0 left-0 z-40 h-[2px] w-full bg-[#0d0c0b] opacity-60 origin-left scale-x-0"
        />

        {/* Top Header Badge */}
        <div className="relative z-30 flex items-center justify-between px-6 sm:px-12 pt-6 sm:pt-8">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-tight text-slate-900 bg-white/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-900/10 shadow-xs">
            <span className="text-cyan-700">✦</span>
            <span>Ciriti Care Medical · Surgical Metallurgy & OT Precision</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-700 bg-white/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-900/10 shadow-xs">
            <Microscope className="w-3.5 h-3.5 text-cyan-700" />
            <span>Scroll to Inspect 3D Instrument Craft</span>
          </div>
        </div>

        {/* Cross-Fading Interactive Medical Panels */}
        <div className="relative z-20 flex-1 flex items-center justify-center pointer-events-none px-4 sm:px-8">
          
          {/* Panel 1: Metallurgy & OT Standards */}
          <div
            ref={(el) => { panelRefs.current[0] = el; }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 max-w-4xl mx-auto opacity-0 will-change-[opacity,transform]"
          >
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-mono tracking-widest text-cyan-800 bg-cyan-50/90 backdrop-blur-md px-3 py-1 rounded-full border border-cyan-200/80 uppercase mb-4 sm:mb-6 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-cyan-700" />
              <span>AISI 420 & 316L Medical Steel · Surgical OT Grade</span>
            </div>
            <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] max-w-2xl text-balance drop-shadow-sm">
              Forged for Operating Theatres.<br />
              <span className="text-cyan-800 font-bold">Calibrated for Surgeon Hands.</span>
            </h2>
            <p className="mt-4 sm:mt-6 text-sm sm:text-base md:text-lg font-medium text-slate-800 bg-white/60 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white/80 max-w-xl leading-relaxed shadow-xs">
              Hot-drop forged medical alloy matrices, vacuum-hardened to HRC 56, and stereo-microscopic edge calibration engineered for delicate incisions and trauma precision.
            </p>
            <div className="mt-7 pointer-events-auto">
              <button
                onClick={() => onOpenEnquiry?.()}
                className="inline-flex items-center gap-2 h-11 sm:h-12 px-7 sm:px-9 rounded-full bg-slate-950 text-white text-xs sm:text-sm font-semibold hover:bg-cyan-900 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-slate-900/20"
              >
                <span>Explore OT Instrument Sets</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Panel 2: Precision Axis & Tactile Surgical Feedback */}
          <div
            ref={(el) => { panelRefs.current[1] = el; }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 max-w-4xl mx-auto opacity-0 will-change-[opacity,transform]"
          >
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-mono tracking-widest text-cyan-800 bg-cyan-50/90 backdrop-blur-md px-3 py-1 rounded-full border border-cyan-200/80 uppercase mb-4 sm:mb-6 shadow-xs">
              <Cpu className="w-3.5 h-3.5 text-cyan-700" />
              <span>Sub-Micron Milling · True Box-Joint Calibration</span>
            </div>
            <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] max-w-2xl text-balance drop-shadow-sm">
              Zero Play in Axis.<br />
              <span className="text-cyan-800 font-bold">Zero Tissue Slippage.</span>
            </h2>
            <p className="mt-4 sm:mt-6 text-sm sm:text-base md:text-lg font-medium text-slate-800 bg-white/60 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white/80 max-w-xl leading-relaxed shadow-xs">
              Micro-serrated teeth and hand-aligned scissor box-joints guarantee smooth ratchet engagement, effortless shear, and reliable tactile control during critical procedures.
            </p>
            <div className="mt-7 pointer-events-auto">
              <button
                onClick={() => onOpenEnquiry?.()}
                className="inline-flex items-center gap-2 h-11 sm:h-12 px-7 sm:px-9 rounded-full bg-slate-950 text-white text-xs sm:text-sm font-semibold hover:bg-cyan-900 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-slate-900/20"
              >
                <span>Request Surgeon Evaluation Kit</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Panel 3: Sterilization & TC Jaw Inserts */}
          <div
            ref={(el) => { panelRefs.current[2] = el; }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 max-w-4xl mx-auto opacity-0 will-change-[opacity,transform]"
          >
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-mono tracking-widest text-cyan-800 bg-cyan-50/90 backdrop-blur-md px-3 py-1 rounded-full border border-cyan-200/80 uppercase mb-4 sm:mb-6 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-700" />
              <span>Nitric Passivation · HRC 70 Tungsten Carbide</span>
            </div>
            <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] max-w-2xl text-balance drop-shadow-sm">
              500+ Autoclave Cycles.<br />
              <span className="text-cyan-800 font-bold">Zero Corrosion Guarantee.</span>
            </h2>
            <p className="mt-4 sm:mt-6 text-sm sm:text-base md:text-lg font-medium text-slate-800 bg-white/60 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white/80 max-w-xl leading-relaxed shadow-xs">
              Gold-plated tungsten carbide jaw inserts combined with anti-glare passivation to eliminate OT light reflections and withstand rigorous hospital autoclave protocols.
            </p>
            <div className="mt-7 pointer-events-auto">
              <button
                onClick={() => onOpenEnquiry?.()}
                className="inline-flex items-center gap-2 h-11 sm:h-12 px-7 sm:px-9 rounded-full bg-slate-950 text-white text-xs sm:text-sm font-semibold hover:bg-cyan-900 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-slate-900/20"
              >
                <span>Start Hospital Procurement Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Status Footer */}
        <div className="relative z-30 flex items-center justify-center pb-6 sm:pb-8 text-center text-[11px] sm:text-xs font-mono text-slate-600 tracking-wider">
          <span className="bg-white/70 backdrop-blur-md px-4 py-1.5 rounded-full border border-slate-900/10 shadow-xs">
            SURGICAL GRADE INSTRUMENTS · RAIPUR, CHHATTISGARH · 100% STERILIZATION GUARANTEED
          </span>
        </div>

      </div>
    </div>
  );
};
