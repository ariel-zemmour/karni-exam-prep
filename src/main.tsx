import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/heebo/400.css';
import '@fontsource/heebo/500.css';
import '@fontsource/heebo/700.css';
import '@fontsource/heebo/800.css';
import './index.css';
import App from './App';
import { SITE_BASE_URL } from './config/site';
import { hebrewNarrator } from './utils/hebrewNarrator';

// §30.5: canonical link from the single site-address constant.
const canonical =
  document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ??
  document.createElement('link');
canonical.rel = 'canonical';
canonical.href = SITE_BASE_URL;
if (!canonical.isConnected) document.head.appendChild(canonical);

// Warm the Hebrew voice list so the first spoken word has zero lag.
hebrewNarrator.prewarm();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing root element');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
