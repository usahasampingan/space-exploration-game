// Pelagic Drift: the world itself — state, physics, scanning, the log
// and the autopilot. No drawing here; render.js reads this state.
import { ASTEROIDS, PLANETS, SEED, SHIP, STARS, STATION, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_OVER = 'over';

export const EVENT_SCANNED = 1;
export const EVENT_HIT = 2;
export const EVENT_DOCKED = 4;
export const EVENT_COMPLETE = 8;
export const EVENT_OVER = 16;

/** Mulberry32: a tiny seeded random, so the map is the same every run. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** A fresh world: ship at the station, nothing charted, clock at zero. */
export function createWorld() {
  const random = makeRandom(SEED);
  const stars = [];
  for (let i = 0; i < STARS.count; i += 1) {
    stars.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: 260 + random() * 320,
      hue: [210, 280, 190, 320][i % 4],
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    const a = random() * Math.PI * 2;
    const r = random() * ASTEROIDS.beltR;
    asteroids.push({
      x: ASTEROIDS.beltX + Math.cos(a) * r,
      y: ASTEROIDS.beltY + Math.sin(a) * r * 0.8,
      radius: ASTEROIDS.minR + random() * (ASTEROIDS.maxR - ASTEROIDS.minR),
      vx: (random() - 0.5) * 12,
      vy: (random() - 0.5) * 12,
      spin: (random() - 0.5) * 0.6,
      rot: random() * Math.PI * 2,
    });
  }
  return {
    screen: SCREEN_TITLE,
    clock: 0,
    ship: { x: STATION.x + 120, y: STATION.y, vx: 0, vy: 0, angle: -Math.PI / 2, flame: 0 },
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    cargo: 0,
    credits: 0,
    score: 0,
    planets: PLANETS.map((p) => ({ ...p, scanned: false })),
    asteroids,
    stars,
    nebulae,
    particles: [],
    log: [{ sol: 0, text: 'Survey launched from Meridian Anchorage. Chart all six worlds, then come home.' }],
    scan: { target: null, progress: 0 },
    scanCooldown: 0,
    invulnerable: 0,
    autopilot: false,
    docked: false,
    message: '',
    messageUntil: 0,
  };
}

/** Reset a world in place, keeping its seeded map. */
export function resetWorld(world) {
  const fresh = createWorld();
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function addLog(world, text) {
  world.log.push({ sol: world.clock, text });
  if (world.log.length > 9) world.log.shift();
}

function say(world, text) {
  world.message = text;
  world.messageUntil = world.clock + 3;
}

function nearestUnscanned(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const d = distance(world.ship.x, world.ship.y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/**
 * The autopilot: a real in-game feature (press P) and the pilot behind
 * the screenshots. Steers toward the nearest uncharted world, scans it
 * in range, then flies home once the chart is full. It dodges rocks by
 * steering around any asteroid dead ahead.
 */
export function autopilotInput(world) {
  const ship = world.ship;
  const homeD = distance(ship.x, ship.y, STATION.x, STATION.y);
  const allScanned = world.planets.every((p) => p.scanned);
  // Fuel is the real limit: running low means a refuelling stop at home
  // before the next leg, not a longer burn.
  const target = allScanned || (world.fuel < 30 && homeD > STATION.dockRange + 30)
    ? { x: STATION.x, y: STATION.y, radius: STATION.radius, name: STATION.name }
    : nearestUnscanned(world);
  if (!target) return { thrust: false, turn: 0, brake: false, scan: false };
  const d = distance(ship.x, ship.y, target.x, target.y);
  let want = angleTo(ship.x, ship.y, target.x, target.y);
  for (const a of world.asteroids) {
    const ad = distance(ship.x, ship.y, a.x, a.y);
    if (ad < 170) {
      const ahead = angleDiff(ship.angle, angleTo(ship.x, ship.y, a.x, a.y));
      if (Math.abs(ahead) < 0.7) want += ahead >= 0 ? -0.9 : 0.9;
    }
  }
  const diff = angleDiff(ship.angle, want);
  const turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  const speed = Math.hypot(ship.vx, ship.vy);
  const inRange = target.radius !== undefined && target.name !== STATION.name
    ? d < target.radius + SHIP.scanRange
    : d < STATION.dockRange + 40;
  if (target.name === STATION.name) {
    // Docking is a slow approach: arrive under 45 speed inside 90 units,
    // or the ship just orbits the station forever.
    return {
      thrust: Math.abs(diff) < 0.9 && d > 120 && speed < 160,
      turn,
      brake: d < 420 && speed > Math.max(45, d * 0.45),
      scan: false,
    };
  }
  return {
    thrust: Math.abs(diff) < 0.9 && d > target.radius + 60,
    turn,
    brake: speed > 200 && d < 320,
    scan: inRange,
  };
}

/**
 * One fixed step of the real rules. `input` is { thrust, turn (-1/0/1),
 * brake, scan }. Returns an event bitmask for sounds and screens.
 */
export function stepWorld(world, input, dt) {
  let events = 0;
  world.clock += dt;
  const ship = world.ship;
  if (world.invulnerable > 0) world.invulnerable -= dt;
  if (world.scanCooldown > 0) world.scanCooldown -= dt;

  // Steering and thrust. Burning fuel is what makes a route cost.
  ship.angle += input.turn * SHIP.turnRate * dt;
  const thrusting = input.thrust && world.fuel > 0 && world.screen === SCREEN_PLAY;
  if (thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    world.fuel = Math.max(0, world.fuel - SHIP.thrustDrain * dt);
    ship.flame = 1;
    if (Math.random() < 0.6) {
      world.particles.push({
        x: ship.x - Math.cos(ship.angle) * 18, y: ship.y - Math.sin(ship.angle) * 18,
        vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        life: 0.5, max: 0.5,
      });
    }
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(WORLD.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD.height - 40, ship.y));

  // Drifting rocks keep moving, and they hurt when they catch the ship.
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 20 || a.x > WORLD.width - 20) a.vx *= -1;
    if (a.y < 20 || a.y > WORLD.height - 20) a.vy *= -1;
    if (world.invulnerable <= 0 && world.screen === SCREEN_PLAY) {
      if (distance(ship.x, ship.y, a.x, a.y) < a.radius + SHIP.radius) {
        world.hull = Math.max(0, world.hull - 12);
        world.invulnerable = 1.2;
        ship.vx += (ship.x - a.x) * 2.2;
        ship.vy += (ship.y - a.y) * 2.2;
        say(world, `Hull hit! Asteroid strike — hull ${Math.round(world.hull)}%.`);
        addLog(world, `Asteroid strike. Hull down to ${Math.round(world.hull)}%.`);
        events |= EVENT_HIT;
        if (world.hull <= 0) {
          world.screen = SCREEN_OVER;
          events |= EVENT_OVER;
          return events;
        }
      }
    }
  }

  // Exhaust particles fade.
  for (const p of world.particles) p.life -= dt;
  world.particles = world.particles.filter((p) => p.life > 0);

  // Scanning: hold near a world and the survey fills in.
  let scanning = null;
  if (world.screen === SCREEN_PLAY && input.scan && world.scanCooldown <= 0) {
    for (const p of world.planets) {
      if (!p.scanned && distance(ship.x, ship.y, p.x, p.y) < p.radius + SHIP.scanRange) {
        scanning = p;
        break;
      }
    }
  }
  if (scanning) {
    if (world.scan.target !== scanning) world.scan = { target: scanning, progress: 0 };
    world.scan.progress += dt / SHIP.scanSeconds;
    if (world.scan.progress >= 1) {
      scanning.scanned = true;
      world.cargo += 1;
      world.credits += scanning.value;
      world.score += scanning.value;
      world.scanCooldown = 1;
      world.scan = { target: null, progress: 0 };
      addLog(world, `Charted ${scanning.name}: ${scanning.resource} (+${scanning.value} cr).`);
      say(world, `${scanning.name} charted — ${scanning.resource} secured.`);
      events |= EVENT_SCANNED;
    }
  } else {
    world.scan = { target: null, progress: 0 };
  }

  // Docking at home refuels and repairs; a full chart filed here ends it.
  const homeD = distance(ship.x, ship.y, STATION.x, STATION.y);
  const slow = Math.hypot(ship.vx, ship.vy) < 45;
  if (world.screen === SCREEN_PLAY && homeD < STATION.dockRange && slow) {
    if (!world.docked) {
      world.docked = true;
      events |= EVENT_DOCKED;
    }
    world.fuel = Math.min(SHIP.fuelMax, world.fuel + STATION.refuelRate * dt);
    world.hull = Math.min(SHIP.hullMax, world.hull + STATION.repairRate * dt);
    if (world.planets.every((p) => p.scanned)) {
      world.screen = SCREEN_COMPLETE;
      const timeBonus = Math.max(0, 600 - Math.round(world.clock));
      world.score += timeBonus;
      addLog(world, `Chart filed at Meridian Anchorage. Survey complete — score ${world.score}.`);
      events |= EVENT_COMPLETE;
    }
  } else {
    world.docked = false;
  }

  // Stranded with an empty tank, far from home, ends the run.
  if (world.screen === SCREEN_PLAY && world.fuel <= 0 && homeD > STATION.dockRange + 60 && speed < 8) {
    world.screen = SCREEN_OVER;
    addLog(world, 'Fuel exhausted, adrift. The survey ends here.');
    events |= EVENT_OVER;
  }
  return events;
}

export { distance };
