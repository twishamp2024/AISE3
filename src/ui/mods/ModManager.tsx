import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { Problem, Result } from '@/modding/format';
import { installMod, removeMod, setModEnabled } from '@/modding/library/library';
import { changedSince, examine, listMods, type Candidate } from '@/modding/library/manager';
import { useModStore } from '@/modding/library/modStore';
import type { ModFiles } from '@/modding/library/package';
import { folderOf, gather } from '@/modding/library/packed';
import type { SurveyedMod } from '@/modding/library/survey';
import { openZip } from '@/modding/library/zip';
import { InstalledMods } from './InstalledMods';
import { ModReview } from './ModReview';
import { Problems } from './Problems';
import './modManager.css';

const NOT_STORED = 'Your browser could not store this change. It may be out of space, or in a private window.';

async function readChosen(files: File[]): Promise<Result<ModFiles>> {
  try {
    return await gather(files[0].webkitRelativePath ? folderOf(files) : await openZip(files[0]));
  } catch (error) {
    return { ok: false, problems: [{ where: 'What you chose', message: error instanceof Error ? error.message : String(error) }] };
  }
}

/** Where players add, switch and remove mods. Changes wait for the game to restart. */
export default function ModManager({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const zip = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [mods, setMods] = useState<readonly SurveyedMod[] | null>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [refused, setRefused] = useState<readonly Problem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const busy = useRef(false);
  const atStart = useModStore((state) => state.atStart);

  const refresh = useCallback(async () => {
    try {
      setMods((await listMods()).mods);
    } catch {
      setMods([]);
      setNotice('Your browser could not open its storage, so mods cannot be used here.');
    }
  }, []);

  useEffect(() => {
    // The browser then keeps the keyboard inside, and gives focus back afterwards.
    if (!dialog.current?.open) dialog.current?.showModal();
    void refresh();
  }, [refresh]);

  // What had the focus may have gone, such as a mod that was removed.
  useEffect(() => {
    if (document.activeElement === document.body) dialog.current?.focus();
  }, [mods, candidate]);

  /** Does one thing at a time, then shows how the mods are now. */
  const act = async (change: () => Promise<unknown>) => {
    if (busy.current) return;
    busy.current = true;
    setNotice(null);
    setRefused([]);
    try {
      await change();
    } catch {
      setNotice(NOT_STORED);
    }
    await refresh();
    busy.current = false;
  };

  const choose = async ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
    const files = [...(currentTarget.files ?? [])];
    // Otherwise choosing the same file again, once it is mended, does nothing.
    currentTarget.value = '';
    if (!files.length || busy.current) return;
    busy.current = true;
    setNotice(null);
    setRefused([]);
    const read = await readChosen(files);
    const result = read.ok ? await examine(read.value).catch(() => null) : read;
    if (!result) setNotice('This mod could not be checked. Reload the page, then try again.');
    else if (result.ok) setCandidate(result.value);
    else setRefused(result.problems);
    busy.current = false;
  };

  const install = ({ files, mod }: Candidate) => act(async () => {
    setCandidate(null);
    const installed = await installMod(files, mod.manifest.permissions);
    if (!installed.ok) setRefused(installed.problems);
  });

  const changed = changedSince(atStart, mods?.map(({ installed }) => installed) ?? atStart);

  return (
    <dialog ref={dialog} className="panel mods" tabIndex={-1} aria-labelledby="mods-heading" onClose={onClose}>
      {candidate ? (
        <ModReview candidate={candidate} onInstall={() => void install(candidate)} onCancel={() => setCandidate(null)} />
      ) : (
        <>
          <h2 id="mods-heading">Mods</h2>
          <div className="mods-sheet">
            <p>
              Mods add worlds and things made by other people. They stay in this browser, and what you find in them is
              saved apart from the rest of your progress.{' '}
              <a href="mods/" target="_blank" rel="noreferrer">Get mods to try, or make your own</a> (opens a new tab).
            </p>
            <div role="status" className="mods-notices">
              {notice && <p className="mods-notice">{notice}</p>}
              {refused.length > 0 && (
                <>
                  <p className="mods-notice">That could not be added. Nothing has changed.</p>
                  <Problems problems={refused} />
                </>
              )}
            </div>
            {mods && (
              <InstalledMods
                mods={mods}
                changed={changed}
                onSwitch={(id, on) => void act(() => setModEnabled(id, on))}
                onRemove={(id, forget) => void act(() => removeMod(id, { forget }))}
              />
            )}
          </div>
          <div className="mods-actions">
            {changed.size > 0 && (
              <button type="button" className="action" onClick={() => window.location.reload()}>
                Restart the game
              </button>
            )}
            <button type="button" className={changed.size > 0 ? 'quiet' : 'action'} onClick={() => zip.current?.click()}>
              Add a zip file
            </button>
            <button type="button" className="quiet" onClick={() => folder.current?.click()}>
              Add a folder
            </button>
            <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
          <input ref={zip} type="file" accept=".zip,application/zip" hidden onChange={(event) => void choose(event)} />
          <input ref={folder} type="file" webkitdirectory="" hidden onChange={(event) => void choose(event)} />
        </>
      )}
    </dialog>
  );
}
