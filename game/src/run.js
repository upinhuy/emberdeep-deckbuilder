// The run: everything that lasts across rooms — hit points, gold, the deck,
// the map, relics, and the screen the player is looking at. A run is won by
// beating the boss on the map's last row, and lost when hit points reach 0.

import { PLAYER } from './config.js';
import { createDeck } from './deck.js';
import { createMap, nodeById, openNextNodes } from './map.js';
import { createCombat } from './combat.js';
import { encounterFor } from './enemies.js';
import { rewardChoices, startingDeck } from './cards.js';
import { pickOne } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_COMBAT = 'combat';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_TREASURE = 'treasure';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

export const RELICS = {
  brassLantern: { id: 'brassLantern', name: 'Brass Lantern', text: '+1 energy on turn 1 of each combat.' },
  emberShard: { id: 'emberShard', name: 'Ember Shard', text: 'Enemies start combat with 3 Burn.' },
  minersBoots: { id: 'minersBoots', name: "Miner's Boots", text: 'Heal 4 HP after every combat.' },
  sootCharm: { id: 'sootCharm', name: 'Soot Charm', text: 'Start each combat with 6 Block.' },
};

export function createRun(seed, random) {
  const run = {
    seed,
    random,
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    gold: PLAYER.startGold,
    deck: createDeck(startingDeck()),
    map: createMap(random),
    screen: SCREEN_TITLE,
    combat: null,
    reward: null,
    restNode: null,
    treasureNode: null,
    currentNode: null,
    relics: [],
    kills: 0,
    floorsCleared: 0,
    cardsPlayed: 0,
    result: null,
    vulnerable: 0,
    burn: 0,
  };
  return run;
}

export function startRun(run) {
  run.screen = SCREEN_MAP;
}

/** Enter the room at `node` (it must be available). */
export function enterNode(run, node) {
  node.visited = true;
  run.currentNode = node;
  if (node.kind === 'combat' || node.kind === 'elite' || node.kind === 'boss') {
    const enemies = encounterFor(node.kind, node.row + 1, run.random);
    if (run.relics.some((r) => r.id === 'emberShard')) {
      for (const enemy of enemies) enemy.burn += 3;
    }
    run.combat = createCombat(run, enemies);
    if (run.relics.some((r) => r.id === 'brassLantern')) run.combat.energy += 1;
    if (run.relics.some((r) => r.id === 'sootCharm')) run.combat.playerBlock += 6;
    run.screen = SCREEN_COMBAT;
  } else if (node.kind === 'rest') {
    run.restNode = node;
    run.screen = SCREEN_REST;
  } else if (node.kind === 'treasure') {
    run.treasureNode = node;
    run.gold += 40 + Math.floor(run.random() * 30);
    run.screen = SCREEN_TREASURE;
  }
}

/** After a combat is won: gold, kills, and either a reward or victory. */
export function finishCombat(run) {
  const combat = run.combat;
  if (!combat || !combat.won) return;
  run.kills += combat.enemies.length;
  run.floorsCleared += 1;
  run.gold += combat.enemies.reduce((sum, e) => sum + e.gold, 0);
  if (run.relics.some((r) => r.id === 'minersBoots')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const node = run.currentNode;
  if (node && node.kind === 'boss') {
    node.cleared = true;
    run.result = 'victory';
    run.screen = SCREEN_VICTORY;
    run.combat = null;
    return;
  }
  if (node) node.cleared = true;
  if (node && node.kind === 'elite') {
    const pool = Object.values(RELICS).filter((r) => !run.relics.some((x) => x.id === r.id));
    const relic = pickOne(run.random, pool);
    if (relic) run.relics.push(relic);
  }
  run.reward = { choices: rewardChoices(run.random), node };
  run.combat = null;
  run.screen = SCREEN_REWARD;
}

/** After a combat is lost: the run is over. */
export function loseRun(run) {
  if (run.currentNode) run.currentNode.cleared = true;
  run.result = 'defeat';
  run.screen = SCREEN_DEFEAT;
  run.combat = null;
}

/** Take a reward card (or skip) and return to the map. */
export function takeReward(run, cardId) {
  if (cardId) run.deck.drawPile.push(cardId);
  const node = run.reward ? run.reward.node : run.currentNode;
  run.reward = null;
  if (node) openNextNodes(run.map, node);
  run.screen = SCREEN_MAP;
}

/** Rest site: heal, or upgrade a card, or remove a card. */
export function restHeal(run) {
  run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
  leaveRest(run);
}

export function restUpgrade(run, cardId) {
  const deck = run.deck;
  const all = [deck.drawPile, deck.discardPile, deck.exhaustPile];
  for (const pile of all) {
    const i = pile.indexOf(cardId);
    if (i >= 0) { pile[i] = `${cardId}+`; return true; }
  }
  return false;
}

export function leaveRest(run) {
  const node = run.restNode || run.currentNode;
  run.restNode = null;
  if (node) {
    node.cleared = true;
    openNextNodes(run.map, node);
  }
  run.screen = SCREEN_MAP;
}

export function leaveTreasure(run) {
  const node = run.treasureNode || run.currentNode;
  run.treasureNode = null;
  if (node) {
    node.cleared = true;
    openNextNodes(run.map, node);
  }
  run.screen = SCREEN_MAP;
}

export function nodeAt(run, x, y) {
  for (const row of run.map.rows) {
    for (const node of row) {
      if (node.available && Math.hypot(node.x - x, node.y - y) < 34) return node;
    }
  }
  return null;
}
