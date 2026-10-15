import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { lockScroll } from '../utils/smoothScroll';

interface RealPhoto {
  id: string;
  src: string;
  thumb: string;
  tag: string;
  title: string;
  caption: string;
  /** Bento placement on large screens (6-column grid) */
  layout: string;
  /** Focal point so cropping keeps people in frame */
  position?: string;
}

// Real photos from Criti Care's events and on-site visits
const PHOTOS: RealPhoto[] = [
  {
    id: 'team-pavilion',
    src: '/images/media/expo_team_pavilion.webp',
    thumb: '/images/media/expo_team_pavilion_thumb.webp',
    tag: 'Medical Expo',
    title: 'Team & Partners at the Nebula Pavilion',
    caption: 'Partners and team members together at the Nebula Group of Companies stall.',
    layout: 'lg:col-span-4',
    position: '50% 55%',
  },
  {
    id: 'hospital-demo',
    src: '/images/media/hospital_equipment_demo.webp',
    thumb: '/images/media/hospital_equipment_demo_thumb.webp',
    tag: 'On-Site Training',
    title: 'Hands-on Equipment Demo for Hospital Staff',
    caption: 'Live walkthrough of critical care equipment for nursing and clinical staff at the hospital.',
    layout: 'lg:col-span-2 lg:row-span-2',
    position: '50% 45%',
  },
  {
    id: 'award-moment',
    src: '/images/media/expo_award_moment.webp',
    thumb: '/images/media/expo_award_moment_thumb.webp',
    tag: 'Recognition',
    title: 'Award Moment at the Expo',
    caption: 'A memento presented at the Nebula surgical instruments stall during the medical expo.',
    layout: 'lg:col-span-4',
    position: '50% 40%',
  },
  {
    id: 'booth-visitors',
    src: '/images/media/expo_booth_visitors.webp',
    thumb: '/images/media/expo_booth_visitors_thumb.webp',
    tag: 'Medical Expo',
    title: 'Visitors at the Surgical Instruments Stall',
    caption: 'Doctors and visitors exploring the surgical instrument range on display.',
    layout: 'lg:col-span-3',
    position: '40% 55%',
  },
  {
    id: 'partner-discussion',
    src: '/images/media/expo_partner_discussion.webp',
    thumb: '/images/media/expo_partner_discussion_thumb.webp',
    tag: 'Networking',
    title: 'Conversations with Healthcare Professionals',
    caption: 'Product discussions with doctors and partners at the stall.',
    layout: 'lg:col-span-3',
    position: '50% 35%',
  },
];

const EASE = [0.2, 0.8, 0.25, 1] as const;

