import type { Candidate } from '@/modding/library/manager';
import { PERMISSIONS } from '@/modding/permissions';

interface ModReviewProps {
  candidate: Candidate;
  onInstall: () => void;
  onCancel: () => void;
}

/**
 * Asks before a mod is added. Choosing to add it is what gives it permission, so
 * no button starts with the focus: a stray Enter must not agree to anything.
 */
export function ModReview({ candidate: { mod: { manifest }, replaces, added, reason }, onInstall, onCancel }: ModReviewProps) {
  const { name, version, author, description, permissions } = manifest;
  return (
    <>
      <h2 id="mods-heading">{replaces ? `Replace ${name}?` : `Add ${name}?`}</h2>
      <div className="mods-sheet">
        <div>
          <p className="mod-by">
            Version {version}{author && `, by ${author}`}
            {replaces && `. You have ${replaces.version ? `version ${replaces.version}` : 'another version'} now.`}
          </p>
          <p>{description}</p>
        </div>
        <div>
          <h3>{permissions.length > 0 ? 'It asks to' : 'It asks for nothing'}</h3>
          <dl className="mod-asks">
            {permissions.map((each) => (
              <div key={each}>
                <dt>{PERMISSIONS[each].title}{added.includes(each) && ' (new)'}</dt>
                <dd>{PERMISSIONS[each].detail}</dd>
              </div>
            ))}
          </dl>
        </div>
        {reason && <p className="mods-notice">It cannot start yet. {reason}</p>}
        <p>Only add mods from people you trust. Nobody has checked this one.</p>
      </div>
      <div className="mods-actions">
        <button type="button" className="action" onClick={onInstall}>
          {replaces ? 'Allow and replace' : 'Allow and add'}
        </button>
        <button type="button" className="quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </>
  );
}
