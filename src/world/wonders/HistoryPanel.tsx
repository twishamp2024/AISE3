import { useEffect, useRef } from 'react';
import { playCue } from '@/systems/audio/soundEngine';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { closePanel } from '@/systems/session/panels';
import { journalText, loreId, type Lore } from './lore/lore';
import './history.css';

/** The Wonder whose history is open. Only one panel is ever on screen. */
let shown: Lore | null = null;

export function openHistory(lore: Lore): void {
  shown = lore;
  useInteractionStore.getState().openControls(HistoryPanel);
}

/** Adds the Wonder to the journal. Doing it again only rewrites the same page. */
export function recordLore(lore: Lore): void {
  useJournalStore.getState().record({ id: loreId(lore), place: lore.place, title: lore.name, text: journalText(lore) });
}

function Section({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <section>
      <h3>{title}</h3>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </section>
  );
}

/** What is known about a Wonder, what is only told about it, and a way to keep both. */
export function HistoryPanel() {
  const lore = shown;
  const recorded = useJournalStore((state) => lore !== null && state.entries.some(({ id }) => id === loreId(lore)));
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  if (!lore) return null;

  const record = () => {
    recordLore(lore);
    playCue('page');
  };

  return (
    <section className="panel history" role="dialog" aria-labelledby="history-heading">
      <header>
        <h2 id="history-heading">{lore.name}</h2>
        <p className="history-built">{lore.built}</p>
        <p className="history-status">{lore.status}</p>
      </header>
      <div className="history-body" tabIndex={0}>
        <Section title="History" lines={lore.history} />
        <Section title="Architecture" lines={lore.architecture} />
        <Section title="Why it matters" lines={lore.significance} />
        <section className="history-hearsay">
          <h3>Legends, rumours and open questions</h3>
          <p className="history-caution">These are stories and debates, not documented fact.</p>
          <ul>
            {lore.hearsay.map(({ kind, text }) => (
              <li key={text}>
                <span className={`history-tag history-tag--${kind.toLowerCase()}`}>{kind}</span> {text}
              </li>
            ))}
          </ul>
        </section>
        {lore.reconstruction && (
          <section className="history-reconstruction">
            <h3>About what you see here</h3>
            <p>{lore.reconstruction}</p>
          </section>
        )}
      </div>
      <div className="history-actions">
        <button ref={first} type="button" className="action" onClick={record} aria-pressed={recorded}>
          {recorded ? 'Recorded in your journal' : 'Record in your journal'}
        </button>
        <button type="button" className="quiet" onClick={closePanel}>
          Step away <kbd>E</kbd>
        </button>
      </div>
    </section>
  );
}
