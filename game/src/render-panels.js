// Interface panels: resource HUD, selected-world card, discovery log, atlas, refits, contracts.
import { MAP, SIDE, BOTTOM, routeForecast, metricValue, refitCost, finalScore, DAY_LIMIT } from "./state.js";
import { REGIONS, CONTRACTS, REFITS } from "./world-data.js";
import {
  roundedPanel, label, monoLabel, wrappedText, meterBar, actionButton, diamond,
  INK, DIM, CYAN, AMBER, CORAL, VIOLET,
} from "./draw-kit.js";

const TONES = { plain: "#c7dcee", cyan: CYAN, gold: AMBER, coral: "#ffb09a" };

export function drawTopHud(ctx, state) {
  roundedPanel(ctx, 8, 6, 1264, 54, "rgba(8,14,34,0.94)");
  label(ctx, "STARFALL CARTOGRAPHER", 22, 25, 23, INK, 900);
  label(ctx, "chart 24 worlds · 96 sites · 48 relics · 72 days", 23, 47, 12.5, CYAN, 700);
  const chips = [
    ["DAY", `${state.day} / ${DAY_LIMIT}`, state.day > 60 ? CORAL : INK],
    ["FUEL", `${state.fuel} / ${state.fuelMax}`, state.fuel < 20 ? CORAL : AMBER],
    ["HULL", `${state.hull}`, state.hull < 35 ? CORAL : "#69e58a"],
    ["CREDITS", `${state.credits}`, AMBER],
    ["SCIENCE", `${state.science}`, CYAN],
    ["RELICS", `${state.relicsFound.size} / 48`, VIOLET],
  ];
  chips.forEach(([name, value, color], i) => {
    const x = 408 + i * 143;
    ctx.beginPath();
    ctx.roundRect(x, 12, 134, 42, 9);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(110,205,230,0.28)";
    ctx.stroke();
    label(ctx, name, x + 11, 24, 11, DIM, 800);
    monoLabel(ctx, value, x + 11, 43, 18, color);
    meterBar(ctx, x + 86, 19, 38, 6,
      name === "DAY" ? state.day / DAY_LIMIT
        : name === "FUEL" ? state.fuel / state.fuelMax
        : name === "HULL" ? state.hull / 100
        : name === "RELICS" ? state.relicsFound.size / 48 : 0.65, color);
  });
}

export function drawSidePanel(ctx, state) {
  roundedPanel(ctx, SIDE.x, SIDE.y, SIDE.w, SIDE.h);
  if (state.view === "refit") {
    drawRefitShop(ctx, state);
    drawDiscoveryLog(ctx, state, SIDE.y + 448, 92);
    return;
  }
  if (state.view === "surface") drawSurfaceCard(ctx, state);
  else drawSelectedWorldCard(ctx, state);
  drawActionButtons(ctx, state);
  drawDiscoveryLog(ctx, state, SIDE.y + 330, 210);
}

function dangerPips(ctx, x, y, danger) {
  label(ctx, "DANGER", x, y, 11, DIM, 800);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < danger ? CORAL : "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.roundRect(x + 58 + i * 17, y - 5, 12, 10, 3);
    ctx.fill();
  }
}

