# Schedule I layouts

**[scl.justloofy.dev](https://scl.justloofy.dev/)**

Full setups for every property in Schedule I, drawn tile by tile. Each one covers where every piece goes, which way it faces, what goes in every slot of every shelf, what each worker runs, where each station sends its output, the handler routes in order, a shopping list and the mix.

Most setups have build steps called Start, Grow and Full. Pieces never move between steps, so you can build the first one early and keep adding. From the bungalow up, the full step fills every worker slot and ends in a brick press.

You can't hire anyone in the motel room or the Sewer Office. Those setups list your round, how long every station runs and how often to start each one, and the Sewer Office page explains how to get in.

## On the site

- **Setups**: pick a property and a product. Select a worker to see their assignments on the plan, or a piece to see what it does.
  - **Shelves** numbers every rack and closet on the plan, then shows what to put in which slot, how much, how often to refill it, and who uses it.
  - **Build** lists every piece with its position. When you move up a step, it also lists the settings to change on what you already have.
  - **Shopping** groups gear and supplies by shop, with amounts for one day and for filling every shelf. It also says what to use for gear you haven't unlocked yet.
  - **Mix** shows the price after every ingredient. For weed it also shows what the same mix sells for with each of the other seeds.
- **Compare**: every setup in one table, with output, profit and cost. Below it is a list of what to run at each stage of the game.
- **Supplies**: prices, unlock ranks, shops and how to unlock them, paying, delivery rules and storage sizes.
- **Mixes**: a calculator with the most profitable recipe for every number of ingredients from 1 to 8, for every product and weed seed.
- **Settings**: five color themes, light or dark, and what the floor plans show.

Your build progress and settings are saved in your browser only.

## How far to trust it

A script checks every setup at every step. All pieces fit the room, a worker can reach each one through a gap at least two tiles wide, doors and stairs stay clear, lockers stand against a wall, and nobody has more stations or routes than the game allows. It also checks that everything a room uses has a place on a shelf and that the daily amounts add up. It can't test the game itself, so [open an issue](https://github.com/whimsyman/scl/issues) if something doesn't work in yours.

Prices, unlock ranks, station speeds, worker speeds and mixing rules were checked against the files of version 0.4.9f5. Output and profit are still estimates. They come from a small simulation of one day, and nobody has timed them in a running game. Saves with randomized mixing give different effects.

## Files

| File | What it holds |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page. No build step or packages |
| `lib/properties.js` | Tile maps, prices and worker limits |
| `lib/game.js` | Station sizes, supplies, shops, prices, unlock ranks and worker rules |
| `lib/shelves.js` | Works out what goes on every shelf and what to buy |
| `lib/mix.js` | Mixing rules |
| `lib/floorplan.js` | Draws the plans as SVG |
| `data/setups.js` | The finished setups. Made by `tools/build.mjs` |
| `tools/plans.mjs` | What each setup contains: pieces, crew and routes |
| `tools/layouts.mjs` | Where everything stands, written as rows |
| `tools/rows.mjs`, `tools/room.mjs` | Turn the rows into positions and share the routes between handlers |
| `tools/routes.mjs` | Who carries what in rooms with several handlers. Written down so a better estimate can't reshuffle routes you've already set |
| `tools/check.mjs`, `tools/sim.mjs` | Layout rules and the day estimate |
| `admin/`, `tools/lock.mjs` | The admin page and the script that locks its list |

## Change a setup

Edit the rows in `tools/layouts.mjs`, or the pieces and crew in `tools/plans.mjs`, then:

```sh
node tools/show.mjs barn-coke   # prints the room as text
node tools/build.mjs            # checks every setup and writes data/setups.js
node --test
```

A row such as `"2,1 down: d1 d2 1 p1"` starts at column 2, row 1 and faces down. The number is an empty tile.

`tests/layouts.json` has a code for every published layout, so no piece can move by accident. If you change one on purpose, the test prints the new code to put there.

To view the site locally, run `python -m http.server 8765` in this folder and open `http://localhost:8765`.

## The admin page

[`/admin`](https://scl.justloofy.dev/admin/) is the same site plus a page that needs a password to open. GitHub Pages has no server to check passwords, so the list behind it is encrypted in `admin/vault.json` and your browser unlocks it.

The password is the first line of `.admin-password`, which git ignores. To change it, edit that line and run:

```sh
node tools/lock.mjs
```

Then commit `admin/vault.json`. Pick something long, because anyone can download the locked file and guess. To get the readable list back on another computer, copy `.admin-password` there and run `node tools/lock.mjs --open`.

## Credits

Floor maps and item data come from the [schedule1.app layout builder](https://schedule1.app), the [Schedule 1 wiki](https://schedule-1.fandom.com) and the installed game. This is an unofficial fan page and is not connected with TVGS.
