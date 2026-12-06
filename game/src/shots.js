// Pelagic Drift: the screenshot scenes behind ?shot=start|play|scan|done.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by the game's own autopilot, so the frame is
// what a real game looks like and the same seed always gives the same
// frame. This mirrors the kit starter's shots.js pattern.
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, autopilotInput, createWorld, stepWorld } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const SCAN_SECONDS = 75;
const DONE_LIMIT_SECONDS = 600;

/** Run the world forward with the autopilot until `stop` says enough. */
function runForward(world, seconds, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, autopilotInput(world), STEP);
    if (stop && stop(world, events)) break;
    if (world.screen === SCREEN_OVER || world.screen === SCREEN_COMPLETE) break;
  }
}

function scannedCount(world) {
  return world.planets.filter((p) => p.scanned).length;
}

/**
 * Set `world` to the named scene and return the screen to draw over it:
 * start (title, drifting), play (mid-flight, first world charted), scan
 * (mid-scan of the third world, log filling up), done (chart filed at
 * home). Any other name is start.
 */
export function stageShot(name, world) {
  const fresh = createWorld();
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  if (name !== 'play' && name !== 'scan' && name !== 'done') {
    // Title: the ship drifts gently past the station while the title is up.
    world.ship.vx = 14;
    world.ship.vy = -7;
    world.screen = SCREEN_PLAY;
    for (let i = 0; i < START_SECONDS / STEP; i += 1) stepWorld(world, { thrust: false, turn: 0, brake: false, scan: false }, STEP);
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  // The pilot only burns while the game is actually playing.
  world.screen = SCREEN_PLAY;
  if (name === 'play') {
    runForward(world, PLAY_SECONDS, (w) => scannedCount(w) >= 1);
    world.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'scan') {
    // Hold the frame mid-scan, not the instant the beam touches.
    runForward(world, SCAN_SECONDS, (w) => scannedCount(w) >= 2 && w.scan.target !== null && w.scan.progress > 0.45);
    world.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  runForward(world, DONE_LIMIT_SECONDS, (w) => w.screen === SCREEN_COMPLETE);
  if (world.screen !== SCREEN_COMPLETE) {
    world.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  return { screen: SCREEN_COMPLETE };
}
