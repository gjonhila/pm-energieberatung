import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initGeraet } from './data/store';
import { vorlagenAnlegenFallsLeer } from './data/aktionen';
import { syncStart } from './sync/steuerung';
import './styles.css';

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
