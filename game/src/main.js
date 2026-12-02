// main.js — boot, the fixed-step 60 Hz loop, sharp canvas resizing, and ?shot mode.
// In shot mode a scene is staged through shots.js, played briefly by the autopilot,
// then held so the screenshot driver captures settled, real game state.

import { H, W } from './config.js';
import { createGame, startGame, stepPlay, stepTitle } from './gamecore.js';
import { render } from './render.js';
import { initAudio } from './audio.js';
import { makeInput, takePress } from './input.js';
import { autopilotInput, stageScene } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 55) || 55;
const shot = params.get('shot');

const state = createGame(seed);
const input = makeInput(canvas);

function fitCanvas() {
  // Letterbox the 1280x720 stage inside the window, anchored to the top-left so the
  // stage never tiles or offsets. Guard the scale: a headless viewport can briefly
  // report 0, and a 0-size canvas would paint nothing.
  let scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  if (!Number.isFinite(scale) || scale <= 0) scale = 1;
  canvas.style.position = 'absolute';
  canvas.style.left = `${Math.max(0, Math.floor((window.innerWidth - W * scale) / 2))}px`;
  canvas.style.top = `${Math.max(0, Math.floor((window.innerHeight - H * scale) / 2))}px`;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.margin = '0';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let shotFrames = 0;
if (shot) {
  stageScene(state, shot);
} else {
  state.screen = 'title';
}

const STEP = 1 / 60;
let acc = 0;
let last = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

  while (acc >= STEP) {
    acc -= STEP;
    if (shot) {
      // Play the staged scene briefly under autopilot, then hold the frame.
      if (shotFrames < 40 && state.screen === 'play') {
        stepPlay(state, STEP, autopilotInput(state));
      } else if (state.screen === 'over') {
        state.time += STEP; // keep the restart prompt blinking
      }
      shotFrames++;
      continue;
    }
    if (takePress(input, 'enter')) {
      initAudio();
      if (state.screen !== 'play') startGame(state);
    }
    if (takePress(input, 'r') && state.screen === 'over') { initAudio(); startGame(state); }
    if (takePress(input, 'p') && state.screen === 'play') state.paused = !state.paused;
    if (state.paused) continue;
    if (state.screen === 'play') stepPlay(state, STEP, input);
    else stepTitle(state, STEP);
  }
  render(ctx, state);
}
requestAnimationFrame(frame);
