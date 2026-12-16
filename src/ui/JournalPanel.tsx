import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CATALOGUE, type PlaceId } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { journalPages, openingPlace } from '@/systems/journal/journalPages';
import { useJournalStore } from '@/systems/journal/journalStore';
import { closePanel } from '@/systems/session/panels';

/** Everything the explorer has looked at closely, one page per world. */
export function JournalPanel() {
  const isOpen = useJournalStore((state) => state.isOpen);
  return isOpen ? <Journal /> : null;
}

function Journal() {
  const entries = useJournalStore((state) => state.entries);
  const visited = usePlaceStore((state) => state.visited);
  const current = usePlaceStore((state) => state.current);
  const pages = journalPages(entries, visited);
  const [chosen, setChosen] = useState<PlaceId | null>(() => openingPlace(pages, entries, current));
  const page = pages.find(({ place }) => place === chosen);

  const sheet = useRef<HTMLDivElement>(null);
  // Focus goes to the page, so the arrow keys scroll it straight away.
  useEffect(() => {
    sheet.current?.focus();
    sheet.current?.scrollTo(0, 0);
  }, [chosen]);

  return (
    <div className="veil">
      <section className="journal" role="dialog" aria-modal="true" aria-labelledby="journal-heading">
        <div className="journal-contents">
          <h2 id="journal-heading">Journal</h2>
          <nav aria-label="Worlds">
            {pages.map(({ place }) => (
              <button
                key={place}
                type="button"
                className="journal-world"
                style={{ '--accent': CATALOGUE[place].accent } as CSSProperties}
                aria-pressed={place === chosen}
                onClick={() => setChosen(place)}
              >
                {CATALOGUE[place].name}
              </button>
            ))}
          </nav>
          <button type="button" className="action" onClick={closePanel}>
            Close <kbd>J</kbd>
          </button>
        </div>
        <div ref={sheet} className="journal-sheet" tabIndex={-1}>
          {page ? (
            <>
              <h3>{CATALOGUE[page.place].name}</h3>
              <p className="journal-about">{CATALOGUE[page.place].description}</p>
              {page.entries.map(({ id, title, text }) => (
                <article key={id + title}>
                  <h4>{title}</h4>
                  {text.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </article>
              ))}
              {page.entries.length === 0 && (
                <p>Nothing is written here yet. When you look closely at something, it is noted down for you.</p>
              )}
            </>
          ) : (
            <p>
              These pages are still blank. Step through a portal, and whatever you look at closely will be noted
              down here.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
