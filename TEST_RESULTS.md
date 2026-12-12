# Test results — Ember Archive

All results below are from real runs in this session (2026-12-12).

## Kit verification

- Kit downloaded from the competition kit URL and extracted under
  `kits/best-roguelike-deckbuilder/`.
- `bundle_sha256` in local `kit.json` equals the server response from
  `/api/competitions/best-roguelike-deckbuilder-game-20261212-1600/kit?format=json`:
  `6bda07aad983cfec8668868cd4f70828c008467726f7d1393bc161540b9aeada`.
- sha256 of `cli/makefun.mjs` equals the value listed in `kit.json`:
  `b1677783a01d0b4c35a7e220b71c9b09163774a87c2db2c9b4792a2cb53b581a`.
- `vendor/makefun-game.ts` copied unchanged from the kit starter;
  sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
  matching its `kit.json` entry.

## Logic tests (Node, importing the game's own modules)

Script asserted, and all passed:

- 24 unique cards; 7 enemies + 2 elites + boss (150 HP).
- Upgraded Ink Slash deals 9 (base 6 + 3).
- Reward drafting returns 3 distinct cards.
- Map has 9 floors, boss alone on Floor 9, all six room types present,
  no dead-end rooms, 3 reachable rooms at run start.
- Battle: Ink Slash deals exactly 6 and spends 1 Energy; Paper Guard
  gives 5 Block; Venom Ink applies 6 Poison; enemy Attack 5 intent is
  fully absorbed by Block; Poison ticks on end turn; new turn draws 5
  and refills Energy to 3.
- A 3-cost card cannot be played at 2 Energy; Sweeping Shelf deals 8
  to both enemies (AoE).
- Greedy auto-play simulation: starter deck won 30/30 sampled Floor 1
  battles.
- Final line: `ALL TESTS PASSED cards=24 enemies=7+2elite+boss
  mapFloors=9 greedyFloor1Wins=30/30`.

## Hand-in program

`MAKEFUN_OUTPUT_DIR=/tmp/deck-out node main.ts` (Node v24.22.1) succeeded:
copied `game/` (9 files) and `screenshots/` (4 files) and wrote
`dossier.json` of 742,084 bytes (under the 1.5 MiB cap).

## Static / gate checks

- `grep -RInE "https?://" game/` finds nothing: no network references in
  the game (badges live only in the root README).
- All 7 game JS modules pass `node --check`.
- Screenshots: 4 JPEGs, each 1280x800 (long side 1280, short side 800),
  sizes 148,214 / 86,087 / 106,998 / 144,712 bytes — all under 256 KiB.
  Real headless-Chromium renders of `?shot=1..4`, inspected visually.

## Revisions after testing (real fixes)

1. First screenshots were blank: `render.js` imported `currentIntent`
   from the wrong module. Moved it to `enemies.js` (re-exported from
   `battle.js`); page renders.
2. Map screenshot cut off Floors 1-3 and its caption disagreed with the
   reachable rooms. Compacted map nodes, added route connector lines,
   fixed the staged state (Floor 4 cleared, Floor 5 reachable) — all
   9 floors now fit with the boss on top.
3. Arena banner overlapped the first enemy's intent pill; moved it to
   the top-left. Cleared a leftover map message from battle screens.
4. Boss HP showed 155 (depth bonus) and its crown clipped into the
   intent pill; boss no longer gets the depth bonus (150 HP) and its
   portrait was scaled down with a cleaner robe emblem.
5. Reward screen was half empty; it now lists the current 16-card deck
   as chips under the 3 draft choices.
