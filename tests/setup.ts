import { activateOfficialExtensions, loadOfficialContent } from '@/systems/extensions/official';

// As in `main.tsx`: everything that comes with the game is registered first.
activateOfficialExtensions();
await loadOfficialContent();
