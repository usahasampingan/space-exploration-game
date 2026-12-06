// Pelagic Drift: fixed configuration for the Veridia Belt survey.
// Every number here is part of the game's own design: a seeded, fixed
// map, so the same game loads the same way for every player.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 3600, height: 2400 };
export const SEED = 20261204;

// Ship handling: thrust accelerates, space drags a little, the ship
// keeps drifting after the burn stops. Fuel is the real limit.
export const SHIP = {
  radius: 14,
  accel: 170,
  turnRate: 3.4,
  drag: 0.12,
  maxSpeed: 280,
  fuelMax: 120,
  thrustDrain: 1.2,
  autopilotDrain: 1.2,
  hullMax: 100,
  scanRange: 230,
  scanSeconds: 1.2,
};

// Home base. Docking here refuels and repairs the ship.
export const STATION = {
  name: 'Meridian Anchorage',
  x: 420,
  y: 1200,
  radius: 46,
  dockRange: 90,
  refuelRate: 22,
  repairRate: 14,
};

// The six worlds worth reaching. Each one holds one resource; scanning
// it charts the world, fills the log and pays its value in credits.
export const PLANETS = [
  {
    name: 'Thalassa', x: 760, y: 520, radius: 64,
    color: '#3f8fd2', dark: '#1c4d7a', ring: false,
    resource: 'Water Ice', value: 120,
    blurb: 'a blue ocean world, its ice caps glinting',
  },
  {
    name: 'Ferrum-9', x: 1560, y: 360, radius: 52,
    color: '#b0562f', dark: '#6e3018', ring: false,
    resource: 'Titanium Ore', value: 150,
    blurb: 'a rust-red forge world, scarred by old mines',
  },
  {
    name: 'Aurelia', x: 2440, y: 620, radius: 70,
    color: '#d9a441', dark: '#8a6420', ring: true,
    resource: 'Aurum Dust', value: 200,
    blurb: 'a golden desert world wearing a thin bright ring',
  },
  {
    name: 'Glaciem', x: 3120, y: 1120, radius: 58,
    color: '#7fd4d9', dark: '#3d8a94', ring: false,
    resource: 'Helium-3', value: 180,
    blurb: 'a pale ice giant, cold enough to hold its breath',
  },
  {
    name: 'Viridis', x: 2620, y: 1920, radius: 66,
    color: '#4fae5f', dark: '#256b33', ring: false,
    resource: 'Xenospores', value: 220,
    blurb: 'a jungle world, green all the way to orbit',
  },
  {
    name: 'Cinder', x: 1180, y: 2020, radius: 48,
    color: '#c23b2e', dark: '#701d15', ring: false,
    resource: 'Magma Crystals', value: 160,
    blurb: 'a volcanic world, glowing cracks across its night side',
  },
];

// Drifting rocks. They hurt on impact, so a route is a decision.
export const ASTEROIDS = { count: 26, beltX: 1950, beltY: 1250, beltR: 520, minR: 10, maxR: 26 };
export const STARS = { count: 230 };
