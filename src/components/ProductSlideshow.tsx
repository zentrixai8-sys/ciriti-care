import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ArrowRight, Check } from 'lucide-react';
import { Instrument, PRODUCTS } from '../data/instrumentsData';

export interface SlideshowItem {
  id: string;
  name: string;
  category: string;
  tag: string;
  description: string;
  price?: string;
  primaryMetric?: { label: string; value: string };
  image: string;
  subImages?: string[];
  variants1?: string[];
  variants2?: string[];
  rawProduct?: Instrument;
}

interface ProductSlideshowProps {
  products?: Instrument[];
  items?: SlideshowItem[];
  onViewDetails?: (p: Instrument) => void;
  onEnquireNow?: (p: Instrument) => void;
  onAddToTray?: (p: Instrument) => void;
  onOpenBrochure?: (p: Instrument) => void;
  trayProductIds?: string[];
  backgroundText?: string;
  topHint?: string;
}

// Framer exact motion physics
const GAP = 38;
const BASE = { width: 175, height: 275 };
const SCALE_UP = { maxScale: 185, time: 0.5, easing: 'easeInOut' as const, sizeDecrement: 16 };
const BG_TEXT_COLOR = '#EAECEF';

export const ProductSlideshow: React.FC<ProductSlideshowProps> = ({
  products = [],
  items: customItems,
  onViewDetails,
  onEnquireNow,
  onAddToTray,
  onOpenBrochure,
  trayProductIds = [],
  backgroundText = 'PRODUCTS',
  topHint = 'CLICK ON THE IMAGES',
}) => {
  const still = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 600 });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeSubImageMap, setActiveSubImageMap] = useState<Record<number, number>>({});
  const [activeVariant1Map, setActiveVariant1Map] = useState<Record<number, number>>({});
  const [activeVariant2Map, setActiveVariant2Map] = useState<Record<number, number>>({});
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const wheelCooldown = useRef(false);
  const lastTapTime = useRef(0);

  // Fallback map from products if custom items are not provided
  const displayItems: SlideshowItem[] = customItems && customItems.length > 0
    ? customItems
    : products.map((p, idx) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        tag: idx === 0 ? 'Titanium Grade' : p.category,
        description: p.shortDescription || p.fullDescription.slice(0, 150) + '...',
        price: p.specifications.grade || 'Tier-1 Certified',
        primaryMetric: {
          label: 'Material',
          value: p.specifications.material.split('&')[0].trim(),
        },
        image: p.imageUrl || '',
        variants1: [
          p.specifications.length || '14.5cm',
          p.specifications.finish || 'Satin',
        ].filter(Boolean),
        variants2: [
          p.specifications.sterilization || 'Autoclavable',
          p.specifications.grade || 'ISO 13485',
        ].filter(Boolean),
        rawProduct: p,
      }));

  const total = displayItems.length;
  const isZoomedIn = selectedIndex !== null;

  // Responsive container measuring
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      setContainerSize({
        width: el.clientWidth,
        height: Math.max(560, el.clientHeight || 600),
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    return () => ro.disconnect();
  }, []);

  const isMobile = containerSize.width > 0 && containerSize.width < 768;
  const isTablet = containerSize.width >= 768 && containerSize.width < 1024;
  const currentCardW = isMobile ? 120 : isTablet ? 150 : BASE.width;
  const currentCardH = isMobile ? 180 : isTablet ? 230 : BASE.height;
  const currentMaxScale = isMobile ? 1.25 : 1.85;
  // Phones: zoomed product sits in the upper part, details panel below it (no overlap)
  const mobileZoom = isMobile && isZoomedIn;
  const mobileHasThumbs = mobileZoom && !!(selectedIndex !== null && displayItems[selectedIndex]?.subImages?.length);

  // Navigation handlers
  const closeSlideshow = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  const goToNext = useCallback(() => {
    setSelectedIndex((curr) => {
      if (curr === null) return 0;
      return curr < total - 1 ? curr + 1 : 0;
    });
  }, [total]);

  const goToPrevious = useCallback(() => {
    setSelectedIndex((curr) => {
      if (curr === null) return total - 1;
      return curr > 0 ? curr - 1 : total - 1;
    });
  }, [total]);

  // Card click matching Framer with auto-centering into viewport
  const handleCardClick = (index: number) => {
    if (!isZoomedIn) {
      setSelectedIndex(index);
      // If the slideshow is partially cut off at screen bottom/top, smoothly bring it into view
      setTimeout(() => {
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const vh = window.innerHeight || document.documentElement.clientHeight;
          if (rect.bottom > vh || rect.top < 70) {
            containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }, 60);
      return;
    }

    if (selectedIndex === index) {
      if (isTouchDevice) {
        const now = Date.now();
        if (now - lastTapTime.current < 350) {
          closeSlideshow();
          lastTapTime.current = 0;
        } else {
          lastTapTime.current = now;
        }
      } else {
        closeSlideshow();
      }
    } else {
      setSelectedIndex(index);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isZoomedIn) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSlideshow();
      else if (e.key === 'ArrowRight') goToNext();
      else if (e.key === 'ArrowLeft') goToPrevious();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomedIn, closeSlideshow, goToNext, goToPrevious]);

  // Horizontal gesture navigation without hijacking vertical page scrolling
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isZoomedIn) return;

    const handleWheel = (e: WheelEvent) => {
      // ONLY intercept intentional horizontal gestures (trackpad swipe or Shift + wheel)
      // NEVER block or prevent standard vertical wheel (deltaY) so the page scrolls naturally!
      const isHorizontalScroll = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.5 && Math.abs(e.deltaX) > 20;
      if (!isHorizontalScroll) {
        // Allow native vertical page scrolling to happen freely
        return;
      }

      e.preventDefault();
      if (wheelCooldown.current) return;
      wheelCooldown.current = true;

      if (e.deltaX > 0) goToNext();
      else goToPrevious();

      window.setTimeout(() => {
        wheelCooldown.current = false;
      }, SCALE_UP.time * 1000);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [isZoomedIn, goToNext, goToPrevious]);

  // Active item details
  const activeItem = selectedIndex !== null ? displayItems[selectedIndex] : null;
  const activeUnderlyingProduct = activeItem?.rawProduct;
  const isInTray = activeUnderlyingProduct ? trayProductIds.includes(activeUnderlyingProduct.id) : false;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Product Slideshow"
      className={`relative w-full ${mobileZoom ? (mobileHasThumbs ? 'h-[790px]' : 'h-[720px]') : 'h-[580px]'} sm:h-[620px] md:h-[660px] select-none overflow-hidden outline-none bg-white transition-[height] duration-300`}
      style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      {/* ── 1. TOP HINT: 'CLICK ON THE IMAGES' (Framer Reference) ── */}
      <div className="absolute top-6 sm:top-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center">
        <span className="text-[11px] sm:text-xs font-mono tracking-[0.25em] uppercase text-slate-800 font-semibold">
          {topHint}
        </span>
      </div>

      {/* ── 2. HUGE WATERMARK TEXT BEHIND CUTOUTS (Framer: 'PRODUCTS') ── */}
      {!isZoomedIn && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-black uppercase leading-none tracking-tight transition-opacity duration-500"
          style={{
            color: BG_TEXT_COLOR,
            fontSize: 'clamp(50px, 12vw, 190px)',
            userSelect: 'none',
            // Recede the watermark while a product is in hover focus
            opacity: hoveredIndex !== null && !isTouchDevice ? 0.35 : 1,
          }}
        >
          {backgroundText}
        </div>
      )}

      {/* ── 3. FLOATING CUTOUT IMAGES ROW (NO CONTAINERS, NO BOXES, NO SHADOWS) ── */}
      <motion.div
        className="relative z-10 flex h-full w-full items-center justify-center"
        style={{
          gap: GAP,
          padding: GAP,
          overflow: 'visible',
        }}
      >
        {displayItems.map((item, index) => {
          const isSelected = selectedIndex === index;
          const currentSubIdx = activeSubImageMap[index] ?? 0;
          const subList = item.subImages || [];
          const activeCardImg = currentSubIdx > 0 && subList[currentSubIdx - 1]
            ? subList[currentSubIdx - 1]
            : item.image;

          // Framer Mathematical Geometry
          const scaledWidth = currentCardW * currentMaxScale;
          const zoomedGap = GAP * 2;
          const dist = selectedIndex !== null ? Math.abs(index - selectedIndex) : 0;
          const shrinkFactor = dist === 1
            ? (SCALE_UP.sizeDecrement / 100) * 1.5
            : dist * (SCALE_UP.sizeDecrement / 100);
          // Hover focus (desktop, gallery view): hovered product grows large, the rest recede
          const canHoverFocus = !isZoomedIn && !still && !isTouchDevice;
          const isHovered = canHoverFocus && hoveredIndex === index;
          const hasHoverFocus = canHoverFocus && hoveredIndex !== null;
          const hoverDist = hasHoverFocus ? index - (hoveredIndex as number) : 0;
          const isReceding = hasHoverFocus && !isHovered;
          const hoverScale = isMobile ? 1.35 : isTablet ? 1.45 : 1.62;

          const computedScale = isZoomedIn
            ? isSelected
              ? currentMaxScale
              : Math.max(0.14, currentMaxScale * (1 - shrinkFactor))
            : isHovered
              ? hoverScale
              : isReceding
                ? 0.8
                : 1;

          const computedX = isZoomedIn
            ? isSelected
              ? -currentCardW / 2
              : -currentCardW / 2 + (index - selectedIndex!) * (scaledWidth + zoomedGap)
            : isReceding
              ? Math.sign(hoverDist) * (Math.abs(hoverDist) === 1 ? 52 : 34)
              : 0;

          const computedY = isZoomedIn ? -currentCardH / 2 : isHovered ? -16 : 0;

          const computedOpacity = isZoomedIn
            ? isSelected
              ? 1
              : 0.18
            : isReceding
              ? 0.32
              : 1;

          const computedFilter = isReceding ? 'blur(2.5px) grayscale(0.7)' : 'blur(0px) grayscale(0)';

          return (
            <motion.div
              key={item.id}
              layoutId={`cutout-${item.id}`}
              style={{
                position: isZoomedIn ? 'absolute' : 'relative',
                width: currentCardW,
                height: currentCardH,
                transformOrigin: 'center center',
                flexShrink: 0,
                cursor: 'pointer',
                zIndex: isSelected ? 25 : isHovered ? 30 : 5,
                background: 'transparent',
                ...(isZoomedIn && { left: '50%', top: mobileZoom ? '190px' : '50%' }),
              }}
              animate={{
                scale: computedScale,
                opacity: computedOpacity,
                x: computedX,
                y: computedY,
                filter: computedFilter,
              }}
              transition={
                still
                  ? { duration: 0 }
                  : isZoomedIn
                    ? { duration: SCALE_UP.time, ease: SCALE_UP.easing }
                    : { type: 'spring', stiffness: 220, damping: 24, mass: 0.9, opacity: { duration: 0.35 }, filter: { duration: 0.35 } }
              }
              whileHover={!isZoomedIn && !still && isTouchDevice ? { scale: 1.06 } : undefined}
              whileTap={!isZoomedIn && !still ? { scale: 0.95 } : undefined}
              drag={isZoomedIn && isSelected ? 'x' : false}
              dragConstraints={{ left: -120, right: 120 }}
              dragElastic={0.12}
              dragMomentum={false}
              onDragEnd={(_, info) => {
                if (!isZoomedIn || !isSelected) return;
                const swipeThreshold = 35;
                const swipeVelocity = 280;
                if (Math.abs(info.offset.x) > swipeThreshold || Math.abs(info.velocity.x) > swipeVelocity) {
                  if (info.offset.x > 0 || info.velocity.x > 0) goToPrevious();
                  else goToNext();
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleCardClick(index);
              }}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="relative flex items-center justify-center p-0 select-none"
            >
              {/* Soft spotlight that fades in on hover */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[-18%] rounded-full"
                style={{
                  background:
                    'radial-gradient(closest-side, rgba(56,189,248,0.22), rgba(59,130,246,0.08) 55%, transparent 75%)',
                }}
                animate={{ opacity: isHovered ? 1 : 0, scale: isHovered ? 1 : 0.7 }}
                transition={{ duration: still ? 0 : 0.4 }}
              />

              {/* PURE CUTOUT IMAGE - 100% Transparent background, no card box, no border */}
              <img
                src={activeCardImg}
                alt={item.name}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="relative h-full w-full object-contain pointer-events-none transition-[filter] duration-300"
                style={{
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                  transform: 'translateZ(0)',
                  filter: isHovered
                    ? 'drop-shadow(0 18px 18px rgba(15,23,42,0.28)) saturate(1.08) contrast(1.03)'
                    : 'drop-shadow(0 1px 2px rgba(15,23,42,0.08))',
                }}
              />

              {/* Product name label under the focused product */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    key="hover-label"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25, delay: 0.08 }}
                    className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-center"
                  >
                    <div className="text-[6px] font-mono font-bold uppercase tracking-[0.2em] text-sky-600">
                      {item.category}
                    </div>
                    <div className="mt-0.5 text-[9.5px] font-extrabold tracking-tight text-slate-900">
                      {item.name}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-[3px] text-[6px] font-bold uppercase tracking-wider text-white">
                      Click to explore <ArrowRight className="h-[7px] w-[7px]" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── 4. MINIMAL EDITORIAL TEXT ON THE LEFT (NO BOX, NO CONTAINER, NO CARD) ── */}
      <AnimatePresence>
        {isZoomedIn && activeItem && (
          <motion.div
            initial={still ? false : { opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className={`absolute z-30 flex flex-col gap-3.5 bg-transparent p-0 ${
              isMobile
                ? `inset-x-5 ${mobileHasThumbs ? 'top-[385px]' : 'top-[325px]'} border-t border-slate-100 pt-4 pb-2 bg-white`
                : 'top-1/2 -translate-y-1/2 left-8 md:left-14 lg:left-20 w-[280px] sm:w-[320px]'
            }`}
          >
            {/* Title */}
            <AnimatePresence mode="wait">
              <motion.h3
                key={`title-${activeItem.id}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.25 }}
                className="m-0 text-lg sm:text-2xl md:text-3xl font-black text-slate-950 tracking-tight leading-tight"
              >
                {activeItem.name}
              </motion.h3>
            </AnimatePresence>

            {/* Description Paragraph */}
            <AnimatePresence mode="wait">
              <motion.p
                key={`desc-${activeItem.id}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.25 }}
                className="m-0 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xs"
              >
                {activeItem.description}
              </motion.p>
            </AnimatePresence>

            {/* Price / Primary Metric */}
            {activeItem.price && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`metric-${activeItem.id}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className="text-sm sm:text-base font-black text-slate-900 tracking-tight"
                >
                  {activeItem.price}
                </motion.div>
              </AnimatePresence>
            )}

            {/* Minimal Square Size / Type Boxes (Exact Framer [ L ] [ XL ] Style) */}
            {activeItem.variants1 && activeItem.variants1.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeItem.variants1.map((variant, vIdx) => {
                  const isActive = (activeVariant1Map[selectedIndex ?? 0] ?? 0) === vIdx;
                  return (
                    <button
                      key={vIdx}
                      type="button"
                      onClick={() => setActiveVariant1Map((prev) => ({ ...prev, [selectedIndex ?? 0]: vIdx }))}
                      className={`cursor-pointer rounded border px-2.5 py-1 text-[11px] font-mono transition-all duration-150 ${
                        isActive
                          ? 'border-slate-900 text-slate-950 font-bold bg-slate-50'
                          : 'border-slate-300 text-slate-500 hover:border-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Minimal Color / Finish Options (Exact Framer [ Black ] [ White ] Style) */}
            {activeItem.variants2 && activeItem.variants2.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeItem.variants2.map((variant, vIdx) => {
                  const isActive = (activeVariant2Map[selectedIndex ?? 0] ?? 0) === vIdx;
                  return (
                    <button
                      key={vIdx}
                      type="button"
                      onClick={() => setActiveVariant2Map((prev) => ({ ...prev, [selectedIndex ?? 0]: vIdx }))}
                      className={`cursor-pointer rounded border px-3 py-1 text-[11px] transition-all duration-150 ${
                        isActive
                          ? 'border-slate-900 text-slate-950 font-semibold bg-slate-50'
                          : 'border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-800'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Minimal Action Buttons (Exact Framer [ Preview ] Style) */}
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => activeUnderlyingProduct && onViewDetails && onViewDetails(activeUnderlyingProduct)}
                className="w-fit cursor-pointer rounded border border-slate-950 bg-white px-5 py-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-950 transition-all duration-150 hover:bg-slate-950 hover:text-white active:scale-95 shadow-2xs"
              >
                View Specs
              </button>

              <div className="flex items-center gap-3 text-[11px]">
                <button
                  type="button"
                  onClick={() => activeUnderlyingProduct && onEnquireNow && onEnquireNow(activeUnderlyingProduct)}
                  className="cursor-pointer text-slate-700 hover:text-slate-950 font-semibold underline underline-offset-4"
                >
                  Get Quote
                </button>
                {onAddToTray && activeUnderlyingProduct && (
                  <button
                    type="button"
                    onClick={() => onAddToTray(activeUnderlyingProduct)}
                    className="cursor-pointer text-slate-700 hover:text-slate-950 font-semibold underline underline-offset-4 flex items-center gap-1"
                  >
                    {isInTray ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>In Tray</span>
                      </>
                    ) : (
                      <span>+ Tray</span>
                    )}
                  </button>
                )}
                {onOpenBrochure && activeUnderlyingProduct && (
                  <button
                    type="button"
                    onClick={() => onOpenBrochure(activeUnderlyingProduct)}
                    className="cursor-pointer text-slate-500 hover:text-slate-900 underline underline-offset-4"
                  >
                    PDF
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 5. SUB-IMAGE CUTOUT THUMBNAILS AT BOTTOM RIGHT (Exact Framer Reference Image 2) ── */}
      {isZoomedIn && activeItem && activeItem.subImages && activeItem.subImages.length > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute z-30 flex items-end gap-3 ${isMobile ? 'top-[312px] left-1/2 -translate-x-1/2' : 'bottom-8 right-8 sm:right-12'}`}
        >
          {/* Main image thumbnail */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveSubImageMap((prev) => ({ ...prev, [selectedIndex!]: 0 }));
            }}
            className={`h-14 w-10 sm:h-16 sm:w-12 cursor-pointer transition-all ${
              (activeSubImageMap[selectedIndex!] ?? 0) === 0
                ? 'opacity-100 scale-105'
                : 'opacity-40 hover:opacity-80'
            }`}
          >
            <img
              src={activeItem.image}
              alt="Default"
              className="h-full w-full object-contain mix-blend-multiply"
            />
          </button>

          {/* Sub images thumbnails standing cleanly */}
          {activeItem.subImages.map((subImg, sIdx) => {
            const isActive = (activeSubImageMap[selectedIndex!] ?? 0) === sIdx + 1;
            return (
              <button
                key={sIdx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSubImageMap((prev) => ({ ...prev, [selectedIndex!]: sIdx + 1 }));
                }}
                className={`h-14 w-10 sm:h-16 sm:w-12 cursor-pointer transition-all ${
                  isActive
                    ? 'opacity-100 scale-105'
                    : 'opacity-40 hover:opacity-80'
                }`}
              >
                <img
                  src={subImg}
                  alt={`View ${sIdx + 1}`}
                  className="h-full w-full object-contain drop-shadow-sm"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* ── 6. MINIMAL CLOSE BUTTON (ESC) ── */}
      {isZoomedIn && (
        <button
          type="button"
          onClick={closeSlideshow}
          aria-label="Close"
          className="absolute right-6 top-6 z-40 flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-all cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
