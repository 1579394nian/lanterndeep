// The run itself: where the lantern-bearer stands, what the light has
// revealed, the clock and step counter, oil for the compass, chalk marks,
// ember shards and the gate they unlock. Rendering reads this; input feeds it.

import { DIFFICULTIES, LANTERN, PLAYER } from './config.js';
import { generateMaze, placeRun, pathBetween, DIRS } from './maze.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export class World {
  constructor() {
    this.screen = 'title'; // title | playing | paused | won
    this.difficultyIndex = 1;
    this.level = 1;
    this.seed = 1;
    this.best = {};
    try { this.best = JSON.parse(localStorage.getItem('lanterndeep-best') || '{}'); } catch { this.best = {}; }
    this.newRun(1, 1);
    this.screen = 'title';
  }

  get difficulty() { return DIFFICULTIES[this.difficultyIndex]; }

  newRun(seed, level = this.level) {
    this.seed = seed;
    this.level = level;
    const diff = this.difficulty;
    const grow = Math.min(level - 1, 4); // each deeper maze is a little larger
    const cols = diff.cols + grow * 2;
    const rows = diff.rows + grow;
    const rng = makeRng(seed * 7919 + level * 104729 + this.difficultyIndex * 31);
    this.maze = generateMaze(cols, rows, rng, diff.braid);
    const placed = placeRun(this.maze, rng, diff.shards);
    this.start = placed.start;
    this.gate = placed.gate;
    this.shards = placed.shards.map((cell) => ({ cell, taken: false }));
    this.braziers = placed.braziers.map((cell) => ({ cell, used: false }));
    this.solutionLength = placed.solutionLength;
    this.player = { cell: this.start, from: this.start, t: 1, dir: { dx: 1, dy: 0 }, bump: 0 };
    this.explored = new Set();
    this.chalkMarks = new Set();
    this.chalkLeft = PLAYER.chalk;
    this.oil = LANTERN.oilMax;
    this.compassOn = false;
    this.time = 0;
    this.steps = 0;
    this.queue = []; // cells still to walk through (click-to-walk)
    this.message = '';
    this.messageT = 0;
    this.reveal();
    this.screen = 'playing';
  }

  get shardsTaken() { return this.shards.filter((s) => s.taken).length; }
  get gateOpen() { return this.shardsTaken >= this.shards.length; }
  get par() { return this.difficulty.par + (this.level - 1) * 30; }

  reveal() {
    const p = this.player.cell;
    const r = Math.ceil(LANTERN.radius + LANTERN.fade);
    for (let y = p.y - r; y <= p.y + r; y++) {
      for (let x = p.x - r; x <= p.x + r; x++) {
        const cell = this.maze.at(x, y);
        if (cell && Math.hypot(x - p.x, y - p.y) <= LANTERN.radius + LANTERN.fade) {
          this.explored.add(cell);
        }
      }
    }
  }

  say(text) { this.message = text; this.messageT = 3.2; }

  tryStep(dx, dy, sprint) {
    if (this.screen !== 'playing' || this.player.t < 1) return;
    const cell = this.player.cell;
    const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
    this.player.dir = { dx, dy };
    if (cell.walls[dir.wall]) {
      this.player.bump = 0.16;
      this.queue = [];
      sfx.bump();
      return;
    }
    const next = this.maze.at(cell.x + dx, cell.y + dy);
    this.player.from = cell;
    this.player.cell = next;
    this.player.t = 0;
    this.player.stepDur = PLAYER.stepTime * (sprint ? PLAYER.sprintFactor : 1);
    this.steps++;
    sfx.step();
    this.reveal();
    this.onEnter(next);
  }

  walkTo(cell) {
    if (this.screen !== 'playing') return;
    if (!this.explored.has(cell)) { this.say('Too dark to plan a route there.'); return; }
    this.queue = pathBetween(this.maze, this.player.cell, cell);
  }

  dropChalk() {
    if (this.screen !== 'playing') return;
    const cell = this.player.cell;
    if (this.chalkMarks.has(cell)) { this.chalkMarks.delete(cell); this.chalkLeft++; return; }
    if (this.chalkLeft <= 0) { this.say('Out of chalk.'); return; }
    this.chalkMarks.add(cell);
    this.chalkLeft--;
    sfx.chalk();
  }

  onEnter(cell) {
    for (const shard of this.shards) {
      if (!shard.taken && shard.cell === cell) {
        shard.taken = true;
        sfx.shard(this.shardsTaken);
        this.say(this.gateOpen
          ? 'The last ember shard — the gate is open!'
          : `Ember shard ${this.shardsTaken} of ${this.shards.length}.`);
        if (this.gateOpen) sfx.gateOpen();
      }
    }
    for (const brazier of this.braziers) {
      if (!brazier.used && brazier.cell === cell) {
        brazier.used = true;
        this.oil = Math.min(LANTERN.oilMax, this.oil + LANTERN.brazierOil);
        sfx.brazier();
        this.say('You refill the lantern at a brazier. +oil');
      }
    }
    if (cell === this.gate) {
      if (this.gateOpen) this.win();
      else { sfx.locked(); this.say(`The gate is sealed. It wants ${this.shards.length - this.shardsTaken} more ember shard(s).`); }
    }
  }

  win() {
    this.screen = 'won';
    sfx.win();
    const key = `${this.difficulty.id}-${this.level}`;
    if (!this.best[key] || this.time < this.best[key]) {
      this.best[key] = Math.round(this.time);
      try { localStorage.setItem('lanterndeep-best', JSON.stringify(this.best)); } catch { /* private mode */ }
    }
  }

  stars() {
    if (this.time <= this.par * 0.7 && this.steps <= this.solutionLength * 2.2) return 3;
    if (this.time <= this.par * 1.3) return 2;
    return 1;
  }

  // Nearest thing worth finding, for the compass needle.
  compassTarget() {
    const open = this.shards.filter((s) => !s.taken).map((s) => s.cell);
    const targets = this.gateOpen ? [this.gate] : open;
    const p = this.player.cell;
    let best = null;
    for (const cell of targets) {
      const d = Math.hypot(cell.x - p.x, cell.y - p.y);
      if (!best || d < best.d) best = { cell, d };
    }
    return best;
  }

  update(dt, input) {
    if (this.frozen) return;
    if (this.messageT > 0) this.messageT -= dt;
    if (this.player.bump > 0) this.player.bump -= dt;
    if (this.screen !== 'playing') return;
    this.time += dt;

    if (this.player.t < 1) {
      this.player.t = Math.min(1, this.player.t + dt / (this.player.stepDur || PLAYER.stepTime));
    } else {
      const move = input.moveVector();
      if (move) { this.queue = []; this.tryStep(move.dx, move.dy, input.sprint); }
      else if (this.queue.length) {
        const next = this.queue.shift();
        this.tryStep(next.x - this.player.cell.x, next.y - this.player.cell.y, input.sprint);
      }
    }

    this.compassOn = input.compass && this.oil > 0;
    if (this.compassOn) this.oil = Math.max(0, this.oil - LANTERN.compassDrain * dt);
  }

  // Smooth position in cell coordinates, for drawing.
  playerPos() {
    const { from, cell, t } = this.player;
    const ease = t * t * (3 - 2 * t);
    let x = from.x + (cell.x - from.x) * ease;
    let y = from.y + (cell.y - from.y) * ease;
    if (this.player.bump > 0) {
      const k = Math.sin((this.player.bump / 0.16) * Math.PI) * 0.14;
      x += this.player.dir.dx * k;
      y += this.player.dir.dy * k;
    }
    return { x, y };
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
