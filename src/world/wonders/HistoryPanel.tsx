import { useEffect, useRef } from 'react';
import { playCue } from '@/systems/audio/soundEngine';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { closePanel } from '@/systems/session/panels';
import { journalText, loreId, spaceOf, type Lore, type Space } from './lore/lore';
import './history.css';

/** The Wonder whose history is open, and the space the explorer is reading about, if any. Only one panel is ever on screen. */
let shown: Lore | null = null;
let here: Space | null = null;

export function openHistory(lore: Lore, spaceId?: string): void {
  shown = lore;
  here = (spaceId && spaceOf(lore, spaceId)) || null;
  useInteractionStore.getState().openControls(HistoryPanel);
}

/** Adds the Wonder to the journal. Doing it again only rewrites the same page. */
export function recordLore(lore: Lore): void {
  useJournalStore.getState().record({ id: loreId(lore), place: lore.place, title: lore.name, text: journalText(lore) });
}

function Certainty({ space }: { space: Space }) {
  return <span className={`history-tag history-tag--${space.certainty.toLowerCase()}`}>{space.certainty}</span>;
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
        {here && (
          <section className="history-here">
            <h3>Where you stand</h3>
            <p className="history-here-name">
              <Certainty space={here} /> {here.name}
            </p>
            <p>{here.text}</p>
          </section>
        )}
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
        {lore.spaces && (
          <section className="history-spaces">
            <h3>The spaces you can explore</h3>
            <p className="history-caution">
              Documented: known from the building or from excavation. Inferred: rebuilt from evidence.
              Legendary: from an old story. Imagined: invented for this reconstruction.
            </p>
            <ul>
              {lore.spaces.map((space) => (
                <li key={space.id}>
                  <Certainty space={space} /> <strong>{space.name}.</strong> {space.text}
                </li>
              ))}
            </ul>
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
