# Schedule I layouts

**[scl.justloofy.dev](https://scl.justloofy.dev/)**

Full setups for every property in Schedule I, drawn tile by tile. Each one covers where every piece goes, which way it faces, what each worker runs, where each station sends its output, the handler routes in order, a shopping list and the mix.

Most setups have build steps called Start, Grow and Full. Pieces never move between steps, so you can build the first one early and keep adding.

## On the site

- **Setups**: pick a property and a product. Select a worker to see their assignments on the plan, or a piece to see what it does.
- **Compare**: every setup in one table, with output, profit and cost. Below it is a list of what to run at each stage of the game.
- **Mixes**: a calculator with the most profitable recipes already loaded.

Your build progress is saved in your browser only.

## How far to trust it

A script checks every setup at every step. All pieces fit the room, a worker can reach each one through a gap at least two tiles wide, doors and stairs stay clear, and nobody has more stations or routes than the game allows. The layouts have not been built in the game yet.

Output and profit are estimates for version 0.4.9. Where sources disagreed on a speed, the slower number is used. Saves with randomized mixing give different effects.

## Files

| File | What it holds |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page. No build step or packages |
| `lib/properties.js` | Tile maps, prices and worker limits |
| `lib/game.js` | Station sizes, prices, unlock ranks and worker rules |
| `lib/mix.js` | Mixing rules |
| `lib/floorplan.js` | Draws the plans as SVG |
| `data/setups.js` | The finished setups. Made by `tools/build.mjs` |
| `tools/plans.mjs` | What each setup contains: pieces, crew and routes |
| `tools/solve.mjs`, `tools/polish.mjs` | Find a position for every piece |
| `tools/check.mjs`, `tools/sim.mjs` | Layout rules and the day estimate |

## Change a setup

Edit `tools/plans.mjs`, then:

```sh
node tools/solve.mjs barn-coke 20 6   # name, seconds per try, tries
node tools/polish.mjs barn-coke     # pulls finished and jar racks next to packaging
node tools/build.mjs
node --test
```

To view it locally, run `python -m http.server 8765` in this folder and open `http://localhost:8765`.

## Credits

Floor maps and item data come from the [schedule1.app layout builder](https://schedule1.app) and the [Schedule 1 wiki](https://schedule-1.fandom.com). This is an unofficial fan page and is not connected with TVGS.
