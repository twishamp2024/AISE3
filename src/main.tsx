import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { activateOfficialExtensions } from '@/systems/extensions/official';
import '@/ui/ui.css';

activateOfficialExtensions();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
