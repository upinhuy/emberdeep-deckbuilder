// Every card in Emberdeep. A card is one plain object: id, name, type
// (attack | skill | power), cost, text shown on the card, and the effect the
// combat engine reads. Synergies are deliberate: Burn cards set enemies
// alight, Kindling cards hit Burning enemies harder, and Ember Bloom doubles
// the Burn already on a target — a hand that chains them is a plan.

export const CARD_TYPES = ['attack', 'skill', 'power'];

export const CARDS = {
  emberStrike: {
    id: 'emberStrike', name: 'Ember Strike', type: 'attack', cost: 1,
    text: 'Deal 7 damage.',
    damage: 7,
  },
  heavySwing: {
    id: 'heavySwing', name: 'Heavy Swing', type: 'attack', cost: 2,
    text: 'Deal 13 damage.',
    damage: 13,
  },
  kindlingSlash: {
    id: 'kindlingSlash', name: 'Kindling Slash', type: 'attack', cost: 1,
    text: 'Deal 5 damage. +6 if the target is Burning.',
    damage: 5, bonusVsBurning: 6,
  },
  sparkFan: {
    id: 'sparkFan', name: 'Spark Fan', type: 'attack', cost: 1,
    text: 'Deal 3 damage to ALL enemies.',
    damage: 3, hitsAll: true,
  },
  cinderJab: {
    id: 'cinderJab', name: 'Cinder Jab', type: 'attack', cost: 0,
    text: 'Deal 3 damage. Apply 2 Burn.',
    damage: 3, burn: 2,
  },
  lanternGuard: {
    id: 'lanternGuard', name: 'Lantern Guard', type: 'skill', cost: 1,
    text: 'Gain 7 Block.',
    block: 7,
  },
  braceLantern: {
    id: 'braceLantern', name: 'Brace Lantern', type: 'skill', cost: 1,
    text: 'Gain 5 Block. Draw 1 card.',
    block: 5, draw: 1,
  },
  kindle: {
    id: 'kindle', name: 'Kindle', type: 'skill', cost: 1,
    text: 'Apply 4 Burn to an enemy.',
    burn: 4,
  },
  emberBloom: {
    id: 'emberBloom', name: 'Ember Bloom', type: 'skill', cost: 1,
    text: 'Double the Burn on an enemy.',
    doubleBurn: true,
  },
  sootVeil: {
    id: 'sootVeil', name: 'Soot Veil', type: 'skill', cost: 1,
    text: 'Apply 2 Weak to an enemy.',
    weak: 2,
  },
  oilSplash: {
    id: 'oilSplash', name: 'Oil Splash', type: 'skill', cost: 0,
    text: 'Apply 2 Vulnerable to an enemy.',
    vulnerable: 2,
  },
  deepBreath: {
    id: 'deepBreath', name: 'Deep Breath', type: 'skill', cost: 0,
    text: 'Draw 2 cards.',
    draw: 2,
  },
  stokeFlame: {
    id: 'stokeFlame', name: 'Stoke Flame', type: 'power', cost: 1,
    text: 'Gain 2 Strength.',
    strength: 2,
  },
  emberHeart: {
    id: 'emberHeart', name: 'Ember Heart', type: 'power', cost: 2,
    text: 'At the start of your turn, apply 2 Burn to ALL enemies.',
    burnAura: 2,
  },
  thickWick: {
    id: 'thickWick', name: 'Thick Wick', type: 'power', cost: 1,
    text: 'Gain 6 Block at the start of every turn.',
    blockPerTurn: 6,
  },
  wildfire: {
    id: 'wildfire', name: 'Wildfire', type: 'attack', cost: 2,
    text: 'Deal 4 damage to ALL enemies. Apply 3 Burn to ALL enemies.',
    damage: 4, hitsAll: true, burn: 3,
  },
  lanternBash: {
    id: 'lanternBash', name: 'Lantern Bash', type: 'attack', cost: 2,
    text: 'Deal 9 damage. Apply 1 Weak and 1 Vulnerable.',
    damage: 9, weak: 1, vulnerable: 1,
  },
  emberFeast: {
    id: 'emberFeast', name: 'Ember Feast', type: 'attack', cost: 1,
    text: 'Deal 4 damage. Heal 3 HP if the target is Burning.',
    damage: 4, healIfBurning: 3,
  },
};

/** The ten cards a new run starts with. */
export function startingDeck() {
  return [
    'emberStrike', 'emberStrike', 'emberStrike', 'emberStrike',
    'lanternGuard', 'lanternGuard', 'lanternGuard',
    'kindle', 'cinderJab', 'deepBreath',
  ];
}

/** Three different reward cards, drawn at random, for after a combat. */
export function rewardChoices(random) {
  const pool = Object.keys(CARDS).filter((id) => id !== 'emberStrike' && id !== 'lanternGuard');
  const chosen = [];
  while (chosen.length < 3 && pool.length > 0) {
    const index = Math.floor(random() * pool.length);
    chosen.push(pool.splice(index, 1)[0]);
  }
  return chosen;
}

export function cardById(id) {
  if (typeof id === 'string' && id.endsWith('+')) {
    const base = CARDS[id.slice(0, -1)];
    if (!base) return undefined;
    const up = { ...base, id, name: `${base.name} +` };
    if (up.damage !== undefined) up.damage += 2;
    if (up.block !== undefined) up.block += 2;
    if (up.burn !== undefined) up.burn += 1;
    return up;
  }
  return CARDS[id];
}
