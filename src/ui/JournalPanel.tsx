import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CATALOGUE, type PlaceId } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { journalPages, openingPlace } from '@/systems/journal/journalPages';
import { useJournalStore } from '@/systems/journal/journalStore';
import { usePhotoStore, type Photo } from '@/systems/photography/photoStore';
import { closePanel } from '@/systems/session/panels';
import { JournalPhoto, JournalPhotos } from './JournalPhotos';

/** Everything the explorer has looked at closely or photographed, one page per world. */
export function JournalPanel() {
  const isOpen = useJournalStore((state) => state.isOpen);
  return isOpen ? <Journal /> : null;
}

function Journal() {
  const entries = useJournalStore((state) => state.entries);
  const visited = usePlaceStore((state) => state.visited);
  const current = usePlaceStore((state) => state.current);
  const photos = usePhotoStore((state) => state.photos);
  const pages = journalPages(entries, visited, photos.map(({ place }) => place));
  const [chosen, setChosen] = useState<PlaceId | null>(() => openingPlace(pages, entries, current));
  const page = pages.find(({ place }) => place === chosen);
  const pictures = photos.filter(({ place }) => place === chosen);
  const [enlarged, setEnlarged] = useState<Photo | null>(null);

  const sheet = useRef<HTMLDivElement>(null);
  // Focus goes to the page, so the arrow keys scroll it straight away.
  useEffect(() => {
    sheet.current?.focus();
    sheet.current?.scrollTo(0, 0);
  }, [chosen, enlarged]);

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
                onClick={() => {
                  setChosen(place);
                  setEnlarged(null);
                }}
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
          {enlarged ? (
            <JournalPhoto photo={enlarged} onClose={() => setEnlarged(null)} />
          ) : page ? (
            <>
              <h3>{CATALOGUE[page.place].name}</h3>
              <p className="journal-about">{CATALOGUE[page.place].description}</p>
              {pictures.length > 0 && (
                <JournalPhotos key={page.place} photos={pictures} onOpen={setEnlarged} />
              )}
              {page.entries.map(({ id, title, text }) => (
                <article key={id + title}>
                  <h4>{title}</h4>
                  {text.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </article>
              ))}
              {page.entries.length === 0 && (
                <p>
                  Nothing is written here yet. When you look closely at something, it is noted down for you. Photos
                  you take here are kept on this page too.
                </p>
              )}
            </>
          ) : (
            <p>
              These pages are still blank. Step through a portal, and whatever you look at closely or photograph
              will be kept here.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
