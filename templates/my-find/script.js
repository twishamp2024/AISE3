// Says something the first time the bell is picked up, and never again.
mod.on('item:found', ({ item }) => {
  if (item !== `${mod.id}:bell` || mod.saved?.found) return;
  mod.save({ found: true });
  mod.play('ring');
  mod.say('It rings once by itself, as if to say thank you.');
});
