import { Fragment, useState } from 'react';
import { statusOf } from '@/modding/library/manager';
import { useModStore } from '@/modding/library/modStore';
import type { SurveyedMod } from '@/modding/library/survey';
import { PERMISSIONS } from '@/modding/permissions';
import { Problems } from './Problems';

interface Actions {
  changed: ReadonlySet<string>;
  onSwitch: (id: string, on: boolean) => void;
  onRemove: (id: string, forget: boolean) => void;
}

export function InstalledMods({ mods, ...actions }: Actions & { mods: readonly SurveyedMod[] }) {
  if (!mods.length) return <p>You have no mods yet.</p>;
  return (
    <ul className="mod-list">
      {mods.map((mod) => <InstalledMod key={mod.installed.id} mod={mod} {...actions} />)}
    </ul>
  );
}

function InstalledMod({ mod, changed, onSwitch, onRemove }: Actions & { mod: SurveyedMod }) {
  /** Null until it has been asked once. */
  const [removing, setRemoving] = useState<boolean | null>(null);
  const { installed: { id, enabled, granted }, about: { name, version, author, description }, problems } = mod;
  const running = useModStore((state) => state.mods.find((each) => each.id === id));
  const status = statusOf(mod, running, changed);
  const manifest = mod.mod?.manifest;
  const others = [
    ['It needs these mods', manifest?.dependencies],
    ['It has more to find with these mods', manifest?.optionalDependencies],
    ['It does not work with these mods', manifest?.conflicts],
  ] as const;

  return (
    <li className="mod">
      <div className="mod-about">
        <h3>{name}</h3>
        <p className="mod-by">
          {[version && `Version ${version}`, author && `by ${author}`].filter(Boolean).join(', ')}
        </p>
        {description && <p>{description}</p>}
        <p className="mod-status" data-tone={status.tone}>{status.text}</p>
      </div>

      {removing ? (
        <div className="mod-removing">
          <p>Remove {name}? If you keep what you found in it, it comes back if you add the mod again.</p>
          <div className="mods-actions">
            <button type="button" className="quiet" autoFocus onClick={() => setRemoving(false)}>
              Do not remove
            </button>
            <button type="button" className="quiet" onClick={() => onRemove(id, false)}>
              Remove, and keep what I found
            </button>
            <button type="button" className="quiet" onClick={() => onRemove(id, true)}>
              Remove, and delete what I found
            </button>
          </div>
        </div>
      ) : (
        <div className="mods-actions">
          <button type="button" className="quiet" aria-label={`Switch ${enabled ? 'off' : 'on'}: ${name}`} onClick={() => onSwitch(id, !enabled)}>
            {enabled ? 'Switch off' : 'Switch on'}
          </button>
          <button type="button" className="quiet" autoFocus={removing === false} aria-label={`Remove: ${name}`} onClick={() => setRemoving(true)}>
            Remove
          </button>
        </div>
      )}

      <details>
        <summary>Details</summary>
        <h4>It is allowed to</h4>
        {granted.length > 0 ? (
          <ul>{granted.map((each) => <li key={each}>{PERMISSIONS[each].title}</li>)}</ul>
        ) : (
          <p>Do nothing.</p>
        )}
        {others.map(([title, named]) => named && named.size > 0 && (
          <Fragment key={title}>
            <h4>{title}</h4>
            <ul>{[...named].map(([other, range]) => <li key={other}>{other} {range}</li>)}</ul>
          </Fragment>
        ))}
        {problems.length > 0 && (
          <>
            <h4>Tell its author</h4>
            <Problems problems={problems} />
          </>
        )}
      </details>
    </li>
  );
}
