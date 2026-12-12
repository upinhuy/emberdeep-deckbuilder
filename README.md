# Emberdeep — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/upinhuy/emberdeep-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/upinhuy/emberdeep-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![Play Emberdeep on make.fun](https://make.fun/r/hv9zk8y5)](https://make.fun/r/hv9zk8y5)

**Emberdeep** is an original roguelike deckbuilder that runs offline in a
desktop browser from static files — no network request, no build step.
You are the Lantern Keeper, descending a flooded ember mine. Build a deck
of ember cards, read what each enemy intends to do before it does it, and
climb the branching map of rooms until the Flood Keeper falls.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

- **Mouse:** click a card to select it, click an enemy to play it on that
  enemy; click a glowing room on the map to enter it; click END TURN.
- **Keyboard:** keys `1–9` select cards, `Space` (or `E`) ends the turn,
  `R` starts a new run after victory or defeat.
- **Rules:** 3 energy a turn, draw 5 cards a turn. Attack, Skill and Power
  cards; Block, Strength, Weak, Vulnerable and Burn. Burn ticks for damage
  at the end of the turn — Kindling Slash hits Burning enemies harder, and
  Ember Bloom doubles the Burn already on a target.
- **A run:** combat, elite, rest, treasure and boss rooms on a branching
  map. Win a combat to pick 1 of 3 new cards; elites drop relics; rest
  sites heal, upgrade or thin the deck; beat the boss on the last row to
  win the run. `?seed=N` fixes a run; `?shot=combat|map|combat2|end`
  stages a screenshot scene from the real rules.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/config.js` — tuning numbers and colours.
- `game/src/random.js` — seeded random (mulberry32) and shuffling.
- `game/src/cards.js` — every card and its synergy.
- `game/src/enemies.js` — every enemy and its telegraphed intents.
- `game/src/deck.js` — draw, discard and exhaust piles.
- `game/src/combat.js` — turns, damage, block and statuses.
- `game/src/map.js` — the branching room graph.
- `game/src/run.js` — run state, rewards, relics and rest sites.
- `game/src/render.js` — everything painted on the canvas.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — WebAudio bleeps, synthesised in code.
- `game/src/shots.js` — screenshot scenes played by a real autopilot.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — 4 real renders of the game's own code.

## Entry

Built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
All art is drawn in code and all sound is synthesised in code; nothing is
copied from any commercial game.

## License

MIT — see [LICENSE](LICENSE).
