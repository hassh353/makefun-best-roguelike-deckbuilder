// Ember Archive — a roguelike deckbuilder in a flooded library tower.
// You are the last archivist: climb 9 floors of branching rooms, draft a
// deck card by card, read enemy intents, and face The Last Librarian.
// This module owns the run state and screen flow; rules live in battle.js,
// content in cards.js / enemies.js / map.js, drawing in render.js.

import { STARTER_DECK, makeCardInstance, resolveCard, pickRewardCards, shopPrice, cardById } from "./cards.js";
import { encounterFor } from "./enemies.js";
import { generateMap, findNode, reachableNodes, TOTAL_FLOORS } from "./map.js";
import { createBattle, startPlayerTurn, playCard, endPlayerTurn, livingEnemies } from "./battle.js";
import { iconSvg, cardHtml, enemyHtml, playerSvg, nodeHtml, routeStripHtml, statusChips, escapeHtml } from "./render.js";
import * as sound from "./audio.js";

const RELICS = [
  { id: "brass-lantern", name: "Brass Lantern", text: "+1 Energy on turn 1 of each battle." },
  { id: "paper-crane", name: "Paper Crane", text: "Draw 1 extra card on turn 1." },
  { id: "iron-bookmark", name: "Iron Bookmark", text: "Start each battle with 8 Block." },
  { id: "ember-heart", name: "Ember Heart", text: "+10 Max HP and heal 10." },
  { id: "lucky-coin", name: "Lucky Coin", text: "Win 25% more gold from battles." },
  { id: "thorn-ribbon", name: "Thorn Ribbon", text: "Start each battle with 2 Thorns." },
  { id: "scholar-seal", name: "Scholar Seal", text: "Start each battle with 1 Strength." },
];

