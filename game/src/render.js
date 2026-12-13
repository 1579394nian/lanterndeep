// Drawing Lanterndeep: the maze board under lantern light and fog, the
// side panel whose map fills in as you explore, the counters that time and
// count the run, and the title / pause / finish screens over the top.

import { VIEW, COLORS, LANTERN, DIFFICULTIES } from './config.js';
import { formatTime } from './world.js';

export function boardGeometry(maze) {
  const size = Math.min(VIEW.mazeW / maze.cols, VIEW.mazeH / maze.rows);
  const w = size * maze.cols;
  const h = size * maze.rows;
  return { size, x: VIEW.mazeX + (VIEW.mazeW - w) / 2, y: VIEW.mazeY + (VIEW.mazeH - h) / 2, w, h };
}

export function cellAtPixel(world, px, py) {
  const g = boardGeometry(world.maze);
  const x = Math.floor((px - g.x) / g.size);
  const y = Math.floor((py - g.y) / g.size);
  return world.maze.at(x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lightAt(world, cell, pos) {
  const d = Math.hypot(cell.x - pos.x, cell.y - pos.y);
  if (d <= LANTERN.radius) return 1;
  if (d >= LANTERN.radius + LANTERN.fade) return 0;
  return 1 - (d - LANTERN.radius) / LANTERN.fade;
}

function drawMaze(ctx, world, now) {
  const g = boardGeometry(world.maze);
  const pos = world.playerPos();
  ctx.fillStyle = '#070a16';
  roundRect(ctx, g.x - 10, g.y - 10, g.w + 20, g.h + 20, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Floors: bright under the lantern, remembered dimly once explored.
  for (const cell of world.maze.cells) {
    const light = lightAt(world, cell, pos);
    const seen = world.explored.has(cell);
    if (!seen && light === 0) continue;
    const px = g.x + cell.x * g.size;
    const py = g.y + cell.y * g.size;
    const checker = (cell.x + cell.y) % 2 === 0;
    ctx.globalAlpha = Math.max(light, seen ? 0.2 : 0);
    ctx.fillStyle = checker ? COLORS.floor : COLORS.floorSeen;
    ctx.fillRect(px, py, g.size + 0.5, g.size + 0.5);
  }
  ctx.globalAlpha = 1;

  drawGate(ctx, world, g, pos, now);
  for (const shard of world.shards) if (!shard.taken) drawShard(ctx, world, g, pos, shard.cell, now);
  for (const brazier of world.braziers) drawBrazier(ctx, world, g, pos, brazier, now);
  drawChalk(ctx, world, g, pos);

  // Walls as chunky rounded strokes; only where light or memory reaches.
  ctx.lineCap = 'round';
  for (const cell of world.maze.cells) {
    const light = lightAt(world, cell, pos);
    const seen = world.explored.has(cell);
    if (!seen && light === 0) continue;
    const px = g.x + cell.x * g.size;
    const py = g.y + cell.y * g.size;
    const s = g.size;
    ctx.globalAlpha = Math.max(light, seen ? 0.26 : 0);
    ctx.strokeStyle = COLORS.wall;
    ctx.lineWidth = Math.max(3, s * 0.16);
    ctx.beginPath();
    if (cell.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + s, py); }
    if (cell.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + s); }
    if (cell.y === world.maze.rows - 1 && cell.walls.s) { ctx.moveTo(px, py + s); ctx.lineTo(px + s, py + s); }
    if (cell.x === world.maze.cols - 1 && cell.walls.e) { ctx.moveTo(px + s, py); ctx.lineTo(px + s, py + s); }
    ctx.stroke();
    ctx.strokeStyle = COLORS.wallTop;
    ctx.lineWidth = Math.max(1.2, s * 0.05);
    ctx.beginPath();
    if (cell.walls.n) { ctx.moveTo(px, py - s * 0.05); ctx.lineTo(px + s, py - s * 0.05); }
    if (cell.walls.w) { ctx.moveTo(px - s * 0.05, py); ctx.lineTo(px - s * 0.05, py + s); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawPlayer(ctx, world, g, pos, now);
  if (world.compassOn) drawCompass(ctx, world, g, pos);
}

function cellCenter(g, cell) {
  return { x: g.x + (cell.x + 0.5) * g.size, y: g.y + (cell.y + 0.5) * g.size };
}

function visibleAlpha(world, cell, pos) {
  const light = lightAt(world, cell, pos);
  return Math.max(light, world.explored.has(cell) ? 0.55 : 0);
}

function drawGate(ctx, world, g, pos, now) {
  const c = cellCenter(g, world.gate);
  const alpha = visibleAlpha(world, world.gate, pos);
  if (!alpha) return;
  const s = g.size;
  const pulse = 0.75 + Math.sin(now * 3) * 0.25;
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 1.5);
  glow.addColorStop(0, world.gateOpen ? 'rgba(87,242,200,0.55)' : 'rgba(255,138,61,0.4)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - s * 1.5, c.y - s * 1.5, s * 3, s * 3);
  ctx.strokeStyle = world.gateOpen ? COLORS.gate : COLORS.ember;
  ctx.lineWidth = Math.max(3, s * 0.13);
  ctx.beginPath();
  ctx.moveTo(c.x - s * 0.3, c.y + s * 0.38);
  ctx.lineTo(c.x - s * 0.3, c.y - s * 0.05);
  ctx.arc(c.x, c.y - s * 0.05, s * 0.3, Math.PI, 0);
  ctx.lineTo(c.x + s * 0.3, c.y + s * 0.38);
  ctx.stroke();
  ctx.fillStyle = world.gateOpen ? COLORS.gate : COLORS.ember;
  ctx.globalAlpha = alpha * pulse;
  ctx.beginPath();
  ctx.arc(c.x, c.y + s * 0.08, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, world, g, pos, cell, now) {
  const alpha = visibleAlpha(world, cell, pos);
  if (!alpha) return;
  const c = cellCenter(g, cell);
  const s = g.size * (0.2 + Math.sin(now * 4 + cell.x) * 0.03);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = COLORS.ember;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(-s / 4, -s / 4, s / 2, s / 2);
  ctx.restore();
}

function drawBrazier(ctx, world, g, pos, brazier, now) {
  const alpha = visibleAlpha(world, brazier.cell, pos);
  if (!alpha) return;
  const c = cellCenter(g, brazier.cell);
  const s = g.size;
  ctx.save();
  ctx.globalAlpha = alpha * (brazier.used ? 0.35 : 1);
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(c.x - s * 0.24, c.y + s * 0.1);
  ctx.lineTo(c.x + s * 0.24, c.y + s * 0.1);
  ctx.lineTo(c.x + s * 0.12, c.y + s * 0.34);
  ctx.lineTo(c.x - s * 0.12, c.y + s * 0.34);
  ctx.closePath();
  ctx.fill();
  const flame = s * (0.22 + Math.sin(now * 9 + c.x) * 0.04);
  ctx.fillStyle = COLORS.ember;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - flame * 0.4, flame * 0.55, flame, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - flame * 0.25, flame * 0.28, flame * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChalk(ctx, world, g, pos) {
  ctx.save();
  ctx.strokeStyle = COLORS.chalk;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const cell of world.chalkMarks) {
    const alpha = visibleAlpha(world, cell, pos);
    if (!alpha) continue;
    const c = cellCenter(g, cell);
    const r = g.size * 0.16;
    ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, world, g, pos, now) {
  const cx = g.x + (pos.x + 0.5) * g.size;
  const cy = g.y + (pos.y + 0.5) * g.size;
  const s = g.size;
  const glow = ctx.createRadialGradient(cx, cy, s * 0.2, cx, cy, s * (LANTERN.radius + 0.6));
  glow.addColorStop(0, 'rgba(255,201,77,0.30)');
  glow.addColorStop(0.55, 'rgba(255,170,60,0.10)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - s * 4.2, cy - s * 4.2, s * 8.4, s * 8.4);

  const bob = world.player.t < 1 ? Math.sin(now * 18) * s * 0.03 : 0;
  ctx.fillStyle = '#2e7d6b'; // hooded cloak
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.08 + bob, s * 0.26, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c894'; // face
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.16 + bob, s * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f5c4f'; // hood rim
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.2 + bob, s * 0.19, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(cx + s * 0.19, cy - s * 0.05 + bob);
  ctx.lineTo(cx - s * 0.19, cy - s * 0.05 + bob);
  ctx.closePath();
  ctx.fill();
  // The lantern, held toward the facing direction.
  const lx = cx + world.player.dir.dx * s * 0.34;
  const ly = cy + world.player.dir.dy * s * 0.3 + s * 0.12 + bob;
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 2;
  ctx.strokeRect(lx - s * 0.09, ly - s * 0.11, s * 0.18, s * 0.22);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(lx, ly, s * 0.065 * (1 + Math.sin(now * 11) * 0.15), 0, Math.PI * 2);
  ctx.fill();
}

function drawCompass(ctx, world, g, pos) {
  const target = world.compassTarget();
  if (!target) return;
  const cx = g.x + (pos.x + 0.5) * g.size;
  const cy = g.y + (pos.y + 0.5) * g.size;
  const angle = Math.atan2(target.cell.y - pos.y, target.cell.x - pos.x);
  const r = g.size * 0.85;
  ctx.save();
  ctx.translate(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(g.size * 0.22, 0);
  ctx.lineTo(-g.size * 0.14, -g.size * 0.13);
  ctx.lineTo(-g.size * 0.14, g.size * 0.13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPanel(ctx, world) {
  const x = VIEW.panelX;
  const w = VIEW.panelW;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, 24, w, 672, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Lanterndeep', x + 20, 66);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${world.difficulty.label} · maze ${world.level} · seed ${world.seed}`, x + 20, 90);

  drawMinimap(ctx, world, x + 20, 108, w - 40);

  const statsY = 108 + (w - 40) * (world.maze.rows / world.maze.cols) + 58;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`Time  ${formatTime(world.time)}`, x + 20, statsY);
  ctx.fillText(`Steps  ${world.steps}`, x + 168, statsY);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`par ${formatTime(world.par)} · shortest route ${world.solutionLength}`, x + 20, statsY + 24);

  // Ember shards as a row of diamonds, lit as they are found.
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Ember shards', x + 20, statsY + 58);
  world.shards.forEach((shard, i) => {
    const cx = x + 150 + i * 30;
    const cy = statsY + 52;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = shard.taken ? COLORS.ember : '#39406e';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  });
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = world.gateOpen ? COLORS.gate : COLORS.dim;
  ctx.fillText(world.gateOpen ? 'Gate OPEN — find the teal arch' : 'Gate sealed until every shard is found', x + 20, statsY + 84);

  // Lantern oil bar.
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('Lantern oil', x + 20, statsY + 116);
  ctx.fillStyle = '#39406e';
  roundRect(ctx, x + 20, statsY + 126, w - 40, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.oil > 25 ? COLORS.gold : COLORS.ember;
  if (world.oil > 0) {
    roundRect(ctx, x + 20, statsY + 126, (w - 40) * (world.oil / LANTERN.oilMax), 12, 6);
    ctx.fill();
  }
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`Hold C: compass (burns oil) · chalk × ${world.chalkLeft}`, x + 20, statsY + 158);

  if (world.messageT > 0 && world.message) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 15px system-ui, sans-serif';
    wrapText(ctx, world.message, x + 20, statsY + 186, w - 40, 19);
  }

  ctx.fillStyle = COLORS.dim;
  ctx.font = '14px system-ui, sans-serif';
  const lines = [
    'WASD / arrows — walk (Shift: hurry)',
    'Click a lit cell — walk there',
    'X — chalk mark · C — compass',
    'P — pause · M — mute · R — new maze',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 20, 636 + i * 19));
}

function drawMinimap(ctx, world, x, y, w) {
  const size = w / world.maze.cols;
  const h = size * world.maze.rows;
  ctx.fillStyle = '#0a0e22';
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const cell of world.explored) {
    ctx.fillStyle = '#2c376e';
    ctx.fillRect(x + cell.x * size, y + cell.y * size, size + 0.5, size + 0.5);
  }
  ctx.strokeStyle = '#54639f';
  ctx.lineWidth = Math.max(1, size * 0.14);
  ctx.beginPath();
  for (const cell of world.explored) {
    const px = x + cell.x * size;
    const py = y + cell.y * size;
    if (cell.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + size, py); }
    if (cell.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + size); }
    if (cell.y === world.maze.rows - 1 && cell.walls.s) { ctx.moveTo(px, py + size); ctx.lineTo(px + size, py + size); }
    if (cell.x === world.maze.cols - 1 && cell.walls.e) { ctx.moveTo(px + size, py); ctx.lineTo(px + size, py + size); }
  }
  ctx.stroke();
  const dot = (cell, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (cell.x + 0.5) * size, y + (cell.y + 0.5) * size, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const shard of world.shards) {
    if (!shard.taken && world.explored.has(shard.cell)) dot(shard.cell, COLORS.ember, Math.max(2.5, size * 0.22));
  }
  if (world.explored.has(world.gate)) dot(world.gate, world.gateOpen ? COLORS.gate : COLORS.ember, Math.max(3.5, size * 0.3));
  dot(world.player.cell, COLORS.gold, Math.max(3.5, size * 0.3));
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Map — fills as you explore', x, y + h + 22);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function difficultyBoxes() {
  return DIFFICULTIES.map((d, i) => ({ x: 340 + i * 210, y: 470, w: 190, h: 64, index: i }));
}

function drawTitle(ctx, world, now) {
  ctx.fillStyle = 'rgba(7,10,22,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('Lanterndeep', VIEW.width / 2, 190);
  ctx.fillStyle = COLORS.text;
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Carry your lantern into the dark. Gather every ember shard,', VIEW.width / 2, 240);
  ctx.fillText('then escape through the gate before your nerve — or the clock — runs out.', VIEW.width / 2, 270);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('The map only knows where your light has been. Wrong turns cost time;', VIEW.width / 2, 312);
  ctx.fillText('chalk, braziers and a thirsty compass needle are how you buy it back.', VIEW.width / 2, 336);

  for (const box of difficultyBoxes()) {
    const d = DIFFICULTIES[box.index];
    const chosen = box.index === world.difficultyIndex;
    ctx.fillStyle = chosen ? '#2a3468' : '#141a38';
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fill();
    ctx.strokeStyle = chosen ? COLORS.gold : COLORS.panelEdge;
    ctx.lineWidth = chosen ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(d.label, box.x + box.w / 2, box.y + 28);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${d.cols}×${d.rows} · ${d.shards} shards`, box.x + box.w / 2, box.y + 50);
  }
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = Math.sin(now * 3) > -0.4;
  if (blink) ctx.fillText('Press Enter or click a difficulty to begin', VIEW.width / 2, 600);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows walk · Shift hurry · X chalk · hold C compass · click a lit cell to walk there', VIEW.width / 2, 640);
  ctx.textAlign = 'left';
}

function drawWon(ctx, world) {
  ctx.fillStyle = 'rgba(7,10,22,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gate;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('You found the way out!', VIEW.width / 2, 210);
  const stars = world.stars();
  ctx.font = '52px system-ui, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), VIEW.width / 2, 285);
  ctx.fillStyle = COLORS.text;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(`Time ${formatTime(world.time)}   ·   Steps ${world.steps}   ·   Shards ${world.shardsTaken}/${world.shards.length}`, VIEW.width / 2, 350);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '18px system-ui, sans-serif';
  const best = world.best[`${world.difficulty.id}-${world.level}`];
  ctx.fillText(`Par ${formatTime(world.par)} · shortest route ${world.solutionLength} steps${best ? ` · your best ${formatTime(best)}` : ''}`, VIEW.width / 2, 388);
  ctx.fillText(`${world.difficulty.label} maze ${world.level} complete. The next one is deeper and darker.`, VIEW.width / 2, 430);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Enter — deeper maze      R — replay this depth      T — title', VIEW.width / 2, 520);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7,10,22,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, 330);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('The lantern waits. Press P to keep walking.', VIEW.width / 2, 380);
  ctx.textAlign = 'left';
}

export function render(ctx, world, now) {
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawMaze(ctx, world, now);
  drawPanel(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world, now);
  else if (world.screen === 'won') drawWon(ctx, world);
  else if (world.screen === 'paused') drawPaused(ctx);
}
