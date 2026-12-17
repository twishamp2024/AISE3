import { useEffect, useRef } from 'react';
import { useBagStore } from '@/systems/inventory/bagStore';
import { EQUIPMENT, type ItemId } from '@/systems/inventory/equipment';
import { closePanel } from '@/systems/session/panels';

/** What the explorer carries, and which of it is in use. */
export function BagPanel() {
  const isOpen = useBagStore((state) => state.isOpen);
  return isOpen ? <Bag /> : null;
}

function Bag() {
  const found = useBagStore((state) => state.found);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current?.focus(), []);

  return (
    <div className="veil">
      <section className="panel bag" role="dialog" aria-modal="true" aria-labelledby="bag-heading">
        <h2 id="bag-heading">Bag</h2>
        <div ref={sheet} className="bag-sheet" tabIndex={-1}>
          {found.length > 0 ? (
            <ul>
              {found.map((item) => (
                <BagItem key={item} item={item} />
              ))}
            </ul>
          ) : (
            <p>
              Nothing in here yet. People left a few useful things behind in the worlds. You can go anywhere without
              them.
            </p>
          )}
        </div>
        <button type="button" className="action" onClick={closePanel}>
          Close <kbd>B</kbd>
        </button>
      </section>
    </div>
  );
}

function BagItem({ item }: { item: ItemId }) {
  const portrait = useBagStore((state) => state.portraits[item]);
  const inUse = useBagStore((state) => state.inUse.includes(item));
  const { name, does } = EQUIPMENT[item];
  return (
    <li className="bag-item" data-in-use={inUse}>
      <div className="bag-portrait">{portrait && <img src={portrait} alt="" />}</div>
      <div>
        <h3>{name}</h3>
        <p>{does}</p>
      </div>
      <button
        type="button"
        className="quiet"
        aria-label={inUse ? `Put away: ${name}` : `Use: ${name}`}
        onClick={() => useBagStore.getState().toggle(item)}
      >
        {inUse ? 'Put away' : 'Use'}
      </button>
    </li>
  );
}
