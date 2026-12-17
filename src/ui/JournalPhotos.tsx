import { useState } from 'react';
import { CATALOGUE } from '@/systems/dimensions/catalogue';
import { fileNameFor } from '@/systems/photography/framing';
import { discardPhoto } from '@/systems/photography/photoLibrary';
import type { Photo } from '@/systems/photography/photoStore';

/** Photos shown before the rest are asked for, so the writing stays in reach. */
const FIRST_FEW = 3;

const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' });

const describe = ({ place, takenAt }: Photo) =>
  `Photo of ${CATALOGUE[place].name}, ${when.format(takenAt)}`;

/** Thumbnails for one page of the journal, newest first. */
export function JournalPhotos({ photos, onOpen }: { photos: readonly Photo[]; onOpen: (photo: Photo) => void }) {
  const [showAll, setShowAll] = useState(false);
  const newest = photos.toReversed();
  const shown = showAll ? newest : newest.slice(0, FIRST_FEW);

  return (
    <div className="photos">
      <ul>
        {shown.map((photo) => (
          <li key={photo.takenAt}>
            <button type="button" className="photo" onClick={() => onOpen(photo)}>
              <img src={photo.url} alt={describe(photo)} loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
      {photos.length > FIRST_FEW && (
        <button type="button" className="quiet" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer photos' : `Show all ${photos.length} photos`}
        </button>
      )}
    </div>
  );
}

/** One photo, as large as the page allows. */
export function JournalPhoto({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const [removing, setRemoving] = useState(false);
  const remove = () => {
    void discardPhoto(photo);
    onClose();
  };

  return (
    <figure className="photo-view">
      <img src={photo.url} alt={describe(photo)} />
      <figcaption>{when.format(photo.takenAt)}</figcaption>
      {removing ? (
        <div className="photo-actions">
          <span>Remove this photo for good?</span>
          <button type="button" className="quiet" onClick={remove}>
            Remove it
          </button>
          <button type="button" className="quiet" onClick={() => setRemoving(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <div className="photo-actions">
          <button type="button" className="quiet" onClick={onClose}>
            Back to the page
          </button>
          <a className="quiet" href={photo.url} download={fileNameFor(photo.place, photo.takenAt)}>
            Download
          </a>
          <button type="button" className="quiet" onClick={() => setRemoving(true)}>
            Remove
          </button>
        </div>
      )}
    </figure>
  );
}
