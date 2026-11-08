# @focus-sash/calc

Damage calculator for Pokémon Champions: level 50, Stat Points instead of EVs, mega evolutions.

- `src/engine/engine.js` is a port of an MIT-licensed VGC damage calculator (see `LICENSE`, which has to stay
  with it). The code below its marker is **unchanged**: only what stood in for the page was replaced above it,
  so it stays comparable with its source. It is excluded from ESLint and Prettier on purpose.
- `src/data/` holds that calculator's Champions data as JSON: Pokémon, moves, items, abilities and sample sets.
- The rest is a typed API over the engine: `calculateDamage` and the pure functions that keep a Pokémon and the
  field consistent as they change.
