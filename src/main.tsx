import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/heebo/400.css';
import '@fontsource/heebo/500.css';
import '@fontsource/heebo/700.css';
import '@fontsource/heebo/800.css';
import './index.css';
import App from './App';
import { hebrewNarrator } from './utils/hebrewNarrator';

// Warm the Hebrew voice list so the first spoken word has zero lag.
hebrewNarrator.prewarm();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing root element');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
