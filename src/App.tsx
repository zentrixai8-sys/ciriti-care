import React, { useState, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { TrustStrip } from './components/TrustStrip';
import { CategoriesSection } from './components/CategoriesSection';
import { ProductShowcase } from './components/ProductShowcase';
import { SurgicalTrayBuilder } from './components/SurgicalTrayBuilder';
import { MetallurgyLab } from './components/MetallurgyLab';
import { ProductDetailModal } from './components/ProductDetailModal';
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
import { TrayDrawer, TrayItem } from './components/TrayDrawer';
import { Instrument } from './data/instrumentsData';

export default function App() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Instrument | null>(null);
  const [enquiryProductName, setEnquiryProductName] = useState<string>('');
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);
  
  // Quote Tray state
  const [trayItems, setTrayItems] = useState<TrayItem[]>([]);
  const [isTrayDrawerOpen, setIsTrayDrawerOpen] = useState<boolean>(false);
  const lenisRef = useRef<Lenis | null>(null);

  // Luxury Smooth Scroll Engine
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.6,
    });
    lenisRef.current = lenis;

    let animId: number;
    function raf(time: number) {
      lenis.raf(time);
      animId = requestAnimationFrame(raf);
    }
    animId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(animId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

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
    const enquiryEl = document.getElementById('enquiry');
    smoothScrollToElement(enquiryEl);
  };

  const handleExploreProducts = () => {
    const productsEl = document.getElementById('products');
    smoothScrollToElement(productsEl);
  };

  const handleOpenTrayBuilder = () => {
    const trayEl = document.getElementById('tray-builder');
    smoothScrollToElement(trayEl);
  };

  const handleSelectCategory = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    const productsEl = document.getElementById('products');
    smoothScrollToElement(productsEl);
  };

  const handleProductEnquiry = (product: Instrument) => {
    setEnquiryProductName(`${product.name} (${product.category})`);
    const enquiryEl = document.getElementById('enquiry');
    smoothScrollToElement(enquiryEl);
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
        onOpenEnquiry={() => handleOpenEnquiry()}
        onOpenTrayDrawer={() => setIsTrayDrawerOpen(true)}
        trayItemsCount={totalTrayCount}
      />

      <main className="flex-1">
        {/* Hero Section with Interactive Finish & Specimen Inspector */}
        <Hero
          onOpenEnquiry={() => handleOpenEnquiry()}
          onExploreProducts={handleExploreProducts}
          onOpenTrayBuilder={handleOpenTrayBuilder}
        />

        {/* Clinical Trust Strip */}
        <TrustStrip />

        {/* 10 Surgical Product Categories */}
        <CategoriesSection onSelectCategory={handleSelectCategory} />

        {/* Featured Products Showcase with Hostinger-style Tabs, Search & Pagination */}
        <ProductShowcase
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          onViewDetails={(product) => setSelectedProduct(product)}
          onEnquireNow={handleProductEnquiry}
          onAddToTray={handleAddToTray}
          trayProductIds={trayItems.map((i) => i.instrument.id)}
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
        <WhyCiritiCare />

        {/* How It Works */}
        <HowItWorks onStartEnquiry={() => handleOpenEnquiry()} />

        {/* Surgical Instruments FAQs (Hostinger Accordion Pattern) */}
        <FAQSection />

        {/* Customer Enquiry Section */}
        <CustomerEnquirySection initialProductName={enquiryProductName} />

        {/* Contact Section & Google Maps */}
        <ContactSection />
      </main>

      {/* Premium Dark Footer */}
      <Footer
        onOpenPrivacy={() => setLegalModalType('privacy')}
        onOpenTerms={() => setLegalModalType('terms')}
        onSelectCategory={handleSelectCategory}
      />

      {/* Floating WhatsApp CTA */}
      <FloatingWhatsApp />

      {/* Floating Clinical Procurement Assistant (Hostinger Agent Pattern) */}
      <ProcurementAssistantWidget
        onOpenEnquiry={handleOpenEnquiry}
        onOpenTrayBuilder={handleOpenTrayBuilder}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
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
    </div>
  );
}
