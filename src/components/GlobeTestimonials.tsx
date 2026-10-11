import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface GlobeTestimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  location: string;
  lat: number;
  lon: number;
  quote: string;
  initials: string;
  photo?: string;
}

interface GlobeTestimonialsProps {
  items: GlobeTestimonial[];
  heading?: string;
  subheading?: string;
  /** Optional hub every pin is tethered to (e.g. HQ city) */
  anchor?: { lat: number; lon: number };
  surface?: string;
  ink?: string;
  muted?: string;
  accent?: string;
  className?: string;
}

// ── Sphere maths ─────────────────────────────────────────────
type Vec3 = [number, number, number];
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const EASE = [0.2, 0.8, 0.25, 1] as const;

const MAX_SIZE = 560;
const MAX_WIDTH = 1200;
const STACK_BELOW = 860;
const DOT_COUNT = 1800;
const DOT_SIZE = 1.7;
const ARC_HEIGHT = 0.22;
const SPIN_SPEED = 4; // deg / s
const FLIGHT_TIME = 1.3; // s
const AUTOPLAY_DELAY = 7; // s

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;
const wrapPi = (a: number) => mod(a + Math.PI, TAU) - Math.PI;

function rgba(hex: string, a: number) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function toVec(lat: number, lon: number): Vec3 {
  const la = lat * DEG;
  const lo = lon * DEG;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

function rotate(v: Vec3, cy: number, sy: number, cp: number, sp: number): Vec3 {
  const x = v[0] * cy + v[2] * sy;
  const z = -v[0] * sy + v[2] * cy;
  return [x, v[1] * cp - z * sp, v[1] * sp + z * cp];
}

function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
  const w = Math.acos(d);
  if (w < 1e-4) return a;
  const s = Math.sin(w);
  const ka = Math.sin((1 - t) * w) / s;
  const kb = Math.sin(t * w) / s;
  return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
}

// Abstract "land" pattern from layered sines — reads as continents without map data
function isLand(x: number, y: number, z: number) {
  return (
    Math.sin(x * 3.1 + 0.7) * Math.cos(y * 2.9 - 0.4) +
      Math.sin(z * 3.6 + 2.1) * Math.cos(x * 2.3 + 1.2) * 0.8 +
      Math.sin((x + z) * 5.4 + y * 4.1) * 0.35 >
    0.22
  );
}

// Evenly spaced points on a sphere (Fibonacci lattice): [x, y, z, land]
function buildDots(count: number) {
  const out = new Float32Array(count * 4);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const x = Math.cos(i * golden) * r;
    const z = Math.sin(i * golden) * r;
    out.set([x, y, z, isLand(x, y, z) ? 1 : 0], i * 4);
  }
  return out;
}

const viewFor = (t?: GlobeTestimonial) =>
  t ? { yaw: -t.lon * DEG, pitch: clamp(t.lat * DEG, -1.1, 1.1) } : { yaw: 0, pitch: 0.3 };

// ── Small presentational pieces ──────────────────────────────
// Shows the client's photo; falls back to initials if there is no photo or the file is missing
const Avatar: React.FC<{ t: GlobeTestimonial; size: number; ink: string; fontSize: number }> = ({
  t,
  size,
  ink,
  fontSize,
}) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [t.photo]);

  return t.photo && !failed ? (
    <img loading="lazy" decoding="async"
      src={t.photo}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
      className="block rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="flex items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: '#F4F2EE', color: ink, fontSize, letterSpacing: '-0.01em' }}
    >
      {t.initials}
    </span>
  );
};

