import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { activateOfficialExtensions, loadOfficialContent } from '@/systems/extensions/official';
import '@/ui/ui.css';

activateOfficialExtensions();
// Started here so that it downloads alongside the 3D half of the game.
void loadOfficialContent();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
