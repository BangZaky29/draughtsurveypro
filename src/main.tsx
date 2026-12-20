import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { registerOfflineServiceWorker } from './pwa/registerSw';
import { initDarkMode } from './theme/darkMode';

initDarkMode();
registerOfflineServiceWorker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
