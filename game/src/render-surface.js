// Surface mode: the rover crosses one world's terrain toward its four marked sites.
import { MAP } from "./state.js";
import { label, monoLabel, seededRandom, hashString, diamond, AMBER, CYAN, INK, DIM } from "./draw-kit.js";

export function surfacePoint(site) {
  return { x: MAP.x + site.sx * MAP.w, y: MAP.y + site.sy * MAP.h };
}

export function drawSurface(ctx, state) {
  const world = state.worlds[state.current];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, MAP.y, 0, MAP.y + MAP.h);
  sky.addColorStop(0, `hsl(${world.hue},72%,16%)`);
  sky.addColorStop(0.42, `hsl(${(world.hue + 40) % 360},68%,34%)`);
  sky.addColorStop(0.68, `hsl(${(world.hue + 70) % 360},76%,52%)`);
  sky.addColorStop(1, `hsl(${world.hue},60%,24%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);

  const random = seededRandom(hashString(world.name) + 77);
  for (let star = 0; star < 90; star++) {
    ctx.globalAlpha = 0.25 + random() * 0.6;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(MAP.x + random() * MAP.w, MAP.y + random() * MAP.h * 0.38, 0.8 + random() * 1.5, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A huge banded neighbour planet hangs over every landing site.
  const px = MAP.x + MAP.w * 0.80;
  const py = MAP.y + 118;
  const planet = ctx.createRadialGradient(px - 34, py - 36, 8, px, py, 96);
  planet.addColorStop(0, `hsl(${(world.hue + 120) % 360},85%,80%)`);
  planet.addColorStop(0.55, `hsl(${(world.hue + 120) % 360},75%,52%)`);
  planet.addColorStop(1, `hsl(${(world.hue + 120) % 360},70%,24%)`);
  ctx.fillStyle = planet;
  ctx.beginPath(); ctx.arc(px, py, 84, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(px, py, 84, 0, 6.29); ctx.clip();
  for (let band = 0; band < 6; band++) {
    ctx.fillStyle = `hsla(${(world.hue + 170) % 360},80%,72%,0.28)`;
    ctx.beginPath();
    ctx.ellipse(px, py - 66 + band * 26, 92, 10, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = `hsla(${(world.hue + 120) % 360},90%,85%,0.55)`;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(px, py + 8, 128, 30, -0.18, 0, 6.29); ctx.stroke();

  drawMountainRange(ctx, world, MAP.y + 300, 92, `hsl(${world.hue},55%,26%)`, 11);
  drawMountainRange(ctx, world, MAP.y + 356, 72, `hsl(${world.hue},58%,20%)`, 29);

  const ground = ctx.createLinearGradient(0, MAP.y + 360, 0, MAP.y + MAP.h);
  ground.addColorStop(0, `hsl(${world.hue},62%,34%)`);
  ground.addColorStop(1, `hsl(${world.hue},66%,16%)`);
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(MAP.x, MAP.y + 392);
  for (let step = 0; step <= 16; step++) {
    const x = MAP.x + step / 16 * MAP.w;
    const y = MAP.y + 392 + Math.sin(step * 1.35 + world.index) * 13;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(MAP.x + MAP.w, MAP.y + MAP.h);
  ctx.lineTo(MAP.x, MAP.y + MAP.h);
  ctx.closePath();
  ctx.fill();

  drawCratersAndCrystals(ctx, world);
  drawLander(ctx, state, world);
  for (const site of world.sites) drawSiteBeacon(ctx, state, site);
  drawRover(ctx, state, world);
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.strokeStyle = "rgba(110,205,230,0.5)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(ctx, `SURFACE — ${world.name.toUpperCase()} · ${world.kind.toUpperCase()}`, MAP.x + 16, MAP.y + 20, 14, CYAN, 800);
  monoLabel(ctx, `SITES ${world.sites.filter((s) => state.sitesDone.has(s.id)).length}/4 · ROVER BATTERY ${Math.round(state.rover.battery)}%`,
    MAP.x + MAP.w - 16, MAP.y + 20, 13.5, AMBER, "right");
}

function drawMountainRange(ctx, world, baseY, height, color, seedOffset) {
  const random = seededRandom(hashString(world.name) + seedOffset);
  const peaks = [];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(MAP.x, baseY + 70);
  let x = MAP.x;
  while (x < MAP.x + MAP.w) {
    const peakX = x + 34 + random() * 58;
    const peakY = baseY - random() * height;
    peaks.push([peakX, peakY]);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(peakX + 30 + random() * 44, baseY + 44 + random() * 24);
    x = peakX + 58 + random() * 40;
  }
  ctx.lineTo(MAP.x + MAP.w, baseY + 80);
  ctx.closePath();
  ctx.fill();
  // Pale caps and a lit ridge line keep the range from reading as flat triangles.
  ctx.fillStyle = "rgba(235,245,255,0.82)";
  for (const [peakX, peakY] of peaks) {
    ctx.beginPath();
    ctx.moveTo(peakX - 13, peakY + 17);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(peakX + 13, peakY + 17);
    ctx.lineTo(peakX + 4, peakY + 12);
    ctx.lineTo(peakX - 3, peakY + 19);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCratersAndCrystals(ctx, world) {
  const random = seededRandom(hashString(world.name) + 401);
  for (let crater = 0; crater < 9; crater++) {
    const x = MAP.x + 50 + random() * (MAP.w - 100);
    const y = MAP.y + 420 + random() * 104;
    const r = 18 + random() * 34;
    ctx.fillStyle = `hsla(${world.hue},60%,12%,0.55)`;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.30, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = `hsla(${world.hue},80%,72%,0.35)`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y - 2, r, r * 0.30, 0, Math.PI, 6.29); ctx.stroke();
  }
  for (let cluster = 0; cluster < 12; cluster++) {
    const x = MAP.x + 36 + random() * (MAP.w - 72);
    const y = MAP.y + 414 + random() * 118;
    const nearSite = world.sites.some((site) => {
      const point = surfacePoint(site);
      return Math.abs(point.x - x) < 86 && Math.abs(point.y - y) < 74;
    });
    if (nearSite || (x < MAP.x + 185 && y > MAP.y + 430)) continue;
    for (let shard = 0; shard < 4; shard++) {
      const h = 14 + random() * 30;
      const lean = (random() - 0.5) * 12;
      ctx.fillStyle = `hsla(${186 + shard * 14},92%,${62 + shard * 7}%,0.88)`;
      ctx.beginPath();
      ctx.moveTo(x + shard * 8 - 12, y);
      ctx.lineTo(x + shard * 8 - 8 + lean, y - h);
      ctx.lineTo(x + shard * 8 - 3, y);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawLander(ctx, state, world) {
  const x = MAP.x + 74;
  const y = MAP.y + MAP.h * 0.80;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#d8e6f0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, 8); ctx.lineTo(-30, 34); ctx.moveTo(16, 8); ctx.lineTo(30, 34);
  ctx.moveTo(-30, 34); ctx.lineTo(-38, 34); ctx.moveTo(30, 34); ctx.lineTo(38, 34);
  ctx.stroke();
  const body = ctx.createLinearGradient(0, -34, 0, 14);
  body.addColorStop(0, "#ffe2a0");
  body.addColorStop(1, "#c96a24");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -40); ctx.lineTo(24, -8); ctx.lineTo(18, 12); ctx.lineTo(-18, 12); ctx.lineTo(-24, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#bdf3ff";
  ctx.beginPath(); ctx.arc(0, -16, 8, 0, 6.29); ctx.fill();
  const blink = 0.5 + 0.5 * Math.sin(state.time * 5);
  ctx.fillStyle = `rgba(255,90,80,${0.35 + blink * 0.65})`;
  ctx.beginPath(); ctx.arc(0, -44, 4, 0, 6.29); ctx.fill();
  ctx.restore();
  label(ctx, "LANDER · recharge", x + 14, y + 52, 12, INK, 800, "center");
  label(ctx, world.port ? "port services in orbit" : "no port on this world", x + 14, y + 68, 11.5, DIM, 600, "center");
}

function drawSiteBeacon(ctx, state, site) {
  const point = surfacePoint(site);
  const done = state.sitesDone.has(site.id);
  const pulse = 1 + Math.sin(state.time * 3.4 + site.slot * 1.7) * 0.16;
  ctx.save();
  if (!done) {
    const beam = ctx.createLinearGradient(0, point.y - 86, 0, point.y);
    beam.addColorStop(0, "rgba(67,232,216,0)");
    beam.addColorStop(1, "rgba(67,232,216,0.42)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(point.x - 4, point.y); ctx.lineTo(point.x, point.y - 86); ctx.lineTo(point.x + 4, point.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(67,232,216,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(point.x, point.y + 8, 30 * pulse, 9 * pulse, 0, 0, 6.29); ctx.stroke();
  }
  // A little ruin: two pillars, a lintel, and a relic diamond when one sleeps here.
  ctx.fillStyle = done ? "rgba(150,165,180,0.75)" : "#e8dcc0";
  ctx.fillRect(point.x - 20, point.y - 34, 8, 42);
  ctx.fillRect(point.x + 12, point.y - 34, 8, 42);
  ctx.fillRect(point.x - 25, point.y - 44, 50, 9);
  ctx.fillStyle = done ? "rgba(120,135,150,0.8)" : "#ffca7a";
  ctx.fillRect(point.x - 7, point.y - 18, 14, 26);
  ctx.fillStyle = done ? "rgba(90,105,120,0.9)" : "#7a4a12";
  ctx.fillRect(point.x - 3, point.y - 13, 6, 21);
  if (site.relic && !done) diamond(ctx, point.x, point.y - 58, 8, AMBER);
  if (done) label(ctx, "✓", point.x, point.y - 56, 20, "#69e58a", 900, "center");
  ctx.font = "800 12.5px 'Trebuchet MS', Verdana, sans-serif";
  const width = ctx.measureText(site.name).width;
  ctx.fillStyle = "rgba(5,10,26,0.78)";
  ctx.beginPath(); ctx.roundRect(point.x - width / 2 - 6, point.y + 16, width + 12, 20, 7); ctx.fill();
  label(ctx, done ? `${site.name} ✓` : site.name, point.x, point.y + 26.5, 12.5, done ? "#9fd8ae" : INK, 800, "center");
  if (!done) monoLabel(ctx, `+${site.credits} cr · +${site.science} sci${site.relic ? " · RELIC" : ""}`,
    point.x, point.y + 48, 11.5, site.relic ? AMBER : CYAN, "center");
  ctx.restore();
}

export function drawRover(ctx, state, world) {
  const x = MAP.x + state.rover.x * MAP.w;
  const y = MAP.y + state.rover.y * MAP.h;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 24, 46, 9, 0, 0, 6.29); ctx.fill();
  const facing = Math.cos(state.rover.angle) < 0 ? -1 : 1;
  ctx.scale(facing, 1);
  // Legs and six wheels.
  ctx.strokeStyle = "#cfdde8";
  ctx.lineWidth = 4;
  for (const wheelX of [-30, 0, 30]) {
    ctx.beginPath(); ctx.moveTo(wheelX * 0.55, 2); ctx.lineTo(wheelX, 17); ctx.stroke();
    ctx.fillStyle = "#26374a";
    ctx.beginPath(); ctx.arc(wheelX, 20, 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#9fd8e8";
    ctx.lineWidth = 2;
    const spin = state.time * (state.rover.moving ? 7 : 0.4) + wheelX;
    ctx.beginPath();
    ctx.moveTo(wheelX + Math.cos(spin) * 7, 20 + Math.sin(spin) * 7);
    ctx.lineTo(wheelX - Math.cos(spin) * 7, 20 - Math.sin(spin) * 7);
    ctx.stroke();
    ctx.strokeStyle = "#cfdde8";
    ctx.lineWidth = 4;
  }
  const body = ctx.createLinearGradient(0, -22, 0, 10);
  body.addColorStop(0, "#fff0c0");
  body.addColorStop(0.55, "#f2a541");
  body.addColorStop(1, "#b85c1e");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.roundRect(-38, -20, 76, 27, 8); ctx.fill();
  ctx.strokeStyle = "rgba(70,35,5,0.75)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = "#12344d";
  ctx.beginPath(); ctx.roundRect(-30, -15, 34, 15, 4); ctx.fill();
  label(ctx, "SF-1", -13, -7, 12, CYAN, 900, "center");
  // Mast camera and sample arm.
  ctx.strokeStyle = "#e8f4ff"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(24, -18); ctx.lineTo(30, -46); ctx.stroke();
  ctx.fillStyle = "#e8f4ff";
  ctx.beginPath(); ctx.roundRect(18, -58, 27, 15, 5); ctx.fill();
  ctx.fillStyle = "#12344d";
  ctx.beginPath(); ctx.arc(38, -50, 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#7df0ff";
  ctx.beginPath(); ctx.arc(39.5, -51.5, 2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#d8e6f0"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(36, 2); ctx.lineTo(56, 14); ctx.lineTo(66, 6); ctx.stroke();
  diamond(ctx, 68, 4, 5, AMBER);
  ctx.restore();
  label(ctx, "ROVER SF-1 — WASD / arrows", x, y - 74, 12, "#ffe2a0", 800, "center");
  void world;
}
