import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Eye, FileText, MessageSquare, Plus, Check, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Instrument } from '../data/instrumentsData';

interface ProductServiceCarousel3DProps {
  products: Instrument[];
  onViewDetails: (product: Instrument) => void;
  onEnquireNow: (product: Instrument) => void;
  onAddToTray?: (product: Instrument) => void;
  onOpenBrochure?: (product: Instrument) => void;
  trayProductIds?: string[];
  backgroundColor?: string;
  cardBackground?: string;
  cardDepth?: number;
  autoPlaySpeed?: number;
}

const CATEGORY_ACCENTS: Record<string, { accent: string; label: string }> = {
  'icu-ventilators': { accent: '#06b6d4', label: 'ICU Ventilator' },
  'respiratory-hfnc': { accent: '#10b981', label: 'High-Flow HFNC' },
  'neonatal-nicucare': { accent: '#f59e0b', label: 'Neonatal Care' },
  'patient-monitoring': { accent: '#8b5cf6', label: 'Patient Telemetry' },
  'ot-surgical-systems': { accent: '#ec4899', label: 'OT Surgical Suite' },
  'infusion-biomedical': { accent: '#3b82f6', label: 'Biomedical Infusion' },
  'general-instruments': { accent: '#14b8a6', label: 'Surgical Instrument' },
};

