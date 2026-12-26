import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/noto-sans-khmer';
import '@/shared/styles/index.css'; // Before App, so a feature's own styles come later and win.
import '@/shared/i18n';
import { applyTheme, readTheme } from '@/shared/theme.js';
import App from '@/app/App.jsx';

applyTheme(readTheme()); // Before the first render, so a saved light theme does not flash dark.

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
