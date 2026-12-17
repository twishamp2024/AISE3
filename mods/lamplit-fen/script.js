// Four lanterns hang in the fen. Once all of them are lit, something answers.
const LANTERNS = ['landing', 'crossing', 'ferry', 'willow'].map((name) => `${mod.id}:fen.${name}`);
const lit = new Set();
let answered = mod.saved?.answered ?? false;

// They go out whenever the explorer leaves.
mod.on('place:entered', () => lit.clear());

mod.on('object:used', ({ id }) => {
  if (!LANTERNS.includes(id)) return;
  if (!lit.delete(id)) lit.add(id);
  if (lit.size < LANTERNS.length) return;

  mod.play('heron-call');
  mod.say(answered ? 'The heron calls again. It remembers you.' : 'Far out over the water, a heron answers the light.');
  answered = true;
  mod.save({ answered });
});
