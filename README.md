# Ember Archive — Roguelike Deckbuilder

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hassh353/makefun-best-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hassh353/makefun-best-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

The flooded library is burning from the top floor down. You are its last
archivist. Climb **9 floors** of branching rooms, draft a deck one card at a
time, read every enemy **intent** before it lands, and defeat
**The Last Librarian** on Floor 9.

## How to play

- **Map:** each floor branches into Battle, Elite, Rest, Shop and Event
  rooms. Glowing rooms are reachable; plan a route that keeps you alive.
- **Battle:** draw 5 cards a turn, spend **Energy** (3/turn) on attacks,
  Block, Poison, Burn, draw and Powers. Click a card, then click a target
  when asked. Keys **1-9** play cards, **E** or **Space** ends the turn,
  **D** views your deck, **Esc** cancels targeting.
- **Intents:** the pill above each enemy shows exactly what it will do next
  (Attack 12, Attack 6 x 2, Block, Poison...). Block before the big hit.
- **Deckbuilding:** win a fight, draft 1 of 3 cards (or skip for gold).
  Rest to heal 30% or upgrade a card. Shop to buy cards, heal, or remove a
  card. Beat Elites for relics. Events are a gamble with two choices.
- **Content:** 24 unique cards (starter/common/uncommon/rare, all
  upgradeable), 7 ink-beasts, 2 elites, 1 boss, 7 relics, 3 events,
  synthesised WebAudio sound, floating damage numbers, win/lose screens
  with run stats. Every run is shuffled; `?seed=N` fixes the shuffle.

## Run it

Static files, no build step, no network, no libraries:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Staged screenshot states: `index.html?shot=1` (mid-battle), `?shot=2`
(tower map), `?shot=3` (card reward), `?shot=4` (boss battle).

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell |
| `game/src/main.js` | Run state, screen flow, input, staged shots |
| `game/src/cards.js` | 24-card catalogue, upgrades, reward drafting, prices |
| `game/src/enemies.js` | 7 enemies + 2 elites + boss, intent patterns/labels |
| `game/src/battle.js` | Energy, hand/piles, Block, Poison/Burn, intent turns |
| `game/src/map.js` | Branching 9-floor tower route generation |
| `game/src/render.js` | SVG icons, card faces, enemy portraits, map nodes |
| `game/src/audio.js` | Synthesised WebAudio sound effects |
| `game/src/style.css` | Layout and card/enemy/map styling |
| `main.ts` | Hand-in program (dossier via `vendor/makefun-game.ts`) |
| `vendor/makefun-game.ts` | Kit library, unchanged |
| `screenshots/` | 4 real browser renders, 1280x800 |
