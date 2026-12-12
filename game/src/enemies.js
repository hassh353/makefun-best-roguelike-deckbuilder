// Enemy catalogue for Ember Archive: ink-beasts of the flooded library,
// each with a readable intent pattern the player can plan around.

export const ENEMIES = [
  { id: "ink-mite", name: "Ink Mite", hp: [16, 20], kind: "mite", body: "#5a189a", accent: "#ffbe0b", scale: 0.82,
    blurb: "A blot with legs and opinions.",
    pattern: [{ type: "attack", value: 5 }, { type: "attack", value: 7 }, { type: "defend", value: 6 }] },
  { id: "soggy-tome", name: "Soggy Tome", hp: [26, 32], kind: "tome", body: "#1d7874", accent: "#f4d35e", scale: 0.95,
    blurb: "Its pages bite back.",
    pattern: [{ type: "attack", value: 8 }, { type: "defend", value: 9 }, { type: "attack", value: 11 }] },
  { id: "candle-wraith", name: "Candle Wraith", hp: [22, 27], kind: "wraith", body: "#e4572e", accent: "#ffe8d6", scale: 0.95,
    blurb: "It burns the margins first.",
    pattern: [{ type: "burn", value: 2 }, { type: "attack", value: 9 }, { type: "attack", value: 6, hits: 2 }] },
  { id: "dust-golem", name: "Dust Golem", hp: [38, 46], kind: "golem", body: "#6c757d", accent: "#adb5bd", scale: 1.12,
    blurb: "Slow, shelved, and very heavy.",
    pattern: [{ type: "defend", value: 12 }, { type: "attack", value: 14 }, { type: "buff", value: 2 }] },
  { id: "margin-serpent", name: "Margin Serpent", hp: [28, 34], kind: "serpent", body: "#38b000", accent: "#d9ed92", scale: 1.0,
    blurb: "It lives between the lines.",
    pattern: [{ type: "poison", value: 3 }, { type: "attack", value: 8 }, { type: "attack", value: 5, hits: 2 }] },
  { id: "index-knight", name: "Index Knight", hp: [44, 52], kind: "knight", body: "#3a506b", accent: "#f4d35e", scale: 1.1,
    blurb: "Alphabetised. Armoured. Annoyed.",
    pattern: [{ type: "attack", value: 12 }, { type: "defend", value: 14 }, { type: "attack", value: 7, hits: 2 }, { type: "buff", value: 2 }] },
  { id: "glue-imp", name: "Glue Imp", hp: [18, 23], kind: "imp", body: "#f15bb5", accent: "#fee440", scale: 0.85,
    blurb: "Sticky fingers, stickier plans.",
    pattern: [{ type: "weak", value: 1 }, { type: "attack", value: 6 }, { type: "attack", value: 9 }] },
];

export const ELITES = [
  { id: "catalogue-warden", name: "Catalogue Warden", hp: [78, 88], kind: "knight", body: "#7f1d1d", accent: "#fbbf24", scale: 1.28,
    blurb: "No late returns. Ever.",
    pattern: [{ type: "attack", value: 15 }, { type: "defend", value: 16 }, { type: "attack", value: 9, hits: 2 }, { type: "buff", value: 3 }] },
  { id: "floodbound-choir", name: "Floodbound Choir", hp: [70, 80], kind: "wraith", body: "#0f4c5c", accent: "#9bf6ff", scale: 1.25,
    blurb: "Three voices, one drowned hymn.",
    pattern: [{ type: "poison", value: 4 }, { type: "attack", value: 12 }, { type: "burn", value: 3 }, { type: "attack", value: 7, hits: 3 }] },
];

export const BOSS = {
  id: "the-last-librarian", name: "The Last Librarian", hp: [150, 150], kind: "boss", body: "#231942", accent: "#ffbe0b", scale: 1.16,
  blurb: "Keeper of the final, burning floor.",
  pattern: [
    { type: "attack", value: 16 },
    { type: "defend", value: 20 },
    { type: "attack", value: 9, hits: 3 },
    { type: "buff", value: 3 },
    { type: "attack", value: 22 },
    { type: "burn", value: 4 },
  ],
};

export function enemyById(id) {
  if (id === BOSS.id) return BOSS;
  return ENEMIES.find((e) => e.id === id) || ELITES.find((e) => e.id === id);
}

// Encounter tables by depth: early floors are gentle, later ones mix kinds.
export function encounterFor(floor, nodeType, rng) {
  if (nodeType === "boss") return [BOSS.id];
  if (nodeType === "elite") return [ELITES[Math.floor(rng() * ELITES.length)].id];
  const early = ["ink-mite", "soggy-tome", "glue-imp"];
  const mid = ["ink-mite", "soggy-tome", "candle-wraith", "margin-serpent", "glue-imp"];
  const late = ["candle-wraith", "dust-golem", "margin-serpent", "index-knight", "soggy-tome"];
  const table = floor <= 2 ? early : floor <= 5 ? mid : late;
  const count = floor <= 1 ? 1 : rng() < 0.45 ? 2 : rng() < 0.2 ? 3 : 1;
  const group = [];
  for (let i = 0; i < count; i++) group.push(table[Math.floor(rng() * table.length)]);
  return group;
}

export function currentIntent(enemy) {
  return enemy.pattern[enemy.intentIndex % enemy.pattern.length];
}

export function intentLabel(intent, strength = 0, weak = 0) {
  if (!intent) return "";
  if (intent.type === "attack") {
    let value = intent.value + strength;
    if (weak > 0) value = Math.floor(value * 0.75);
    return intent.hits > 1 ? `Attack ${value} x ${intent.hits}` : `Attack ${value}`;
  }
  if (intent.type === "defend") return `Block ${intent.value}`;
  if (intent.type === "buff") return `Strength +${intent.value}`;
  if (intent.type === "poison") return `Poison ${intent.value}`;
  if (intent.type === "burn") return `Burn ${intent.value}`;
  if (intent.type === "weak") return `Weaken you`;
  return intent.type;
}

export function intentIcon(intent) {
  if (!intent) return "star";
  return { attack: "blade", defend: "shield", buff: "star", poison: "drop", burn: "flame", weak: "dust" }[intent.type] || "star";
}
