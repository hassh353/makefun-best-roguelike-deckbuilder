// Rendering helpers for Ember Archive: inline SVG icons, card faces,
// enemy portraits and map nodes. Pure string builders — main.js wires
// the events and owns the game state.

import { resolveCard, CARD_TYPES } from "./cards.js";
import { NODE_INFO } from "./map.js";
import { currentIntent, intentLabel, intentIcon } from "./enemies.js";

const ICON_PATHS = {
  blade: "M4 20 L16 4 L20 4 L20 8 L8 20 Z M4 16 L8 20 L5 21 L3 19 Z",
  shield: "M12 2 L20 5 V11 C20 17 16 20 12 22 C8 20 4 17 4 11 V5 Z",
  scroll: "M6 3 H18 V21 H6 Z M9 7 H15 M9 11 H15 M9 15 H13",
  flame: "M12 2 C14 7 19 9 19 14 A7 7 0 0 1 5 14 C5 10 8 8 9 5 C10 7 11 8 12 8 C11 6 11 4 12 2 Z",
  quill: "M20 4 C12 4 5 10 4 20 L6 18 C12 17 20 12 20 4 Z M4 20 C7 14 12 9 18 6",
  book: "M5 3 H19 V21 H5 Z M5 3 C8 6 16 6 19 3 M9 9 H15 M9 13 H15",
  seal: "M12 3 A6 6 0 1 1 12 15 A6 6 0 1 1 12 3 M9 14 L7 22 L12 19 L17 22 L15 14",
  candle: "M10 10 H14 V22 H10 Z M12 2 C14 5 14 7 12 9 C10 7 10 5 12 2 Z",
  drop: "M12 2 C15 8 19 11 19 15 A7 7 0 0 1 5 15 C5 11 9 8 12 2 Z",
  shelf: "M3 5 H21 M3 12 H21 M3 19 H21 M6 5 V12 M11 5 V12 M16 12 V19 M8 12 V19",
  pen: "M4 20 L5 15 L17 3 L21 7 L9 19 Z M14 6 L18 10",
  moon: "M20 14 A9 9 0 1 1 10 4 A7 7 0 0 0 20 14 Z",
  storm: "M13 2 L5 13 H11 L9 22 L19 10 H13 Z",
  chain: "M9 15 L15 9 M8 11 L6 13 A4 4 0 0 0 12 19 L14 17 M16 13 L18 11 A4 4 0 0 0 12 5 L10 7",
  dust: "M4 18 C7 10 10 14 12 8 C14 14 17 10 20 18 Z M6 5 H6.1 M12 3 H12.1 M18 5 H18.1",
  star: "M12 2 L15 9 L22 9 L16 14 L18 22 L12 17 L6 22 L8 14 L2 9 L9 9 Z",
  coin: "M12 3 A9 9 0 1 1 12 21 A9 9 0 1 1 12 3 M12 7 V17 M9 9 C9 7 15 7 15 10 C15 13 9 12 9 15 C9 18 15 17 15 15",
  crown: "M3 19 L5 7 L10 12 L12 5 L14 12 L19 7 L21 19 Z M4 22 H20",
  heart: "M12 21 C5 15 3 11 3 8 A5 5 0 0 1 12 5 A5 5 0 0 1 21 8 C21 11 19 15 12 21 Z",
  energy: "M13 2 L5 13 H11 L9 22 L19 10 H13 Z",
  deck: "M7 3 H19 V19 H7 Z M4 6 H16 V22 H4 Z",
};

export function iconSvg(name, size = 22) {
  const path = ICON_PATHS[name] || ICON_PATHS.star;
  const stroked = ["scroll", "book", "shelf", "chain", "coin", "deck"].includes(name);
  const paint = stroked
    ? `fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"`
    : `fill="currentColor"`;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" ${paint}/></svg>`;
}

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

export function cardHtml(instance, options = {}) {
  const card = resolveCard(instance);
  const classes = ["card", `rarity-${card.rarity}`, `type-${card.type}`];
  if (options.playable === false) classes.push("unplayable");
  if (options.selected) classes.push("selected");
  if (options.small) classes.push("card-small");
  const keyHint = options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : "";
  const price = options.price !== undefined ? `<div class="card-price">${iconSvg("coin", 16)} ${options.price}</div>` : "";
  return `
  <button class="${classes.join(" ")}" data-action="${options.action || "play-card"}" data-index="${options.index ?? ""}" data-id="${card.id}"
    style="--card-hue:${card.hue}" aria-label="${escapeHtml(card.displayName)}, cost ${card.cost}. ${escapeHtml(card.displayText)}">
    <span class="card-cost">${card.cost}</span>
    ${keyHint}
    <span class="card-name">${escapeHtml(card.displayName)}</span>
    <span class="card-art">${iconSvg(card.icon, options.small ? 40 : 54)}</span>
    <span class="card-type">${CARD_TYPES[card.type]} · ${card.rarity}</span>
    <span class="card-text">${escapeHtml(card.displayText)}</span>
    ${price}
  </button>`;
}

