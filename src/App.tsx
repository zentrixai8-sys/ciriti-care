import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import Lenis from 'lenis';
import { setLenis, smoothScrollTo } from './utils/smoothScroll';
import { Page, Route, currentUrl, readRoute, routeUrl } from './utils/router';
import { applySeo } from './seo/applySeo';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ClientsPartnersCarousel } from './components/ClientsPartnersCarousel';
import { LegacyStatsStrip } from './components/LegacyStatsStrip';
import { CategoriesSection } from './components/CategoriesSection';
import { ProductShowcase } from './components/ProductShowcase';
import { ClientsAndFeedbackSection } from './components/ClientsAndFeedbackSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AboutSection } from './components/AboutSection';
import { WhyCiritiCare } from './components/WhyCiritiCare';
import { HowItWorks } from './components/HowItWorks';
import { FAQSection } from './components/FAQSection';
import { CustomerEnquirySection } from './components/CustomerEnquirySection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { LegalModal } from './components/LegalModals';
import { CookieSecurityBanner } from './components/CookieSecurityBanner';
import { TrayDrawer, TrayItem } from './components/TrayDrawer';
import { Instrument } from './data/instrumentsData';

// Secondary pages load on demand so the home page ships less JavaScript
const ProductsPage = lazy(() => import('./components/ProductsPage').then((m) => ({ default: m.ProductsPage })));
const PrivacyPolicyPage = lazy(() => import('./components/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const LoginPage = lazy(() => import('./components/LoginPage').then((m) => ({ default: m.LoginPage })));
const MediaBlogPage = lazy(() => import('./components/MediaBlogPage').then((m) => ({ default: m.MediaBlogPage })));
const CareerPage = lazy(() => import('./components/CareerPage').then((m) => ({ default: m.CareerPage })));

type PendingScroll = { target: string | number | 'top'; immediate: boolean };

export default function App() {
  const [initialRoute] = useState(readRoute);
  const [currentPage, setCurrentPage] = useState<Page>(initialRoute.page);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(initialRoute.category);
  const [selectedProduct, setSelectedProduct] = useState<Instrument | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<'specs' | 'enquiry'>('enquiry');
  const [enquiryProductName, setEnquiryProductName] = useState<string>('');
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  // Quote Tray state
  const [trayItems, setTrayItems] = useState<TrayItem[]>([]);
  const [isTrayDrawerOpen, setIsTrayDrawerOpen] = useState<boolean>(false);
  const lenisRef = useRef<Lenis | null>(null);

  const currentPageRef = useRef(currentPage);
  currentPageRef.current = currentPage;
  // Scroll to perform once the target page has rendered (deep link, page switch, back/forward)
  const pendingScroll = useRef<PendingScroll | null>(
    initialRoute.section ? { target: initialRoute.section, immediate: true } : null
  );

  const scrollToTarget = (target: PendingScroll['target'], immediate: boolean) => {
    if (target === 'top') smoothScrollTo(0, 0, immediate);
    else if (typeof target === 'number') smoothScrollTo(target, 0, immediate);
    else smoothScrollTo(document.getElementById(target), 0, immediate);
  };

  /**
   * Single entry point for all in-site navigation. Updates the URL (so refresh, share links
   * and the browser Back button work), switches page, and scrolls to the section or top.
   */
  const navigate = (page: Page, opts: { section?: string | null; category?: string | null } = {}) => {
    const route: Route = {
      page,
      category: page === 'products' ? opts.category ?? null : null,
      section: page === 'home' ? opts.section ?? null : null,
    };
    const url = routeUrl(route);
    const samePage = page === currentPageRef.current;

    if (url !== currentUrl()) {
      if (samePage) {
        // Section jumps / filter changes on the same page don't add Back-button entries
        window.history.replaceState(window.history.state, '', url);
      } else {
        // Remember where we were so Back returns to the same scroll position
        window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
        window.history.pushState({}, '', url);
      }
    }

    if (page === 'products') setSelectedCategoryId(route.category);
    setIsTrayDrawerOpen(false);

    const target = route.section ?? 'top';
    if (samePage) {
      scrollToTarget(target, false);
    } else {
      setSelectedProduct(null); // home-only modal; also releases the paused scroll engine
      pendingScroll.current = { target, immediate: true };
      setCurrentPage(page);
    }
  };
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  // Luxury Smooth Scroll Engine — desktop only. Touch devices keep their native momentum scrolling,
  // which is smoother than any JS engine there (Lenis can't smooth touch, it only added per-frame work).
  useEffect(() => {
    const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const lenis = isTouch
      ? null
      : new Lenis({
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 1.0,
          infinite: false,
        });
    lenisRef.current = lenis;
    setLenis(lenis);

    let animId = 0;
    if (lenis) {
      const raf = (time: number) => {
        lenis.raf(time);
        animId = requestAnimationFrame(raf);
      };
      animId = requestAnimationFrame(raf);
    }

    // Plain <a href="#section"> links anywhere on the site go through the router.
    // Links whose own onClick already handled navigation (preventDefault) are skipped.
    const handleAnchorClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement).closest('a');
      const href = anchor?.getAttribute('href');
      if (href && href.startsWith('#') && href.length > 1) {
        e.preventDefault();
        navigateRef.current('home', { section: href.slice(1) });
      }
    };
    document.addEventListener('click', handleAnchorClick);

    return () => {
      cancelAnimationFrame(animId);
      document.removeEventListener('click', handleAnchorClick);
      lenis?.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  // Browser Back / Forward
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    // Normalise unknown paths (e.g. /old-page) to the route we actually render
    const canonical = routeUrl(readRoute());
    if (canonical !== currentUrl()) window.history.replaceState(window.history.state, '', canonical);

    const onPopState = (e: PopStateEvent) => {
      const route = readRoute();
      const savedY = typeof e.state?.scrollY === 'number' ? (e.state.scrollY as number) : null;
      setSelectedProduct(null);
      setIsTrayDrawerOpen(false);
      setLegalModalType(null);
      if (route.page === 'products') setSelectedCategoryId(route.category);
      const scroll: PendingScroll = { target: route.section ?? savedY ?? 'top', immediate: true };
      if (route.page !== currentPageRef.current) {
        pendingScroll.current = scroll;
        setCurrentPage(route.page);
      } else {
        scrollToTarget(scroll.target, false);
      }
    };
    window.addEventListener('popstate', onPopState);

    const onLoad = () => {
      const { page, section } = readRoute();
      if (page === 'home' && section) scrollToTarget(section, false);
    };
    if (document.readyState !== 'complete') window.addEventListener('load', onLoad, { once: true });

    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('load', onLoad);
    };
  }, []);

  // Title, description, canonical and social tags for the current page / category
  useEffect(() => {
    applySeo(currentPage, selectedCategoryId);
  }, [currentPage, selectedCategoryId]);

  // After a page renders, run any pending scroll
  useEffect(() => {
    const pending = pendingScroll.current;
    if (!pending) return;
    let settleTimer = 0;
    // Two frames: let the new page lay out before measuring scroll targets
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        pendingScroll.current = null;
        scrollToTarget(pending.target, pending.immediate);
        // Images above a section can still be loading and push it down — re-aim once
        if (typeof pending.target === 'string' && pending.target !== 'top') {
          settleTimer = window.setTimeout(() => scrollToTarget(pending.target, false), 450);
        }
      });
    });
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(settleTimer);
    };
  }, [currentPage]);

  // Freeze the page behind any open modal or drawer (Lenis on desktop, overflow lock on touch devices)
  useEffect(() => {
    const open = !!(selectedProduct || isTrayDrawerOpen || legalModalType);
    if (lenisRef.current) {
      if (open) lenisRef.current.stop();
      else lenisRef.current.start();
      return;
    }
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }, [selectedProduct, isTrayDrawerOpen, legalModalType]);

  const handleOpenEnquiry = (productName?: string) => {
    if (productName) {
      setEnquiryProductName(productName);
    }
    navigate('home', { section: 'enquiry' });
  };

  const handleExploreProducts = () => {
    navigate('products');
  };

  const handleSelectCategory = (categoryId: string | null) => {
    navigate('products', { category: categoryId });
  };

  // Filter changed inside the products page: keep the URL in sync without a new history entry
  const handleProductsCategoryChange = (categoryId: string) => {
    const category = categoryId === 'all' ? null : categoryId;
    setSelectedCategoryId(category);
    window.history.replaceState(window.history.state, '', routeUrl({ page: 'products', category, section: null }));
  };

  const handleProductEnquiry = (product: Instrument) => {
    setSelectedProduct(product);
    setModalInitialTab('enquiry');
  };

  const handleViewProductDetails = (product: Instrument) => {
    setSelectedProduct(product);
    setModalInitialTab('specs');
  };

  const handleAddToTray = (product: Instrument) => {
    setTrayItems((prev) => {
      const existing = prev.find((i) => i.instrument.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.instrument.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { instrument: product, quantity: 1 }];
    });
    setIsTrayDrawerOpen(true);
  };

  const handleUpdateTrayQuantity = (productId: string, delta: number) => {
    setTrayItems((prev) =>
      prev
        .map((item) => {
          if (item.instrument.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as TrayItem[]
    );
  };

  const handleRemoveTrayItem = (productId: string) => {
    setTrayItems((prev) => prev.filter((i) => i.instrument.id !== productId));
  };

  const handleClearTray = () => {
    setTrayItems([]);
  };

  const totalTrayCount = trayItems.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 selection:bg-cyan-600 selection:text-white">
      {/* Sticky Top Navigation Bar */}
      <Navbar
        currentPage={currentPage}
        onNavigate={(page, section) => navigate(page, { section })}
        onOpenEnquiry={() => handleOpenEnquiry()}
        onOpenTrayDrawer={() => setIsTrayDrawerOpen(true)}
        trayItemsCount={totalTrayCount}
      />

      <main className="flex-1">
        <Suspense fallback={<div className="min-h-screen bg-[#050b18]" />}>
        {currentPage === 'products' ? (
          /* ── DEDICATED PRODUCTS PAGE (POPULAR PAINTS /PRODUCTS REPLICA) ── */
          <ProductsPage
            initialCategoryId={selectedCategoryId}
            onBackToHome={() => navigate('home')}
            onCategoryChange={handleProductsCategoryChange}
            onViewDetails={handleViewProductDetails}
            onEnquireNow={handleProductEnquiry}
            onAddToTray={handleAddToTray}
            trayProductIds={trayItems.map((i) => i.instrument.id)}
          />
        ) : currentPage === 'privacy' ? (
          <PrivacyPolicyPage onBackToHome={() => navigate('home')} />
        ) : currentPage === 'login' ? (
          <LoginPage
            onBackToHome={() => navigate('home')}
            onRequestAccess={() => handleOpenEnquiry('Client Portal Access Request')}
          />
        ) : currentPage === 'media-blog' ? (
          <MediaBlogPage
            onBackToHome={() => navigate('home')}
            onOpenEnquiry={(subj) => handleOpenEnquiry(subj)}
          />
        ) : currentPage === 'career' ? (
          <CareerPage
            onBackToHome={() => navigate('home')}
            onOpenEnquiry={(subj) => handleOpenEnquiry(subj)}
          />
        ) : (
          /* ── HOME PAGE VIEW ── */
          <>
            {/* Hero Section */}
            <Hero
              onOpenEnquiry={() => handleOpenEnquiry()}
              onExploreProducts={handleExploreProducts}
            />

            {/* Legacy stats strip (popularpaints.com style), right above the clients carousel */}
            <div className="w-full bg-white px-4 pt-12 sm:px-5 sm:pt-16">
              <div className="mx-auto max-w-[1920px]">
                <LegacyStatsStrip
                  onPartner={() => handleOpenEnquiry('Partnership Enquiry — Criti Care')}
                  onJoinNetwork={() => handleOpenEnquiry('Join the Criti Care Hospital Network')}
                />
              </div>
            </div>

            {/* Popular Paints Replica: Trusted Clients & Global Partners Carousel */}
            <ClientsPartnersCarousel />

            {/* Popular Paints Sticky Card Deck */}
            <CategoriesSection onSelectCategory={handleSelectCategory} onViewDetails={handleViewProductDetails} onEnquire={handleProductEnquiry} />

            {/* Discover All Products Section with Transition Trigger */}
            <ProductShowcase
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
              onViewDetails={handleViewProductDetails}
              onEnquireNow={handleProductEnquiry}
              onAddToTray={handleAddToTray}
              trayProductIds={trayItems.map((i) => i.instrument.id)}
              onNavigateToProducts={() => navigate('products', { category: selectedCategoryId })}
            />

            {/* Institutional Clients & Client Feedback Section */}
            <ClientsAndFeedbackSection />

            {/* About Criti Care */}
            <AboutSection />

            {/* Why Criti Care */}
            <WhyCiritiCare onOpenEnquiry={() => handleOpenEnquiry()} />

            {/* How It Works */}
            <HowItWorks onStartEnquiry={() => handleOpenEnquiry()} />

            {/* Surgical Instruments FAQs */}
            <FAQSection />

            {/* Customer Enquiry Section */}
            <CustomerEnquirySection initialProductName={enquiryProductName} />

            {/* Contact Section & Google Maps */}
            <ContactSection />
          </>
        )}
        </Suspense>
      </main>

      {/* Premium Dark Footer */}
      <Footer
        onOpenPrivacy={() => navigate('privacy')}
        onOpenTerms={() => setLegalModalType('terms')}
        onSelectCategory={handleSelectCategory}
        onNavigate={(page, section) => navigate(page, { section })}
      />

      {/* Floating WhatsApp CTA */}
      <FloatingWhatsApp />


      {/* Product Detail Modal (for Homepage showcase) */}
      {currentPage !== 'products' && (
        <ProductDetailModal
          product={selectedProduct}
          initialTab={modalInitialTab}
          onClose={() => setSelectedProduct(null)}
          onEnquireNow={handleProductEnquiry}
        />
      )}

      {/* Slide-Over Institutional Quote Tray Drawer */}
      <TrayDrawer
        isOpen={isTrayDrawerOpen}
        onClose={() => setIsTrayDrawerOpen(false)}
        items={trayItems}
        onUpdateQuantity={handleUpdateTrayQuantity}
        onRemoveItem={handleRemoveTrayItem}
        onClearTray={handleClearTray}
        onOpenEnquiry={handleOpenEnquiry}
      />

      {/* Privacy Policy & Terms Modal */}
      <LegalModal
        type={legalModalType}
        onClose={() => setLegalModalType(null)}
      />

      {/* Security & Cookie Consent Banner */}
      <CookieSecurityBanner
        onOpenPrivacy={() => navigate('privacy')}
      />
    </div>
  );
}
