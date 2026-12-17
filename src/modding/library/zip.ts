import type { Packed, PackedFile } from './packed';

/*
 * Reads zip files with what the browser already has. Only what zips made by
 * Windows, macOS and Linux use: files that are stored or deflated.
 */

export const ZIP_LIMITS = { bytes: 20_000_000, entries: 2000 } as const;

const END = 0x06054b50;
const ENTRY = 0x02014b50;
const FILE = 0x04034b50;
const END_SIZE = 22;
const LONGEST_COMMENT = 0xffff;
const STORED = 0;
const DEFLATED = 8;

const DAMAGED = 'This zip file is damaged, or is not a zip file.';

/** Lists what is in a zip. Throws, with a message for players, if it cannot. */
export async function openZip(file: Blob): Promise<Packed> {
  if (file.size > ZIP_LIMITS.bytes) throw new Error(`This file is too big. The most is ${ZIP_LIMITS.bytes / 1_000_000} MB.`);
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  try {
    return list(view);
  } catch (error) {
    // Reading past the end, because a length in the file is wrong.
    throw error instanceof RangeError ? new Error(DAMAGED, { cause: error }) : error;
  }
}

function list(view: DataView<ArrayBuffer>): Packed {
  let end = view.byteLength - END_SIZE;
  const first = Math.max(0, end - LONGEST_COMMENT);
  while (end >= first && view.getUint32(end, true) !== END) end--;
  if (end < first) throw new Error(DAMAGED);

  const count = view.getUint16(end + 10, true);
  if (count > ZIP_LIMITS.entries) throw new Error(`This zip file has ${count} files in it. The most is ${ZIP_LIMITS.entries}.`);
  const files = new Map<string, PackedFile>();
  let at = view.getUint32(end + 16, true);
  for (let index = 0; index < count; index++) {
    if (view.getUint32(at, true) !== ENTRY) throw new Error(DAMAGED);
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(view.buffer, at + 46, nameLength)).replaceAll('\\', '/');
    const entry = {
      locked: (view.getUint16(at + 8, true) & 1) === 1,
      method: view.getUint16(at + 10, true),
      packedSize: view.getUint32(at + 20, true),
      offset: view.getUint32(at + 42, true),
    };
    if (!name.endsWith('/')) files.set(name, { read: (most) => extract(view, entry, most) });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

interface Entry {
  locked: boolean;
  method: number;
  packedSize: number;
  offset: number;
}

async function extract(view: DataView<ArrayBuffer>, { locked, method, packedSize, offset }: Entry, most: number): Promise<Uint8Array | null> {
  if (locked) throw new Error('This zip file has a password. Make one without.');
  if (method !== STORED && method !== DEFLATED) throw new Error('This zip file is packed in an unusual way. Make an ordinary one.');
  let packed: Uint8Array<ArrayBuffer>;
  try {
    if (view.getUint32(offset, true) !== FILE) throw new RangeError();
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    packed = new Uint8Array(view.buffer, start, packedSize);
  } catch (error) {
    throw new Error(DAMAGED, { cause: error });
  }
  if (method === STORED) return packed.length > most ? null : packed;
  return inflate(packed, most);
}

/** Counts what comes out and stops there: the size written in a zip can be a lie. */
async function inflate(packed: Uint8Array<ArrayBuffer>, most: number): Promise<Uint8Array | null> {
  const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > most) {
        void reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch (error) {
    throw new Error(DAMAGED, { cause: error });
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    whole.set(chunk, at);
    at += chunk.length;
  }
  return whole;
}