// A simple geometric portrait per enemy kind: body shape, eyes, horns/wings.
export function enemySvg(enemy) {
  const b = enemy.body, a = enemy.accent;
  const eyes = `<circle cx="42" cy="52" r="5" fill="#fff"/><circle cx="58" cy="52" r="5" fill="#fff"/>
    <circle cx="42" cy="53" r="2.4" fill="#14101f"/><circle cx="58" cy="53" r="2.4" fill="#14101f"/>`;
  const mouth = `<path d="M40 68 Q50 74 60 68" stroke="#14101f" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const shapes = {
    mite: `<ellipse cx="50" cy="58" rx="30" ry="24" fill="${b}"/><path d="M28 76 L16 90 M40 80 L34 94 M62 80 L68 94 M74 74 L86 88" stroke="${b}" stroke-width="6" stroke-linecap="round"/><path d="M38 36 Q30 22 20 20 M62 36 Q70 22 80 20" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    tome: `<rect x="24" y="18" width="52" height="66" rx="6" fill="${b}"/><rect x="32" y="26" width="36" height="50" rx="3" fill="#f7ead1"/><path d="M38 36 H62 M38 44 H62" stroke="${b}" stroke-width="3"/>`,
    wraith: `<path d="M50 8 C66 26 76 36 76 56 C76 78 64 88 50 88 C36 88 24 78 24 56 C24 36 34 26 50 8 Z" fill="${b}"/><path d="M50 22 C58 32 62 38 62 50 C62 62 56 68 50 68 C44 68 38 62 38 50 C38 38 42 32 50 22 Z" fill="${a}" opacity="0.55"/>`,
    golem: `<rect x="26" y="30" width="48" height="52" rx="10" fill="${b}"/><rect x="36" y="12" width="28" height="24" rx="6" fill="${b}"/><rect x="12" y="38" width="16" height="38" rx="8" fill="${b}"/><rect x="72" y="38" width="16" height="38" rx="8" fill="${b}"/><path d="M34 58 H66" stroke="${a}" stroke-width="4"/>`,
    serpent: `<path d="M20 84 C20 58 44 66 48 48 C52 30 34 28 44 14" stroke="${b}" stroke-width="17" fill="none" stroke-linecap="round"/><circle cx="47" cy="15" r="13" fill="${b}"/><path d="M58 12 L72 8 M58 18 L72 20" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`,
    knight: `<path d="M50 8 L74 20 V52 C74 72 62 84 50 92 C38 84 26 72 26 52 V20 Z" fill="${b}"/><path d="M50 8 V92 M26 40 H74" stroke="${a}" stroke-width="4"/><path d="M50 2 L56 14 H44 Z" fill="${a}"/>`,
    imp: `<circle cx="50" cy="56" r="27" fill="${b}"/><path d="M30 38 L18 18 L40 28 M70 38 L82 18 L60 28" fill="${b}"/><path d="M38 72 Q50 82 62 72" stroke="#14101f" stroke-width="3" fill="none"/>`,
    boss: `<path d="M50 4 L78 18 V54 C78 78 64 92 50 98 C36 92 22 78 22 54 V18 Z" fill="${b}"/><path d="M28 16 L36 4 L46 14 L50 2 L54 14 L64 4 L72 16 L68 24 H32 Z" fill="${a}"/><path d="M36 70 L50 84 L64 70" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round"/>`,
  };
  const body = shapes[enemy.kind] || shapes.mite;
  const face = enemy.kind === "serpent"
    ? `<circle cx="43" cy="13" r="3" fill="#fff"/><circle cx="53" cy="13" r="3" fill="#fff"/>`
    : enemy.kind === "boss"
      ? `<circle cx="42" cy="46" r="5" fill="#ffbe0b"/><circle cx="58" cy="46" r="5" fill="#ffbe0b"/>
         <path d="M38 62 H62" stroke="#ffbe0b" stroke-width="3" stroke-linecap="round"/>`
      : eyes + mouth;
  return `<svg class="enemy-art" viewBox="0 0 100 100" aria-hidden="true">${body}${face}</svg>`;
}

