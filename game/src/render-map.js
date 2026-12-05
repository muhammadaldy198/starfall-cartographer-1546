// Star-map rendering: nebula regions, 24 planets, storms, route line and the ship.
import { MAP, worldPoint, routeForecast } from "./state.js";
import { REGIONS } from "./world-data.js";
import { label, monoLabel, seededRandom, hashString, diamond, AMBER, CORAL, CYAN, INK } from "./draw-kit.js";

const STARS = (() => {
  const random = seededRandom(90210);
  return Array.from({ length: 340 }, () => ({
    x: random(), y: random(), r: 0.6 + random() * 1.7, tw: random() * 6.28,
  }));
})();

let backdropCache = null;
let mapCache = null;

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function drawSpaceBackdrop(ctx, state) {
  if (!backdropCache) {
    backdropCache = makeCanvas(1280, 800);
    const cache = backdropCache.getContext("2d");
    const gradient = cache.createLinearGradient(0, 0, 1280, 800);
    gradient.addColorStop(0, "#07102e");
    gradient.addColorStop(0.45, "#0a1030");
    gradient.addColorStop(1, "#160b2e");
    cache.fillStyle = gradient;
    cache.fillRect(0, 0, 1280, 800);
    for (const star of STARS) {
      cache.globalAlpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(star.tw));
      cache.fillStyle = star.r > 1.8 ? "#ffe9b8" : "#cfeaff";
      cache.beginPath();
      cache.arc(star.x * 1280, star.y * 800, star.r, 0, 6.29);
      cache.fill();
    }
    cache.globalAlpha = 1;
  }
  ctx.drawImage(backdropCache, 0, 0);
  void state;
}

function regionCentres(state) {
  return REGIONS.map((region, index) => {
    const members = state.worlds.filter((w) => w.region === index);
    return {
      region,
      x: MAP.x + members.reduce((sum, w) => sum + w.x, 0) / members.length * MAP.w,
      y: MAP.y + members.reduce((sum, w) => sum + w.y, 0) / members.length * MAP.h,
    };
  });
}

