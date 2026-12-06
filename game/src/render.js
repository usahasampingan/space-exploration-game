// Pelagic Drift: everything the player sees, drawn on one canvas — the
// belt itself, the ship, and the whole interface. No images are loaded:
// every planet, star and panel is drawn in code.
import { PLANETS, SHIP, STATION, VIEW, WORLD } from './config.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const FONT = '13px "Courier New", monospace';
const FONT_BIG = 'bold 20px "Courier New", monospace';
const FONT_TITLE = 'bold 44px "Courier New", monospace';
const FONT_SUB = '16px "Courier New", monospace';

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = '#0b1526';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = '#2c4a6b';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
  const g = ctx.createRadialGradient(x - p.radius * 0.35, y - p.radius * 0.35, p.radius * 0.1, x, y, p.radius);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  if (p.ring) {
    ctx.strokeStyle = 'rgba(217,164,65,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 1.55, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = p.scanned ? '#7dffa8' : 'rgba(207,230,255,0.35)';
  ctx.lineWidth = p.scanned ? 2.5 : 1;
  ctx.beginPath();
  ctx.arc(x, y, p.radius + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#eaf4ff';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), x, y - p.radius - 14);
  ctx.font = FONT;
  ctx.fillStyle = p.scanned ? '#7dffa8' : '#9fc3e8';
  ctx.fillText(p.scanned ? `✓ ${p.resource}` : 'UNCHARTED', x, y + p.radius + 16);
  if (p.scanned) {
    ctx.fillStyle = '#7dffa8';
    ctx.beginPath();
    ctx.arc(x + p.radius * 0.7, y - p.radius * 0.7, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06220f';
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.fillText('✓', x + p.radius * 0.7, y - p.radius * 0.7 + 0.5);
  }
  void time;
}

function drawShip(ctx, world, cam) {
  const s = world.ship;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle + Math.PI / 2);
  if (s.flame > 0) {
    ctx.fillStyle = `rgba(255,${Math.round(140 + 90 * s.flame)},40,${0.75 * s.flame})`;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + 16 * s.flame + 6);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#274b6d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#39c6ff';
  ctx.beginPath();
  ctx.arc(0, -3, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (world.scan.target) {
    const t = world.scan.target;
    const tx = t.x - cam.x;
    const ty = t.y - cam.y;
    ctx.strokeStyle = 'rgba(125,255,168,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, t.radius + 14 + 6 * Math.sin(world.clock * 6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dffa8';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING… ${Math.round(world.scan.progress * 100)}%`, tx, ty - t.radius - 30);
  }
}

/** The camera follows the ship, clamped to the map. */
function cameraFor(world) {
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, world.ship.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, world.ship.y - VIEW.height / 2)),
  };
}

function drawMinimap(ctx, world) {
  const mw = 200;
  const mh = 134;
  const x0 = VIEW.width - mw - 14;
  const y0 = VIEW.height - mh - 14;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  ctx.fillStyle = '#060e1c';
  ctx.fillRect(x0, y0, mw, mh);
  ctx.strokeStyle = '#2c4a6b';
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, mw, mh);
  ctx.fillStyle = '#9fc3e8';
  ctx.font = '11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('BELT MAP', x0 + 8, y0 + 14);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x0 + STATION.x * sx - 2, y0 + STATION.y * sy - 2, 4, 4);
  for (const p of world.planets) {
    ctx.fillStyle = p.scanned ? '#7dffa8' : p.color;
    ctx.beginPath();
    ctx.arc(x0 + p.x * sx, y0 + p.y * sy, p.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of world.asteroids) {
    ctx.fillStyle = 'rgba(160,170,190,0.7)';
    ctx.fillRect(x0 + a.x * sx - 1, y0 + a.y * sy - 1, 2, 2);
  }
  const vx = x0 + (cameraFor(world).x * sx);
  const vy = y0 + (cameraFor(world).y * sy);
  ctx.strokeStyle = 'rgba(207,230,255,0.6)';
  ctx.strokeRect(vx, vy, VIEW.width * sx, VIEW.height * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + world.ship.x * sx, y0 + world.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, world) {
  const charted = world.planets.filter((p) => p.scanned).length;
  ctx.fillStyle = '#050a16';
  ctx.fillRect(0, 0, VIEW.width, 46);
  ctx.strokeStyle = '#2c4a6b';
  ctx.beginPath();
  ctx.moveTo(0, 46.5);
  ctx.lineTo(VIEW.width, 46.5);
  ctx.stroke();
  ctx.fillStyle = '#eaf4ff';
  ctx.font = FONT_BIG;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PELAGIC DRIFT', 14, 24);
  ctx.font = FONT;
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('VERIDIA BELT SURVEY', 208, 25);
  bar(ctx, 420, 14, 150, 18, world.fuel / 100, '#39c6ff', `FUEL ${Math.round(world.fuel)}%`);
  bar(ctx, 584, 14, 150, 18, world.hull / 100, world.hull > 40 ? '#7dffa8' : '#ff7a5c', `HULL ${Math.round(world.hull)}%`);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = FONT;
  ctx.fillText(`CARGO ${world.cargo}/6`, 758, 24);
  ctx.fillText(`CREDITS ${world.credits}`, 850, 24);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SOL ${Math.floor(world.clock)}`, 980, 24);
  ctx.fillStyle = world.autopilot ? '#7dffa8' : '#9fc3e8';
  ctx.fillText(world.autopilot ? 'AUTOPILOT ON [P]' : 'AUTOPILOT OFF [P]', 1080, 24);

  // Objectives, left.
  ctx.fillStyle = '#060e1c';
  ctx.fillRect(12, 60, 216, 118);
  ctx.strokeStyle = '#2c4a6b';
  ctx.strokeRect(12.5, 60.5, 216, 118);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVES', 24, 78);
  ctx.font = FONT;
  ctx.fillStyle = '#cfe6ff';
  const lines = world.planets.map((p) => `${p.scanned ? '✓' : '○'} Chart ${p.name}`);
  lines.push(`${charted === 6 ? '✓' : '○'} File chart at Meridian`);
  lines.forEach((line, i) => ctx.fillText(line, 24, 100 + i * 16));

  // Discovery log, right. Each entry wraps to two short lines at most,
  // so no line ever runs past the panel's edge.
  ctx.fillStyle = '#060e1c';
  ctx.fillRect(1004, 60, 264, 212);
  ctx.strokeStyle = '#2c4a6b';
  ctx.strokeRect(1004.5, 60.5, 264, 212);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText('DISCOVERY LOG', 1016, 78);
  ctx.font = '11px "Courier New", monospace';
  ctx.fillStyle = '#cfe6ff';
  const entries = world.log.slice(-6);
  let ly = 98;
  for (const e of entries) {
    const text = `SOL ${Math.floor(e.sol)} — ${e.text}`;
    const first = text.slice(0, 34);
    const rest = text.slice(34, 68);
    ctx.fillText(first, 1016, ly);
    if (rest) ctx.fillText(rest, 1016, ly + 13);
    ly += rest ? 30 : 17;
    if (ly > 258) break;
  }

  // Controls hint, bottom left.
  ctx.fillStyle = '#060e1c';
  ctx.fillRect(12, VIEW.height - 34, 560, 22);
  ctx.fillStyle = '#9fc3e8';
  ctx.font = '12px "Courier New", monospace';
  ctx.fillText('W/↑ thrust · A D steer · S brake · E scan · P autopilot · M sound · R restart', 20, VIEW.height - 19);

  if (world.message && world.clock < world.messageUntil) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, 66);
  }
  drawMinimap(ctx, world);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4,8,18,0.84)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = FONT_TITLE;
  ctx.textAlign = 'center';
  ctx.fillText('PELAGIC DRIFT', VIEW.width / 2, 300);
  ctx.fillStyle = '#39c6ff';
  ctx.font = FONT_SUB;
  ctx.fillText('A cartographer\'s run across the Veridia Belt', VIEW.width / 2, 336);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = FONT;
  ctx.fillText('Chart all six worlds. Mind your fuel. Dodge the rocks. Come home.', VIEW.width / 2, 380);
  ctx.fillStyle = world.clock % 1 < 0.6 ? '#ffd76a' : '#8a6420';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', VIEW.width / 2, 440);
  ctx.fillStyle = '#9fc3e8';
  ctx.font = FONT;
  ctx.fillText('Thrust W/↑ · Steer A D · Brake S · Scan E · Autopilot P', VIEW.width / 2, 480);
}

