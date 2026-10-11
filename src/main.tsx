import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import 'lenis/dist/lenis.css';
import './index.css';
import { pauseOffscreenAnimations } from './utils/pauseOffscreenAnimations';

pauseOffscreenAnimations();

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