function buildMapBackground(state) {
  mapCache = makeCanvas(1280, 800);
  const ctx = mapCache.getContext("2d");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.clip();
  const sky = ctx.createRadialGradient(430, 300, 60, 430, 340, 760);
  sky.addColorStop(0, "#16265c");
  sky.addColorStop(0.55, "#0b1438");
  sky.addColorStop(1, "#05081f");
  ctx.fillStyle = sky;
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  for (const centre of regionCentres(state)) {
    const glow = ctx.createRadialGradient(centre.x, centre.y, 10, centre.x, centre.y, 205);
    glow.addColorStop(0, centre.region.glow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, 205, 0, 6.29);
    ctx.fill();
  }
  // Chart grid, like ruled atlas paper.
  ctx.strokeStyle = "rgba(120,190,230,0.10)";
  ctx.lineWidth = 1;
  for (let gx = MAP.x + 72; gx < MAP.x + MAP.w; gx += 72) {
    ctx.beginPath(); ctx.moveTo(gx, MAP.y); ctx.lineTo(gx, MAP.y + MAP.h); ctx.stroke();
  }
  for (let gy = MAP.y + 69; gy < MAP.y + MAP.h; gy += 69) {
    ctx.beginPath(); ctx.moveTo(MAP.x, gy); ctx.lineTo(MAP.x + MAP.w, gy); ctx.stroke();
  }
  for (const star of STARS) {
    ctx.globalAlpha = 0.5 + 0.35 * Math.sin(star.tw * 2);
    ctx.fillStyle = "#dff3ff";
    ctx.beginPath();
    ctx.arc(MAP.x + star.x * MAP.w, MAP.y + star.y * MAP.h, star.r * 0.85, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const labelSpots = [[0.125, 0.47], [0.755, 0.045], [0.175, 0.60], [0.425, 0.035], [0.825, 0.60], [0.30, 0.70]];
  REGIONS.forEach((region, i) => {
    label(ctx, region.name, MAP.x + labelSpots[i][0] * MAP.w, MAP.y + labelSpots[i][1] * MAP.h,
      13, region.color, 800, "center");
  });
  ctx.restore();
}

export function drawStarMap(ctx, state) {
  if (!mapCache) buildMapBackground(state);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.clip();
  ctx.drawImage(mapCache, 0, 0);

  for (const storm of state.storms) drawStorm(ctx, state, storm);
  for (const world of state.worlds) drawPlanet(ctx, state, world);
  drawRouteLine(ctx, state);
  drawShip(ctx, state);
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.strokeStyle = "rgba(110,205,230,0.5)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(ctx, "STAR CHART — 24 WORLDS · 6 REGIONS", MAP.x + 16, MAP.y + 20, 14, CYAN, 800);
  monoLabel(ctx, `CHARTED ${state.charted.size}/24`, MAP.x + MAP.w - 16, MAP.y + 20, 14, AMBER, "right");
}

function drawRouteLine(ctx, state) {
  if (state.selected === state.current || state.ship.travelling) return;
  const from = worldPoint(state.worlds[state.current]);
  const to = worldPoint(state.worlds[state.selected]);
  const route = routeForecast(state, state.selected);
  ctx.save();
  ctx.setLineDash([8, 7]);
  ctx.lineDashOffset = -state.time * 26;
  ctx.strokeStyle = route.storm ? CORAL : AMBER;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - 34, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const t = 0.5;
  const midX = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * ((from.x + to.x) / 2) + t * t * to.x;
  const midY = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * ((from.y + to.y) / 2 - 34) + t * t * to.y + 66;
  ctx.beginPath();
  ctx.roundRect(midX - 100, midY - 15, 200, 30, 8);
  ctx.fillStyle = "rgba(8,14,32,0.92)";
  ctx.fill();
  ctx.strokeStyle = route.storm ? CORAL : AMBER;
  ctx.stroke();
  monoLabel(ctx, `${route.fuel} FUEL · ${route.days} DAY${route.days > 1 ? "S" : ""}${route.storm ? " · STORM" : ""}`,
    midX, midY + 1, 13, route.storm ? CORAL : AMBER, "center");
  ctx.restore();
}

function drawStorm(ctx, state, storm) {
  const x = MAP.x + storm.x * MAP.w;
  const y = MAP.y + storm.y * MAP.h;
  const r = storm.r * MAP.w;
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 4, x, y, r);
  glow.addColorStop(0, "rgba(255,110,90,0.34)");
  glow.addColorStop(0.7, "rgba(180,80,220,0.20)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let step = 0; step <= 26; step++) {
      const t = step / 26;
      const angle = arm * 2.09 + t * 4.4 + state.time * 0.55;
      const rr = 6 + t * (r - 12);
      const px = x + Math.cos(angle) * rr;
      const py = y + Math.sin(angle) * rr * 0.72;
      if (step === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = arm === 0 ? "rgba(255,150,120,0.85)" : "rgba(190,140,255,0.7)";
    ctx.lineWidth = 3.2 - arm * 0.6;
    ctx.stroke();
  }
  label(ctx, `⚠ ${storm.name}`, x, storm.labelAbove ? y - r * 0.78 - 8 : y + r * 0.78 + 10, 12.5, "#ffb09a", 800, "center");
  ctx.restore();
}

function buildPlanetSprite(world) {
  const sprite = makeCanvas(150, 150);
  const ctx = sprite.getContext("2d");
  const random = seededRandom(hashString(world.name));
  const cx = 75;
  const cy = 75;
  if (world.ringed) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.strokeStyle = `hsla(${world.hue},85%,78%,0.75)`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, world.radius * 1.75, world.radius * 0.48, 0, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = `hsla(${world.hue},85%,88%,0.45)`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, world.radius * 2.05, world.radius * 0.56, 0, 0, 6.29); ctx.stroke();
    ctx.restore();
  }
  const body = ctx.createRadialGradient(
    cx - world.radius * 0.45, cy - world.radius * 0.5, 2,
    cx, cy, world.radius * 1.25);
  body.addColorStop(0, `hsl(${world.hue},88%,82%)`);
  body.addColorStop(0.45, `hsl(${world.hue},78%,56%)`);
  body.addColorStop(0.82, `hsl(${world.hue},72%,32%)`);
  body.addColorStop(1, `hsl(${world.hue},70%,18%)`);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(cx, cy, world.radius, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, world.radius, 0, 6.29); ctx.clip();
  for (let band = 0; band < 4; band++) {
    ctx.fillStyle = `hsla(${(world.hue + 38) % 360},80%,${62 + band * 6}%,0.30)`;
    const by = cy - world.radius + (band + 0.5) * (world.radius * 2 / 4) + (random() - 0.5) * 5;
    ctx.beginPath();
    ctx.ellipse(cx + (random() - 0.5) * 10, by, world.radius * 1.05, world.radius * 0.20, 0, 0, 6.29);
    ctx.fill();
  }
  for (let blob = 0; blob < 5; blob++) {
    ctx.fillStyle = `hsla(${(world.hue + 90) % 360},70%,70%,0.34)`;
    ctx.beginPath();
    ctx.ellipse(cx + (random() - 0.5) * world.radius * 1.3,
      cy + (random() - 0.5) * world.radius * 1.3,
      4 + random() * world.radius * 0.42, 3 + random() * world.radius * 0.26, random() * 3, 0, 6.29);
    ctx.fill();
  }
  const shade = ctx.createLinearGradient(cx - world.radius, 0, cx + world.radius, 0);
  shade.addColorStop(0.55, "rgba(0,0,20,0)");
  shade.addColorStop(1, "rgba(0,0,25,0.52)");
  ctx.fillStyle = shade;
  ctx.fillRect(cx - world.radius, cy - world.radius, world.radius * 2, world.radius * 2);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, world.radius, 0, 6.29); ctx.stroke();
  return sprite;
}

