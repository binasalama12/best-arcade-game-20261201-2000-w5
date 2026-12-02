// config.js — Neon Gridlock constants: logical field, paddle/orb sizes, cyber palette,
// descent tempo, scoring. Everything tunable lives here and nowhere else.

export const W = 1280;
export const H = 720;

export const HUD_TOP = 64;          // height of the score bar
export const DANGER_Y = 606;        // dashed gridlock line above the paddle
export const PADDLE_Y = 664;
export const PADDLE_W = 148;
export const PADDLE_H = 16;
export const PADDLE_SPEED = 880;    // px/s on keys
export const ORB_R = 10;
export const ORB_SPEED = 430;       // px/s at round 1, +6% per round

export const COLS = 11;
export const CELL_W = 92;
export const CELL_H = 34;
export const CELL_GAP = 8;
export const FIELD_X = Math.floor((W - (COLS * CELL_W + (COLS - 1) * CELL_GAP)) / 2);
export const FIELD_Y = 96;

export const DESCENT_SECONDS = 20;  // formation drops one row every 20 s
export const DESCENT_STEP = CELL_H + CELL_GAP;

export const PHASE_SECONDS = 2;     // FIREWALL blink period: 1 s bright, 1 s dim
export const FIREWALL_EVERY = 3;    // every 3rd cell is a firewall cell

export const SCORE_CELL = 40;
export const SCORE_CORE = 400;      // a core is worth x10 a plain cell
export const START_LIVES = 3;

export const BOON_SECONDS = { span: 12, magnet: 10, lance: 6 };
export const BOON_DROP_CHANCE = 0.22;
export const LANCE_INTERVAL = 0.34;

export const COLORS = {
  bg: '#02020a',
  gridLine: 'rgba(0,229,255,0.07)',
  scanline: 'rgba(0,0,0,0.22)',
  pink: '#ff2d95',
  cyan: '#00e5ff',
  violet: '#b388ff',
  amber: '#ffc400',
  teal: '#2dffc4',
  red: '#ff3355',
  white: '#f4fbff',
  dim: '#5d7a8c',
  hp1: '#00e5ff',   // cyan electric — 1 HP left
  hp2: '#ff2d95',   // pink neon — 2 HP left
  hp3: '#b388ff',   // violet — 3 HP left
  core: '#ffc400',  // amber core
  firewallDim: '#3a1030',
};
