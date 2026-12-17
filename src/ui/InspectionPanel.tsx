import { closePanel } from '@/systems/session/panels';
import { useJournalStore } from '@/systems/journal/journalStore';
import { useInteractionStore } from '@/systems/interaction/interactionStore';

export function InspectionPanel() {
  const inspection = useInteractionStore((state) => state.inspection);
  const isNew = useJournalStore((state) => state.justAdded !== null);
  if (!inspection) return null;
  return (
    <section
      className="panel panel--inspection"
      role="dialog"
      aria-labelledby="inspection-heading"
    >
      <h2 id="inspection-heading">{inspection.title}</h2>
      {inspection.text.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {inspection.note && <p className="noted">{inspection.note}</p>}
      {isNew && <p className="noted">Noted in your journal.</p>}
      <button type="button" className="action" onClick={closePanel}>
        Step away <kbd>E</kbd>
      </button>
    </section>
  );
}