export const RealMomentsGallery: React.FC = () => {
  const still = useReducedMotion();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const isOpen = openIndex !== null;

  const close = useCallback(() => setOpenIndex(null), []);
  const next = useCallback(() => setOpenIndex((i) => (i === null ? 0 : (i + 1) % PHOTOS.length)), []);
  const prev = useCallback(() => setOpenIndex((i) => (i === null ? 0 : (i - 1 + PHOTOS.length) % PHOTOS.length)), []);

  // Keyboard controls + page scroll lock while the lightbox is open
  useEffect(() => {
    if (!isOpen) return;
    const release = lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, close, next, prev]);

  const active = openIndex !== null ? PHOTOS[openIndex] : null;

  return (
    <section className="mb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[11px] font-mono font-bold uppercase tracking-wider">
            <Camera className="w-3.5 h-3.5" />
            From the Field
          </div>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-white font-display leading-tight">
            Real Moments, Real Partnerships<span className="text-amber-400">.</span>
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
            Glimpses from medical expos, partner stalls and on-site hospital demos.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 shrink-0">
          {PHOTOS.length} photos &nbsp;·&nbsp; Click to view full size
        </span>
      </div>

      {/* Bento grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 lg:auto-rows-[340px] gap-4 sm:gap-5">
        {PHOTOS.map((p, i) => (
          <motion.button
            key={p.id}
            type="button"
            onClick={() => setOpenIndex(i)}
            initial={still ? false : { opacity: 0, y: 28, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: EASE }}
            className={`group relative overflow-hidden rounded-[22px] bg-slate-900 text-left cursor-pointer ring-1 ring-white/10 hover:ring-amber-300/60 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] transition-[box-shadow,ring-color] duration-500 ${
              p.id === 'hospital-demo' ? 'aspect-[3/4] sm:row-span-2 sm:aspect-auto' : 'aspect-[16/9] lg:aspect-auto'
            } ${p.layout}`}
            aria-label={`Open photo: ${p.title}`}
          >
            <img
              src={p.thumb}
              alt={p.title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.07]"
              style={{ objectPosition: p.position ?? 'center' }}
            />

            {/* Cinematic grading: soft vignette + bottom fade for text */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(2,6,23,0.45)_100%)]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#050b18]/95 via-[#050b18]/45 to-transparent transition-opacity duration-500 group-hover:opacity-100 opacity-90" />

            {/* Light sweep on hover */}
            <div className="pointer-events-none absolute inset-0 -translate-x-full skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-[1.1s] group-hover:translate-x-full" />

            {/* Top row */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-md text-[10.5px] font-mono font-bold uppercase tracking-wider text-amber-200">
                {p.tag}
              </span>
              <span className="w-9 h-9 rounded-full bg-black/45 border border-white/15 backdrop-blur-md flex items-center justify-center text-white/80 opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300">
                <Maximize2 className="w-4 h-4" />
              </span>
            </div>

            {/* Caption */}
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
              <div className="text-[10px] font-mono font-bold text-white/50 tracking-widest mb-1.5">
                {String(i + 1).padStart(2, '0')} / {String(PHOTOS.length).padStart(2, '0')}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white leading-snug drop-shadow">
                {p.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-lg max-h-0 opacity-0 overflow-hidden group-hover:max-h-24 group-hover:opacity-100 transition-all duration-500">
                {p.caption}
              </p>
              <div className="mt-3 h-[2px] w-10 bg-amber-400 rounded-full transition-all duration-500 group-hover:w-24" />
            </div>
          </motion.button>
        ))}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {active && (
          <motion.div
            key="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={active.title}
            data-lenis-prevent
            className="fixed inset-0 z-[99999] flex flex-col bg-[#02060f]/95 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={close}
          >
            {/* Top bar */}
            <div className="flex items-center justify-between px-4 sm:px-8 py-4 text-white" onClick={(e) => e.stopPropagation()}>
              <span className="text-xs font-mono font-bold tracking-widest text-slate-400">
                {String((openIndex ?? 0) + 1).padStart(2, '0')} / {String(PHOTOS.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={close}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Image */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center px-4 sm:px-20">
              <AnimatePresence mode="wait">
                <motion.img
                  key={active.id}
                  src={active.src}
                  alt={active.title}
                  onClick={(e) => e.stopPropagation()}
                  initial={still ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="max-h-full max-w-full object-contain rounded-2xl shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10"
                />
              </AnimatePresence>

              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Caption + thumbnails */}
            <div className="px-4 sm:px-8 pt-4 pb-6 text-center" onClick={(e) => e.stopPropagation()}>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">{active.tag}</div>
              <h3 className="mt-1 text-lg sm:text-xl font-bold text-white">{active.title}</h3>
              <p className="mt-1 text-sm text-slate-400 max-w-2xl mx-auto">{active.caption}</p>
              <div className="mt-4 flex items-center justify-center gap-2 overflow-x-auto">
                {PHOTOS.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setOpenIndex(i)}
                    className={`shrink-0 h-12 w-16 sm:h-14 sm:w-20 rounded-lg overflow-hidden ring-2 transition-all cursor-pointer ${
                      i === openIndex ? 'ring-amber-400 opacity-100' : 'ring-transparent opacity-45 hover:opacity-80'
                    }`}
                    aria-label={`Show ${p.title}`}
                  >
                    <img src={p.thumb} alt="" className="h-full w-full object-cover" style={{ objectPosition: p.position ?? 'center' }} />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
