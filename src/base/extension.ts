import { defineExtension } from '@/systems/extensions/extension';
import { BagPanel } from '@/ui/BagPanel';
import { JournalPanel } from '@/ui/JournalPanel';

/** What every world shares: the explorer's own panels, and common sounds. */
export default defineExtension({
  manifest: { id: 'base', name: 'The Infinite Elsewhere', version: '1.0.0' },
  activate: ({ panels }) => {
    panels.register({
      id: 'journal', order: 1, name: 'your journal', key: { code: 'KeyJ', label: 'J' }, Panel: JournalPanel,
    });
    panels.register({ id: 'bag', order: 2, name: 'your bag', key: { code: 'KeyB', label: 'B' }, Panel: BagPanel });
  },
  content: () => import('./content'),
});
