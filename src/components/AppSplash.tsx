import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

export function AppSplash() {
  const [visible, setVisible] = useState(() => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true || window.location.pathname === '/login');
  useEffect(() => {
    if (!visible) return;
    let dismissed = false;
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const close = () => { if (dismissed) return; dismissed = true; timer = setTimeout(() => setVisible(false), Math.max(0, 1400 - (performance.now() - started))); };
    const image = new Image();
    image.onload = close; image.onerror = close;
    image.src = '/images/criti_care_logo_full.webp';
    const fallback = setTimeout(close, 2500);
    return () => { clearTimeout(timer); clearTimeout(fallback); image.onload = null; image.onerror = null; };
  }, [visible]);
  if (!visible) return null;
  return <div role="status" aria-label="Opening Criti Care" className="fixed inset-0 z-[9999] flex items-center justify-center bg-white px-8"><div className="flex w-full max-w-xl flex-col items-center gap-10"><BrandLogo variant="light" eager className="h-auto w-full" /><span aria-hidden="true" className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-red-600 motion-reduce:animate-none" /></div></div>;
}
