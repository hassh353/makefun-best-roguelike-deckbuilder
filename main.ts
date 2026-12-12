// Ember Archive hand-in program (Node 22+, standard library only).
// The game is the static site under game/ (index.html plus ES modules,
// no library, no network). This program copies game/ and screenshots/
// beside it into the output directory and writes dossier.json there
// with buildDossier from the vendored make.fun library, unchanged.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps mirror the scorer: dossier text, screenshot count/size, and the
// game tree limits that share the output directory's own caps.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, "game"), join(out, "game"), { recursive: true });
  mkdirSync(join(out, "screenshots"), { recursive: true });
  const shots = join(here, "screenshots");
  if (existsSync(shots)) {
    cpSync(shots, join(out, "screenshots"), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
    console.log(`Ember Archive: game/, screenshots/ and dossier.json written to ${out}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Ember Archive: buildDossier refused this entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copyEntryTree();
writeDossier();
