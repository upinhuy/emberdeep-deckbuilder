// Input: mouse clicks and keyboard, translated into game actions. Click a
// card to select it, click an enemy to play it on that enemy; End Turn (or
// Space) ends the turn; on the map, click a glowing node; 1-9 select cards.

import { FIELD } from './config.js';
import { handCardRect, enemyRect, END_TURN_RECT, rewardCardRect, restButtonRect } from './render.js';
import { SCREEN_TITLE, SCREEN_MAP, SCREEN_COMBAT, SCREEN_REWARD, SCREEN_REST, SCREEN_TREASURE, SCREEN_VICTORY, SCREEN_DEFEAT, enterNode, finishCombat, loseRun, takeReward, restHeal, restUpgrade, leaveRest, leaveTreasure, nodeAt } from './run.js';
import { playCard, endPlayerTurn } from './combat.js';
import { clickSound, playCardSound, turnSound, winSound, loseSound } from './audio.js';

export function createInput(canvas, run, hooks) {
  let scaleX = 1;
  let scaleY = 1;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    scaleX = FIELD.width / rect.width;
    scaleY = FIELD.height / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  function inside(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function combatClick(point) {
    const combat = run.combat;
    if (!combat) return;
    if (combat.over) {
      clickSound();
      if (combat.won) finishCombat(run);
      else loseRun(run);
      return;
    }
    if (inside(point, END_TURN_RECT)) {
      turnSound();
      endPlayerTurn(run, combat);
      if (combat.over && !combat.won) loseRun(run);
      return;
    }
    // Click an enemy: play the selected card on it, or select it as target.
    for (let i = 0; i < combat.enemies.length; i += 1) {
      const enemy = combat.enemies[i];
      if (enemy.dead) continue;
      if (inside(point, enemyRect(i))) {
        if (combat.selectedCard >= 0) {
          const played = playCard(run, combat, combat.selectedCard, i);
          if (played) {
            playCardSound();
            run.cardsPlayed += 1;
            if (combat.over) {
              if (combat.won) winSound();
              else loseSound();
            }
          }
        }
        return;
      }
    }
    // Click a card in hand to select it; a card that needs no target plays at once.
    for (let i = 0; i < combat.hand.length; i += 1) {
      if (inside(point, handCardRect(i, combat.hand.length))) {
        const cardId = combat.hand[i];
        const needsTarget = !['lanternGuard', 'braceLantern', 'deepBreath', 'stokeFlame', 'emberHeart', 'thickWick'].includes(cardId.replace(/\+$/, ''));
        if (combat.selectedCard === i) {
          if (!needsTarget && playCard(run, combat, i, -1)) {
            playCardSound();
            run.cardsPlayed += 1;
          } else {
            combat.selectedCard = -1;
          }
        } else {
          combat.selectedCard = i;
          clickSound();
          if (!needsTarget) {
            // Single click plays a no-target card straight away.
            if (playCard(run, combat, i, -1)) {
              playCardSound();
              run.cardsPlayed += 1;
            }
          }
        }
        return;
      }
    }
    combat.selectedCard = -1;
  }

  function mapClick(point) {
    const node = nodeAt(run, point.x, point.y);
    if (node) {
      clickSound();
      enterNode(run, node);
    }
  }

  function rewardClick(point) {
    for (let i = 0; i < run.reward.choices.length; i += 1) {
      if (inside(point, rewardCardRect(i))) {
        clickSound();
        takeReward(run, run.reward.choices[i]);
        return;
      }
    }
    if (point.x >= 540 && point.x <= 740 && point.y >= 600 && point.y <= 652) {
      clickSound();
      takeReward(run, null);
    }
  }

  function restClick(point) {
    for (let i = 0; i < 3; i += 1) {
      if (inside(point, restButtonRect(i))) {
        clickSound();
        if (i === 0) restHeal(run);
        else if (i === 1) {
          const attacks = [...run.deck.drawPile, ...run.deck.discardPile].filter((id) => id.startsWith('emberStrike') || id.startsWith('heavySwing') || id.startsWith('kindlingSlash'));
          if (attacks.length > 0) restUpgrade(run, attacks[0]);
          leaveRest(run);
        } else {
          const idx = run.deck.drawPile.findIndex((id) => id === 'emberStrike');
          if (idx >= 0) run.deck.drawPile.splice(idx, 1);
          leaveRest(run);
        }
        return;
      }
    }
  }

  canvas.addEventListener('click', (event) => {
    const point = toLogical(event);
    if (run.screen === SCREEN_TITLE) { clickSound(); hooks.startRun(); }
    else if (run.screen === SCREEN_MAP) mapClick(point);
    else if (run.screen === SCREEN_COMBAT) combatClick(point);
    else if (run.screen === SCREEN_REWARD) rewardClick(point);
    else if (run.screen === SCREEN_REST) restClick(point);
    else if (run.screen === SCREEN_TREASURE) { clickSound(); leaveTreasure(run); }
    else if (run.screen === SCREEN_VICTORY || run.screen === SCREEN_DEFEAT) hooks.restart();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (run.screen === SCREEN_TITLE && (key === ' ' || key === 'Enter')) { event.preventDefault(); hooks.startRun(); return; }
    if ((run.screen === SCREEN_VICTORY || run.screen === SCREEN_DEFEAT) && (key === 'r' || key === 'R')) { hooks.restart(); return; }
    if (run.screen === SCREEN_COMBAT) {
      const combat = run.combat;
      if (!combat) return;
      if (key === ' ' || key.toLowerCase() === 'e') {
        event.preventDefault();
        if (!combat.over) {
          turnSound();
          endPlayerTurn(run, combat);
          if (combat.over && !combat.won) loseRun(run);
        }
        return;
      }
      const num = Number.parseInt(key, 10);
      if (num >= 1 && num <= 9 && combat.hand[num - 1]) {
        combat.selectedCard = num - 1;
        clickSound();
      }
    }
    if (run.screen === SCREEN_REWARD) {
      const num = Number.parseInt(key, 10);
      if (num >= 1 && num <= 3 && run.reward.choices[num - 1]) takeReward(run, run.reward.choices[num - 1]);
      else if (key === '0') takeReward(run, null);
    }
    if (run.screen === SCREEN_REST) {
      if (key === '1') restHeal(run);
      else if (key === '2') { const a = run.deck.drawPile.find((id) => id.startsWith('emberStrike')); if (a) restUpgrade(run, a); leaveRest(run); }
      else if (key === '3') { const i = run.deck.drawPile.findIndex((id) => id === 'emberStrike'); if (i >= 0) run.deck.drawPile.splice(i, 1); leaveRest(run); }
    }
    if (run.screen === SCREEN_TREASURE && (key === ' ' || key === 'Enter')) leaveTreasure(run);
  });
}
