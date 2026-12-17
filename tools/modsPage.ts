export interface Download {
  file: string;
  name: string;
  description: string;
  version: string;
}

const GUIDE = 'https://github.com/twishamp2024/AISE3/blob/main/docs/making-mods.md';

/** Written by whoever made the mod, so it is text and never markup. */
const escape = (text: string) => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const listOf = (downloads: readonly Download[]) => `<ul>${downloads.map(({ file, name, description, version }) => `
      <li>
        <h3>${escape(name)}</h3>
        <p>${escape(description)}</p>
        <p><a href="${file}" download aria-label="Download ${escape(name)}">Download</a> <small>Version ${escape(version)}</small></p>
      </li>`).join('')}
    </ul>`;

/** A page with the look of the game's panels, and no script. */
export const modsPage = (mods: readonly Download[], templates: readonly Download[]) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#17343f" />
    <title>Mods for The Infinite Elsewhere</title>
    <style>
      :root { font-family: Futura, 'Century Gothic', 'URW Gothic', 'Trebuchet MS', sans-serif; line-height: 1.5; color: #e9f5ee; background: #17343f; }
      body { margin: 0; min-height: 100vh; background: linear-gradient(160deg, #21505a, #17343f 55%); }
      main { max-width: 44rem; margin: 0 auto; padding: 3rem 1.5rem 4rem; }
      h1, h2, h3 { margin: 0; font-weight: 500; line-height: 1.2; }
      h1 { font-size: 2.5rem; }
      h2 { margin-top: 2.5rem; font-size: 1.5rem; }
      h3 { font-size: 1.1875rem; }
      p { margin: 0.5rem 0 0; max-width: 36rem; }
      ol { max-width: 36rem; padding-left: 1.25rem; }
      ul { display: grid; gap: 0.9rem; margin: 1rem 0 0; padding: 0; list-style: none; }
      ul li { padding: 1.1rem 1.4rem 1.2rem; background: rgb(233 245 238 / 0.08); clip-path: polygon(0 0, calc(100% - 1.1rem) 0, 100% 0.9rem, 100% 100%, 1.1rem 100%, 0 calc(100% - 0.9rem)); }
      a { color: #f7c46c; text-underline-offset: 0.2em; }
      a:focus-visible { outline: 2px solid #f7c46c; outline-offset: 3px; }
      small { margin-left: 0.75rem; font-size: 0.9375rem; color: #b9d6d3; }
    </style>
  </head>
  <body>
    <main>
      <h1>Mods</h1>
      <p>New worlds and things to find in <a href="../">The Infinite Elsewhere</a>.</p>
      <h2>To play</h2>
      ${listOf(mods)}
      <h2>To add one to your game</h2>
      <ol>
        <li>Download the zip file. There is no need to unzip it.</li>
        <li>In the game, select <strong>Mods</strong>, then <strong>Add a zip file</strong>.</li>
        <li>Choose the file, then select <strong>Allow and add</strong>.</li>
        <li>Select <strong>Restart the game</strong>.</li>
      </ol>
      <h2>To make your own</h2>
      <p>Each of these is a small mod that already works. Unzip one, change it, and follow <a href="${GUIDE}">the guide</a>.</p>
      ${listOf(templates)}
    </main>
  </body>
</html>
`;
