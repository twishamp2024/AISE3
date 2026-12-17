/*
 * Where mods' scripts run: in a worker, inside a frame that the browser treats
 * as a stranger to this page.
 *
 * - The frame's `sandbox` gives it an origin of its own, so the game's saved
 *   data, cookies and page are out of reach.
 * - Its content policy, which the worker inherits, refuses every network
 *   request, and code that arrives as text.
 * - What it has no use for is removed first, such as starting more workers,
 *   which would carry on unwatched, and the empty storage some browsers give it.
 * - The worker has its own thread, so an endless loop cannot stop the game.
 *
 * All that crosses over is text, through one channel. Never add
 * `allow-same-origin`: it would give scripts everything the game has.
 */

const POLICY = "default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:";

/** Runs in the worker before the mod's script, and sets up all it may use. */
const PRELUDE = `
self.onmessage = ({ data: { id, code, saved }, ports: [port] }) => {
  self.onmessage = null;
  for (const name of ['Worker', 'SharedWorker', 'BroadcastChannel', 'caches', 'indexedDB']) {
    for (let at = self; at; at = Object.getPrototypeOf(at)) delete at[name];
  }
  const handlers = new Map();
  const send = (kind, value) => port.postMessage(JSON.stringify({ kind, value }));
  const complain = (error) => send('error', String((error && error.stack) || error).slice(0, 600));

  self.mod = Object.freeze({
    id,
    saved: JSON.parse(saved),
    on(event, handler) {
      if (typeof handler !== 'function') throw new TypeError('mod.on needs a function to call.');
      handlers.set(event, [...(handlers.get(event) || []), handler]);
    },
    say: (text) => send('say', text),
    play: (voice) => send('play', voice),
    save: (value) => send('save', value === undefined ? null : value),
  });

  port.onmessage = ({ data }) => {
    const { event, detail } = JSON.parse(data);
    if (event === 'ping') return send('pong');
    for (const handler of handlers.get(event) || []) {
      try {
        const result = handler(detail);
        if (result && typeof result.catch === 'function') result.catch(complain);
      } catch (error) {
        complain(error);
      }
    }
  };
  self.addEventListener('error', (event) => { event.preventDefault(); complain(event.error || event.message); });
  self.addEventListener('unhandledrejection', (event) => { event.preventDefault(); complain(event.reason); });

  try {
    importScripts(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  } catch (error) {
    send('broken', String(error).slice(0, 600));
  }
};
`;

/** Hands the channel straight to the worker. The mod's script never runs in the frame itself. */
const FRAME = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>
addEventListener('message', ({ data, ports }) => {
  const worker = new Worker(URL.createObjectURL(new Blob([data.prelude], { type: 'text/javascript' })));
  worker.postMessage(data, [ports[0]]);
}, { once: true });
</script>`;

export interface Sandbox {
  send: (text: string) => void;
  /** Ends the script at once, whatever it is doing. */
  close: () => void;
}

export type OpenSandbox = (script: { id: string; code: string; saved: string }, receive: (data: unknown) => void) => Sandbox;

export const openSandbox: OpenSandbox = (script, receive) => {
  const { port1: port, port2 } = new MessageChannel();
  port.onmessage = ({ data }) => receive(data);

  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.display = 'none';
  frame.srcdoc = FRAME;
  // Its origin is opaque, so there is none to name. It is given nothing but the mod's own files.
  frame.addEventListener('load', () => frame.contentWindow?.postMessage({ ...script, prelude: PRELUDE }, '*', [port2]), { once: true });
  document.body.append(frame);

  return {
    send: (text) => port.postMessage(text),
    close: () => {
      port.onmessage = null;
      port.close();
      // Workers end with the document that started them.
      frame.remove();
    },
  };
};
