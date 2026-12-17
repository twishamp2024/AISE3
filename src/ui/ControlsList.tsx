import { CONTROL_HINTS, KEY_BINDINGS } from '@/systems/input/keyBindings';
import { panels } from '@/systems/session/panelStore';

const CAMERA_KEY = KEY_BINDINGS.photograph[0].replace('Key', '');

export function ControlsList() {
  const hints = CONTROL_HINTS.flatMap((hint) =>
    hint.keys === CAMERA_KEY
      ? [hint, ...panels.all().map(({ key, name }) => ({ keys: key.label, does: `Open ${name}` }))]
      : [hint],
  );
  return (
    <dl className="controls">
      {hints.map(({ keys, does }) => (
        <div key={keys}>
          <dt>{keys}</dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  );
}
