import { StrictMode, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import 'lenis/dist/lenis.css';
import './index.css';
import { pauseOffscreenAnimations } from './utils/pauseOffscreenAnimations';

function ReadyApp() {
  useLayoutEffect(() => { document.documentElement.dataset.appReady = 'true'; }, []);
  return <App />;
}

// Wait for the actual CSS, rather than assuming a JS import means styles are ready.
// No application UI is exposed if a slow connection or stale asset prevents styling.
function startWhenStyled() {
  const started = performance.now();
  const poll = () => {
    if (getComputedStyle(document.documentElement).getPropertyValue('--criticare-css-ready').trim() === '1') {
      pauseOffscreenAnimations();
      const root = document.getElementById('root');
      if (root) createRoot(root).render(<StrictMode><ReadyApp /></StrictMode>);
      return;
    }
    if (performance.now() - started >= 15000) {
      const message = document.getElementById('app-boot-message');
      if (message) message.textContent = 'Styles could not load. Check your connection and retry.';
      const retry = document.getElementById('app-boot-retry');
      if (retry) retry.hidden = false;
      return;
    }
    window.setTimeout(poll, 50);
  };
  poll();
}
startWhenStyled();
