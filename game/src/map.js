// The map: a branching graph of rooms down the mine. Nine rows; each row
// holds two or three nodes, each node links to one or two nodes on the next
// row, and the last row is always the boss. A run ends at the boss: win it
// and the run is won, lose anywhere and the run is over.

import { MAP_ROWS } from './config.js';
import { pickOne } from './random.js';

export const NODE_COMBAT = 'combat';
export const NODE_ELITE = 'elite';
export const NODE_REST = 'rest';
export const NODE_TREASURE = 'treasure';
export const NODE_BOSS = 'boss';

export const NODE_LABEL = {
  combat: 'COMBAT',
  elite: 'ELITE',
  rest: 'REST',
  treasure: 'TREASURE',
  boss: 'BOSS',
};

function rowKind(row, random) {
  if (row === MAP_ROWS - 1) return NODE_BOSS;
  if (row === 3 || row === 6) return pickOne(random, [NODE_REST, NODE_TREASURE, NODE_COMBAT]);
  const roll = random();
  if (roll < 0.55) return NODE_COMBAT;
  if (roll < 0.68) return NODE_ELITE;
  if (roll < 0.84) return NODE_REST;
  return NODE_TREASURE;
}

export function createMap(random) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const count = row === MAP_ROWS - 1 ? 1 : 2 + (random() < 0.5 ? 1 : 0);
    const nodes = [];
    for (let i = 0; i < count; i += 1) {
      nodes.push({
        id: `r${row}n${i}`, row, col: i, kind: rowKind(row, random),
        x: 0, y: 0, links: [], visited: false, available: false, cleared: false,
      });
    }
    rows.push(nodes);
  }
  // Link each node to the nearest one or two nodes on the next row.
  for (let row = 0; row < MAP_ROWS - 1; row += 1) {
    for (const node of rows[row]) {
      const next = rows[row + 1];
      const nearest = next.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.links.push(nearest[0].id);
      if (next.length > 1 && random() < 0.5) node.links.push(nearest[1].id);
    }
  }
  // Lay the rows out across the canvas, top (boss) to bottom (start).
  const top = 190;
  const bottom = 670;
  rows.forEach((nodes, row) => {
    const y = bottom - ((bottom - top) * row) / (MAP_ROWS - 1);
    nodes.forEach((node, i) => {
      node.y = y;
      node.x = nodes.length === 1 ? 640 : 380 + (i * 520) / (nodes.length - 1);
    });
  });
  const map = { rows };
  map.rows[0].forEach((node) => { node.available = true; });
  return map;
}

export function nodeById(map, id) {
  for (const row of map.rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

/** Mark the nodes reachable from `node` as available; clear the rest. */
export function openNextNodes(map, node) {
  for (const row of map.rows) for (const n of row) n.available = false;
  for (const id of node.links) {
    const next = nodeById(map, id);
    if (next) next.available = true;
  }
}

export function visitedCount(map) {
  let count = 0;
  for (const row of map.rows) for (const node of row) if (node.visited) count += 1;
  return count;
}
