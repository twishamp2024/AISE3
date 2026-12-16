import { CONTROL_HINTS } from '@/systems/input/keyBindings';

export function ControlsList() {
  return (
    <dl className="controls">
      {CONTROL_HINTS.map(({ keys, does }) => (
        <div key={keys}>
          <dt>{keys}</dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  );
}
