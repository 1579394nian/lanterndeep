// Maze growing and maze questions: carve a perfect maze with a recursive
// backtracker, knock a few extra walls out (braiding) so wrong turns loop
// instead of always dead-ending, then place the gate, ember shards and
// braziers where a run has to earn them.

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function generateMaze(cols, rows, rng, braidChance) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);

  // Recursive backtracker, iterative so big mazes cannot blow the stack.
  const stack = [at(0, 0)];
  stack[0].visited = true;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: at(cell.x + d.dx, cell.y + d.dy) }))
      .filter((o) => o.next && !o.next.visited);
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = rng.pick(options);
    cell.walls[d.wall] = false;
    next.walls[d.opposite] = false;
    next.visited = true;
    stack.push(next);
  }

  // Braiding: remove some dead-end walls so the maze has loops to gamble on.
  for (const cell of cells) {
    const open = DIRS.filter((d) => !cell.walls[d.wall]).length;
    if (open === 1 && rng.chance(braidChance)) {
      const closed = DIRS.filter((d) => cell.walls[d.wall] && at(cell.x + d.dx, cell.y + d.dy));
      if (closed.length) {
        const d = rng.pick(closed);
        cell.walls[d.wall] = false;
        at(cell.x + d.dx, cell.y + d.dy).walls[d.opposite] = false;
      }
    }
  }
  return { cols, rows, cells, at };
}

export function openNeighbours(maze, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell.walls[d.wall]) continue;
    const next = maze.at(cell.x + d.dx, cell.y + d.dy);
    if (next) out.push(next);
  }
  return out;
}

// Breadth-first distances from one cell; used for placement and click-to-walk.
export function distancesFrom(maze, start) {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const cell = queue.shift();
    for (const next of openNeighbours(maze, cell)) {
      if (!dist.has(next)) {
        dist.set(next, dist.get(cell) + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

export function pathBetween(maze, start, goal) {
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const cell = queue.shift();
    if (cell === goal) break;
    for (const next of openNeighbours(maze, cell)) {
      if (!prev.has(next)) { prev.set(next, cell); queue.push(next); }
    }
  }
  if (!prev.has(goal)) return [];
  const path = [];
  for (let c = goal; c; c = prev.get(c)) path.unshift(c);
  return path.slice(1); // steps to take, not counting where we stand
}

function deadEnds(maze) {
  return maze.cells.filter((c) => DIRS.filter((d) => !c.walls[d.wall]).length === 1);
}

// Lay out a run: start top-left, gate at the farthest cell, shards tucked
// into distant dead ends, braziers on the way so oil is a route decision.
export function placeRun(maze, rng, shardCount) {
  const start = maze.at(0, 0);
  const dist = distancesFrom(maze, start);
  let gate = start;
  for (const cell of maze.cells) if (dist.get(cell) > dist.get(gate)) gate = cell;

  const far = deadEnds(maze)
    .filter((c) => c !== start && c !== gate)
    .sort((a, b) => dist.get(b) - dist.get(a));
  const shards = [];
  for (const cell of far) {
    if (shards.length >= shardCount) break;
    if (shards.every((s) => Math.abs(s.x - cell.x) + Math.abs(s.y - cell.y) > 4)) shards.push(cell);
  }
  while (shards.length < shardCount) { // tiny mazes may not have enough dead ends
    const cell = rng.pick(maze.cells);
    if (cell !== start && cell !== gate && !shards.includes(cell)) shards.push(cell);
  }

  const braziers = [];
  const mid = maze.cells.filter((c) => {
    const d = dist.get(c);
    return d > dist.get(gate) * 0.3 && d < dist.get(gate) * 0.8
      && c !== gate && !shards.includes(c);
  });
  for (const cell of rng.shuffle(mid)) {
    if (braziers.length >= 2) break;
    if (braziers.every((b) => Math.abs(b.x - cell.x) + Math.abs(b.y - cell.y) > 6)) braziers.push(cell);
  }
  return { start, gate, shards, braziers, solutionLength: dist.get(gate) };
}
