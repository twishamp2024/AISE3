import type { CSSProperties } from 'react';
import { useCameraStore } from '@/systems/camera/cameraStore';
import { PICTURE } from '@/systems/photography/framing';
import { usePhotoStore } from '@/systems/photography/photoStore';

/** Matches `frameOn`, which crops the photo. The world always fills the window. */
const FRAME: CSSProperties = {
  width: `min(${PICTURE.fill * 100}vw, ${PICTURE.fill * PICTURE.ratio * 100}vh)`,
  aspectRatio: PICTURE.ratio,
};

/** What the explorer sees while holding the camera up. */
export function Viewfinder({ dragging }: { dragging: boolean }) {
  const latest = usePhotoStore((state) => state.latest);
  const storageFailed = usePhotoStore((state) => state.storageFailed);
  const throughLens = useCameraStore((state) => state.perspective === 'first');

  return (
    <div className="viewfinder">
      <div className="viewfinder-frame" style={FRAME}>
        <i /><i /><i /><i />
        {latest && <div key={latest.takenAt} className="viewfinder-leaf" />}
      </div>
      <p className="viewfinder-hint">
        <span><kbd>E</kbd> {dragging ? 'Take a photo' : 'or click to take a photo'}</span>
        <span><kbd>Wheel</kbd> Zoom</span>
        <span><kbd>V</kbd> {throughLens ? 'Step into the picture' : 'Look through the lens'}</span>
        <span><kbd>F</kbd> Put the camera away</span>
      </p>
      <div role="status">
        {latest && (
          <figure key={latest.takenAt} className="print">
            <img src={latest.url} alt="" />
            <figcaption>
              {storageFailed ? 'Your browser could not save this. It lasts until you close the page.' : 'Kept in your journal'}
            </figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}
