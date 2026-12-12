// Card catalogue for Ember Archive: every playable card, its cost, rarity,
// targeting and numeric effects. Battle code reads these definitions only;
// upgraded copies add the `up` deltas on top of the base numbers.

export const CARD_TYPES = { attack: "Attack", skill: "Skill", power: "Power" };

export const CARDS = [
  { id: "ink-slash", name: "Ink Slash", cost: 1, type: "attack", rarity: "starter", target: "enemy", icon: "blade", hue: "#e4572e",
    text: "Deal 6 damage.", fx: { dmg: 6 }, up: { dmg: 3 }, upText: "Deal 9 damage." },
  { id: "paper-guard", name: "Paper Guard", cost: 1, type: "skill", rarity: "starter", target: "self", icon: "shield", hue: "#3a86ff",
    text: "Gain 5 Block.", fx: { block: 5 }, up: { block: 3 }, upText: "Gain 8 Block." },
  { id: "margin-note", name: "Margin Note", cost: 0, type: "skill", rarity: "starter", target: "self", icon: "scroll", hue: "#2ec4b6",
    text: "Draw 1 card. Gain 2 Block.", fx: { draw: 1, block: 2 }, up: { draw: 1 }, upText: "Draw 2 cards. Gain 2 Block." },
  { id: "ember-mark", name: "Ember Mark", cost: 1, type: "attack", rarity: "starter", target: "enemy", icon: "flame", hue: "#f15bb5",
    text: "Deal 4 damage. Apply 3 Burn.", fx: { dmg: 4, burn: 3 }, up: { burn: 2 }, upText: "Deal 4 damage. Apply 5 Burn." },

  { id: "twin-quills", name: "Twin Quills", cost: 1, type: "attack", rarity: "common", target: "enemy", icon: "quill", hue: "#e4572e",
    text: "Deal 4 damage twice.", fx: { dmg: 4, hits: 2 }, up: { dmg: 1 }, upText: "Deal 5 damage twice." },
  { id: "heavy-tome", name: "Heavy Tome", cost: 2, type: "attack", rarity: "common", target: "enemy", icon: "book", hue: "#9b5de5",
    text: "Deal 14 damage.", fx: { dmg: 14 }, up: { dmg: 5 }, upText: "Deal 19 damage." },
  { id: "wax-seal", name: "Wax Seal", cost: 1, type: "skill", rarity: "common", target: "self", icon: "seal", hue: "#3a86ff",
    text: "Gain 9 Block.", fx: { block: 9 }, up: { block: 4 }, upText: "Gain 13 Block." },
  { id: "candlelight", name: "Candlelight", cost: 1, type: "skill", rarity: "common", target: "self", icon: "candle", hue: "#ffbe0b",
    text: "Gain 1 Energy. Draw 1 card.", fx: { energy: 1, draw: 1 }, up: { draw: 1 }, upText: "Gain 1 Energy. Draw 2 cards." },
  { id: "venom-ink", name: "Venom Ink", cost: 1, type: "attack", rarity: "common", target: "enemy", icon: "drop", hue: "#38b000",
    text: "Apply 6 Poison.", fx: { poison: 6 }, up: { poison: 3 }, upText: "Apply 9 Poison." },
  { id: "sweeping-shelf", name: "Sweeping Shelf", cost: 2, type: "attack", rarity: "common", target: "all", icon: "shelf", hue: "#e4572e",
    text: "Deal 8 damage to ALL enemies.", fx: { dmg: 8, aoe: true }, up: { dmg: 3 }, upText: "Deal 11 damage to ALL enemies." },
  { id: "red-pen", name: "Red Pen", cost: 0, type: "attack", rarity: "common", target: "enemy", icon: "pen", hue: "#ef476f",
    text: "Deal 3 damage. Apply 1 Vulnerable.", fx: { dmg: 3, vulnerable: 1 }, up: { dmg: 2 }, upText: "Deal 5 damage. Apply 1 Vulnerable." },
  { id: "quiet-reading", name: "Quiet Reading", cost: 1, type: "skill", rarity: "common", target: "self", icon: "moon", hue: "#2ec4b6",
    text: "Heal 5 HP. Draw 1 card.", fx: { heal: 5, draw: 1 }, up: { heal: 3 }, upText: "Heal 8 HP. Draw 1 card." },

  { id: "glass-storm", name: "Glass Storm", cost: 2, type: "attack", rarity: "uncommon", target: "all", icon: "storm", hue: "#00bbf9",
    text: "Deal 5 damage to ALL enemies twice.", fx: { dmg: 5, hits: 2, aoe: true }, up: { dmg: 2 }, upText: "Deal 7 damage to ALL enemies twice." },
  { id: "iron-binding", name: "Iron Binding", cost: 2, type: "skill", rarity: "uncommon", target: "self", icon: "chain", hue: "#3a86ff",
    text: "Gain 14 Block. Draw 1 card.", fx: { block: 14, draw: 1 }, up: { block: 5 }, upText: "Gain 19 Block. Draw 1 card." },
  { id: "second-draft", name: "Second Draft", cost: 1, type: "skill", rarity: "uncommon", target: "self", icon: "scroll", hue: "#2ec4b6",
    text: "Draw 3 cards. Exhaust.", fx: { draw: 3, exhaust: true }, up: { draw: 1 }, upText: "Draw 4 cards. Exhaust." },
  { id: "kindled-fury", name: "Kindled Fury", cost: 1, type: "power", rarity: "uncommon", target: "self", icon: "flame", hue: "#f15bb5",
    text: "Gain 2 Strength. (Attacks deal +2.)", fx: { strength: 2, exhaust: true }, up: { strength: 1 }, upText: "Gain 3 Strength." },
  { id: "dulling-dust", name: "Dulling Dust", cost: 1, type: "skill", rarity: "uncommon", target: "all", icon: "dust", hue: "#8d99ae",
    text: "Apply 2 Weak to ALL enemies.", fx: { weak: 2, aoe: true }, up: { weak: 1 }, upText: "Apply 3 Weak to ALL enemies." },
  { id: "ashen-ward", name: "Ashen Ward", cost: 1, type: "power", rarity: "uncommon", target: "self", icon: "shield", hue: "#9b5de5",
    text: "Gain 3 Thorns. (Attackers take 3.)", fx: { thorns: 3, exhaust: true }, up: { thorns: 2 }, upText: "Gain 5 Thorns." },
  { id: "lantern-oil", name: "Lantern Oil", cost: 0, type: "skill", rarity: "uncommon", target: "self", icon: "drop", hue: "#ffbe0b",
    text: "Gain 2 Energy. Exhaust.", fx: { energy: 2, exhaust: true }, up: { draw: 1 }, upText: "Gain 2 Energy. Draw 1. Exhaust." },
  { id: "feast-of-pages", name: "Feast of Pages", cost: 2, type: "skill", rarity: "uncommon", target: "self", icon: "book", hue: "#38b000",
    text: "Heal 10 HP. Gain 6 Block.", fx: { heal: 10, block: 6 }, up: { heal: 5 }, upText: "Heal 15 HP. Gain 6 Block." },

  { id: "final-chapter", name: "Final Chapter", cost: 3, type: "attack", rarity: "rare", target: "enemy", icon: "blade", hue: "#ef476f",
    text: "Deal 26 damage. Draw 1 card.", fx: { dmg: 26, draw: 1 }, up: { dmg: 8 }, upText: "Deal 34 damage. Draw 1 card." },
  { id: "burning-archive", name: "Burning Archive", cost: 2, type: "attack", rarity: "rare", target: "all", icon: "flame", hue: "#e4572e",
    text: "Apply 7 Burn to ALL enemies.", fx: { burn: 7, aoe: true }, up: { burn: 3 }, upText: "Apply 10 Burn to ALL enemies." },
  { id: "archivist-ascendant", name: "Archivist Ascendant", cost: 2, type: "power", rarity: "rare", target: "self", icon: "star", hue: "#ffbe0b",
    text: "Gain 3 Strength and 8 Block.", fx: { strength: 3, block: 8, exhaust: true }, up: { strength: 1, block: 4 }, upText: "Gain 4 Strength and 12 Block." },
  { id: "perfect-index", name: "Perfect Index", cost: 1, type: "skill", rarity: "rare", target: "self", icon: "star", hue: "#00bbf9",
    text: "Draw 2 cards. Gain 1 Energy.", fx: { draw: 2, energy: 1 }, up: { draw: 1 }, upText: "Draw 3 cards. Gain 1 Energy." },
];

