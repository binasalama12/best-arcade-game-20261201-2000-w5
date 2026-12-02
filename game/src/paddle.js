// paddle.js — the keel: mouse or arrow/WASD movement, dynamic width under SPAN,
// clamped to the field.

import { PADDLE_H, PADDLE_SPEED, PADDLE_W, PADDLE_Y, W } from './config.js';

export function makePaddle() {
  return { x: (W - PADDLE_W) / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H, baseW: PADDLE_W };
}

export function setPaddleWidth(paddle, spanOn) {
  const target = spanOn ? paddle.baseW * 1.55 : paddle.baseW;
  const cx = paddle.x + paddle.w / 2;
  paddle.w = target;
  paddle.x = Math.max(6, Math.min(W - paddle.w - 6, cx - paddle.w / 2));
}

export function stepPaddle(paddle, dt, input) {
  if (input.mouseX !== null && input.mouseX !== undefined) {
    paddle.x = input.mouseX - paddle.w / 2;
  }
  if (input.left) paddle.x -= PADDLE_SPEED * dt;
  if (input.right) paddle.x += PADDLE_SPEED * dt;
  paddle.x = Math.max(6, Math.min(W - paddle.w - 6, paddle.x));
}
