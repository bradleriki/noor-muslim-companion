import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { isNative } from './native';

// Capture the install prompt early (it can fire before Settings is opened).
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  window.__noorInstallPrompt = e;
  window.dispatchEvent(new Event('noor:installable'));
});

// Service worker for offline use (production builds only).
// Not in the Android app, which already has every file bundled.
if (!isNative && 'serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