export function playerSvg() {
  return `<svg class="player-art" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 6 L72 30 V78 C72 88 62 94 50 94 C38 94 28 88 28 78 V30 Z" fill="#264653"/>
    <path d="M50 6 L72 30 H28 Z" fill="#e9c46a"/>
    <circle cx="50" cy="44" r="14" fill="#f4d8b2"/>
    <path d="M36 42 A14 14 0 0 1 64 42 L64 36 A14 12 0 0 0 36 36 Z" fill="#6a4c2f"/>
    <circle cx="45" cy="45" r="2" fill="#14101f"/><circle cx="55" cy="45" r="2" fill="#14101f"/>
    <path d="M45 53 Q50 56 55 53" stroke="#14101f" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="38" y="62" width="24" height="18" rx="3" fill="#e4572e"/>
    <path d="M42 68 H58 M42 73 H54" stroke="#ffe8d6" stroke-width="2.4"/>
    <circle cx="76" cy="66" r="9" fill="#ffbe0b"/><path d="M76 52 V57 M76 75 V80" stroke="#ffbe0b" stroke-width="3"/>
  </svg>`;
}

export function statusChips(pairs) {
  const chips = pairs.filter(([, value]) => value > 0)
    .map(([label, value, cls]) => `<span class="chip ${cls || ""}">${label} ${value}</span>`);
  return chips.length ? `<div class="chips">${chips.join("")}</div>` : "";
}

export function enemyHtml(enemy, index, targetable) {
  const intent = currentIntent(enemy);
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const dead = enemy.hp <= 0;
  return `
  <div class="enemy ${dead ? "dead" : ""} ${targetable && !dead ? "targetable" : ""}" data-action="target-enemy" data-index="${index}"
       style="--enemy-scale:${enemy.scale}" role="button" aria-label="${escapeHtml(enemy.name)}, ${enemy.hp} of ${enemy.maxHp} HP, intent ${intentLabel(intent, enemy.strength, enemy.weak)}">
    <div class="intent intent-${intent.type}">${iconSvg(intentIcon(intent), 18)}<span>${intentLabel(intent, enemy.strength, enemy.weak)}</span></div>
    <div class="enemy-body">${enemySvg(enemy)}</div>
    <div class="enemy-name">${escapeHtml(enemy.name)}</div>
    <div class="hpbar"><div class="hpfill enemy-fill" style="width:${hpPct}%"></div><span>${Math.max(0, enemy.hp)} / ${enemy.maxHp} HP</span></div>
    ${statusChips([["Block", enemy.block, "chip-block"], ["Poison", enemy.poison, "chip-poison"], ["Burn", enemy.burn, "chip-burn"],
      ["Vuln.", enemy.vulnerable, "chip-vuln"], ["Weak", enemy.weak, "chip-weak"], ["Str", enemy.strength, "chip-str"]])}
  </div>`;
}

export function nodeHtml(node, state) {
  const info = NODE_INFO[node.type];
  return `
  <button class="map-node node-${node.type} ${state}" data-action="enter-node" data-id="${node.id}"
    ${state === "locked" || state === "done" ? "disabled" : ""}
    aria-label="Floor ${node.floor}: ${info.label}. ${info.hint}">
    <span class="node-icon" style="background:${info.color}">${iconSvg(info.icon, 26)}</span>
    <span class="node-label">${info.label}</span>
  </button>`;
}

// Compact vertical route shown beside battles, so the road ahead (and the
// boss at the top) is visible even mid-fight.
export function routeStripHtml(floors, currentFloor) {
  const rows = [...floors].reverse().map((floor) => {
    const cells = floor.map((node) => {
      const info = NODE_INFO[node.type];
      const cls = node.done ? "route-done" : node.floor === currentFloor ? "route-now" : "";
      return `<span class="route-dot ${cls}" style="background:${info.color}" title="Floor ${node.floor} ${info.label}">${iconSvg(info.icon, 13)}</span>`;
    }).join("");
    return `<div class="route-row"><span class="route-floor">F${floor[0].floor}</span>${cells}</div>`;
  }).join("");
  return `<div class="route-strip"><div class="route-title">Tower Route</div>${rows}</div>`;
}
