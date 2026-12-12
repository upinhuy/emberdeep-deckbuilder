// Every enemy in Emberdeep, and the intents they telegraph. An intent is
// what an enemy will do on its next turn — attack for a number, block, apply
// a status, or buff itself — shown above the enemy before it happens, so the
// player plans around it instead of guessing. Each enemy cycles a pattern of
// intents; elites and the boss hit harder and mix in buffs.

export const INTENT_ATTACK = 'attack';
export const INTENT_BLOCK = 'block';
export const INTENT_BUFF = 'buff';
export const INTENT_DEBUFF = 'debuff';

export const ENEMIES = {
  sootRat: {
    id: 'sootRat', name: 'Soot Rat', hp: 16, gold: [8, 14],
    glyph: 'R', color: '#8a6d4b',
    pattern: [
      { kind: INTENT_ATTACK, value: 5 },
      { kind: INTENT_ATTACK, value: 6 },
      { kind: INTENT_BLOCK, value: 5 },
    ],
  },
  emberMite: {
    id: 'emberMite', name: 'Ember Mite', hp: 13, gold: [7, 12],
    glyph: 'M', color: '#ff7a2f',
    pattern: [
      { kind: INTENT_ATTACK, value: 4 },
      { kind: INTENT_DEBUFF, value: 1, status: 'weak' },
      { kind: INTENT_ATTACK, value: 7 },
    ],
  },
  dripWisp: {
    id: 'dripWisp', name: 'Drip Wisp', hp: 20, gold: [9, 15],
    glyph: 'W', color: '#5aa9e6',
    pattern: [
      { kind: INTENT_DEBUFF, value: 1, status: 'vulnerable' },
      { kind: INTENT_ATTACK, value: 6 },
      { kind: INTENT_BLOCK, value: 8 },
    ],
  },
  coalBrute: {
    id: 'coalBrute', name: 'Coal Brute', hp: 30, gold: [12, 20],
    glyph: 'B', color: '#4a4a55',
    pattern: [
      { kind: INTENT_ATTACK, value: 9 },
      { kind: INTENT_BLOCK, value: 10 },
      { kind: INTENT_ATTACK, value: 11 },
    ],
  },
  sparkImp: {
    id: 'sparkImp', name: 'Spark Imp', hp: 18, gold: [10, 16],
    glyph: 'I', color: '#e5534b',
    pattern: [
      { kind: INTENT_ATTACK, value: 5 },
      { kind: INTENT_ATTACK, value: 5 },
      { kind: INTENT_DEBUFF, value: 2, status: 'burn' },
    ],
  },
  mineWarden: {
    id: 'mineWarden', name: 'Mine Warden', hp: 46, gold: [25, 35], elite: true,
    glyph: 'W', color: '#c73e1d',
    pattern: [
      { kind: INTENT_ATTACK, value: 11 },
      { kind: INTENT_BUFF, value: 2, status: 'strength' },
      { kind: INTENT_ATTACK, value: 14 },
      { kind: INTENT_BLOCK, value: 12 },
    ],
  },
  floodKeeper: {
    id: 'floodKeeper', name: 'The Flood Keeper', hp: 68, gold: [40, 50], boss: true,
    glyph: 'K', color: '#8e2de2',
    pattern: [
      { kind: INTENT_ATTACK, value: 12 },
      { kind: INTENT_DEBUFF, value: 1, status: 'weak' },
      { kind: INTENT_ATTACK, value: 16 },
      { kind: INTENT_BUFF, value: 3, status: 'strength' },
      { kind: INTENT_ATTACK, value: 10 },
      { kind: INTENT_BLOCK, value: 15 },
    ],
  },
};

/** One live enemy: its stats, its pattern position and its current intent. */
export function spawnEnemy(defId, random) {
  const def = ENEMIES[defId];
  const jitter = def.boss || def.elite ? 0 : Math.floor(random() * 5);
  return {
    defId, name: def.name, glyph: def.glyph, color: def.color,
    maxHp: def.hp + jitter, hp: def.hp + jitter,
    block: 0, burn: 0, weak: 0, vulnerable: 0, strength: 0,
    patternIndex: Math.floor(random() * def.pattern.length),
    intent: null, dead: false,
    gold: def.gold[0] + Math.floor(random() * (def.gold[1] - def.gold[0] + 1)),
  };
}

export function enemyIntent(enemy) {
  const def = ENEMIES[enemy.defId];
  return def.pattern[enemy.patternIndex % def.pattern.length];
}

/** Advance an enemy to its next intent after it acts. */
export function advanceIntent(enemy) {
  enemy.patternIndex += 1;
  enemy.intent = enemyIntent(enemy);
}

/** Which enemies a room of `kind` on floor `floor` holds. */
export function encounterFor(kind, floor, random) {
  if (kind === 'boss') return [spawnEnemy('floodKeeper', random)];
  if (kind === 'elite') return [spawnEnemy('mineWarden', random)];
  const pool = floor <= 2
    ? ['sootRat', 'emberMite', 'dripWisp']
    : ['sootRat', 'emberMite', 'dripWisp', 'coalBrute', 'sparkImp'];
  const first = pool[Math.floor(random() * pool.length)];
  const list = [spawnEnemy(first, random)];
  if (floor >= 3 && random() < 0.6) {
    let second = pool[Math.floor(random() * pool.length)];
    if (second === first) second = pool[(pool.indexOf(first) + 1) % pool.length];
    list.push(spawnEnemy(second, random));
  }
  return list;
}

/** Short label for an intent bubble, e.g. "ATK 9" or "WEAK 1". */
export function intentLabel(intent) {
  if (!intent) return '';
  if (intent.kind === INTENT_ATTACK) return `ATK ${intent.value}`;
  if (intent.kind === INTENT_BLOCK) return `BLOCK ${intent.value}`;
  if (intent.kind === INTENT_BUFF) return `STR +${intent.value}`;
  if (intent.kind === INTENT_DEBUFF) return `${(intent.status || '').toUpperCase()} ${intent.value}`;
  return '';
}
