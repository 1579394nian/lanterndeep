// Lanterndeep tuning: canvas layout, difficulties, lantern and oil numbers.
// Everything the other modules need to agree on lives here.

export const VIEW = {
  width: 1280,
  height: 720,
  mazeX: 24,          // left edge of the maze board
  mazeY: 24,
  mazeW: 896,         // board area the maze is fitted into
  mazeH: 672,
  panelX: 944,        // side panel: minimap, counters, legend
  panelW: 312,
};

export const DIFFICULTIES = [
  { id: 'sprout',   label: 'Sprout',   cols: 15, rows: 11, shards: 2, braid: 0.16, par: 75 },
  { id: 'wanderer', label: 'Wanderer', cols: 21, rows: 15, shards: 3, braid: 0.11, par: 150 },
  { id: 'deepdark', label: 'Deepdark', cols: 27, rows: 19, shards: 4, braid: 0.07, par: 270 },
];

export const LANTERN = {
  radius: 3.4,        // cells of clear sight around the player
  fade: 1.6,          // extra cells where the light falls off
  oilMax: 100,
  compassDrain: 9,    // oil per second while the compass needle shows
  brazierOil: 45,     // oil regained standing at a brazier
};

export const PLAYER = {
  stepTime: 0.13,     // seconds to cross one cell
  sprintFactor: 0.62, // step time multiplier while sprinting
  chalk: 12,          // chalk marks carried per maze
};

export const COLORS = {
  ink: '#0b0e1a',
  panel: '#121830',
  panelEdge: '#2a3468',
  floor: '#1d2447',
  floorSeen: '#161c38',
  wall: '#3d4a8f',
  wallTop: '#5a6cc4',
  text: '#e8ecff',
  dim: '#93a0d8',
  gold: '#ffc94d',
  ember: '#ff8a3d',
  gate: '#57f2c8',
  chalk: '#f4f6ff',
};
