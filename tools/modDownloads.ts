import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';
import { modsPage, type Download } from './modsPage.ts';
import { zipOf } from './zip.ts';

/*
 * Puts every mod in `mods/` and `templates/` on the website as a zip, with a
 * page that lists them. The game only links to the page: it contains no mods.
 */

/** The text files of a mod, by their path inside it. */
export function filesIn(folder: string): Map<string, string> {
  const paths = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => join(entry.parentPath, entry.name));
  return new Map(paths.map((path): [string, string] => [relative(folder, path).split(sep).join('/'), readFileSync(path, 'utf8')])
    .sort(([a], [b]) => (a < b ? -1 : 1)));
}

function downloadsIn(folder: string, made: Map<string, string | Buffer>): Download[] {
  return readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name: id }) => {
    const files = filesIn(join(folder, id));
    const { name, description, version } = JSON.parse(files.get('mod.json')!) as Omit<Download, 'file'>;
    const file = `${id}.zip`;
    // In a folder of its own, so that unzipping it makes no mess.
    made.set(file, zipOf(new Map([...files].map(([path, text]) => [`${id}/${path}`, text]))));
    return { file, name, description, version };
  });
}

/** Everything under `mods/` on the website, by file name. */
export function modDownloads(root = '.'): Map<string, string | Buffer> {
  const made = new Map<string, string | Buffer>();
  const mods = downloadsIn(join(root, 'mods'), made);
  const templates = downloadsIn(join(root, 'templates'), made);
  return made.set('index.html', modsPage(mods, templates));
}

export function modDownloadsPlugin(): Plugin {
  return {
    name: 'mod-downloads',
    generateBundle() {
      for (const [file, source] of modDownloads()) this.emitFile({ type: 'asset', fileName: `mods/${file}`, source });
    },
    configureServer({ middlewares }) {
      middlewares.use((request, response, next) => {
        const [, file] = /^\/mods\/([a-z0-9-]+\.zip|index\.html)?(?:\?.*)?$/.exec(request.url ?? '') ?? [null, null];
        if (file === null) return next();
        const source = modDownloads().get(file ?? 'index.html');
        if (source === undefined) return next();
        response.setHeader('Content-Type', typeof source === 'string' ? 'text/html; charset=utf-8' : 'application/zip');
        response.end(source);
      });
    },
  };
}
