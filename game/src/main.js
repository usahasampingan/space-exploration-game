// Pelagic Drift: the game loop. A fixed-step loop runs the world, the
// keyboard steers the ship, and ?shot= stages a screenshot scene by
// playing the real rules forward with the autopilot (see shots.js).
import { VIEW } from './config.js';
import { attachInput, readInput } from './input.js';
import { soundDiscovered, soundDocked, soundHit, soundScan, toggleMuted } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_COMPLETE,
  EVENT_DOCKED,
  EVENT_HIT,
  EVENT_SCANNED,
  SCREEN_COMPLETE,
  SCREEN_OVER,
  SCREEN_PLAY,
  SCREEN_TITLE,
  autopilotInput,
  createWorld,
  resetWorld,
  stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = createWorld();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let shotMode = false;
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function launch() {
  if (world.screen === SCREEN_TITLE) world.screen = SCREEN_PLAY;
}

function restart() {
  resetWorld(world);
  world.screen = SCREEN_PLAY;
}

attachInput(canvas, {
  onKey: (key) => {
    if (key === 'enter' && world.screen === SCREEN_TITLE) launch();
    if (key === 'r' && (world.screen === SCREEN_OVER || world.screen === SCREEN_COMPLETE)) restart();
    if (key === 'p' && world.screen === SCREEN_PLAY) {
      world.autopilot = !world.autopilot;
    }
    if (key === 'm') toggleMuted();
  },
  onClick: () => {
    if (world.screen === SCREEN_TITLE) launch();
    else if (world.screen === SCREEN_OVER || world.screen === SCREEN_COMPLETE) restart();
  },
});

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      let input = readInput();
      if (world.screen === SCREEN_PLAY && world.autopilot) input = autopilotInput(world);
      if (world.screen === SCREEN_PLAY || world.screen === SCREEN_TITLE) {
        const wasScanning = world.scan.target !== null;
        const events = stepWorld(world, input, STEP);
        if (events & EVENT_SCANNED) soundDiscovered();
        else if (world.scan.target !== null && !wasScanning) soundScan();
        if (events & EVENT_HIT) soundHit();
        if (events & EVENT_DOCKED) soundDocked();
        if (events & EVENT_COMPLETE) soundDiscovered();
      } else {
        world.clock += STEP;
      }
    }
  }
  draw(ctx, world);
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage the named scene once and hold the frame.
  shotMode = true;
  const staged = stageShot(shot, world);
  world.screen = staged.screen;
  if (staged.screen === SCREEN_TITLE) world.clock = 6;
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
requestAnimationFrame(frame);
