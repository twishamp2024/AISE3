import { closePanel } from '@/systems/session/panels';
import { useInteractionStore } from '@/systems/interaction/interactionStore';

export function InspectionPanel() {
  const inspection = useInteractionStore((state) => state.inspection);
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
      <button type="button" className="action" onClick={closePanel}>
        Step away <kbd>E</kbd>
      </button>
    </section>
  );
}
