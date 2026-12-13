// Deterministic screenshot scenes behind ?shot=…&seed=N. Each scene puts
// the real game into a real state — walked there cell by cell so the fog,
// the map and the counters are exactly what play would have produced —
// then flags window.__shotReady for the camera.

import { pathBetween } from './maze.js';

function walkAlong(world, cells) {
  for (const cell of cells) {
    world.player.from = world.player.cell;
    world.player.cell = cell;
    world.player.t = 1;
    world.steps++;
    world.reveal();
  }
}

function walkTo(world, goal) {
  walkAlong(world, pathBetween(world.maze, world.player.cell, goal));
}

export function applyShot(world, name, seed) {
  world.difficultyIndex = 1; // Wanderer reads best at screenshot size
  world.newRun(seed, 1);

  if (name === 'start') {
    world.screen = 'title';
  } else if (name === 'explore') {
    // Halfway to the first shard, one shard already in the pouch, compass lit.
    const first = world.shards[0].cell;
    walkTo(world, first);
    world.shards[0].taken = true;
    const second = world.shards[1].cell;
    const route = pathBetween(world.maze, world.player.cell, second);
    walkAlong(world, route.slice(0, Math.floor(route.length * 0.55)));
    world.time = 74;
    world.oil = 68;
    world.compassOn = true;
    world.dropChalk();
    world.say('Ember shard 1 of 3. The needle points onward…');
  } else if (name === 'gate') {
    for (const shard of world.shards) {
      walkTo(world, shard.cell);
      shard.taken = true;
    }
    const route = pathBetween(world.maze, world.player.cell, world.gate);
    walkAlong(world, route.slice(0, Math.max(0, route.length - 3)));
    world.time = 161;
    world.oil = 41;
    world.say('The last ember shard — the gate is open!');
  } else if (name === 'win') {
    for (const shard of world.shards) {
      walkTo(world, shard.cell);
      shard.taken = true;
    }
    walkTo(world, world.gate);
    world.time = 148;
    world.oil = 37;
    world.screen = 'won';
  }
  world.frozen = true; // hold the scene still for the camera
  window.__shotReady = true;
}