function drawSelectedWorldCard(ctx, state) {
  const world = state.worlds[state.selected];
  const region = REGIONS[world.region];
  const here = state.selected === state.current;
  const x = SIDE.x + 16;
  label(ctx, here ? "IN ORBIT" : "SELECTED WORLD", x, SIDE.y + 20, 11.5, CYAN, 800);
  label(ctx, world.name, x, SIDE.y + 47, 25, INK, 900);
  // Mini planet portrait.
  const px = SIDE.x + SIDE.w - 60;
  const py = SIDE.y + 48;
  const body = ctx.createRadialGradient(px - 14, py - 16, 4, px, py, 42);
  body.addColorStop(0, `hsl(${world.hue},88%,82%)`);
  body.addColorStop(0.55, `hsl(${world.hue},78%,54%)`);
  body.addColorStop(1, `hsl(${world.hue},72%,24%)`);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(px, py, 34, 0, 6.29); ctx.fill();
  ctx.strokeStyle = `hsla(${world.hue},90%,85%,0.7)`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(px, py + 4, 43, 11, -0.3, 0, 6.29); ctx.stroke();
  label(ctx, `${world.kind} · ${region.name}`, x, SIDE.y + 74, 13.5, region.color, 800);
  dangerPips(ctx, x, SIDE.y + 96, world.danger);
  label(ctx, world.port ? `◆ PORT · fuel ${world.fuelPrice} cr · repair ${world.repairPrice} cr` : "no port here",
    x + 168, SIDE.y + 96, 12.5, world.port ? AMBER : DIM, 700);
  const sitesDone = world.sites.filter((s) => state.sitesDone.has(s.id)).length;
  const relicsHere = world.relics.filter((r) => state.relicsFound.has(r.id)).length;
  monoLabel(ctx, `CHARTED ${state.charted.has(world.index) ? "YES ✓" : "NOT YET"}   SITES ${sitesDone}/4   RELICS ${relicsHere}/2`,
    x, SIDE.y + 120, 13.5, INK);
  if (!here) {
    const route = routeForecast(state, world.index);
    label(ctx, `Route: ${route.fuel} fuel · ${route.days} day${route.days > 1 ? "s" : ""}${route.storm ? ` · through ${route.storm.name} ⚠` : " · clear sky"}`,
      x, SIDE.y + 143, 13.5, route.storm ? CORAL : AMBER, 800);
  } else {
    label(ctx, state.scanned.has(world.index) ? "Scanned: 4 sites marked on the surface." : "Unscanned: press S to mark its 4 sites.",
      x, SIDE.y + 143, 13.5, CYAN, 800);
  }
  label(ctx, `“${world.sites[0].clue}”`, x, SIDE.y + 164, 12.5, DIM, 600);
}

function drawSurfaceCard(ctx, state) {
  const world = state.worlds[state.current];
  const x = SIDE.x + 16;
  label(ctx, "ON THE SURFACE", x, SIDE.y + 20, 11.5, CYAN, 800);
  label(ctx, world.name, x, SIDE.y + 47, 25, INK, 900);
  label(ctx, "Drive to a beacon — collection is automatic.", x, SIDE.y + 72, 13, DIM, 700);
  world.sites.forEach((site, i) => {
    const y = SIDE.y + 96 + i * 27;
    const done = state.sitesDone.has(site.id);
    label(ctx, done ? "✓" : site.relic ? "◆" : "◎", x + 2, y, 15, done ? "#69e58a" : site.relic ? AMBER : CYAN, 900, "center");
    label(ctx, site.name, x + 22, y, 13.5, done ? DIM : INK, 800);
    monoLabel(ctx, done ? "done" : `+${site.credits}cr +${site.science}sci`, SIDE.x + SIDE.w - 16, y, 12.5, done ? DIM : AMBER, "right");
  });
}

function drawActionButtons(ctx, state) {
  const x = SIDE.x + 16;
  const w = (SIDE.w - 44) / 2;
  const y = SIDE.y + 188;
  const world = state.worlds[state.current];
  if (state.view === "surface") {
    actionButton(state, ctx, x, y, w, 40, "↑  ORBIT  (O)", "orbit", { fill: "#14532d", line: "#69e58a" });
    actionButton(state, ctx, x + w + 12, y, w, 40, "▦  ATLAS  (A)", "atlas");
    actionButton(state, ctx, x, y + 50, w, 40, "◎  SCAN  (S)", "scan");
    actionButton(state, ctx, x + w + 12, y + 50, w, 40, state.paused ? "▶  RESUME" : "❚❚  PAUSE  (P)", "pause");
    return;
  }
  const canTravel = state.selected !== state.current && !state.ship.travelling;
  actionButton(state, ctx, x, y, w, 40, "➤  TRAVEL  (T)", "travel",
    { enabled: canTravel, fill: "#7a4a12", line: AMBER });
  actionButton(state, ctx, x + w + 12, y, w, 40, "◎  SCAN  (S)", "scan");
  actionButton(state, ctx, x, y + 50, w, 40, "⬇  LAND ROVER  (L)", "land",
    { fill: "#14532d", line: "#69e58a" });
  actionButton(state, ctx, x + w + 12, y + 50, w, 40, state.view === "atlas" ? "✦  STAR MAP  (M)" : "▦  ATLAS  (A)",
    state.view === "atlas" ? "map" : "atlas");
  const portHere = world.port;
  actionButton(state, ctx, x, y + 100, w, 34, portHere ? `⛽ FUEL ${world.fuelPrice}cr` : "⛽ FUEL — no port", "fuel",
    { enabled: portHere, size: 12.5 });
  actionButton(state, ctx, x + w + 12, y + 100, w, 34, portHere ? "⚒ REFITS  (R)" : "⚒ REFITS — port only", "refits",
    { enabled: portHere, size: 12.5 });
}

