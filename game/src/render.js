// render.js — all canvas drawing: cyber background with scanlines, the square neon
// formation (firewall cells blink bright/dim), orb + trail, keel paddle, capsules,
// floaters, the full HUD, and the title / game-over screens. Vector sprites only.

import { BOON_SECONDS, COLORS, DANGER_Y, H, W } from './config.js';
import { firewallBright } from './field.js';

function pad(n, len = 6) { return String(Math.max(0, Math.floor(n))).padStart(len, '0'); }

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function glowText(ctx, str, x, y, size, color, align = 'center') {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 18;
  text(ctx, str, x, y, size, color, align, 800);
  ctx.restore();
}

function drawBackground(ctx, state) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < W; x += 40) { ctx.moveTo(x, 64); ctx.lineTo(x, H); }
  for (let y = 104; y < H; y += 40) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  // Attract-mode demo orb on the title screen.
  if (state.screen === 'title') {
    const ax = W / 2 + Math.sin(state.attract * 0.9) * 330;
    const ay = 380 + Math.cos(state.attract * 1.7) * 90;
    ctx.save();
    ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 22;
    ctx.fillStyle = COLORS.white;
    ctx.beginPath(); ctx.arc(ax, ay, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function hpColor(cell) {
  if (cell.core) return COLORS.core;
  if (cell.hp >= 3) return COLORS.hp3;
  if (cell.hp === 2) return COLORS.hp2;
  return COLORS.hp1;
}

function drawCells(ctx, state) {
  for (const cell of state.cells) {
    if (!cell.alive) continue;
    const bright = firewallBright(cell, state.time);
    ctx.save();
    if (cell.firewall && !bright) {
      // Dim phase: hollow, dark, clearly immune.
      ctx.strokeStyle = COLORS.pink;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.strokeRect(cell.x + 2, cell.y + 2, cell.w - 4, cell.h - 4);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = COLORS.firewallDim;
      ctx.fillRect(cell.x + 6, cell.y + 6, cell.w - 12, cell.h - 12);
    } else {
      const color = hpColor(cell);
      ctx.shadowColor = color; ctx.shadowBlur = cell.core ? 24 : 13;
      ctx.fillStyle = color;
      ctx.globalAlpha = cell.core ? 0.95 : 0.82;
      ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(2,2,10,0.55)';
      ctx.fillRect(cell.x + 7, cell.y + 6, cell.w - 14, cell.h - 12);
      ctx.shadowBlur = 0;
      if (cell.core) {
        ctx.fillStyle = COLORS.core;
        ctx.beginPath(); ctx.arc(cell.x + cell.w / 2, cell.y + cell.h / 2, 7, 0, Math.PI * 2); ctx.fill();
      } else if (cell.firewall) {
        // Bright firewall: white-hot centre stripe.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cell.x + cell.w / 2 - 3, cell.y + 5, 6, cell.h - 10);
      } else if (cell.hp > 1) {
        text(ctx, String(cell.hp), cell.x + cell.w / 2, cell.y + cell.h / 2 + 1, 17, color, 'center', 800);
      }
    }
    ctx.restore();
  }
}

function drawDangerLine(ctx, state) {
  ctx.save();
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 10]);
  ctx.globalAlpha = state.descentIn <= 3 ? (Math.sin(state.time * 14) > 0 ? 1 : 0.45) : 0.8;
  ctx.beginPath(); ctx.moveTo(0, DANGER_Y); ctx.lineTo(W, DANGER_Y); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'DANGER — GRIDLOCK LINE', 12, DANGER_Y - 14, 15, COLORS.red, 'left', 700);
  ctx.restore();
}

function drawPaddle(ctx, state) {
  const p = state.paddle;
  ctx.save();
  ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.pink;
  ctx.fillRect(p.x, p.y, p.w, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p.x + p.w / 2 - 16, p.y + 5, 32, 6);
  ctx.restore();
}

