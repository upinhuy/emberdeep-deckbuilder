// Boot and the one loop: input is read every frame, damage numbers fade,
// and the renderer paints what is there. The game moves between screens:
// title, map, combat, reward, rest, treasure, victory and defeat.
//
// ?seed=N fixes the run. ?shot=combat|map|combat2|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createRun, startRun, SCREEN_TITLE, SCREEN_MAP, SCREEN_COMBAT } from './run.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { tickFloaters } from './combat.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const run = createRun(seed, createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const screen = stageShot(name, run);
  run.screen = screen;
  let painted = 0;
  function paint() {
    renderer.draw(run);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, run, {
    startRun() {
      startRun(run);
      status.textContent = 'Choose your next room on the map.';
    },
    restart() {
      const fresh = createRun(Math.floor(Math.random() * 4294967296), createRandom(Math.floor(Math.random() * 4294967296)));
      Object.assign(run, fresh);
      run.screen = SCREEN_TITLE;
      status.textContent = 'Emberdeep. Press Space or click to start.';
    },
  });
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (run.combat) tickFloaters(run.combat, dt);
    renderer.draw(run);
  }
  status.textContent = 'Emberdeep. Press Space or click to start.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
