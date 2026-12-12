// Tower map for Ember Archive: a branching route of rooms, floor by floor,
// always ending at the boss. Pure data — rendering lives in render.js.

export const NODE_INFO = {
  battle: { label: "Battle", icon: "blade", color: "#e4572e", hint: "Fight ink-beasts. Win gold and a card." },
  elite: { label: "Elite", icon: "star", color: "#ef476f", hint: "A hard fight. Win a relic." },
  rest: { label: "Rest", icon: "moon", color: "#2ec4b6", hint: "Heal, or upgrade a card." },
  shop: { label: "Shop", icon: "coin", color: "#ffbe0b", hint: "Buy cards, heal, or remove a card." },
  event: { label: "Event", icon: "scroll", color: "#9b5de5", hint: "A strange room. Choose carefully." },
  boss: { label: "BOSS", icon: "crown", color: "#d90429", hint: "The Last Librarian waits." },
};

// Fixed room flavour per floor keeps every run fair: a shop and a rest are
// guaranteed before the boss, elites are a choice, never a wall.
const FLOOR_PLANS = [
  ["battle", "battle", "battle"],
  ["battle", "event", "battle"],
  ["battle", "elite", "shop"],
  ["event", "battle", "rest"],
  ["elite", "battle", "battle"],
  ["shop", "battle", "event"],
  ["battle", "rest", "elite"],
  ["rest", "battle", "shop"],
  ["boss"],
];

export function generateMap(rng) {
  const floors = FLOOR_PLANS.map((plan, floorIndex) => {
    // Shuffle the side rooms (never the boss floor) so runs differ.
    const types = [...plan];
    if (types.length > 1) {
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
      }
    }
    return types.map((type, column) => ({
      id: `f${floorIndex + 1}c${column}`,
      floor: floorIndex + 1,
      column,
      type,
      next: [],
      done: false,
    }));
  });
  // Edges: each room links to the same column and one neighbour above,
  // so the route branches but never dead-ends.
  for (let f = 0; f < floors.length - 1; f++) {
    for (const node of floors[f]) {
      const above = floors[f + 1];
      const targets = new Set();
      targets.add(Math.min(node.column, above.length - 1));
      if (above.length > 1) {
        const drift = rng() < 0.5 ? -1 : 1;
        const other = Math.max(0, Math.min(above.length - 1, node.column + drift));
        targets.add(other);
      }
      node.next = [...targets].map((c) => above[c].id);
    }
  }
  return floors;
}

export function findNode(floors, id) {
  for (const floor of floors) {
    const node = floor.find((n) => n.id === id);
    if (node) return node;
  }
  return null;
}

// Rooms the player may enter now: floor 1 at the start, then the rooms
// linked from the room just cleared.
export function reachableNodes(floors, currentId) {
  if (!currentId) return floors[0].map((n) => n.id);
  const current = findNode(floors, currentId);
  return current ? [...current.next] : [];
}

export const TOTAL_FLOORS = FLOOR_PLANS.length;