function drawBalls(ctx, state) {
  for (const orb of state.balls) {
    ctx.save();
    for (let i = 0; i < orb.trail.length; i++) {
      const t = orb.trail[i];
      ctx.globalAlpha = (i / orb.trail.length) * 0.35;
      ctx.fillStyle = COLORS.pink;
      ctx.beginPath(); ctx.arc(t.x, t.y, orb.r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowColor = COLORS.pink; ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = COLORS.pink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r + 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function drawCapsulesAndShots(ctx, state) {
  for (const cap of state.capsules) {
    ctx.save();
    ctx.shadowColor = COLORS.teal; ctx.shadowBlur = 14;
    ctx.fillStyle = '#06281e';
    ctx.strokeStyle = COLORS.teal; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cap.x, cap.y, cap.w, cap.h, 9); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    text(ctx, cap.letter, cap.x + cap.w / 2, cap.y + cap.h / 2 + 1, 15, COLORS.teal, 'center', 800);
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = COLORS.amber;
  ctx.shadowColor = COLORS.amber; ctx.shadowBlur = 12;
  for (const s of state.shots) ctx.fillRect(s.x - 3, s.y - 14, 6, 16);
  ctx.restore();
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / (f.maxLife * 0.6)));
    glowText(ctx, f.text, f.x, f.y, f.size, f.color, 'center');
    ctx.restore();
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(4,10,22,0.92)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = COLORS.pink;
  ctx.fillRect(0, 62, W, 2);
  text(ctx, `SCORE ${pad(state.score)}`, 18, 32, 27, COLORS.white, 'left', 800);
  glowText(ctx, `ROUND ${state.round}`, W / 2, 32, 30, COLORS.teal, 'center');
  text(ctx, `HI-SCORE ${pad(state.hiScore)}`, W - 18, 32, 27, COLORS.white, 'right', 800);

  if (state.multiplier >= 2) {
    glowText(ctx, `x${state.multiplier} COMBO`, W - 24, 98, 40, COLORS.amber, 'right');
    text(ctx, `${state.chain} chained`, W - 24, 128, 19, COLORS.amber, 'right', 700);
  }

  // Bottom bar: lives left, boon timers centre, descent countdown right.
  ctx.fillStyle = 'rgba(4,10,22,0.85)';
  ctx.fillRect(0, H - 34, W, 34);
  text(ctx, 'LIVES', 18, H - 17, 19, COLORS.white, 'left', 800);
  for (let i = 0; i < state.lives; i++) {
    const x = 92 + i * 30, y = H - 26;
    ctx.save();
    ctx.shadowColor = COLORS.pink; ctx.shadowBlur = 9;
    ctx.fillStyle = COLORS.pink;
    ctx.fillRect(x, y, 18, 18);
    ctx.restore();
  }
  const timers = [];
  if (state.boons.span > 0) timers.push(`SPAN ${Math.ceil(state.boons.span)}s`);
  if (state.boons.magnet > 0) timers.push(`MAGNET ${Math.ceil(state.boons.magnet)}s`);
  if (state.boons.lance > 0) timers.push(`LANCE ${Math.ceil(state.boons.lance)}s`);
  if (timers.length) glowText(ctx, timers.join('   '), W / 2, H - 17, 20, COLORS.teal, 'center');
  const urgent = state.descentIn <= 3;
  const dColor = urgent ? COLORS.red : COLORS.dim;
  const label = `NEXT DESCENT ${Math.max(0, Math.ceil(state.descentIn))}s`;
  if (!urgent || Math.sin(state.time * 14) > -0.4) text(ctx, label, W - 18, H - 17, 20, dColor, 'right', 800);
}

function drawScanlines(ctx) {
  ctx.fillStyle = COLORS.scanline;
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(2,2,10,0.45)';
  ctx.fillRect(0, 120, W, 300);
  glowText(ctx, 'NEON GRIDLOCK', W / 2, 205, 84, COLORS.pink, 'center');
  glowText(ctx, 'A R C A D E', W / 2, 268, 30, COLORS.cyan, 'center');
  text(ctx, 'Break the square neon blocks. Firewall blocks only break while they glow bright.', W / 2, 322, 21, COLORS.white, 'center', 600);
  text(ctx, 'Chain breaks for x9 combo — do not let the grid reach the danger line.', W / 2, 352, 21, COLORS.white, 'center', 600);
  if (Math.sin(state.time * 4) > -0.3) glowText(ctx, 'CLICK OR PRESS ENTER', W / 2, 402, 30, COLORS.amber, 'center');
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(2,2,10,0.78)';
  ctx.fillRect(0, 96, W, 470);
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3;
  ctx.strokeRect(190, 120, W - 380, 420);
  glowText(ctx, 'GAME OVER', W / 2, 185, 72, COLORS.red, 'center');
  text(ctx, state.cause || 'THE GRID WENT DARK', W / 2, 238, 20, COLORS.white, 'center', 700);
  text(ctx, 'FINAL SCORE', W / 2, 300, 26, COLORS.dim, 'center', 800);
  glowText(ctx, pad(state.score), W / 2, 356, 76, COLORS.amber, 'center');
  text(ctx, `ROUND REACHED ${state.round}`, W / 2, 424, 28, COLORS.teal, 'center', 800);
  text(ctx, `HI-SCORE ${pad(state.hiScore)}`, W / 2, 462, 24, COLORS.white, 'center', 700);
  if (Math.sin(state.time * 4) > -0.3) glowText(ctx, 'PRESS ENTER OR R TO PLAY AGAIN', W / 2, 512, 26, COLORS.cyan, 'center');
}

export function render(ctx, state) {
  drawBackground(ctx, state);
  drawCells(ctx, state);
  drawDangerLine(ctx, state);
  drawCapsulesAndShots(ctx, state);
  drawPaddle(ctx, state);
  drawBalls(ctx, state);
  drawFloaters(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawOver(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(2,2,10,0.6)'; ctx.fillRect(0, 0, W, H);
    glowText(ctx, 'PAUSED', W / 2, H / 2, 60, COLORS.cyan, 'center');
  }
  drawScanlines(ctx);
}

// BOON_SECONDS is re-exported in the HUD labels above via timers; keep the import
// referenced for readers tracing where the durations come from.
void BOON_SECONDS;