export function drawDiscoveryLog(ctx, state, top, height) {
  const x = SIDE.x + 16;
  ctx.strokeStyle = "rgba(110,205,230,0.30)";
  ctx.beginPath(); ctx.moveTo(x, top - 12); ctx.lineTo(SIDE.x + SIDE.w - 16, top - 12); ctx.stroke();
  label(ctx, "✎  DISCOVERY LOG", x, top + 4, 14, AMBER, 900);
  label(ctx, `${state.charted.size}/24 worlds`, SIDE.x + SIDE.w - 24, top + 4, 12.5, DIM, 700, "right");
  let y = top + 28;
  for (const entry of state.log) {
    if (y > top + height - 16) break;
    monoLabel(ctx, `D${entry.day}`, x, y, 11.5, DIM);
    const used = wrappedText(ctx, entry.text, x + 38, y, SIDE.w - 70, 12.5, TONES[entry.tone] || TONES.plain, 16, 2);
    y += Math.max(19, used + 5);
  }
}

export function drawAtlas(ctx, state) {
  roundedPanel(ctx, MAP.x, MAP.y, MAP.w, MAP.h, "rgba(7,13,32,0.96)");
  label(ctx, "ATLAS & CODEX — EVERY WORLD, SITE AND RELIC", MAP.x + 16, MAP.y + 22, 15, CYAN, 900);
  monoLabel(ctx, `${state.charted.size}/24 CHARTED · ${state.sitesDone.size}/96 SITES · ${state.relicsFound.size}/48 RELICS`,
    MAP.x + MAP.w - 16, MAP.y + 22, 13, AMBER, "right");
  const cols = 6;
  const cardW = (MAP.w - 32 - (cols - 1) * 8) / cols;
  const cardH = 116;
  state.worlds.forEach((world, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = MAP.x + 16 + col * (cardW + 8);
    const y = MAP.y + 42 + row * (cardH + 8);
    const charted = state.charted.has(i);
    const selected = state.selected === i;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 10);
    ctx.fillStyle = charted ? "rgba(24,44,78,0.95)" : "rgba(16,24,48,0.82)";
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : REGIONS[world.region].color;
    ctx.lineWidth = selected ? 2.4 : 1.2;
    ctx.stroke();
    const px = x + cardW / 2;
    const py = y + 34;
    const body = ctx.createRadialGradient(px - 9, py - 10, 3, px, py, 28);
    body.addColorStop(0, `hsl(${world.hue},88%,82%)`);
    body.addColorStop(0.55, `hsl(${world.hue},78%,54%)`);
    body.addColorStop(1, `hsl(${world.hue},72%,24%)`);
    ctx.globalAlpha = charted ? 1 : 0.45;
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(px, py, 21, 0, 6.29); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, 21, 0, 6.29); ctx.clip();
    for (let band = 0; band < 3; band++) {
      ctx.fillStyle = `hsla(${(world.hue + 42) % 360},82%,${64 + band * 7}%,0.34)`;
      ctx.beginPath();
      ctx.ellipse(px, py - 11 + band * 11, 23, 4.6, 0, 0, 6.29);
      ctx.fill();
    }
    const shade = ctx.createLinearGradient(px - 21, 0, px + 21, 0);
    shade.addColorStop(0.55, "rgba(0,0,20,0)");
    shade.addColorStop(1, "rgba(0,0,25,0.5)");
    ctx.fillStyle = shade;
    ctx.fillRect(px - 21, py - 21, 42, 42);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (world.port) diamond(ctx, x + cardW - 13, y + 13, 5, AMBER);
    if (charted) label(ctx, "✓", x + 13, y + 13, 15, "#69e58a", 900, "center");
    label(ctx, world.name, px, y + 68, 12.5, charted ? INK : DIM, 800, "center");
    label(ctx, charted ? world.kind : "uncharted", px, y + 85, 11, REGIONS[world.region].color, 700, "center");
    const sites = world.sites.filter((s) => state.sitesDone.has(s.id)).length;
    const relics = world.relics.filter((r) => state.relicsFound.has(r.id)).length;
    monoLabel(ctx, `sites ${sites}/4 · ◆ ${relics}/2`, px, y + 102, 11.5, DIM, "center");
    state.buttons.push({ x, y, w: cardW, h: cardH, action: `select:${i}` });
  });
}