function drawEnd(ctx, world, complete) {
  ctx.fillStyle = complete ? 'rgba(6,30,16,0.78)' : 'rgba(30,8,6,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = complete ? '#7dffa8' : '#ff7a5c';
  ctx.font = FONT_TITLE;
  ctx.textAlign = 'center';
  ctx.fillText(complete ? 'SURVEY COMPLETE' : 'SURVEY LOST', VIEW.width / 2, 300);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = FONT_SUB;
  const charted = world.planets.filter((p) => p.scanned).length;
  ctx.fillText(
    complete
      ? `All six worlds charted in ${Math.floor(world.clock)} sols. The Belt finally has a map.`
      : `Only ${charted} of 6 worlds charted. The Belt keeps its secrets — this time.`,
    VIEW.width / 2,
    344,
  );
  ctx.font = FONT_BIG;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${world.score}  ·  CREDITS ${world.credits}  ·  TIME ${Math.floor(world.clock)} SOL`, VIEW.width / 2, 396);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = FONT;
  ctx.fillText('— PRESS R TO FLY AGAIN —', VIEW.width / 2, 440);
}

/** Draw one frame: the belt, the ship, the interface, and any screen. */
export function draw(ctx, world) {
  const cam = cameraFor(world);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#04060f');
  g.addColorStop(1, '#0a1226');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const n of world.nebulae) {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    if (x < -500 || x > VIEW.width + 500 || y < -500 || y > VIEW.height + 500) continue;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    rg.addColorStop(0, `hsla(${n.hue},70%,45%,0.16)`);
    rg.addColorStop(1, 'hsla(0,0%,0%,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of world.stars) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < 0 || x > VIEW.width || y < 0 || y > VIEW.height) continue;
    ctx.fillStyle = `rgba(230,240,255,${0.35 + 0.4 * Math.abs(Math.sin(world.clock * 0.8 + s.twinkle))})`;
    ctx.fillRect(x, y, s.r, s.r);
  }
  const sx = STATION.x - cam.x;
  const sy = STATION.y - cam.y;
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, STATION.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2f10';
  ctx.beginPath();
  ctx.arc(sx, sy, STATION.radius - 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN ANCHORAGE', sx, sy - STATION.radius - 12);
  ctx.font = FONT;
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('HOME — DOCK TO REFUEL', sx, sy + STATION.radius + 16);
  for (const p of world.planets) drawPlanet(ctx, p, cam, world.clock);
  for (const a of world.asteroids) {
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6d7686';
    ctx.strokeStyle = '#3c4351';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.radius * (0.8 + 0.25 * Math.sin(i * 2.7));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const p of world.particles) {
    ctx.fillStyle = `rgba(255,180,80,${Math.max(0, p.life / p.max) * 0.8})`;
    ctx.fillRect(p.x - cam.x - 1.5, p.y - cam.y - 1.5, 3, 3);
  }
  drawShip(ctx, world, cam);
  // The title screen stands alone: no HUD panels behind the title text.
  if (world.screen === SCREEN_PLAY) drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_COMPLETE) drawEnd(ctx, world, true);
  if (world.screen === SCREEN_OVER) drawEnd(ctx, world, false);
}