export function drawPlanet(ctx, state, world) {
  const point = worldPoint(world);
  const charted = state.charted.has(world.index);
  const selected = state.selected === world.index;
  const here = state.current === world.index && !state.ship.travelling;

  if (selected) {
    ctx.save();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -state.time * 18;
    ctx.beginPath(); ctx.arc(point.x, point.y, world.radius + 13, 0, 6.29); ctx.stroke();
    ctx.restore();
  }
  if (here && state.scanPulse > 0) {
    ctx.strokeStyle = `rgba(67,232,216,${state.scanPulse * 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(point.x, point.y, world.radius + 18 + (1 - state.scanPulse) * 90, 0, 6.29);
    ctx.stroke();
  }
  // Orbit ring and moons first, so the planet body sits cleanly on top.
  ctx.strokeStyle = "rgba(170,220,255,0.20)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(point.x, point.y, world.radius + 8, 0, 6.29); ctx.stroke();
  for (let moon = 0; moon < world.moons; moon++) {
    const angle = state.time * (0.35 + moon * 0.16) + world.index + moon * 2.4;
    const mx = point.x + Math.cos(angle) * (world.radius + 8);
    const my = point.y + Math.sin(angle) * (world.radius + 8) * 0.92;
    ctx.fillStyle = "#d9e6f2";
    ctx.beginPath(); ctx.arc(mx, my, 3, 0, 6.29); ctx.fill();
  }
  if (!world.sprite) world.sprite = buildPlanetSprite(world);
  ctx.drawImage(world.sprite, point.x - 75, point.y - 75);

  if (world.port) diamond(ctx, point.x + world.radius + 7, point.y - world.radius - 4, 5, AMBER);
  if (charted) label(ctx, "✓", point.x - world.radius - 8, point.y - world.radius - 3, 14, "#69e58a", 900, "center");
  const labelY = point.y + world.radius + 15;
  if (!world.labelWidth) {
    ctx.font = "800 13px 'Trebuchet MS', Verdana, sans-serif";
    world.labelWidth = ctx.measureText(world.name).width;
  }
  const width = world.labelWidth;
  ctx.fillStyle = "rgba(5,10,26,0.72)";
  ctx.beginPath(); ctx.roundRect(point.x - width / 2 - 5, labelY - 9, width + 10, 18, 6); ctx.fill();
  label(ctx, world.name, point.x, labelY + 0.5, 13, selected ? AMBER : INK, 800, "center");
}

export function drawShip(ctx, state) {
  const ship = state.ship;
  const drawX = ship.travelling ? ship.x : ship.x - 38;
  const drawY = ship.travelling ? ship.y : ship.y - 30;
  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(ship.angle);
  const flame = ship.travelling ? 22 + Math.sin(state.time * 26) * 6 : 11 + Math.sin(state.time * 9) * 3;
  const flameGradient = ctx.createLinearGradient(-16, 0, -16 - flame, 0);
  flameGradient.addColorStop(0, "#fff3b0");
  flameGradient.addColorStop(0.45, "#ff9f43");
  flameGradient.addColorStop(1, "rgba(255,90,60,0)");
  ctx.fillStyle = flameGradient;
  ctx.beginPath();
  ctx.moveTo(-14, -5); ctx.lineTo(-16 - flame, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
  // Swept wings, brass hull, glass canopy: one readable silhouette.
  ctx.fillStyle = "#2a9db8";
  ctx.beginPath();
  ctx.moveTo(-4, -4); ctx.lineTo(-19, -19); ctx.lineTo(-9, -3); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 4); ctx.lineTo(-19, 19); ctx.lineTo(-9, 3); ctx.closePath(); ctx.fill();
  const hull = ctx.createLinearGradient(0, -10, 0, 10);
  hull.addColorStop(0, "#ffe2a0");
  hull.addColorStop(0.5, "#f2a541");
  hull.addColorStop(1, "#b85c1e");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(8, -8); ctx.lineTo(-15, -6); ctx.lineTo(-18, 0);
  ctx.lineTo(-15, 6); ctx.lineTo(8, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,35,5,0.8)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#bdf3ff";
  ctx.beginPath(); ctx.ellipse(9, 0, 8, 4.6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(12, -1.5, 1.8, 0, 6.29); ctx.fill();
  ctx.restore();
  label(ctx, "SV STARFALL", drawX, drawY - 30, 11.5, "#ffe2a0", 800, "center");
}
