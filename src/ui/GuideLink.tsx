const GUIDE = 'https://github.com/twishamp2024/AISE3/blob/main/docs/player-guide.md';

/** Answers to common questions. It opens in a new tab, so the game stays where it is. */
export function GuideLink() {
  return (
    <a className="quiet guide-link" href={GUIDE} target="_blank" rel="noreferrer">
      Player guide
    </a>
  );
}
