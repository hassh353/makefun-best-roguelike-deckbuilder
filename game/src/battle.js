// Battle rules for Ember Archive: energy, hand, piles, block, intents,
// poison and burn. This module mutates plain state objects and returns
// event strings, so it can be unit-tested outside the browser.

import { resolveCard } from "./cards.js";
import { enemyById, currentIntent } from "./enemies.js";

export { currentIntent };

export function shufflePile(pile, rng) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

export function spawnEnemy(id, rng, floor = 1) {
  const def = enemyById(id);
  const span = def.hp[1] - def.hp[0];
  const depthBonus = def.id === "the-last-librarian" ? 0 : Math.max(0, floor - 4);
  const hp = def.hp[0] + Math.floor(rng() * (span + 1)) + depthBonus;
  return {
    id: def.id, name: def.name, kind: def.kind, body: def.body, accent: def.accent,
    scale: def.scale, blurb: def.blurb, pattern: def.pattern,
    hp, maxHp: hp, block: 0, strength: 0,
    poison: 0, burn: 0, vulnerable: 0, weak: 0,
    intentIndex: Math.floor(rng() * def.pattern.length),
    flash: 0,
  };
}

export function createBattle(deckInstances, enemyIds, rng, floor = 1) {
  return {
    drawPile: shufflePile([...deckInstances], rng),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies: enemyIds.map((id) => spawnEnemy(id, rng, floor)),
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    playerBlock: 0,
    playerStrength: 0,
    playerThorns: 0,
    playerPoison: 0,
    playerBurn: 0,
    playerWeak: 0,
    log: [],
    over: false,
    won: false,
  };
}

export function drawCards(battle, count, rng) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) break;
      battle.drawPile = shufflePile([...battle.discardPile], rng);
      battle.discardPile = [];
      battle.log.push("Discard pile shuffled into the deck.");
    }
    if (battle.hand.length >= 10) break;
    battle.hand.push(battle.drawPile.pop());
    drawn++;
  }
  return drawn;
}

export function startPlayerTurn(battle, rng, bonusDraw = 0, bonusEnergy = 0) {
  battle.playerBlock = 0;
  battle.energy = battle.maxEnergy + bonusEnergy;
  drawCards(battle, 5 + bonusDraw, rng);
}

function damageEnemy(battle, enemy, raw, events, label) {
  let amount = raw;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  events.push({ kind: "damage", target: enemy.name, amount: dealt, blocked, label });
  return dealt;
}

function damagePlayer(battle, player, raw, events, sourceName) {
  const blocked = Math.min(battle.playerBlock, raw);
  battle.playerBlock -= blocked;
  const dealt = raw - blocked;
  player.hp -= dealt;
  events.push({ kind: "playerDamage", target: "You", amount: dealt, blocked, label: sourceName });
  return dealt;
}

export function livingEnemies(battle) {
  return battle.enemies.filter((e) => e.hp > 0);
}

// Play the hand card at handIndex. targetIndex picks among living enemies
// for single-target cards; returns { ok, events } or { ok:false, reason }.
export function playCard(battle, player, handIndex, targetIndex, rng) {
  const instance = battle.hand[handIndex];
  if (!instance) return { ok: false, reason: "No such card." };
  const card = resolveCard(instance);
  if (card.cost > battle.energy) return { ok: false, reason: "Not enough Energy." };
  const living = livingEnemies(battle);
  let targets = [];
  if (card.target === "enemy") {
    const target = living[targetIndex ?? 0];
    if (!target) return { ok: false, reason: "Pick a target." };
    targets = [target];
  } else if (card.target === "all") {
    targets = living;
  }
  battle.energy -= card.cost;
  battle.hand.splice(handIndex, 1);
  const fx = card.fx;
  const events = [{ kind: "played", label: card.displayName }];
  const hits = fx.hits || 1;
  for (const enemy of targets) {
    if (fx.dmg) {
      for (let h = 0; h < hits; h++) {
        if (enemy.hp > 0) damageEnemy(battle, enemy, fx.dmg + battle.playerStrength, events, card.displayName);
      }
    }
    if (fx.poison) { enemy.poison += fx.poison; events.push({ kind: "status", target: enemy.name, amount: fx.poison, label: "Poison" }); }
    if (fx.burn) { enemy.burn += fx.burn; events.push({ kind: "status", target: enemy.name, amount: fx.burn, label: "Burn" }); }
    if (fx.vulnerable) { enemy.vulnerable += fx.vulnerable; events.push({ kind: "status", target: enemy.name, amount: fx.vulnerable, label: "Vulnerable" }); }
    if (fx.weak) { enemy.weak += fx.weak; events.push({ kind: "status", target: enemy.name, amount: fx.weak, label: "Weak" }); }
  }
  if (fx.block) { battle.playerBlock += fx.block; events.push({ kind: "block", amount: fx.block }); }
  if (fx.strength) { battle.playerStrength += fx.strength; events.push({ kind: "status", target: "You", amount: fx.strength, label: "Strength" }); }
  if (fx.thorns) { battle.playerThorns += fx.thorns; events.push({ kind: "status", target: "You", amount: fx.thorns, label: "Thorns" }); }
  if (fx.heal) {
    const healed = Math.min(player.maxHp - player.hp, fx.heal);
    player.hp += healed;
    events.push({ kind: "heal", amount: healed });
  }
  if (fx.energy) { battle.energy += fx.energy; events.push({ kind: "energy", amount: fx.energy }); }
  if (fx.draw) drawCards(battle, fx.draw, rng);
  if (fx.exhaust || card.type === "power") battle.exhaustPile.push(instance);
  else battle.discardPile.push(instance);
  checkBattleEnd(battle, player);
  return { ok: true, card, events };
}

