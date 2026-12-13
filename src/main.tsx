import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initGeraet } from './data/store';
import { vorlagenAnlegenFallsLeer } from './data/aktionen';
import { syncStart } from './sync/steuerung';
import './styles.css';

// Service Worker: neue Version sofort übernehmen und beim Zurückkehren in die App nach Updates suchen.
if (!import.meta.env.VITE_VORSCHAU && 'serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      immediate: true,
      onRegisteredSW(_url, reg) {
        if (!reg) return;
        setInterval(() => reg.update(), 30 * 60_000);
        document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update());
      },
    });
  });
}

async function start() {
  await initGeraet();
  await vorlagenAnlegenFallsLeer();
  await syncStart();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
start();