function drawRefitShop(ctx, state) {
  const world = state.worlds[state.current];
  const x = SIDE.x + 16;
  label(ctx, `REFIT YARD — ${world.name.toUpperCase()}`, x, SIDE.y + 22, 15, AMBER, 900);
  label(ctx, "Five systems, three levels each. Ports only.", x, SIDE.y + 44, 12.5, DIM, 700);
  REFITS.forEach((refit, i) => {
    const y = SIDE.y + 62 + i * 66;
    const level = state.upgrades[refit.id];
    ctx.beginPath();
    ctx.roundRect(x, y, SIDE.w - 32, 58, 10);
    ctx.fillStyle = "rgba(255,255,255,0.055)";
    ctx.fill();
    ctx.strokeStyle = "rgba(110,205,230,0.30)";
    ctx.stroke();
    label(ctx, refit.icon, x + 22, y + 29, 22, CYAN, 900, "center");
    label(ctx, refit.name, x + 46, y + 19, 14.5, INK, 900);
    label(ctx, refit.blurb, x + 46, y + 40, 11.5, DIM, 600);
    for (let pip = 0; pip < 3; pip++) {
      ctx.fillStyle = pip < level ? AMBER : "rgba(255,255,255,0.18)";
      ctx.beginPath(); ctx.roundRect(x + 196 + pip * 16, y + 13, 12, 9, 3); ctx.fill();
    }
    if (level >= 3) {
      label(ctx, "MAX", x + SIDE.w - 72, y + 29, 13, "#69e58a", 900, "center");
    } else {
      actionButton(state, ctx, x + SIDE.w - 118, y + 13, 86, 32, `${refitCost(state, refit)} cr`,
        `refit:${refit.id}`, { size: 12.5, fill: "#7a4a12", line: AMBER });
    }
  });
  actionButton(state, ctx, x, SIDE.y + 62 + 5 * 66, SIDE.w - 32, 36, "✦  BACK TO STAR MAP  (M)", "map");
}

