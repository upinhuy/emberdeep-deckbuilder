// Combat: one turn at a time. Energy, drawing, playing a card, enemy
// intents firing, Burn ticking, Weak and Vulnerable shaping damage. The
// combat state is plain data so the renderer, the input handler and the
// screenshot autopilot all read the same truth.

import { COMBAT, PLAYER } from './config.js';
import { cardById } from './cards.js';
import { advanceIntent, enemyIntent, INTENT_ATTACK, INTENT_BLOCK, INTENT_BUFF, INTENT_DEBUFF } from './enemies.js';
import { discardHand, drawCards } from './deck.js';

export function createCombat(run, enemies) {
  const combat = {
    enemies,
    hand: [],
    energy: PLAYER.energyPerTurn,
    turn: 1,
    playerBlock: 0,
    playerStrength: 0,
    playerWeak: 0,
    playerVulnerable: 0,
    burnAura: 0,
    blockPerTurn: 0,
    floaters: [],
    log: [],
    over: false,
    won: false,
    selectedCard: -1,
  };
  for (const enemy of enemies) enemy.intent = enemyIntent(enemy);
  startPlayerTurn(run, combat);
  return combat;
}

/** Damage after Strength, Weak and Vulnerable; never below 0. */
export function outgoingDamage(base, attackerStrength, attackerWeak, targetVulnerable) {
  let value = base + attackerStrength;
  if (attackerWeak > 0) value = Math.floor(value * COMBAT.weakFactor);
  if (targetVulnerable > 0) value = Math.floor(value * COMBAT.vulnerableFactor);
  return Math.max(0, value);
}

function addFloater(combat, x, y, text, color) {
  // Stagger stacked numbers so they never print on top of each other.
  const offset = (combat.floaters.length % 4) * 26;
  combat.floaters.push({ x, y: y - offset, text, color, life: 1 });
}

export function enemyCenter(index) {
  return { x: 470 + index * 340, y: 300 };
}

export function startPlayerTurn(run, combat) {
  combat.energy = PLAYER.energyPerTurn;
  combat.playerBlock = 0;
  if (combat.blockPerTurn > 0) combat.playerBlock += combat.blockPerTurn;
  if (combat.burnAura > 0) {
    for (const enemy of combat.enemies) {
      if (!enemy.dead) {
        enemy.burn += combat.burnAura;
        addFloater(combat, enemyCenter(combat.enemies.indexOf(enemy)).x, 210, `BURN +${combat.burnAura}`, '#ff7a2f');
      }
    }
  }
  drawCards(run.deck, combat.hand, PLAYER.drawPerTurn, run.random);
  combat.log.push(`Turn ${combat.turn}: drew ${PLAYER.drawPerTurn} cards.`);
}

/** Can the player play `cardId` right now? Returns a reason or null. */
export function playBlocker(run, combat, cardId) {
  const card = cardById(cardId);
  if (!card) return 'Unknown card.';
  if (combat.energy < card.cost) return 'Not enough energy.';
  return null;
}

/**
 * Play the card at `handIndex` on enemy `targetIndex` (-1 when the card needs
 * no target). Returns true when the card was played.
 */
export function playCard(run, combat, handIndex, targetIndex) {
  const cardId = combat.hand[handIndex];
  if (cardId === undefined) return false;
  const card = cardById(cardId);
  if (playBlocker(run, combat, cardId)) return false;
  const target = targetIndex >= 0 ? combat.enemies[targetIndex] : null;
  const needsTarget = card.damage !== undefined || card.burn !== undefined || card.doubleBurn || card.weak || card.vulnerable;
  if (needsTarget && (!target || target.dead)) return false;

  combat.energy -= card.cost;
  const played = combat.hand.splice(handIndex, 1)[0];
  run.deck.discardPile.push(played);
  combat.selectedCard = -1;

  if (card.strength) {
    combat.playerStrength += card.strength;
    addFloater(combat, 300, 380, `STR +${card.strength}`, '#f2c94c');
  }
  if (card.burnAura) combat.burnAura += card.burnAura;
  if (card.blockPerTurn) combat.blockPerTurn += card.blockPerTurn;
  if (card.block) {
    combat.playerBlock += card.block;
    addFloater(combat, 300, 380, `BLOCK +${card.block}`, '#5aa9e6');
  }
  if (card.draw) drawCards(run.deck, combat.hand, card.draw, run.random);

  const hitOne = (enemy, index) => {
    const center = enemyCenter(index);
    if (card.damage !== undefined) {
      let damage = card.damage;
      if (card.bonusVsBurning && enemy.burn > 0) damage += card.bonusVsBurning;
      damage = outgoingDamage(damage, combat.playerStrength, combat.playerWeak, enemy.vulnerable);
      const absorbed = Math.min(enemy.block, damage);
      enemy.block -= absorbed;
      enemy.hp -= (damage - absorbed);
      addFloater(combat, center.x, center.y - 60, `-${damage}`, '#ffd23e');
      if (card.healIfBurning && enemy.burn > 0) {
        run.hp = Math.min(run.maxHp, run.hp + card.healIfBurning);
        addFloater(combat, 300, 380, `+${card.healIfBurning} HP`, '#7fb069');
      }
      if (enemy.hp <= 0) {
        enemy.dead = true;
        enemy.hp = 0;
        addFloater(combat, center.x, center.y - 90, 'DEFEATED', '#e5534b');
      }
    }
    if (card.burn) {
      enemy.burn += card.burn;
      addFloater(combat, center.x, center.y - 30, `BURN +${card.burn}`, '#ff7a2f');
    }
    if (card.doubleBurn) {
      enemy.burn *= 2;
      addFloater(combat, center.x, center.y - 30, `BURN x2 = ${enemy.burn}`, '#ff7a2f');
    }
    if (card.weak) enemy.weak += card.weak;
    if (card.vulnerable) enemy.vulnerable += card.vulnerable;
  };

  if (card.hitsAll) {
    combat.enemies.forEach((enemy, index) => { if (!enemy.dead) hitOne(enemy, index); });
  } else if (target) {
    hitOne(target, targetIndex);
  }
  combat.log.push(`Played ${card.name}.`);
  checkCombatEnd(run, combat);
  return true;
}