const Arrow: React.FC<{ back?: boolean }> = ({ back }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d={back ? 'M13 8 H3.2 M7.2 4 L3.2 8 L7.2 12' : 'M3 8 H12.8 M8.8 4 L12.8 8 L8.8 12'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const NavButton: React.FC<{ back?: boolean; ink: string; surface: string; still: boolean; onPress: () => void }> = ({
  back,
  ink,
  surface,
  still,
  onPress,
}) => {
  const [hover, setHover] = useState(false);
  return (
    <motion.button
      type="button"
      aria-label={back ? 'Previous review' : 'Next review'}
      onClick={onPress}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      whileTap={still ? undefined : { scale: 0.94 }}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
      style={{
        boxShadow: `inset 0 0 0 1px ${rgba(ink, 0.18)}`,
        background: hover ? ink : 'transparent',
        color: hover ? surface : ink,
        transition: 'background-color 200ms ease, color 200ms ease',
      }}
    >
      <motion.span
        className="flex"
        animate={{ x: hover && !still ? (back ? -2 : 2) : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        <Arrow back={back} />
      </motion.span>
    </motion.button>
  );
};

// ── Main component ───────────────────────────────────────────
export const GlobeTestimonials: React.FC<GlobeTestimonialsProps> = ({
  items,
  heading,
  subheading,
  anchor,
  surface = '#FFFFFF',
  ink = '#16181D',
  muted = '#6B6E76',
  accent = '#F2551D',
  className = '',
}) => {
  const count = items.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [width, setWidth] = useState(0);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [entered, setEntered] = useState(false);
  const [still, setStill] = useState(false); // prefers-reduced-motion
  const [dragging, setDragging] = useState(false);
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [hoverPin, setHoverPin] = useState(-1);

  const activeRef = useRef(active);
  activeRef.current = active;

  // Camera + physics state lives in a ref so the rAF loop never re-renders React
  const initial = viewFor(items[0]);
  const cam = useRef({
    yaw: initial.yaw,
    pitch: initial.pitch,
    toYaw: initial.yaw,
    toPitch: initial.pitch,
    flying: false,
    vYaw: 0,
    vPitch: 0,
    spin: 0,
    overGlobe: false,
    grab: null as null | { id: number; x: number; y: number; t: number; touch: boolean },
    flight: null as null | { from: Vec3; to: Vec3; t0: number; dur: number },
  });

  // ── Environment listeners ──
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState !== 'hidden');
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    const ro = new ResizeObserver(() => setWidth(el.getBoundingClientRect().width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  // ── Layout ──
  const pad = width > 0 && width < 640 ? 20 : width < 1024 ? 40 : 64;
  const inner = Math.max(0, (width || MAX_WIDTH + pad * 2) - pad * 2);
  const stacked = width > 0 && inner < STACK_BELOW;
  const size = Math.max(
    220,
    Math.round(stacked ? Math.min(MAX_SIZE, inner) : Math.min(MAX_SIZE, Math.min(inner, MAX_WIDTH) * 0.52))
  );
  const radius = size * 0.42;
  const pinSize = size < 420 ? 34 : 40;

  const dots = useMemo(() => buildDots(DOT_COUNT), []);
  const pinVecs = useMemo(() => items.map((t) => toVec(t.lat, t.lon)), [items]);
  const anchorVec = useMemo(() => (anchor ? toVec(anchor.lat, anchor.lon) : null), [anchor]);

  const frame = useRef({ size, radius, pinSize, still, ink, accent, pinVecs, anchorVec });
  frame.current = { size, radius, pinSize, still, ink, accent, pinVecs, anchorVec };

  // ── Drawing ──
  const draw = useCallback(
    (now: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      const { size, radius: R, pinSize, ink, accent, pinVecs, anchorVec } = frame.current;
      const c = cam.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const mid = size / 2;
      const cy = Math.cos(c.yaw);
      const sy = Math.sin(c.yaw);
      const cp = Math.cos(c.pitch);
      const sp = Math.sin(c.pitch);
      const project = (v: Vec3) => rotate(v, cy, sy, cp, sp);

      // Sphere body
      const g = ctx.createRadialGradient(mid - R * 0.35, mid - R * 0.4, R * 0.1, mid, mid, R);
      g.addColorStop(0, rgba(ink, 0.07));
      g.addColorStop(1, rgba(ink, 0.015));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mid, mid, R, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(ink, 0.12);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Dots
      ctx.fillStyle = ink;
      for (let i = 0; i < dots.length / 4; i++) {
        const land = dots[i * 4 + 3] > 0.5;
        const [x, y, z] = project([dots[i * 4], dots[i * 4 + 1], dots[i * 4 + 2]]);
        let alpha: number;
        let r: number;
        if (z < 0) {
          alpha = land ? 0.07 : 0.03;
          r = DOT_SIZE * 0.5;
        } else {
          alpha = land ? 0.25 + 0.75 * z : 0.08 + 0.2 * z;
          r = (land ? DOT_SIZE : DOT_SIZE * 0.55) * (0.55 + 0.45 * z);
        }
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(mid + x * R, mid - y * R, r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Hub tethers: dashed lines from the anchor city to every visible pin
      if (anchorVec) {
        const a = project(anchorVec);
        if (a[2] > 0) {
          const ax = mid + a[0] * R;
          const ay = mid - a[1] * R;
          ctx.strokeStyle = rgba(accent, 0.45);
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 4]);
          for (const v of pinVecs) {
            const p = project(v);
            if (p[2] <= 0) continue;
            ctx.globalAlpha = clamp(p[2] * 3, 0, 1);
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(mid + p[0] * R, mid - p[1] * R);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.globalAlpha = clamp(a[2] * 3, 0, 1);
          ctx.fillStyle = rgba(accent, 0.18);
          ctx.beginPath();
          ctx.arc(ax, ay, 8, 0, TAU);
          ctx.fill();
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(ax, ay, 3.5, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Flight arc between the previous and the newly selected pin
      const f = c.flight;
      if (f) {
        const t = (now - f.t0) / f.dur;
        if (t > 1.7) {
          c.flight = null;
        } else {
          const head = clamp(t * 1.12, 0, 1);
          const tail = clamp((t - 0.95) / 0.75, 0, 1) * head;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalAlpha = t < 1 ? 1 : clamp(1 - (t - 1) / 0.7, 0, 1);
          ctx.beginPath();
          const STEPS = 56;
          let drawing = false;
          let hx = 0;
          let hy = 0;
          let headVisible = false;
          for (let s = 0; s <= STEPS; s++) {
            const k = tail + ((head - tail) * s) / STEPS;
            const p = slerp(f.from, f.to, k);
            const lift = 1 + ARC_HEIGHT * Math.sin(Math.PI * k);
            const v = project([p[0] * lift, p[1] * lift, p[2] * lift]);
            const visible = v[2] >= 0 || v[0] * v[0] + v[1] * v[1] > 1;
            const px = mid + v[0] * R;
            const py = mid - v[1] * R;
            if (visible) {
              if (drawing) ctx.lineTo(px, py);
              else ctx.moveTo(px, py);
              drawing = true;
            } else {
              drawing = false;
            }
            if (s === STEPS) {
              hx = px;
              hy = py;
              headVisible = visible;
            }
          }
          ctx.stroke();
          if (headVisible && t < 1) {
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(hx, hy, 3.5, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Position the DOM face pins over the canvas
      const half = pinSize / 2;
      pinVecs.forEach((v, i) => {
        const el = pinRefs.current[i];
        if (!el) return;
        const p = project(v);
        const opacity = clamp((p[2] + 0.05) * 5, 0, 1);
        const scale = 0.7 + 0.3 * clamp(p[2], 0, 1);
        el.style.transform = `translate(${mid + p[0] * R - half}px, ${mid - p[1] * R - half}px) scale(${scale})`;
        el.style.opacity = String(opacity);
        el.style.pointerEvents = opacity > 0.6 ? 'auto' : 'none';
        el.style.zIndex = String(10 + Math.round(p[2] * 50) + (i === activeRef.current ? 60 : 0));
      });
    },
    [dots]
  );

  // ── Animation loop (runs only while something moves and the globe is on screen) ──
  const running = inView && pageVisible && count > 0;
  const runningRef = useRef(running);
  runningRef.current = running;
  const rafId = useRef(0);
  const lastTime = useRef(0);

  const tick = useCallback(
    (now: number) => {
      rafId.current = 0;
      if (!runningRef.current) return;
      const dt = clamp((now - lastTime.current) / 1000, 0, 0.05);
      lastTime.current = now;
      const c = cam.current;
      const { still } = frame.current;

      if (!c.grab) {
        if (c.flying) {
          const k = 1 - Math.exp((-dt * 5) / FLIGHT_TIME);
          c.yaw += (c.toYaw - c.yaw) * k;
          c.pitch += (c.toPitch - c.pitch) * k;
          if (Math.abs(c.toYaw - c.yaw) < 6e-4 && Math.abs(c.toPitch - c.pitch) < 6e-4) {
            c.yaw = c.toYaw;
            c.pitch = c.toPitch;
            c.flying = false;
          }
        } else {
          c.yaw += c.vYaw * dt;
          c.pitch = clamp(c.pitch + c.vPitch * dt, -1.2, 1.2);
          const decay = Math.exp(-dt * 2.6);
          c.vYaw *= decay;
          c.vPitch *= decay;
          if (Math.abs(c.vYaw) < 0.002) c.vYaw = 0;
          if (Math.abs(c.vPitch) < 0.002) c.vPitch = 0;
        }
        const spinTarget = !still && !c.overGlobe && !c.flying ? 1 : 0;
        c.spin += (spinTarget - c.spin) * Math.min(1, dt * 2.5);
        if (spinTarget === 0 && c.spin < 0.002) c.spin = 0;
        c.yaw += SPIN_SPEED * DEG * c.spin * dt;
      }

      draw(now);

      const idleSpin = !still && !c.overGlobe && !c.flying;
      if (c.grab || c.flying || c.vYaw || c.vPitch || c.flight || c.spin > 0 || idleSpin) {
        rafId.current = requestAnimationFrame(tick);
      }
    },
    [draw]
  );

  const kick = useCallback(() => {
    if (rafId.current || !runningRef.current) return;
    lastTime.current = performance.now();
    rafId.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    if (running) kick();
    else if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
    }
  }, [running, kick]);

  useEffect(() => () => cancelAnimationFrame(rafId.current), []);

  // Redraw on any visual input change (resize, theme, selection)
  useEffect(() => {
    draw(performance.now());
    kick();
  }, [draw, kick, size, pinSize, ink, accent, still, active]);

  // ── Selection ──
  const select = useCallback(
    (next: number) => {
      if (!count) return;
      const i = mod(next, count);
      const c = cam.current;
      const prev = activeRef.current;
      const v = viewFor(items[i]);
      c.toYaw = c.yaw + wrapPi(v.yaw - c.yaw);
      c.toPitch = v.pitch;
      c.vYaw = 0;
      c.vPitch = 0;
      if (frame.current.still) {
        c.yaw = c.toYaw;
        c.pitch = c.toPitch;
        c.flying = false;
        c.flight = null;
      } else {
        c.flying = true;
        c.flight =
          prev !== i
            ? { from: pinVecs[prev], to: pinVecs[i], t0: performance.now(), dur: FLIGHT_TIME * 1000 }
            : null;
      }
      setActive(i);
      setCycle((n) => n + 1);
      kick();
    },
    [count, items, pinVecs, kick]
  );
  const selectRef = useRef(select);
  selectRef.current = select;

  // Intro: swing in to the first pin the first time the globe scrolls into view
  useEffect(() => {
    if (!inView || entered) return;
    setEntered(true);
    if (still || !count) return;
    const c = cam.current;
    const v = viewFor(items[activeRef.current]);
    c.yaw = v.yaw - 1.4;
    c.pitch = v.pitch - 0.35;
    c.toYaw = v.yaw;
    c.toPitch = v.pitch;
    c.flying = true;
    kick();
  }, [inView, entered, still, count, items, kick]);

  // Autoplay
  // Keeps cycling while the cursor is anywhere on the (full-screen) section; only holds while the
  // visitor drags the globe or rests on a face to read its tooltip.
  const autoplay = inView && pageVisible && !still && count > 1 && !dragging && hoverPin === -1;
  useEffect(() => {
    if (!autoplay) return;
    const id = setTimeout(() => selectRef.current(activeRef.current + 1), AUTOPLAY_DELAY * 1000);
    return () => clearTimeout(id);
  }, [autoplay, cycle]);

  // ── Drag to spin ──
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (still || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const c = cam.current;
    c.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType === 'touch' };
    c.flying = false;
    c.vYaw = 0;
    c.vPitch = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    setDragging(true);
    kick();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = cam.current;
    const g = c.grab;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = g.touch ? 0 : e.clientY - g.y; // touch: horizontal only, page keeps vertical scroll
    const now = performance.now();
    const secs = Math.max(1, now - g.t) / 1000;
    const k = 1 / Math.max(60, frame.current.radius);
    c.yaw += dx * k;
    c.pitch = clamp(c.pitch + dy * k, -1.2, 1.2);
    c.vYaw = (dx * k) / secs;
    c.vPitch = (dy * k) / secs;
    g.x = e.clientX;
    g.y = e.clientY;
    g.t = now;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = cam.current;
    const g = c.grab;
    if (!g || g.id !== e.pointerId) return;
    if (performance.now() - g.t > 80) {
      c.vYaw = 0;
      c.vPitch = 0;
    }
    c.vYaw = clamp(c.vYaw, -6, 6);
    c.vPitch = clamp(c.vPitch, -4, 4);
    c.grab = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    setDragging(false);
    kick();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      select(active + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      select(active - 1);
    }
  };

  if (!count) return null;

  const current = items[active];
  const shown = still || entered;
  const quoteDuration = Math.max(0.4, FLIGHT_TIME * 0.85);

  const header = (heading || subheading) && (
    <div className="flex flex-col gap-3.5">
      {heading && (
        <h3
          className="font-semibold"
          style={{
            color: ink,
            fontFamily: 'Inter, sans-serif',
            fontSize: stacked ? 32 : 42,
            letterSpacing: '-0.035em',
            lineHeight: 1.06,
            paddingBottom: '0.08em',
          }}
        >
          {heading}
        </h3>
      )}
      {subheading && (
        <p
          style={{
            color: muted,
            maxWidth: 460,
            fontFamily: 'Inter, sans-serif',
            fontSize: 16,
            letterSpacing: '-0.005em',
            lineHeight: 1.5,
          }}
        >
          {subheading}
        </p>
      )}
    </div>
  );

  const globe = (
    <motion.div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerEnter={() => {
        cam.current.overGlobe = true;
        kick();
      }}
      onPointerLeave={() => {
        cam.current.overGlobe = false;
        setHoverPin(-1);
        kick();
      }}
      initial={still ? false : { opacity: 0, scale: 0.9 }}
      animate={shown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
      transition={still ? { duration: 0 } : { duration: 1.1, ease: EASE }}
      className="relative shrink-0"
      style={{
        width: size,
        height: size,
        margin: stacked ? '0 auto' : undefined,
        touchAction: 'pan-y',
        cursor: still ? 'default' : dragging ? 'grabbing' : 'grab',
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block" style={{ width: size, height: size }} />
      {items.map((t, i) => {
        const isActive = i === active;
        return (
          <button
            key={t.id}
            ref={(el) => {
              pinRefs.current[i] = el;
            }}
            type="button"
            aria-label={`${t.name}, ${t.location}`}
            aria-pressed={isActive}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerEnter={() => setHoverPin(i)}
            onPointerLeave={() => setHoverPin((h) => (h === i ? -1 : h))}
            onFocus={() => setHoverPin(i)}
            onBlur={() => setHoverPin((h) => (h === i ? -1 : h))}
            onClick={() => !isActive && select(i)}
            className="absolute left-0 top-0 rounded-full border-0 bg-transparent p-0"
            style={{
              width: pinSize,
              height: pinSize,
              opacity: 0,
              transformOrigin: '50% 50%',
              cursor: isActive ? 'default' : 'pointer',
            }}
          >
            {isActive && !still && (
              <span
                key={`ping-${cycle}`}
                aria-hidden="true"
                className="globe-pin-ping pointer-events-none absolute inset-0 rounded-full"
                style={{ border: `2px solid ${accent}`, animationDelay: `${Math.max(0.2, FLIGHT_TIME * 0.7)}s` }}
              />
            )}
            <span
              className="box-border block rounded-full"
              style={{
                width: pinSize,
                height: pinSize,
                padding: 2,
                background: surface,
                boxShadow: isActive
                  ? `0 0 0 2px ${accent}, 0 8px 18px -8px ${rgba(ink, 0.55)}`
                  : `0 0 0 1px ${rgba(ink, 0.14)}, 0 6px 14px -8px ${rgba(ink, 0.45)}`,
              }}
            >
              <Avatar t={t} size={pinSize - 4} ink={ink} fontSize={pinSize < 40 ? 11 : 12} />
            </span>
            <AnimatePresence>
              {hoverPin === i && !dragging && (
                <motion.span
                  initial={still ? false : { opacity: 0, y: 4, x: '-50%' }}
                  animate={{ opacity: 1, y: 0, x: '-50%' }}
                  exit={{ opacity: 0, y: 4, x: '-50%', transition: { duration: still ? 0 : 0.12 } }}
                  transition={still ? { duration: 0 } : { duration: 0.18, ease: EASE }}
                  className="pointer-events-none absolute left-1/2 whitespace-nowrap rounded-[10px] text-left"
                  style={{
                    bottom: 'calc(100% + 10px)',
                    padding: '7px 11px',
                    background: ink,
                    color: surface,
                    boxShadow: `0 8px 20px -10px ${rgba(ink, 0.6)}`,
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 13,
                    lineHeight: 1.35,
                  }}
                >
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block opacity-70">{t.location}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        );
      })}
    </motion.div>
  );

  const story = (
    <motion.div
      initial={still ? false : { opacity: 0, y: 20 }}
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={still ? { duration: 0 } : { duration: 0.8, ease: EASE, delay: 0.15 }}
      className="flex min-w-0 flex-1 flex-col"
      style={{ gap: stacked ? 26 : 36, width: stacked ? '100%' : undefined }}
    >
      {!stacked && header}

      {/* Full quote, no clamp; on mobile reserve ~9 lines so the layout below doesn't jump between reviews */}
      <div className="grid" aria-live="polite" style={{ minHeight: stacked ? 19 * 1.35 * 9 : undefined }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            key={`q-${active}-${cycle}`}
            initial={still ? false : { clipPath: 'inset(0% 100% 0% 0%)', x: 12 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)', x: 0 }}
            exit={
              still
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, y: -8, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }
            }
            transition={still ? { duration: 0 } : { duration: quoteDuration, ease: EASE, delay: 0.12 }}
            style={{
              gridArea: '1 / 1',
              color: ink,
              fontFamily: 'Inter, sans-serif',
              fontSize: stacked ? 19 : 22,
              letterSpacing: '-0.015em',
              lineHeight: 1.35,
            }}
          >
            {current.quote}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="grid">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={`who-${active}-${cycle}`}
            initial={still ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={still ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.15 } }}
            transition={still ? { duration: 0 } : { duration: 0.5, ease: EASE, delay: 0.25 }}
            className="flex min-w-0 items-center gap-3.5"
            style={{ gridArea: '1 / 1', fontFamily: 'Inter, sans-serif' }}
          >
            <Avatar t={current} size={48} ink={ink} fontSize={15} />
            <div className="min-w-0">
              <div
                className="truncate font-semibold"
                style={{ color: ink, fontSize: 16, letterSpacing: '-0.01em', lineHeight: 1.25 }}
              >
                {current.name}
              </div>
              <div className="mt-[3px] truncate" style={{ color: muted, fontSize: 13, lineHeight: 1.35 }}>
                {current.role}, {current.company}
              </div>
            </div>
            <div
              className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap"
              style={{ color: muted, fontSize: 13, lineHeight: 1.35 }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 14.5 C8 14.5 13 9.9 13 6.4 A5 5 0 0 0 3 6.4 C3 9.9 8 14.5 8 14.5 Z"
                  stroke={accent}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <circle cx="8" cy="6.5" r="1.8" fill={accent} />
              </svg>
              {current.location}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {count > 1 && (
        <div className="flex items-center gap-2.5">
          <NavButton back ink={ink} surface={surface} still={still} onPress={() => select(active - 1)} />
          <NavButton ink={ink} surface={surface} still={still} onPress={() => select(active + 1)} />
          <div
            aria-hidden="true"
            className="relative ml-2.5 h-0.5 w-[72px] overflow-hidden rounded-sm"
            style={{ background: rgba(ink, 0.12) }}
          >
            <motion.div
              key={`bar-${cycle}-${autoplay ? 1 : 0}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: autoplay ? 1 : 0 }}
              transition={autoplay ? { duration: AUTOPLAY_DELAY, ease: 'linear' } : { duration: 0.2 }}
              className="absolute inset-0"
              style={{ background: accent, transformOrigin: '0 50%' }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Client reviews"
      onKeyDown={onKeyDown}
      className={`globe-testimonials box-border flex select-none items-center justify-center overflow-hidden outline-none ${className}`}
      style={{ background: surface, padding: pad, ['--globe-accent' as string]: accent }}
    >
      <div
        className="flex w-full"
        style={{
          maxWidth: MAX_WIDTH,
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'stretch' : 'center',
          gap: stacked ? 28 : 64,
        }}
      >
        {stacked && header && (
          <motion.div
            initial={still ? false : { opacity: 0, y: 14 }}
            animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={still ? { duration: 0 } : { duration: 0.7, ease: EASE }}
          >
            {header}
          </motion.div>
        )}
        {stacked ? globe : story}
        {stacked ? story : globe}
      </div>
    </div>
  );
};
