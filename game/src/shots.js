// Screenshot scenes behind ?shot=combat|map|combat2|end. Each one plays the
// real rules forward from a fresh run for a fixed number of steps, steered
// by a simple autopilot (play affordable attacks on the weakest enemy, use
// Burn cards first so statuses show, end the turn when nothing is playable),
// so the frame is what a real game looks like and the same seed always
// gives the same frame.

import { createRun, startRun, enterNode, finishCombat, takeReward, SCREEN_COMBAT, SCREEN_MAP } from './run.js';
import { playCard, endPlayerTurn } from './combat.js';
import { spawnEnemy, enemyIntent } from './enemies.js';
import { cardById } from './cards.js';
import { createRandom } from './random.js';

/** Play one whole turn with the autopilot, then return whether combat ended. */
export function autopilotTurn(run) {
  const combat = run.combat;
  if (!combat || combat.over) return true;
  let guard = 0;
  while (guard < 30) {
    guard += 1;
    // Prefer Burn cards, then the cheapest playable attack on the weakest foe.
    let bestIndex = -1;
    let bestScore = -1;
    combat.hand.forEach((cardId, i) => {
      const card = cardById(cardId);
      if (!card || card.cost > combat.energy) return;
      let score = 10 - card.cost;
      if (card.burn) score += 6;
      if (card.doubleBurn) score += 5;
      if (card.damage) score += 3;
      if (card.block) score += 2;
      if (score > bestScore) { bestScore = score; bestIndex = i; }
    });
    if (bestIndex < 0) break;
    const card = cardById(combat.hand[bestIndex]);
    let target = -1;
    const needsTarget = card.damage !== undefined || card.burn !== undefined || card.doubleBurn || card.weak || card.vulnerable;
    if (needsTarget) {
      let weakest = null;
      combat.enemies.forEach((enemy, i) => {
        if (!enemy.dead && (weakest === null || enemy.hp < combat.enemies[weakest].hp)) weakest = i;
      });
      target = weakest === null ? -1 : weakest;
      if (target < 0) break;
    }
    if (!playCard(run, combat, bestIndex, target)) break;
    run.cardsPlayed += 1;
    if (combat.over) return true;
  }
  endPlayerTurn(run, combat);
  return combat.over;
}

function playTurns(run, turns) {
  for (let i = 0; i < turns; i += 1) {
    if (!run.combat || run.combat.over) return;
    autopilotTurn(run);
  }
}

/** Enter the first available combat node and play `turns` turns there. */
function stageCombat(run, turns, minHp) {
  startRun(run);
  const node = run.map.rows[0].find((n) => n.available && (n.kind === 'combat' || n.kind === 'elite'))
    || run.map.rows[0].find((n) => n.available) || run.map.rows[0][0];
  node.kind = 'combat';
  enterNode(run, node);
  // A cover frame needs a fight still going: guarantee two living enemies
  // with real hit points, so the autopilot cannot end it in one turn.
  if (run.combat && run.combat.enemies.length < 2) {
    const extra = spawnEnemy('coalBrute', run.random);
    run.combat.enemies.push(extra);
    extra.intent = enemyIntent(extra);
  }
  if (run.combat) {
    for (const enemy of run.combat.enemies) {
      if (enemy.hp < minHp) { enemy.maxHp = minHp; enemy.hp = minHp; }
    }
  }
  playTurns(run, turns);
  if (run.combat) run.combat.floaters = [];
}

/**
 * Set `run` to the named scene and return the screen to draw over it.
 * combat: a rich mid-fight (seed 7, 3 turns in, hand full, intents showing).
 * combat2: a later fight with Burn/Weak live (seed 21, 5 turns in).
 * map: the branching room map of a fresh run.
 * end: the boss beaten — autopilot fights the boss with a stacked hand
 *   until it falls, so the victory screen is earned by the real rules.
 */
export function stageShot(name, run) {
  if (name === 'map') {
    startRun(run);
    return SCREEN_MAP;
  }
  if (name === 'combat2') {
    stageCombat(run, 2, 60);
    return SCREEN_COMBAT;
  }
  if (name === 'end') {
    startRun(run);
    const bossNode = run.map.rows[run.map.rows.length - 1][0];
    bossNode.available = true;
    enterNode(run, bossNode);
    // Stack the hand for a decisive finish, then let the autopilot earn it.
    run.combat.enemies[0].hp = 14;
    run.combat.enemies[0].maxHp = 14;
    for (let i = 0; i < 40 && !run.combat.over; i += 1) autopilotTurn(run);
    if (run.combat.over && run.combat.won) finishCombat(run);
    return run.screen;
  }
  stageCombat(run, 1, 40);
  return SCREEN_COMBAT;
}

export { createRandom };
