import React, { useState, useEffect } from 'react';
import { ShieldCheck, Cookie, Lock, X, Check, ArrowRight } from 'lucide-react';

interface CookieSecurityBannerProps {
  onOpenPrivacy?: () => void;
}

export const CookieSecurityBanner: React.FC<CookieSecurityBannerProps> = ({ onOpenPrivacy }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);

  useEffect(() => {
    // Check if user already gave consent
    const consent = localStorage.getItem('criti_cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 1200);
      return () => clearTimeout(timer);
    }

    // Listener for manual reopen from Footer
    const handleReopen = () => setIsVisible(true);
    window.addEventListener('open-cookie-banner', handleReopen);
    return () => window.removeEventListener('open-cookie-banner', handleReopen);
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem('criti_cookie_consent', JSON.stringify({
      security: true,
      analytics: true,
      preferences: true,
      timestamp: new Date().toISOString()
    }));
    setIsVisible(false);
  };

  const handleAcceptEssential = () => {
    localStorage.setItem('criti_cookie_consent', JSON.stringify({
      security: true,
      analytics: false,
      preferences: false,
      timestamp: new Date().toISOString()
    }));
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Security and cookie consent banner"
      className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-xl z-50 animate-in fade-in slide-in-from-bottom-5 duration-300"
    >
      <div className="relative rounded-2xl bg-[#071326]/95 backdrop-blur-xl border border-cyan-500/30 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] text-white overflow-hidden">
        {/* Glow ambient background accents */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-red-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-3">
          {/* Header Strip */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-sm shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-['Outfit'] font-bold text-sm text-slate-100 flex items-center gap-1.5">
                  Healthcare Security & Cookie Consent
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                </span>
                <span className="text-[10px] font-mono text-cyan-300/80 tracking-wide uppercase">
                  Encrypted Inquiries · ISO 13485 Compliant
                </span>
              </div>
            </div>

            <button
              onClick={handleAcceptEssential}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/60 transition-colors"
              title="Close and accept essential security only"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Description */}
          <p className="text-xs text-slate-300 leading-relaxed">
            We use end-to-end encrypted session tokens and strictly essential security cookies to safeguard your clinical inquiries, institutional OR tray configurations, and procurement telemetry.
          </p>

          {/* Security Features Badges */}
          <div className="flex flex-wrap gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-800 text-[10.5px] text-slate-300 font-mono">
              <Lock className="w-3 h-3 text-cyan-400" />
              <span>TLS 1.3 Strict</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-800 text-[10.5px] text-slate-300 font-mono">
              <Cookie className="w-3 h-3 text-amber-400" />
              <span>Diagnostic Cache</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-800 text-[10.5px] text-slate-300 font-mono">
              <Check className="w-3 h-3 text-emerald-400" />
              <span>DPDP 2023 Compliant</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
            <button
              onClick={handleAcceptAll}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium text-xs shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer font-['Outfit']"
            >
              <span>Accept All Cookies</span>
              <Check className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleAcceptEssential}
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer font-['Outfit']"
            >
              <span>Essential Only</span>
            </button>

            {onOpenPrivacy && (
              <button
                onClick={onOpenPrivacy}
                className="text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-4 decoration-cyan-500/40 hover:decoration-cyan-400 transition-colors sm:ml-auto cursor-pointer"
              >
                Privacy Policy
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