export function drawBottomStrip(ctx, state) {
  roundedPanel(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, "rgba(8,14,34,0.94)");
  const y = BOTTOM.y + 22;
  label(ctx, "HOW TO PLAY", BOTTOM.x + 16, y, 13.5, CYAN, 900);
  const help = [
    "Click a world, then TRAVEL (T). Fuel + days are the price of distance.",
    "SCAN (S) marks 4 sites · LAND (L) sends the rover · WASD / arrows drive.",
    "Ports ◆ sell fuel, repairs and refits (R). Storms ⚠ bite hull on the route.",
    "ATLAS (A) · PAUSE (P) · SOUND (N) · chart all 24 before day 72 to win.",
  ];
  help.forEach((line, i) => label(ctx, line, BOTTOM.x + 16, y + 26 + i * 24, 13, "#d7e9f5", 600));

  const contractX = BOTTOM.x + 512;
  ctx.strokeStyle = "rgba(110,205,230,0.25)";
  ctx.beginPath(); ctx.moveTo(contractX - 16, BOTTOM.y + 14); ctx.lineTo(contractX - 16, BOTTOM.y + BOTTOM.h - 14); ctx.stroke();
  label(ctx, "CONTRACTS — paid automatically", contractX, y, 13.5, AMBER, 900);
  const open = CONTRACTS.filter((c) => !state.contractsClaimed.has(c.id)).slice(0, 3);
  open.forEach((contract, i) => {
    const cy = y + 28 + i * 36;
    const value = Math.min(contract.goal, metricValue(state, contract.metric));
    label(ctx, contract.title, contractX, cy, 13, INK, 800);
    monoLabel(ctx, `${value}/${contract.goal} · +${contract.reward}cr`, contractX + 408, cy, 12.5, AMBER, "right");
    label(ctx, contract.task, contractX, cy + 16, 11.5, DIM, 600);
    meterBar(ctx, contractX + 210, cy + 12, 198, 7, value / contract.goal, AMBER);
  });
  if (open.length === 0) label(ctx, "Every contract paid. The atlas is yours.", contractX, y + 34, 13, "#69e58a", 800);

  const ledgerX = BOTTOM.x + 952;
  ctx.beginPath(); ctx.moveTo(ledgerX - 16, BOTTOM.y + 14); ctx.lineTo(ledgerX - 16, BOTTOM.y + BOTTOM.h - 14); ctx.stroke();
  label(ctx, "CAPTAIN'S LEDGER", ledgerX, y, 13.5, VIOLET, 900);
  const rows = [
    ["Worlds charted", `${state.charted.size} / 24`],
    ["Sites visited", `${state.sitesDone.size} / 96`],
    ["Relics recovered", `${state.relicsFound.size} / 48`],
    ["Expedition score", `${finalScore(state)}`],
  ];
  rows.forEach(([name, value], i) => {
    label(ctx, name, ledgerX, y + 28 + i * 26, 13, DIM, 700);
    monoLabel(ctx, value, BOTTOM.x + BOTTOM.w - 16, y + 28 + i * 26, 14, INK, "right");
  });
}

export function drawOverlays(ctx, state) {
  if (state.flash && state.time < state.flashUntil) {
    ctx.font = "900 19px 'Trebuchet MS', Verdana, sans-serif";
    const width = ctx.measureText(state.flash).width + 44;
    const x = MAP.x + MAP.w / 2 - width / 2;
    ctx.beginPath();
    ctx.roundRect(x, MAP.y + 34, width, 40, 11);
    ctx.fillStyle = "rgba(90,58,8,0.94)";
    ctx.fill();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    label(ctx, state.flash, MAP.x + MAP.w / 2, MAP.y + 55, 19, "#ffe9b8", 900, "center");
  }
  if (state.paused && !state.over) {
    ctx.fillStyle = "rgba(3,6,18,0.66)";
    ctx.fillRect(0, 0, 1280, 800);
    roundedPanel(ctx, 440, 300, 400, 190, "rgba(10,18,40,0.97)", AMBER);
    label(ctx, "❚❚  PAUSED", 640, 348, 34, INK, 900, "center");
    label(ctx, "The chart waits. Press P or click Resume.", 640, 392, 15, DIM, 700, "center");
    actionButton(state, ctx, 540, 416, 200, 44, "▶  RESUME  (P)", "pause", { size: 15 });
  }
  if (state.over) {
    ctx.fillStyle = "rgba(3,6,18,0.62)";
    ctx.fillRect(0, 0, 1280, 800);
    roundedPanel(ctx, 390, 252, 500, 286, "rgba(10,18,40,0.97)", state.over === "win" ? AMBER : CORAL);
    const title = state.over === "win" ? "★ GRAND CARTOGRAPHER ★"
      : state.over === "hull" ? "THE STARFALL IS LOST" : "THE CHARTER ENDS";
    label(ctx, title, 640, 304, 30, state.over === "win" ? AMBER : CORAL, 900, "center");
    label(ctx, `${state.charted.size}/24 worlds · ${state.sitesDone.size}/96 sites · ${state.relicsFound.size}/48 relics`,
      640, 348, 17, INK, 800, "center");
    monoLabel(ctx, `FINAL SCORE  ${finalScore(state)}`, 640, 386, 20, CYAN, "center");
    label(ctx, state.over === "win" ? "Every page of the atlas is filled, in colour."
      : "A new charter, a blank atlas, the same bright sky.", 640, 424, 14.5, DIM, 700, "center");
    actionButton(state, ctx, 520, 452, 240, 46, "↻  NEW EXPEDITION", "restart", { size: 15, fill: "#7a4a12", line: AMBER });
  }
}