const EVENTS = [
  { id: "flooded-vault", title: "The Flooded Vault",
    text: "A brass vault gapes open under black water. Something glitters inside, and something else is breathing.",
    choices: [
      { label: "Dive for the glitter", detail: "Gain 70 gold, lose 8 HP." },
      { label: "Read the warning plaque", detail: "Upgrade a random card." },
    ] },
  { id: "sleeping-index", title: "The Sleeping Index",
    text: "A catalogue the size of a door snores gently. Its pages flutter toward a card you own.",
    choices: [
      { label: "Let it eat a card", detail: "Remove a random starter card, gain 40 gold." },
      { label: "Rest against its spine", detail: "Heal 18 HP." },
    ] },
  { id: "candle-shrine", title: "Shrine of Candles",
    text: "A hundred candles burn without melting. The flame leans toward you, curious.",
    choices: [
      { label: "Offer 30 gold", detail: "Gain a rare card." },
      { label: "Warm your hands", detail: "Heal 12 HP and gain 20 gold." },
    ] },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");
let rng = mulberry32(Number(params.get("seed")) || Math.floor(Math.random() * 1e9));

const state = {
  screen: "title",
  player: { hp: 72, maxHp: 72 },
  gold: 50,
  deck: [],
  relics: [],
  floors: [],
  currentNodeId: null,
  currentFloor: 0,
  battle: null,
  battleNode: null,
  selectedHand: null,
  reward: null,
  shop: null,
  restMode: null,
  event: null,
  message: "",
  showDeck: false,
  stats: { battlesWon: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
};

function hasRelic(id) {
  return state.relics.some((r) => r.id === id);
}

function newRun() {
  state.player = { hp: 72, maxHp: 72 };
  state.gold = 50;
  state.deck = STARTER_DECK.map((id) => makeCardInstance(id));
  state.relics = [];
  state.floors = generateMap(rng);
  state.currentNodeId = null;
  state.currentFloor = 0;
  state.battle = null;
  state.reward = null;
  state.message = "Choose a room on Floor 1. The boss waits on Floor 9.";
  state.stats = { battlesWon: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 };
  state.screen = "map";
}

function gainGold(amount) {
  state.gold += amount;
  state.stats.goldEarned += amount;
}

function healPlayer(amount) {
  const healed = Math.min(state.player.maxHp - state.player.hp, amount);
  state.player.hp += healed;
  return healed;
}

function grantRandomRelic() {
  const unowned = RELICS.filter((r) => !hasRelic(r.id));
  if (!unowned.length) { gainGold(60); return null; }
  const relic = unowned[Math.floor(rng() * unowned.length)];
  state.relics.push(relic);
  if (relic.id === "ember-heart") { state.player.maxHp += 10; healPlayer(10); }
  return relic;
}

// ---------- battle flow ----------

function beginBattle(node) {
  const enemyIds = encounterFor(node.floor, node.type, rng);
  state.battleNode = node;
  state.battle = createBattle(state.deck, enemyIds, rng, node.floor);
  state.selectedHand = null;
  const bonusDraw = hasRelic("paper-crane") ? 1 : 0;
  const bonusEnergy = hasRelic("brass-lantern") ? 1 : 0;
  startPlayerTurn(state.battle, rng, bonusDraw, bonusEnergy);
  if (hasRelic("iron-bookmark")) state.battle.playerBlock += 8;
  if (hasRelic("thorn-ribbon")) state.battle.playerThorns += 2;
  if (hasRelic("scholar-seal")) state.battle.playerStrength += 1;
  const names = state.battle.enemies.map((e) => e.name).join(" and ");
  state.battle.log = [
    node.type === "boss" ? "The Last Librarian rises from the burning stacks!" :
    node.type === "elite" ? `Elite fight: ${names}. Win a relic!` : `${names} block${state.battle.enemies.length > 1 ? "" : "s"} the aisle.`,
    "Read the intent above each enemy, then play cards. Keys 1-5 play, E ends the turn.",
  ];
  state.screen = "battle";
}

function describeEvents(events) {
  const lines = [];
  for (const ev of events) {
    if (ev.kind === "damage") {
      state.stats.damageDealt += ev.amount;
      lines.push(`<b>${escapeHtml(ev.label)}</b> hits ${escapeHtml(ev.target)} for <b>${ev.amount}</b>${ev.blocked ? ` (${ev.blocked} blocked)` : ""}.`);
    } else if (ev.kind === "playerDamage") {
      lines.push(`${escapeHtml(ev.label)} hits you for <b>${ev.amount}</b>${ev.blocked ? ` (${ev.blocked} blocked)` : ""}.`);
    } else if (ev.kind === "block") lines.push(`You gain <b>${ev.amount} Block</b>.`);
    else if (ev.kind === "heal" && ev.amount) lines.push(`You heal <b>${ev.amount} HP</b>.`);
    else if (ev.kind === "energy") lines.push(`You gain <b>${ev.amount} Energy</b>.`);
    else if (ev.kind === "status") lines.push(`${escapeHtml(ev.target)} gains <b>${ev.amount} ${escapeHtml(ev.label)}</b>.`);
    else if (ev.kind === "enemyBlock") lines.push(`${escapeHtml(ev.target)} gains <b>${ev.amount} Block</b>.`);
  }
  return lines;
}

function pushLog(lines) {
  if (!state.battle) return;
  state.battle.log.push(...lines);
  state.battle.log = state.battle.log.slice(-4);
}

function spawnFloats(events) {
  requestAnimationFrame(() => {
    for (const ev of events) {
      if (!["damage", "playerDamage", "heal"].includes(ev.kind) || !ev.amount) continue;
      let anchor = document.querySelector(".hero");
      if (ev.kind === "damage") {
        const idx = state.battle ? state.battle.enemies.findIndex((e) => e.name === ev.target) : -1;
        anchor = document.querySelectorAll(".enemy")[idx] || anchor;
      }
      if (!anchor) continue;
      const rect = anchor.getBoundingClientRect();
      const el = document.createElement("div");
      el.className = "float-num" + (ev.kind === "heal" ? " heal" : ev.kind === "playerDamage" ? " hurt" : "");
      el.textContent = (ev.kind === "heal" ? "+" : "-") + ev.amount;
      el.style.left = `${rect.left + rect.width / 2 - 20 + (Math.random() * 36 - 18)}px`;
      el.style.top = `${rect.top + 46}px`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }
  });
}

function afterBattleCheck() {
  const battle = state.battle;
  if (!battle || !battle.over) return false;
  if (!battle.won) {
    sound.playDefeatSound();
    setTimeout(() => { state.screen = "lose"; render(); }, 750);
    return true;
  }
  state.stats.battlesWon++;
  const node = state.battleNode;
  sound.playVictorySound();
  setTimeout(() => {
    if (node.type === "boss") {
      completeNode(node);
      state.screen = "win";
    } else {
      let gold = node.type === "elite" ? 55 : 18 + Math.floor(rng() * 14);
      if (hasRelic("lucky-coin")) gold = Math.round(gold * 1.25);
      gainGold(gold);
      const relic = node.type === "elite" ? grantRandomRelic() : null;
      state.reward = {
        node, gold, relic,
        cards: pickRewardCards(rng, 3, node.type === "elite" ? 0.18 : 0),
      };
      state.screen = "reward";
    }
    render();
  }, 750);
  return true;
}

function tryPlayCard(handIndex, targetIndex = null) {
  const battle = state.battle;
  if (!battle || battle.over) return;
  const instance = battle.hand[handIndex];
  if (!instance) return;
  const card = resolveCard(instance);
  if (card.cost > battle.energy) {
    state.message = `Not enough Energy for ${card.displayName} (cost ${card.cost}).`;
    render();
    return;
  }
  if (card.target === "enemy" && targetIndex === null && livingEnemies(battle).length > 1) {
    state.selectedHand = state.selectedHand === handIndex ? null : handIndex;
    render();
    return;
  }
  const result = playCard(battle, state.player, handIndex, targetIndex ?? 0, rng);
  if (!result.ok) { state.message = result.reason; render(); return; }
  state.selectedHand = null;
  state.stats.cardsPlayed++;
  sound.playCardSound(card.type);
  if (result.events.some((e) => e.kind === "damage" && e.amount >= 14)) sound.playHitSound(true);
  else if (result.events.some((e) => e.kind === "damage")) sound.playHitSound(false);
  if (result.events.some((e) => e.kind === "block")) sound.playBlockSound();
  if (result.events.some((e) => e.kind === "heal")) sound.playHealSound();
  pushLog([`You play <b>${escapeHtml(card.displayName)}</b>.`, ...describeEvents(result.events)]);
  state.message = "";
  render();
  spawnFloats(result.events);
  afterBattleCheck();
}

function endTurn() {
  const battle = state.battle;
  if (!battle || battle.over) return;
  state.selectedHand = null;
  sound.playTurnSound();
  const events = endPlayerTurn(battle, state.player, rng);
  pushLog(describeEvents(events).length ? describeEvents(events) : ["The enemies stir..."]);
  render();
  spawnFloats(events);
  afterBattleCheck();
}

// ---------- rooms ----------

function completeNode(node) {
  node.done = true;
  state.currentNodeId = node.id;
  state.currentFloor = node.floor;
}

function enterNode(nodeId) {
  const node = findNode(state.floors, nodeId);
  if (!node || !reachableNodes(state.floors, state.currentNodeId).includes(nodeId)) return;
  sound.playClickSound();
  state.currentFloor = node.floor;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    beginBattle(node);
  } else if (node.type === "rest") {
    state.battleNode = node;
    state.restMode = null;
    state.screen = "rest";
  } else if (node.type === "shop") {
    state.battleNode = node;
    state.shop = {
      items: pickRewardCards(rng, 4, 0.1).map((id) => ({ id, price: shopPrice(cardById(id)), sold: false })),
      healed: false, removed: false, removeMode: false,
    };
    state.screen = "shop";
  } else if (node.type === "event") {
    state.battleNode = node;
    state.event = EVENTS[Math.floor(rng() * EVENTS.length)];
    state.screen = "event";
  }
  render();
}

function finishRoom(message) {
  completeNode(state.battleNode);
  state.message = message;
  state.battle = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.screen = "map";
  render();
}

function chooseReward(cardId) {
  if (cardId) {
    state.deck.push(makeCardInstance(cardId));
    sound.playCoinSound();
    finishRoom(`${cardById(cardId).name} added to your deck (${state.deck.length} cards). Choose the next room.`);
  } else {
    gainGold(15);
    finishRoom("You skip the card and pocket 15 gold. A lean deck draws its best cards more often.");
  }
}

function applyEventChoice(index) {
  const event = state.event;
  let message = "";
  if (event.id === "flooded-vault" && index === 0) {
    gainGold(70); state.player.hp = Math.max(1, state.player.hp - 8);
    message = "You surface with 70 gold and a lungful of library water (-8 HP).";
  } else if (event.id === "flooded-vault") {
    const candidates = state.deck.filter((c) => !c.upgraded);
    if (candidates.length) {
      const card = candidates[Math.floor(rng() * candidates.length)];
      card.upgraded = true;
      message = `The plaque teaches you a trick: ${cardById(card.id).name} is upgraded.`;
    } else message = "The plaque is blank. Your deck is already perfect.";
  } else if (event.id === "sleeping-index" && index === 0) {
    const starterIndex = state.deck.findIndex((c) => cardById(c.id).rarity === "starter");
    if (starterIndex >= 0 && state.deck.length > 6) {
      const [eaten] = state.deck.splice(starterIndex, 1);
      gainGold(40);
      message = `The Index eats your ${cardById(eaten.id).name} and burps up 40 gold.`;
    } else { gainGold(40); message = "The Index is full. It pays 40 gold for the visit anyway."; }
  } else if (event.id === "sleeping-index") {
    message = `You nap against warm paper and heal ${healPlayer(18)} HP.`;
  } else if (event.id === "candle-shrine" && index === 0) {
    if (state.gold >= 30) {
      state.gold -= 30;
      const rare = pickRewardCards(rng, 3, 1).find((id) => cardById(id).rarity === "rare") || "perfect-index";
      state.deck.push(makeCardInstance(rare));
      message = `The flame accepts 30 gold and gifts you ${cardById(rare).name}.`;
    } else message = "You cannot afford the offering. The candles dim, disappointed.";
  } else {
    const healed = healPlayer(12);
    gainGold(20);
    message = `Warm hands, warmer heart: heal ${healed} HP, gain 20 gold.`;
  }
  sound.playHealSound();
  finishRoom(message);
}

// ---------- screens ----------

function topbarHtml() {
  const hpPct = Math.max(0, Math.round((state.player.hp / state.player.maxHp) * 100));
  const relics = state.relics.length
    ? state.relics.map((r) => `<span class="relic" title="${escapeHtml(r.text)}">${escapeHtml(r.name)}</span>`).join("")
    : `<span style="opacity:.65">No relics yet — beat an Elite</span>`;
  return `
  <header class="topbar">
    <div class="logo">Ember Archive<small>Roguelike Deckbuilder</small></div>
    <div class="stat">${iconSvg("crown", 18)} Floor ${Math.max(1, state.currentFloor)} / ${TOTAL_FLOORS}</div>
    <div class="stat stat-hp">${iconSvg("heart", 18)}
      <div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div><span>${state.player.hp} / ${state.player.maxHp} HP</span></div>
    </div>
    <div class="stat">${iconSvg("coin", 18)} ${state.gold} gold</div>
    <button class="stat" data-action="toggle-deck" style="color:inherit">${iconSvg("deck", 18)} Deck: ${state.deck.length} cards</button>
    <div class="relic-bar">${relics}</div>
    <div class="top-actions">
      <button class="small-btn" data-action="toggle-sound">${sound.isMuted() ? "Sound: Off" : "Sound: On"}</button>
      <button class="small-btn" data-action="new-run">New Run</button>
    </div>
  </header>`;
}

function titleHtml() {
  return `
  <main class="screen">
    <h1 class="screen-title">Ember Archive</h1>
    <p class="screen-sub">The flooded library is burning from the top floor down. You are its last archivist.
      Climb <b>9 floors</b> of branching rooms, draft a deck one card at a time, read every enemy
      <b>intent</b> before it lands, and defeat <b>The Last Librarian</b>.</p>
    <button class="big-btn" data-action="new-run">Start the Climb</button>
    <div class="help-grid">
      <div class="help-card"><b>Battle</b>Draw 5 cards each turn. Spend <b>Energy</b> to attack, gain <b>Block</b>,
        apply Poison and Burn. Click a card (or press 1-5), then click a target. <b>E</b> ends your turn.</div>
      <div class="help-card"><b>Deckbuilding</b>Win a fight, draft 1 of 3 cards. Rest to heal or upgrade,
        shop to buy and remove, brave Elites for relics. A lean deck is a strong deck.</div>
      <div class="help-card"><b>The Map</b>Every floor branches: Battle, Elite, Rest, Shop, Event.
        Plan your route — the <b>Boss</b> waits on Floor 9, and the run ends there, one way or another.</div>
    </div>
    <p class="screen-sub" style="font-size:15px">24 unique cards · 7 ink-beasts, 2 elites and a boss · 7 relics · every run shuffled</p>
  </main>`;
}

function mapHtml() {
  const reachable = new Set(reachableNodes(state.floors, state.currentNodeId));
  const floors = state.floors.map((floor) => `
    <div class="map-floor" data-floor="F${floor[0].floor}">
      ${floor.map((node) => nodeHtml(node,
        node.done ? "done" : reachable.has(node.id) ? "reachable" :
        node.id === state.currentNodeId ? "current" : "locked")).join("")}
    </div>`).join("");
  return `
  <main class="screen" style="padding-top:6px">
    <h1 class="screen-title" style="font-size:29px">The Tower Route — 9 Floors to the Boss</h1>
    <p class="screen-sub" style="margin:2px 0 8px;font-size:16px">${escapeHtml(state.message || "Choose a glowing room.")}</p>
    <div class="map-wrap"><div class="map-floors">${floors}</div></div>
  </main>`;
}

function battleHtml() {
  const battle = state.battle;
  const node = state.battleNode;
  const targeting = state.selectedHand !== null;
  const hand = battle.hand.map((instance, i) => {
    const card = resolveCard(instance);
    return cardHtml(instance, {
      index: i, keyHint: i + 1, action: "play-card",
      playable: card.cost <= battle.energy && !battle.over,
      selected: state.selectedHand === i,
    });
  }).join("");
  const enemies = battle.enemies.map((enemy, i) => enemyHtml(enemy, i, targeting)).join("");
  const banner = node.type === "boss" ? `Floor ${node.floor} — BOSS: The Last Librarian`
    : node.type === "elite" ? `Floor ${node.floor} — Elite Battle · Turn ${battle.turn}`
    : `Floor ${node.floor} — Battle · Turn ${battle.turn}`;
  return `
  <div class="battle-layout">
    <main class="battle-main">
      <section class="arena">
        <div class="arena-banner">${banner}</div>
        <div class="hero">
          ${playerSvg()}
          <div class="hero-name">The Archivist</div>
          <div class="hpbar"><div class="hpfill" style="width:${Math.round((state.player.hp / state.player.maxHp) * 100)}%"></div>
            <span>${state.player.hp} / ${state.player.maxHp} HP</span></div>
          ${statusChips([["Block", battle.playerBlock, "chip-block"], ["Strength", battle.playerStrength, "chip-str"],
            ["Thorns", battle.playerThorns, "chip-poison"], ["Poison", battle.playerPoison, "chip-poison"],
            ["Burn", battle.playerBurn, "chip-burn"], ["Weak", battle.playerWeak, "chip-weak"]])}
        </div>
        <div class="enemies">${enemies}</div>
      </section>
      <div class="battle-bar">
        <div class="energy-orb" title="Energy: spend it to play cards">
          <span class="energy-num">${battle.energy}/${battle.maxEnergy}</span><span class="energy-word">Energy</span>
        </div>
        <div class="pile"><div class="pile-count">${battle.drawPile.length}</div>Draw pile</div>
        <div class="battle-log">${battle.log.map((line) => `<div>${line}</div>`).join("")}</div>
        <div class="pile discard"><div class="pile-count">${battle.discardPile.length}</div>Discard</div>
        <button class="end-turn" data-action="end-turn" ${battle.over ? "disabled" : ""}>End Turn (E)</button>
      </div>
      <div class="target-hint">${targeting ? "Choose a target — click a glowing enemy (Esc to cancel)" : escapeHtml(state.message || "")}</div>
      <section class="hand" aria-label="Your hand of cards">${hand || "<p style='font-size:18px'>Hand empty — End Turn to draw again.</p>"}</section>
    </main>
    <aside>${routeStripHtml(state.floors, node.floor)}</aside>
  </div>`;
}

function rewardHtml() {
  const reward = state.reward;
  const cards = reward.cards.map((id, i) =>
    cardHtml(makeCardInstance(id), { index: i, action: "pick-reward" })).join("");
  return `
  <main class="screen">
    <h1 class="screen-title">Victory!</h1>
    <p class="screen-sub">You win <b>${reward.gold} gold</b>${reward.relic ? ` and the relic <b>${escapeHtml(reward.relic.name)}</b> (${escapeHtml(reward.relic.text)})` : ""}.
      Draft <b>1 card</b> into your deck (${state.deck.length} cards now) — or skip to stay lean.</p>
    <div class="choice-row">${cards}</div>
    <p style="margin-top:16px"><button class="small-btn" data-action="skip-reward" style="font-size:17px;padding:11px 24px">Skip card, take 15 gold</button></p>
    <p class="screen-sub" style="font-size:15px;margin:14px 0 8px">Your deck so far — draft toward a plan: Burn, Poison, Block, or raw damage.</p>
    <div class="chips" style="max-width:900px">${state.deck.map((instance) => {
      const c = resolveCard(instance);
      return `<span class="chip" style="background:${c.hue}">${escapeHtml(c.displayName)} (${c.cost})</span>`;
    }).join("")}</div>
  </main>`;
}

function restHtml() {
  if (state.restMode === "upgrade") {
    const candidates = state.deck.map((instance, i) => ({ instance, i })).filter(({ instance }) => !instance.upgraded);
    return `
    <main class="screen">
      <h1 class="screen-title">Upgrade a Card</h1>
      <p class="screen-sub">Choose one card to upgrade for the rest of the run.</p>
      <div class="deck-grid">${candidates.map(({ instance, i }) =>
        cardHtml(instance, { index: i, action: "upgrade-card", small: true })).join("")}</div>
      <p><button class="small-btn" data-action="rest-back">Back</button></p>
    </main>`;
  }
  const healAmount = Math.round(state.player.maxHp * 0.3);
  return `
  <main class="screen">
    <h1 class="screen-title">A Quiet Reading Nook</h1>
    <p class="screen-sub">Dust, lamplight, and a moment to breathe. Floor ${state.battleNode.floor} rest room.</p>
    <div class="choice-row">
      <div class="choice-panel">${iconSvg("moon", 44)}<h3>Rest</h3>
        <p>Heal <b>${healAmount} HP</b> (30% of max). You are at ${state.player.hp} / ${state.player.maxHp}.</p>
        <button class="big-btn" data-action="rest-heal">Heal ${healAmount}</button></div>
      <div class="choice-panel">${iconSvg("star", 44)}<h3>Study</h3>
        <p>Upgrade one card in your deck. Upgraded cards hit harder, block more, draw deeper.</p>
        <button class="big-btn" data-action="rest-upgrade">Upgrade a Card</button></div>
    </div>
  </main>`;
}

function shopHtml() {
  const shop = state.shop;
  if (shop.removeMode) {
    return `
    <main class="screen">
      <h1 class="screen-title">Remove a Card — 50 gold</h1>
      <p class="screen-sub">A smaller deck draws its best cards more often. Choose one card to burn.</p>
      <div class="deck-grid">${state.deck.map((instance, i) =>
        cardHtml(instance, { index: i, action: "remove-card", small: true })).join("")}</div>
      <p><button class="small-btn" data-action="shop-back">Back to shop</button></p>
    </main>`;
  }
  const items = shop.items.map((item, i) => item.sold
    ? `<div class="choice-panel" style="width:170px;opacity:.45"><h3>Sold</h3><p>${escapeHtml(cardById(item.id).name)}</p></div>`
    : cardHtml(makeCardInstance(item.id), { index: i, action: "buy-card", price: item.price, playable: state.gold >= item.price })).join("");
  return `
  <main class="screen">
    <h1 class="screen-title">The Marginalia Market</h1>
    <p class="screen-sub">“Cards, cures, and quiet removals,” whispers the shopkeeper. You have <b>${state.gold} gold</b>.</p>
    <div class="choice-row">${items}</div>
    <div class="choice-row" style="margin-top:18px">
      <button class="small-btn" data-action="shop-heal" ${shop.healed || state.gold < 40 ? "disabled" : ""} style="font-size:16px;padding:11px 20px">
        Heal 25 HP — 40 gold${shop.healed ? " (done)" : ""}</button>
      <button class="small-btn" data-action="shop-remove" ${shop.removed || state.gold < 50 ? "disabled" : ""} style="font-size:16px;padding:11px 20px">
        Remove a card — 50 gold${shop.removed ? " (done)" : ""}</button>
      <button class="big-btn" data-action="leave-room" style="font-size:18px;padding:12px 30px">Leave Shop</button>
    </div>
    <p class="screen-sub" style="font-size:15px">${escapeHtml(state.message || "")}</p>
  </main>`;
}

function eventHtml() {
  const event = state.event;
  return `
  <main class="screen">
    <h1 class="screen-title">${escapeHtml(event.title)}</h1>
    <p class="screen-sub">${escapeHtml(event.text)}</p>
    <div class="choice-row">
      ${event.choices.map((choice, i) => `
        <div class="choice-panel"><h3>${escapeHtml(choice.label)}</h3><p>${escapeHtml(choice.detail)}</p>
        <button class="big-btn" data-action="event-choice" data-index="${i}" style="font-size:17px">Choose</button></div>`).join("")}
    </div>
  </main>`;
}

function endHtml(won) {
  const s = state.stats;
  return `
  <main class="screen">
    <h1 class="screen-title">${won ? "The Archive Is Saved!" : "The Ink Claims You"}</h1>
    <p class="screen-sub">${won
      ? "The Last Librarian closes with a sigh, and the flood recedes floor by floor. Your deck — every drafted card — becomes the new catalogue."
      : `You fell on Floor ${state.currentFloor}. The tower reshuffles its rooms, as towers do. Draft differently, read the intents, climb again.`}</p>
    <div class="help-grid" style="grid-template-columns:repeat(4,1fr);max-width:880px">
      <div class="help-card"><b>${s.battlesWon}</b>Battles won</div>
      <div class="help-card"><b>${state.deck.length} cards</b>Final deck size</div>
      <div class="help-card"><b>${s.cardsPlayed}</b>Cards played</div>
      <div class="help-card"><b>${s.damageDealt}</b>Damage dealt</div>
    </div>
    <button class="big-btn" data-action="new-run">Climb Again</button>
  </main>`;
}

function deckModalHtml() {
  if (!state.showDeck) return "";
  const sorted = [...state.deck].sort((a, b) => resolveCard(a).cost - resolveCard(b).cost || a.id.localeCompare(b.id));
  return `
  <div class="modal-backdrop" data-action="toggle-deck">
    <div class="modal">
      <h2>Your Deck — ${state.deck.length} cards (click anywhere to close)</h2>
      <div class="deck-grid">${sorted.map((instance) => cardHtml(instance, { small: true, action: "toggle-deck" })).join("")}</div>
    </div>
  </div>`;
}

function render() {
  const app = document.getElementById("app");
  const screens = {
    title: titleHtml, map: mapHtml, battle: battleHtml, reward: rewardHtml,
    rest: restHtml, shop: shopHtml, event: eventHtml,
    win: () => endHtml(true), lose: () => endHtml(false),
  };
  app.innerHTML = topbarHtml() + (screens[state.screen] || titleHtml)() +
    `<div class="footer-hint">Ember Archive · Click cards or press 1-9 · E / Space ends turn · D views deck · Esc cancels</div>` +
    deckModalHtml();
}

// ---------- staged screenshot states (?shot=1..4) ----------

function stageRichRun() {
  rng = mulberry32(20261212);
  newRun();
  state.player = { hp: 58, maxHp: 82 };
  state.gold = 137;
  state.deck = [
    "ink-slash", "ink-slash", "paper-guard", "paper-guard", "margin-note", "ember-mark",
    "twin-quills", "wax-seal", "venom-ink", "candlelight", "sweeping-shelf", "red-pen",
    "glass-storm", "kindled-fury", "iron-binding", "final-chapter",
  ].map((id, i) => makeCardInstance(id, i === 10));
  state.relics = [RELICS[0], RELICS[2], RELICS[3]];
  for (const floor of state.floors.slice(0, 3)) floor[1].done = true;
  state.currentNodeId = state.floors[2][1].id;
  state.currentFloor = 4;
}

function stageShot(which) {
  stageRichRun();
  if (which === "2") {
    state.floors[3][1].done = true;
    state.currentNodeId = state.floors[3][1].id;
    state.currentFloor = 5;
    state.message = "Floor 4 cleared. Glowing Floor 5 rooms are reachable — Elite for a relic, or a safer Battle. Boss on Floor 9.";
    state.screen = "map";
    return;
  }
  state.message = "";
  if (which === "3") {
    state.currentFloor = 5;
    state.reward = { node: state.floors[4][1], gold: 46, relic: RELICS[6],
      cards: ["burning-archive", "perfect-index", "feast-of-pages"] };
    state.screen = "reward";
    return;
  }
  const node = which === "4" ? state.floors[8][0] : state.floors[3][1];
  node.type = which === "4" ? "boss" : "battle";
  state.currentFloor = node.floor;
  state.battleNode = node;
  const deckCopy = [...state.deck];
  state.battle = createBattle(deckCopy, which === "4" ? ["the-last-librarian"] : ["index-knight", "candle-wraith"], rng, node.floor);
  const battle = state.battle;
  if (which === "4") {
    battle.enemies[0].hp = 96;
    battle.enemies[0].block = 12;
    battle.enemies[0].burn = 5;
    battle.enemies[0].intentIndex = 2; // Attack 9 x 3
    battle.hand = ["final-chapter", "iron-binding", "twin-quills", "candlelight", "ember-mark"]
      .map((id) => makeCardInstance(id, id === "iron-binding"));
    battle.energy = 3;
    battle.playerBlock = 14;
    battle.playerStrength = 2;
    battle.turn = 4;
    state.player.hp = 41;
    battle.log = ["<b>Final Chapter</b> is in hand. The Librarian intends <b>Attack 9 x 3</b>.",
      "Block 14 + Iron Binding covers two hits. Burn ticks for 5."];
  } else {
    battle.enemies[0].hp = 34;
    battle.enemies[0].poison = 4;
    battle.enemies[0].intentIndex = 0; // Attack 12
    battle.enemies[1].hp = 19;
    battle.enemies[1].burn = 3;
    battle.enemies[1].vulnerable = 1;
    battle.enemies[1].intentIndex = 2; // Attack 6 x 2
    battle.hand = ["twin-quills", "margin-note", "sweeping-shelf", "wax-seal", "venom-ink"]
      .map((id) => makeCardInstance(id, id === "sweeping-shelf"));
    battle.energy = 2;
    battle.playerBlock = 9;
    battle.playerStrength = 1;
    battle.turn = 3;
    battle.log = ["<b>Venom Ink</b> poisons the Index Knight. Intents: <b>Attack 12</b> and <b>Attack 6 x 2</b>.",
      "Block 9 is up. Sweeping Shelf+ hits both enemies."];
  }
  battle.drawPile = deckCopy.slice(0, 7);
  battle.discardPile = deckCopy.slice(7, 11);
  state.screen = "battle";
}

// ---------- input ----------

document.getElementById("app").addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const index = Number(el.dataset.index);
  if (action === "new-run") { sound.playClickSound(); newRun(); render(); }
  else if (action === "toggle-sound") { sound.setMuted(!sound.isMuted()); render(); }
  else if (action === "toggle-deck") { state.showDeck = !state.showDeck; render(); }
  else if (action === "enter-node") enterNode(el.dataset.id);
  else if (action === "play-card") tryPlayCard(index);
  else if (action === "target-enemy") {
    if (state.selectedHand !== null) {
      const living = livingEnemies(state.battle);
      const target = state.battle.enemies[index];
      const livingIndex = living.indexOf(target);
      if (livingIndex >= 0) tryPlayCard(state.selectedHand, livingIndex);
    }
  }
  else if (action === "end-turn") endTurn();
  else if (action === "pick-reward") chooseReward(state.reward.cards[index]);
  else if (action === "skip-reward") chooseReward(null);
  else if (action === "rest-heal") {
    const healed = healPlayer(Math.round(state.player.maxHp * 0.3));
    sound.playHealSound();
    finishRoom(`You rest and heal ${healed} HP (${state.player.hp}/${state.player.maxHp}). Choose the next room.`);
  }
  else if (action === "rest-upgrade") { state.restMode = "upgrade"; render(); }
  else if (action === "rest-back") { state.restMode = null; render(); }
  else if (action === "upgrade-card") {
    state.deck[index].upgraded = true;
    sound.playHealSound();
    finishRoom(`${cardById(state.deck[index].id).name}+ is ready. Choose the next room.`);
  }
  else if (action === "buy-card") {
    const item = state.shop.items[index];
    if (!item.sold && state.gold >= item.price) {
      state.gold -= item.price;
      item.sold = true;
      state.deck.push(makeCardInstance(item.id));
      state.message = `${cardById(item.id).name} added to your deck (${state.deck.length} cards).`;
      sound.playCoinSound();
    } else state.message = "Not enough gold for that card.";
    render();
  }
  else if (action === "shop-heal") {
    if (!state.shop.healed && state.gold >= 40) {
      state.gold -= 40; state.shop.healed = true;
      state.message = `The shopkeeper's tonic heals ${healPlayer(25)} HP.`;
      sound.playHealSound();
    }
    render();
  }
  else if (action === "shop-remove") { state.shop.removeMode = true; render(); }
  else if (action === "shop-back") { state.shop.removeMode = false; render(); }
  else if (action === "remove-card") {
    if (state.gold >= 50 && state.deck.length > 5) {
      const [removed] = state.deck.splice(index, 1);
      state.gold -= 50;
      state.shop.removed = true;
      state.shop.removeMode = false;
      state.message = `${cardById(removed.id).name} burns away. Deck: ${state.deck.length} cards.`;
      sound.playCoinSound();
    }
    render();
  }
  else if (action === "leave-room") finishRoom("You leave the market lighter of purse, heavier of deck. Choose the next room.");
  else if (action === "event-choice") applyEventChoice(index);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    state.selectedHand = null;
    state.showDeck = false;
    render();
    return;
  }
  if (event.key.toLowerCase() === "d") { state.showDeck = !state.showDeck; render(); return; }
  if (state.screen !== "battle") return;
  if (/^[1-9]$/.test(event.key)) tryPlayCard(Number(event.key) - 1);
  else if (event.key.toLowerCase() === "e" || event.key === " ") { event.preventDefault(); endTurn(); }
});

if (shotMode) stageShot(shotMode);
render();
