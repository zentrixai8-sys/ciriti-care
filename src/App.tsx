import React, { useState, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ClientsPartnersCarousel } from './components/ClientsPartnersCarousel';
import { CategoriesSection } from './components/CategoriesSection';
import { ProductShowcase } from './components/ProductShowcase';
import { ProductsPage } from './components/ProductsPage';
import { SurgicalTrayBuilder } from './components/SurgicalTrayBuilder';
import { MetallurgyLab } from './components/MetallurgyLab';
import { ProductDetailModal } from './components/ProductDetailModal';
import { Cvent1200TSection } from './components/Cvent1200TSection';
import { AboutSection } from './components/AboutSection';
import { WhyCiritiCare } from './components/WhyCiritiCare';
import { HowItWorks } from './components/HowItWorks';
import { CustomOrderBanner } from './components/CustomOrderBanner';
import { FAQSection } from './components/FAQSection';
import { ProcurementAssistantWidget } from './components/ProcurementAssistantWidget';
import { CustomerEnquirySection } from './components/CustomerEnquirySection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { LegalModal } from './components/LegalModals';
import { CookieSecurityBanner } from './components/CookieSecurityBanner';
import { TrayDrawer, TrayItem } from './components/TrayDrawer';
import { Instrument } from './data/instrumentsData';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'products'>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Instrument | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<'specs' | 'enquiry'>('enquiry');
  const [enquiryProductName, setEnquiryProductName] = useState<string>('');
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  // Quote Tray state
  const [trayItems, setTrayItems] = useState<TrayItem[]>([]);
  const [isTrayDrawerOpen, setIsTrayDrawerOpen] = useState<boolean>(false);
  const lenisRef = useRef<Lenis | null>(null);

  // Luxury Smooth Scroll Engine
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.8,
      infinite: false,
    });
    lenisRef.current = lenis;

    let animId: number;
    function raf(time: number) {
      lenis.raf(time);
      animId = requestAnimationFrame(raf);
    }
    animId = requestAnimationFrame(raf);

    // Global Smooth Anchor Navigation
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (href && href.startsWith('#') && href.length > 1) {
        const targetEl = document.querySelector(href) as HTMLElement | null;
        if (targetEl) {
          e.preventDefault();
          lenis.scrollTo(targetEl, { offset: -65, duration: 1.15 });
        }
      }
    };
    document.addEventListener('click', handleAnchorClick);

    return () => {
      cancelAnimationFrame(animId);
      document.removeEventListener('click', handleAnchorClick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause background Lenis engine when any modal or drawer is open for butter-smooth inner scrolling
  useEffect(() => {
    if (!lenisRef.current) return;
    if (selectedProduct || isTrayDrawerOpen || legalModalType) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [selectedProduct, isTrayDrawerOpen, legalModalType]);

  const smoothScrollToElement = (el: HTMLElement | null) => {
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -55, duration: 1.2 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenEnquiry = (productName?: string) => {
    if (productName) {
      setEnquiryProductName(productName);
    }
    if (currentPage !== 'home') {
      setCurrentPage('home');
      setTimeout(() => {
        const enquiryEl = document.getElementById('enquiry');
        smoothScrollToElement(enquiryEl);
      }, 150);
    } else {
      const enquiryEl = document.getElementById('enquiry');
      smoothScrollToElement(enquiryEl);
    }
  };

  const handleExploreProducts = () => {
    setCurrentPage('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrayBuilder = () => {
    if (currentPage !== 'home') {
      setCurrentPage('home');
      setTimeout(() => {
        const trayEl = document.getElementById('tray-builder');
        smoothScrollToElement(trayEl);
      }, 150);
    } else {
      const trayEl = document.getElementById('tray-builder');
      smoothScrollToElement(trayEl);
    }
  };

  const handleSelectCategory = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setCurrentPage('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProductEnquiry = (product: Instrument) => {
    setSelectedProduct(product);
    setModalInitialTab('enquiry');
  };

  const handleViewProductDetails = (product: Instrument) => {
    setSelectedProduct(product);
    setModalInitialTab('enquiry');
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
        onNavigate={(page) => {
          setCurrentPage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenEnquiry={() => handleOpenEnquiry()}
        onOpenTrayDrawer={() => setIsTrayDrawerOpen(true)}
        trayItemsCount={totalTrayCount}
      />

      <main className="flex-1">
        {currentPage === 'products' ? (
          /* ── DEDICATED PRODUCTS PAGE (POPULAR PAINTS /PRODUCTS REPLICA) ── */
          <ProductsPage
            initialCategoryId={selectedCategoryId}
            onBackToHome={() => {
              setCurrentPage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewDetails={handleViewProductDetails}
            onEnquireNow={handleProductEnquiry}
            onAddToTray={handleAddToTray}
            trayProductIds={trayItems.map((i) => i.instrument.id)}
          />
        ) : (
          /* ── HOME PAGE VIEW ── */
          <>
            {/* Hero Section */}
            <Hero
              onOpenEnquiry={() => handleOpenEnquiry()}
              onExploreProducts={handleExploreProducts}
              onOpenTrayBuilder={handleOpenTrayBuilder}
            />

            {/* Popular Paints Replica: Trusted Clients & Global Partners Carousel */}
            <ClientsPartnersCarousel />

            {/* Popular Paints Sticky Card Deck */}
            <CategoriesSection onSelectCategory={handleSelectCategory} />

            {/* Cardiolabs Cvent-1200T Flagship 3D Interactive Showcase Section */}
            <Cvent1200TSection
              onViewProductModal={handleViewProductDetails}
              onEnquireProduct={handleProductEnquiry}
            />

            {/* Discover All Products Section with Transition Trigger */}
            <ProductShowcase
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
              onViewDetails={handleViewProductDetails}
              onEnquireNow={handleProductEnquiry}
              onAddToTray={handleAddToTray}
              trayProductIds={trayItems.map((i) => i.instrument.id)}
              onNavigateToProducts={() => {
                setCurrentPage('products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Custom Order Callout & Direct Dispatch Banner */}
            <CustomOrderBanner
              onOpenEnquiry={handleOpenEnquiry}
              onOpenTrayBuilder={handleOpenTrayBuilder}
            />

            {/* Interactive Surgical Tray Configurator */}
            <SurgicalTrayBuilder onOpenEnquiry={handleOpenEnquiry} />

            {/* Surgical Metallurgy & Autoclave Stress Benchmark Lab */}
            <MetallurgyLab />

            {/* About Ciriti Care */}
            <AboutSection />

            {/* Why Ciriti Care & 6-Stage QC Timeline */}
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
      </main>

      {/* Premium Dark Footer */}
      <Footer
        onOpenPrivacy={() => setLegalModalType('privacy')}
        onOpenTerms={() => setLegalModalType('terms')}
        onSelectCategory={handleSelectCategory}
      />

      {/* Floating WhatsApp CTA */}
      <FloatingWhatsApp />

      {/* Floating Clinical Procurement Assistant */}
      <ProcurementAssistantWidget
        onOpenEnquiry={handleOpenEnquiry}
        onOpenTrayBuilder={handleOpenTrayBuilder}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        initialTab={modalInitialTab}
        onClose={() => setSelectedProduct(null)}
        onEnquireNow={handleProductEnquiry}
      />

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
        onOpenPrivacy={() => setLegalModalType('privacy')}
      />
    </div>
  );
}