export const STARTER_DECK = [
  "ink-slash", "ink-slash", "ink-slash", "ink-slash",
  "paper-guard", "paper-guard", "paper-guard", "paper-guard",
  "margin-note", "ember-mark",
];

export function cardById(id) {
  return CARDS.find((c) => c.id === id);
}

let nextUid = 1;
export function makeCardInstance(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

// Resolved view of a card instance: base numbers plus upgrade deltas.
export function resolveCard(instance) {
  const base = cardById(instance.id);
  const fx = { ...base.fx };
  if (instance.upgraded) {
    for (const [key, delta] of Object.entries(base.up || {})) {
      fx[key] = (fx[key] || 0) + delta;
    }
  }
  return {
    ...base,
    uid: instance.uid,
    upgraded: instance.upgraded,
    displayName: base.name + (instance.upgraded ? "+" : ""),
    displayText: instance.upgraded ? base.upText : base.text,
    fx,
  };
}

// Reward pool excludes starter-only cards; rarity weights shape the draft.
export function rewardPool() {
  return CARDS.filter((c) => c.rarity !== "starter");
}

export function pickRewardCards(rng, count = 3, rareBoost = 0) {
  const pool = rewardPool();
  const picks = [];
  const used = new Set();
  while (picks.length < count) {
    const roll = rng();
    const rarity = roll < 0.08 + rareBoost ? "rare" : roll < 0.42 ? "uncommon" : "common";
    const tier = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    const from = tier.length ? tier : pool.filter((c) => !used.has(c.id));
    const card = from[Math.floor(rng() * from.length)];
    used.add(card.id);
    picks.push(card.id);
  }
  return picks;
}

export function shopPrice(card) {
  return card.rarity === "rare" ? 145 : card.rarity === "uncommon" ? 95 : 55;
}
