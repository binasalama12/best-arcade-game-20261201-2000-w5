// ball.js — orb physics: motion, wall and paddle bounces (angle from hit point),
// MAGNET curve toward the paddle, and an anti-stall minimum vertical angle.

import { H, ORB_R, ORB_SPEED, W } from './config.js';

export function makeOrb(x, y, angle, speedMul = 1) {
  const speed = ORB_SPEED * speedMul;
  return {
    x, y, r: ORB_R,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    speed,
    trail: [],
    stuck: 0,
  };
}

export function orbSpeedForRound(round) {
  return ORB_SPEED * Math.pow(1.06, round - 1);
}

function clampAngle(orb) {
  // Anti-stall: never let the orb travel nearly horizontally for long.
  const sp = Math.hypot(orb.vx, orb.vy) || orb.speed;
  const minVy = sp * 0.34;
  if (Math.abs(orb.vy) < minVy) {
    orb.vy = (orb.vy < 0 ? -1 : 1) * minVy;
    orb.vx = Math.sign(orb.vx || 1) * Math.sqrt(Math.max(1, sp * sp - orb.vy * orb.vy));
  }
}

// Step one orb. Returns 'lost' when it falls past the bottom, otherwise null.
// events: {paddleHit:true} so the caller can reset the combo chain and play a blip.
export function stepOrb(orb, dt, paddle, magnetOn) {
  orb.trail.push({ x: orb.x, y: orb.y });
  if (orb.trail.length > 9) orb.trail.shift();

  if (magnetOn && orb.vy > 0) {
    // Curve the fall toward the paddle centre.
    const dx = (paddle.x + paddle.w / 2) - orb.x;
    orb.vx += dx * 3.2 * dt;
    const sp = Math.hypot(orb.vx, orb.vy);
    orb.vx = (orb.vx / sp) * orb.speed; orb.vy = (orb.vy / sp) * orb.speed;
  }

  orb.x += orb.vx * dt;
  orb.y += orb.vy * dt;

  if (orb.x < orb.r) { orb.x = orb.r; orb.vx = Math.abs(orb.vx); }
  if (orb.x > W - orb.r) { orb.x = W - orb.r; orb.vx = -Math.abs(orb.vx); }
  if (orb.y < 74 + orb.r) { orb.y = 74 + orb.r; orb.vy = Math.abs(orb.vy); }

  let paddleHit = false;
  if (orb.vy > 0 &&
      orb.y + orb.r >= paddle.y && orb.y - orb.r <= paddle.y + paddle.h &&
      orb.x >= paddle.x - orb.r && orb.x <= paddle.x + paddle.w + orb.r) {
    const rel = Math.max(-1, Math.min(1, (orb.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)));
    const angle = rel * 1.05; // up to ~60 degrees from vertical
    orb.vx = Math.sin(angle) * orb.speed;
    orb.vy = -Math.cos(angle) * orb.speed;
    orb.y = paddle.y - orb.r - 1;
    paddleHit = true;
  }

  clampAngle(orb);
  if (orb.y - orb.r > H) return { lost: true, paddleHit };
  return { lost: false, paddleHit };
}

// Bounce off a block: pick the axis of least penetration.
export function bounceOffCell(orb, cell) {
  const cx = cell.x + cell.w / 2, cy = cell.y + cell.h / 2;
  const dx = (orb.x - cx) / (cell.w / 2 + orb.r);
  const dy = (orb.y - cy) / (cell.h / 2 + orb.r);
  if (Math.abs(dx) > Math.abs(dy)) orb.vx = dx > 0 ? Math.abs(orb.vx) : -Math.abs(orb.vx);
  else orb.vy = dy > 0 ? Math.abs(orb.vy) : -Math.abs(orb.vy);
  clampAngle(orb);
}

export function overlapsCell(orb, cell) {
  const nx = Math.max(cell.x, Math.min(orb.x, cell.x + cell.w));
  const ny = Math.max(cell.y, Math.min(orb.y, cell.y + cell.h));
  const dx = orb.x - nx, dy = orb.y - ny;
  return dx * dx + dy * dy <= orb.r * orb.r;
}