function checkCombatEnd(run, combat) {
  if (combat.enemies.every((enemy) => enemy.dead)) {
    combat.over = true;
    combat.won = true;
  }
}

/** End the player's turn: Burn ticks, then every living enemy acts. */
export function endPlayerTurn(run, combat) {
  if (combat.over) return;
  discardHand(run.deck, combat.hand);
  combat.enemies.forEach((enemy, index) => {
    if (enemy.dead) return;
    const center = enemyCenter(index);
    if (enemy.burn > 0) {
      const tick = enemy.burn * COMBAT.burnTick;
      const absorbed = Math.min(enemy.block, tick);
      enemy.block -= absorbed;
      enemy.hp -= (tick - absorbed);
      addFloater(combat, center.x, center.y - 60, `BURN -${tick}`, '#ff7a2f');
      if (enemy.hp <= 0) { enemy.dead = true; enemy.hp = 0; }
    }
  });
  checkCombatEnd(run, combat);
  if (combat.over) return;
  for (let i = 0; i < combat.enemies.length; i += 1) {
    const enemy = combat.enemies[i];
    if (enemy.dead) continue;
    const intent = enemy.intent;
    const center = enemyCenter(i);
    if (intent.kind === INTENT_ATTACK) {
      const damage = outgoingDamage(intent.value, enemy.strength, enemy.weak, run.vulnerable || 0);
      const absorbed = Math.min(combat.playerBlock, damage);
      combat.playerBlock -= absorbed;
      run.hp -= (damage - absorbed);
      addFloater(combat, 300, 380, `-${damage - absorbed}`, '#e5534b');
      combat.log.push(`${enemy.name} hits for ${damage}.`);
    } else if (intent.kind === INTENT_BLOCK) {
      enemy.block += intent.value;
      addFloater(combat, center.x, center.y - 60, `BLOCK +${intent.value}`, '#5aa9e6');
    } else if (intent.kind === INTENT_BUFF) {
      enemy.strength += intent.value;
      addFloater(combat, center.x, center.y - 60, `STR +${intent.value}`, '#f2c94c');
    } else if (intent.kind === INTENT_DEBUFF) {
      if (intent.status === 'weak') { combat.playerWeak += intent.value; addFloater(combat, 300, 380, 'WEAK', '#b3a284'); }
      else if (intent.status === 'vulnerable') { run.vulnerable = (run.vulnerable || 0) + intent.value; addFloater(combat, 300, 380, 'VULNERABLE', '#b3a284'); }
      else if (intent.status === 'burn') { run.burn = (run.burn || 0) + intent.value; }
    }
    advanceIntent(enemy);
  }
  if (run.burn > 0) {
    run.hp -= run.burn * COMBAT.burnTick;
    run.burn = 0;
  }
  if (run.hp <= 0) {
    run.hp = 0;
    combat.over = true;
    combat.won = false;
    return;
  }
  combat.turn += 1;
  combat.playerWeak = Math.max(0, combat.playerWeak - 1);
  combat.enemies.forEach((enemy) => {
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  });
  startPlayerTurn(run, combat);
}

/** Fade damage numbers and the combat log's tail. */
export function tickFloaters(combat, dt) {
  for (const floater of combat.floaters) {
    floater.life -= dt * 0.7;
    floater.y -= dt * 24;
  }
  combat.floaters = combat.floaters.filter((f) => f.life > 0);
}