export function checkBattleEnd(battle, player) {
  if (player.hp <= 0) {
    player.hp = 0;
    battle.over = true;
    battle.won = false;
  } else if (livingEnemies(battle).length === 0) {
    battle.over = true;
    battle.won = true;
  }
  return battle.over;
}

// End the player turn: discard the hand, tick poison/burn on enemies,
// then each living enemy performs its shown intent.
export function endPlayerTurn(battle, player, rng) {
  const events = [];
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  for (const enemy of livingEnemies(battle)) {
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      events.push({ kind: "damage", target: enemy.name, amount: enemy.poison, blocked: 0, label: "Poison" });
      enemy.poison = Math.max(0, enemy.poison - 1);
    }
    if (enemy.hp > 0 && enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      events.push({ kind: "damage", target: enemy.name, amount: enemy.burn, blocked: 0, label: "Burn" });
      enemy.burn = Math.floor(enemy.burn / 2);
    }
  }
  if (checkBattleEnd(battle, player)) return events;
  for (const enemy of livingEnemies(battle)) {
    enemy.block = 0;
    const intent = currentIntent(enemy);
    enemy.intentIndex++;
    if (intent.type === "attack") {
      let value = intent.value + enemy.strength;
      if (enemy.weak > 0) value = Math.floor(value * 0.75);
      if (battle.playerWeak > 0) value = value; // player Weak affects cards, not enemies
      for (let h = 0; h < (intent.hits || 1); h++) {
        damagePlayer(battle, player, value, events, enemy.name);
        if (battle.playerThorns > 0 && enemy.hp > 0) {
          enemy.hp -= battle.playerThorns;
          events.push({ kind: "damage", target: enemy.name, amount: battle.playerThorns, blocked: 0, label: "Thorns" });
        }
        if (player.hp <= 0) break;
      }
    } else if (intent.type === "defend") {
      enemy.block += intent.value;
      events.push({ kind: "enemyBlock", target: enemy.name, amount: intent.value });
    } else if (intent.type === "buff") {
      enemy.strength += intent.value;
      events.push({ kind: "status", target: enemy.name, amount: intent.value, label: "Strength" });
    } else if (intent.type === "poison") {
      battle.playerPoison += intent.value;
      events.push({ kind: "status", target: "You", amount: intent.value, label: "Poison" });
    } else if (intent.type === "burn") {
      battle.playerBurn += intent.value;
      events.push({ kind: "status", target: "You", amount: intent.value, label: "Burn" });
    } else if (intent.type === "weak") {
      battle.playerWeak += intent.value;
      events.push({ kind: "status", target: "You", amount: intent.value, label: "Weak" });
    }
    if (enemy.vulnerable > 0) enemy.vulnerable--;
    if (enemy.weak > 0) enemy.weak--;
    if (checkBattleEnd(battle, player)) return events;
  }
  // Player poison/burn tick at the start of the new turn, through block.
  battle.turn++;
  if (battle.playerPoison > 0) {
    player.hp -= battle.playerPoison;
    events.push({ kind: "playerDamage", target: "You", amount: battle.playerPoison, blocked: 0, label: "Poison" });
    battle.playerPoison = Math.max(0, battle.playerPoison - 1);
  }
  if (battle.playerBurn > 0) {
    player.hp -= battle.playerBurn;
    events.push({ kind: "playerDamage", target: "You", amount: battle.playerBurn, blocked: 0, label: "Burn" });
    battle.playerBurn = Math.floor(battle.playerBurn / 2);
  }
  if (battle.playerWeak > 0) battle.playerWeak--;
  if (checkBattleEnd(battle, player)) return events;
  startPlayerTurn(battle, rng);
  return events;
}
