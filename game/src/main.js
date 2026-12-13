// Boot and the one game loop: read input, advance the world, draw it.
// Screen changes (title, pause, finish, deeper mazes) are decided here.

import { VIEW } from './config.js';
import { World } from './world.js';
import { Input } from './input.js';
import { render, cellAtPixel, difficultyBoxes } from './render.js';
import { applyShot } from './shots.js';
import { setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = new World();
const input = new Input(canvas, VIEW);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(world, shot, Number(params.get('seed') || 1));

function freshSeed() {
  return Math.floor(Math.random() * 900000) + 1000;
}

function handleAction(key) {
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (world.screen === 'title') {
    if (key === 'enter' || key === ' ') { sfx.click(); world.newRun(freshSeed(), 1); }
    if (key === '1' || key === '2' || key === '3') world.difficultyIndex = Number(key) - 1;
    if (key === 'arrowleft' || key === 'a') world.difficultyIndex = Math.max(0, world.difficultyIndex - 1);
    if (key === 'arrowright' || key === 'd') world.difficultyIndex = Math.min(2, world.difficultyIndex + 1);
  } else if (world.screen === 'playing') {
    if (key === 'p' || key === 'escape') world.screen = 'paused';
    if (key === 'x') world.dropChalk();
    if (key === 'r') world.newRun(freshSeed(), world.level);
  } else if (world.screen === 'paused') {
    if (key === 'p' || key === 'escape' || key === 'enter') world.screen = 'playing';
  } else if (world.screen === 'won') {
    if (key === 'enter' || key === ' ') { sfx.click(); world.newRun(freshSeed(), world.level + 1); }
    if (key === 'r') world.newRun(freshSeed(), world.level);
    if (key === 't') { world.newRun(freshSeed(), 1); world.screen = 'title'; }
  }
}

function handleClick({ x, y }) {
  if (world.screen === 'title') {
    for (const box of difficultyBoxes()) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        world.difficultyIndex = box.index;
        sfx.click();
        world.newRun(freshSeed(), 1);
        return;
      }
    }
  } else if (world.screen === 'playing') {
    const cell = cellAtPixel(world, x, y);
    if (cell) world.walkTo(cell);
  } else if (world.screen === 'won') {
    world.newRun(freshSeed(), world.level + 1);
  }
}

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  for (const key of input.takeActions()) handleAction(key);
  for (const click of input.takeClicks()) handleClick(click);
  world.update(dt, input);
  render(ctx, world, nowMs / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