export const ProductServiceCarousel3D: React.FC<ProductServiceCarousel3DProps> = ({
  products,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
  onOpenBrochure,
  trayProductIds = [],
  backgroundColor = 'transparent',
  cardBackground = 'rgba(10, 14, 28, 0.90)',
  cardDepth = 410,
  autoPlaySpeed = 4000,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [cumulativeRotation, setCumulativeRotation] = useState<number>(0);
  const [windowWidth, setWindowWidth] = useState<number>(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [mobileIndex, setMobileIndex] = useState<number>(0);
  const mobileTrackRef = React.useRef<HTMLDivElement>(null);

  // Take up to 8 products for the octagonal cylinder
  const displayProducts = products.slice(0, 8);
  const totalCards = Math.max(1, Math.min(displayProducts.length, 8));
  const anglePerCard = 360 / totalCards;
  const faceAngles = Array.from({ length: totalCards }, (_, i) => i * anglePerCard);

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      setWindowWidth(w);
      setIsMobile(w < 768);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Reset rotation when products list changes
  useEffect(() => {
    setActiveIndex(0);
    setMobileIndex(0);
    setCumulativeRotation(0);
  }, [products]);

  // Centre a card by scrolling ONLY the horizontal track. (scrollIntoView would also scroll the
  // whole page vertically to reach the carousel, yanking mobile visitors down every few seconds.)
  const scrollTrackToCard = (index: number) => {
    const track = mobileTrackRef.current;
    const cardEl = track?.children[index] as HTMLElement | undefined;
    if (!track || !cardEl) return;
    const offset = cardEl.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const left = track.scrollLeft + offset - (track.clientWidth - cardEl.clientWidth) / 2;
    track.scrollTo({ left, behavior: 'smooth' });
  };

  // Mobile autoplay only runs while the carousel is actually on screen
  const [trackOnScreen, setTrackOnScreen] = useState(false);
  useEffect(() => {
    const track = mobileTrackRef.current;
    if (!track || !isMobile) return;
    const io = new IntersectionObserver(([entry]) => setTrackOnScreen(entry.isIntersecting), { threshold: 0.3 });
    io.observe(track);
    return () => io.disconnect();
  }, [isMobile]);

  // Auto-play interval with pause-on-hover / pause-on-touch
  useEffect(() => {
    if (isPaused || autoPlaySpeed <= 0 || totalCards <= 1) return;
    if (isMobile && !trackOnScreen) return;
    const timer = setInterval(() => {
      if (isMobile) {
        setMobileIndex((prev) => {
          const next = (prev + 1) % totalCards;
          scrollTrackToCard(next);
          return next;
        });
      } else {
        setActiveIndex((prev) => {
          const next = (prev + 1) % totalCards;
          setCumulativeRotation((r) => r - anglePerCard);
          return next;
        });
      }
    }, autoPlaySpeed);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, autoPlaySpeed, totalCards, anglePerCard, isMobile, trackOnScreen]);

  const goTo = (targetIndex: number) => {
    setActiveIndex((prev) => {
      let diff = targetIndex - prev;
      if (diff > totalCards / 2) diff -= totalCards;
      if (diff < -totalCards / 2) diff += totalCards;
      setCumulativeRotation((r) => r - diff * anglePerCard);
      return targetIndex;
    });
  };

  const goPrev = () => {
    setActiveIndex((prev) => {
      setCumulativeRotation((r) => r + anglePerCard);
      return (prev - 1 + totalCards) % totalCards;
    });
  };

  const goNext = () => {
    setActiveIndex((prev) => {
      setCumulativeRotation((r) => r - anglePerCard);
      return (prev + 1) % totalCards;
    });
  };

  const scrollMobileTo = (index: number) => {
    const boundedIndex = (index + totalCards) % totalCards;
    setMobileIndex(boundedIndex);
    scrollTrackToCard(boundedIndex);
  };

  // Responsive dimensions for tablet vs desktop
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const cylinderWidth = isTablet ? 270 : 310;
  const cylinderHeight = isTablet ? 410 : 450;
  const cylinderDepth = isTablet ? 330 : cardDepth;
  const perspectiveVal = isTablet ? 950 : 1200;

  if (displayProducts.length === 0) return null;

  return (
    <div
      className="relative w-full overflow-hidden flex flex-col items-center justify-center py-4 sm:py-8 px-2 sm:px-4"
      style={{
        background: backgroundColor,
        fontFamily: "'DM Sans', sans-serif",
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Subtle Background Radial Tech Pattern from Framer */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.6) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {isMobile ? (
        /* ── MOBILE TOUCH-SWIPE SLIDER (Optimized for all mobile screens) ── */
        <div className="relative w-full max-w-sm mx-auto z-10">
          
          {/* Mobile Swipe Container with Snap Scrolling */}
          <div
            ref={mobileTrackRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const cardWidth = el.scrollWidth / totalCards;
              const curIdx = Math.round(el.scrollLeft / cardWidth);
              if (curIdx >= 0 && curIdx < totalCards && curIdx !== mobileIndex) {
                setMobileIndex(curIdx);
              }
            }}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-3 py-2 scrollbar-none w-full"
            style={{
              WebkitOverflowScrolling: 'touch',
              scrollSnapType: 'x mandatory',
            }}
          >
            {displayProducts.map((prod, idx) => {
              const meta = CATEGORY_ACCENTS[prod.category] || { accent: '#38bdf8', label: 'Medical Equipment' };
              const isInTray = trayProductIds.includes(prod.id);
              const isSelected = idx === mobileIndex;

              return (
                <div
                  key={prod.id}
                  onClick={() => onViewDetails(prod)}
                  className="rounded-2xl overflow-hidden border shadow-xl cursor-pointer snap-center shrink-0 w-[84vw] max-w-[310px] flex flex-col justify-between transition-all duration-300"
                  style={{
                    background: cardBackground,
                    backdropFilter: 'blur(24px)',
                    borderColor: isSelected ? meta.accent : 'rgba(255, 255, 255, 0.10)',
                    boxShadow: isSelected ? `0 10px 30px rgba(0,0,0,0.6), 0 0 20px ${meta.accent}50` : '0 8px 24px rgba(0,0,0,0.4)',
                  }}
                >
                  <div className="relative w-full h-44 overflow-hidden bg-slate-950 flex items-center justify-center">
                    <img loading="lazy" decoding="async"
                      src={prod.imageUrl}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
                      style={{ background: `linear-gradient(transparent, ${cardBackground})` }}
                    />
                    <span
                      className="absolute top-3 left-3 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-md text-white shadow-md"
                      style={{ background: `${meta.accent}dd` }}
                    >
                      {meta.label}
                    </span>
                    <span className="absolute top-3 right-3 text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/60 text-slate-300 border border-white/10 backdrop-blur-sm">
                      3D MODEL
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <h3
                        className="text-white font-bold text-base sm:text-lg leading-snug line-clamp-1 mb-1"
                        style={{ fontFamily: "'Syne', sans-serif" }}
                      >
                        {prod.name}
                      </h3>
                      <p className="text-xs text-white/60 line-clamp-2 leading-relaxed mb-4">
                        {prod.shortDescription || prod.fullDescription}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDetails(prod);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                        style={{ background: meta.accent }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Specs</span>
                      </button>

                      {onOpenBrochure && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenBrochure(prod);
                          }}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white text-xs transition-all active:scale-95"
                          title="Download PDF"
                        >
                          <FileText className="w-3.5 h-3.5 text-rose-300" />
                        </button>
                      )}

                      {onAddToTray && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToTray(prod);
                          }}
                          className={`p-2 rounded-xl border transition-all active:scale-95 ${
                            isInTray
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                              : 'bg-white/10 hover:bg-white/20 border-white/10 text-white'
                          }`}
                          title="Add to Tray"
                        >
                          {isInTray ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEnquireNow(prod);
                        }}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white text-xs transition-all active:scale-95"
                        title="Enquiry"
                      >
                        <MessageSquare className="w-3.5 h-3.5" style={{ color: meta.accent }} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Tap Navigation Arrows + Indicators */}
          <div className="flex items-center justify-between px-2 mt-4">
            <button
              type="button"
              onClick={() => scrollMobileTo(mobileIndex - 1)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center backdrop-blur-md active:scale-95 transition-all"
              aria-label="Previous"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Indicator Dots */}
            <div className="flex items-center gap-1.5">
              {displayProducts.map((p, idx) => {
                const meta = CATEGORY_ACCENTS[p.category] || { accent: '#38bdf8', label: '' };
                const isCur = idx === mobileIndex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => scrollMobileTo(idx)}
                    className="rounded-full transition-all duration-300 p-0"
                    style={{
                      width: isCur ? 22 : 6,
                      height: 6,
                      background: isCur ? meta.accent : 'rgba(255, 255, 255, 0.25)',
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollMobileTo(mobileIndex + 1)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center backdrop-blur-md active:scale-95 transition-all"
              aria-label="Next"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* ── DESKTOP & TABLET 3D ROTATING CYLINDER (Framer ServiceCarousel3D) ── */
        <div className="relative w-full max-w-6xl mx-auto z-10">
          <div
            className="relative w-full"
            style={{
              height: cylinderHeight + 60,
              perspective: perspectiveVal,
              perspectiveOrigin: '50% 50%',
            }}
          >
            {/* Rotating 3D Center Container */}
            <motion.div
              animate={{ rotateY: cumulativeRotation }}
              transition={{ type: 'spring', stiffness: 45, damping: 16, mass: 1.2 }}
              style={{
                position: 'absolute',
                width: cylinderWidth,
                height: cylinderHeight,
                left: '50%',
                top: '50%',
                marginLeft: -(cylinderWidth / 2),
                marginTop: -(cylinderHeight / 2),
                transformStyle: 'preserve-3d',
              }}
            >
              {displayProducts.map((prod, i) => {
                const meta = CATEGORY_ACCENTS[prod.category] || { accent: '#38bdf8', label: 'Medical Equipment' };
                const isInTray = trayProductIds.includes(prod.id);

                return (
                  <div
                    key={prod.id}
                    style={{
                      position: 'absolute',
                      width: cylinderWidth,
                      height: cylinderHeight,
                      top: 0,
                      left: 0,
                      transform: `rotateY(${faceAngles[i]}deg) translateZ(${cylinderDepth}px)`,
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <CarouselCard
                      product={prod}
                      accentColor={meta.accent}
                      tag={meta.label}
                      bg={cardBackground}
                      isInTray={isInTray}
                      onViewDetails={() => onViewDetails(prod)}
                      onEnquireNow={() => onEnquireNow(prod)}
                      onAddToTray={onAddToTray ? () => onAddToTray(prod) : undefined}
                      onOpenBrochure={onOpenBrochure ? () => onOpenBrochure(prod) : undefined}
                    />
                  </div>
                );
              })}
            </motion.div>

            {/* Left Nav Arrow Button */}
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-2 sm:left-4 lg:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-xl cursor-pointer hover:scale-105 active:scale-95"
              aria-label="Previous product"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Right Nav Arrow Button */}
            <button
              type="button"
              onClick={goNext}
              className="absolute right-2 sm:right-4 lg:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-xl cursor-pointer hover:scale-105 active:scale-95"
              aria-label="Next product"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Indicator Navigation Dots */}
          <div className="flex gap-2 justify-center items-center mt-6 relative z-20">
            {displayProducts.map((prod, i) => {
              const meta = CATEGORY_ACCENTS[prod.category] || { accent: '#38bdf8', label: '' };
              const isActive = i === activeIndex;

              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => goTo(i)}
                  className="rounded-full transition-all duration-350 cursor-pointer p-0"
                  style={{
                    width: isActive ? 28 : 8,
                    height: 8,
                    background: isActive ? meta.accent : 'rgba(255, 255, 255, 0.20)',
                    border: 'none',
                    boxShadow: isActive ? `0 0 10px ${meta.accent}` : 'none',
                  }}
                  title={prod.name}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Individual Framer-Styled 3D Service Card ── */
interface CarouselCardProps {
  product: Instrument;
  accentColor: string;
  tag: string;
  bg: string;
  isInTray?: boolean;
  onViewDetails: () => void;
  onEnquireNow: () => void;
  onAddToTray?: () => void;
  onOpenBrochure?: () => void;
}

const CarouselCard: React.FC<CarouselCardProps> = ({
  product,
  accentColor,
  tag,
  bg,
  isInTray,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
  onOpenBrochure,
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onViewDetails}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: 18,
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        overflow: 'hidden',
        background: bg,
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        boxShadow: hovered
          ? `0 10px 40px rgba(0,0,0,0.6), 0 0 20px 2px ${accentColor}80, 0 0 50px 5px ${accentColor}50`
          : '0 8px 32px rgba(0,0,0,0.4)',
        border: hovered
          ? `2px solid ${accentColor}`
          : '1px solid rgba(255, 255, 255, 0.08)',
        transform: hovered ? 'translateY(-12px) scale(1.03)' : 'translateY(0) scale(1)',
        transition: 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.4s ease, border 0.4s ease',
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      {/* Top Image Showcase */}
      <div style={{ position: 'relative', width: '100%', flex: 1, overflow: 'hidden', minHeight: 190, background: '#020617' }}>
        <img loading="lazy" decoding="async"
          src={product.imageUrl}
          alt={product.name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transform: hovered ? 'scale(1.08)' : 'scale(1)',
            transition: 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)',
          }}
        />

        {/* Gradient Fade to Bottom of Card */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 60,
            background: `linear-gradient(transparent, ${bg})`,
            pointerEvents: 'none',
          }}
        />

        {/* Category Tag Badge */}
        {tag && (
          <div
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              padding: '4px 10px',
              borderRadius: 6,
              background: `${accentColor}dd`,
              color: '#fff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            {tag}
          </div>
        )}

        {/* 3D Model Telemetry Badge */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            fontSize: 9.5,
            fontWeight: 700,
            fontFamily: 'monospace',
            textTransform: 'uppercase',
            padding: '3px 8px',
            borderRadius: 5,
            background: 'rgba(0,0,0,0.65)',
            border: '1px solid rgba(255,255,255,0.15)',
            color: '#e2e8f0',
            backdropFilter: 'blur(8px)',
          }}
        >
          3D VIEW
        </div>
      </div>

      {/* Bottom Content Area */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          padding: '18px 20px 20px',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        <h3
          style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 700,
            fontSize: 18,
            color: '#fff',
            margin: '0 0 6px',
            letterSpacing: '-0.01em',
            lineHeight: 1.25,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {product.name}
        </h3>

        <p
          style={{
            fontSize: 12.5,
            lineHeight: 1.55,
            margin: 0,
            color: hovered ? 'rgba(255, 255, 255, 0.75)' : 'rgba(255, 255, 255, 0.48)',
            transition: 'color 0.4s ease',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {product.shortDescription || product.fullDescription}
        </p>

        {/* Framer-Style CTA Link + Action Buttons */}
        <div
          style={{
            marginTop: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              fontSize: 12.5,
              fontWeight: 700,
              color: accentColor,
              opacity: hovered ? 1 : 0.85,
              transform: hovered ? 'translateX(4px)' : 'translateX(0)',
              transition: 'all 0.35s ease 0.1s',
            }}
          >
            <span>View Full Specs →</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onOpenBrochure && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBrochure();
                }}
                className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 hover:text-white transition-all cursor-pointer"
                title="Download PDF Brochure"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>
            )}

            {onAddToTray && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToTray();
                }}
                className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                  isInTray
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                    : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                }`}
                title={isInTray ? 'In Quote Tray' : 'Add to Quote Tray'}
              >
                {isInTray ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Plus className="w-3.5 h-3.5" />}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEnquireNow();
              }}
              className="p-1.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
              title="Instant Enquiry"
            >
              <MessageSquare className="w-3.5 h-3.5" style={{ color: accentColor }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
