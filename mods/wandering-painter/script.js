// Three paintings, each of somewhere else. The script remembers which have been seen.
const PAINTINGS = ['red-frontier', 'frozen-outpost', 'unknown-planet'].map((world) => `${mod.id}:${world}.easel`);
const seen = new Set(mod.saved?.seen);

mod.on('object:inspected', ({ id }) => {
  if (!PAINTINGS.includes(id) || seen.has(id)) return;
  seen.add(id);
  mod.save({ seen: [...seen] });

  const left = PAINTINGS.length - seen.size;
  if (left === 2) mod.say('Whoever painted this was thinking of another world.');
  if (left === 0) mod.say('Each picture shows where the painter went next. Somewhere, there may be one of you.');
});
