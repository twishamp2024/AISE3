import { useEffect, useRef, useState } from 'react';
import { playCue } from '@/systems/audio/soundEngine';
import { placeInfo } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { closePanel } from '@/systems/session/panels';
import {
  BITS, checkCode, DESTINATIONS, destinationOf, ERA_NAMES, eraOf, flipBit, formatCode,
} from './destinations';
import { useFactoryStore } from './factoryStore';
import { beginDrive } from './driver';
import './console.css';

const BIT_NAMES = ['MCB', 'Bit 2', 'Bit 3', 'Bit 4'] as const;

/** The screen over the console. Four bits choose where the whole factory goes. */
export function ConsolePanel() {
  const { code, bit, phase, notice, setCode, setNotice } = useFactoryStore();
  const here = usePlaceStore((state) => state.current);
  const [refusal, setRefusal] = useState<string | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);

  const destination = destinationOf(code);
  const verdict = checkCode(code, here);
  const bits = code.toString(2).padStart(BITS, '0').split('');

  const choose = (next: number) => {
    setCode(code, (next + BITS) % BITS);
    setRefusal(null);
  };
  const flip = (which: number) => {
    setCode(flipBit(code, which), which);
    setRefusal(null);
    playCue('spark');
  };
  const confirm = () => {
    if (phase !== 'idle') {
      setRefusal('Wait until the doors are fully open.');
      return;
    }
    const checked = checkCode(code, here);
    if (!checked.ok) {
      setRefusal(checked.reason);
      playCue('clunk');
      return;
    }
    setNotice(null);
    closePanel();
    beginDrive(checked.destination);
  };

  // Read before the game sees them, so arrows never scroll and Enter never presses twice.
  const keys = useRef({ choose, flip, confirm, bit });
  keys.current = { choose, flip, confirm, bit };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { choose: select, flip: turn, confirm: go, bit: at } = keys.current;
      const act = {
        ArrowLeft: () => select(at - 1),
        ArrowRight: () => select(at + 1),
        ArrowUp: () => turn(at),
        ArrowDown: () => turn(at),
        Enter: go,
        NumpadEnter: go,
      }[event.code];
      if (!act || event.repeat) return;
      event.preventDefault();
      event.stopPropagation();
      act();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, []);

  return (
    <section className="factory-console" role="dialog" aria-labelledby="console-heading">
      <header>
        <h2 id="console-heading">Transport console</h2>
        <p>The factory stands at {here ? placeInfo(here).name : 'nowhere'}.</p>
      </header>

      <div className="console-code" role="group" aria-label={`Destination code ${formatCode(code)}`}>
        {bits.map((value, index) => (
          <button
            key={index}
            ref={index === 0 ? first : undefined}
            type="button"
            className={`console-bit${index === 0 ? ' console-mcb' : ''}`}
            aria-pressed={value === '1'}
            aria-current={index === bit}
            aria-label={`${BIT_NAMES[index]}: ${value}. Press to change it.`}
            onClick={() => flip(index)}
            onFocus={() => choose(index)}
          >
            <span className="console-bit-value">{value}</span>
            <span className="console-bit-name">{BIT_NAMES[index]}</span>
          </button>
        ))}
      </div>

      <div className="console-readout" aria-live="polite">
        <p className="console-era">
          MCB {bits[0]}: {ERA_NAMES[eraOf(code)]}
        </p>
        {destination ? (
          <>
            <p className="console-name">{destination.name}</p>
            <p>{destination.where}</p>
            <p className="console-note">{destination.note}</p>
          </>
        ) : (
          <p className="console-name console-empty">No destination</p>
        )}
        {!verdict.ok && destination && <p className="console-note">{verdict.reason}</p>}
        {refusal && (
          <p className="console-refusal" role="alert">
            {refusal}
          </p>
        )}
        {notice && !refusal && <p className="console-refusal">{notice}</p>}
      </div>

      <dl className="console-keys">
        <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Select a bit</dd></div>
        <div><dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Change it</dd></div>
        <div><dt><kbd>Enter</kbd></dt><dd>Travel</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>Close</dd></div>
      </dl>

      <details className="console-directory">
        <summary>Codes scratched into the side of the console</summary>
        <ul>
          {DESTINATIONS.map((entry) => (
            <li key={entry.code}>
              <code>{formatCode(entry.code)}</code> {entry.name}
            </li>
          ))}
        </ul>
      </details>

      <div className="console-actions">
        <button type="button" className="action" onClick={confirm}>
          Travel <kbd>Enter</kbd>
        </button>
        <button type="button" className="quiet" onClick={closePanel}>
          Step away <kbd>Esc</kbd>
        </button>
      </div>
    </section>
  );
}
