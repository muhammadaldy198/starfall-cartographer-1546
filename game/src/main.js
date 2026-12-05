// Boot, frame loop and the four deterministic screenshot scenes (?shot=1..4).
// I seeded those scenes by hand so each frame shows a different promise of the voyage.
import { createGameState, updateShip, worldPoint, addLog } from "./state.js";
import { drawSpaceBackdrop, drawStarMap } from "./render-map.js";
import { drawSurface } from "./render-surface.js";
import { drawTopHud, drawSidePanel, drawBottomStrip, drawAtlas, drawOverlays } from "./render-panels.js";
import { attachInput, updateRover } from "./input.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let state = createGameState(1546);

function restartExpedition() {
  state = createGameState(1546 + Math.floor(Math.random() * 100000));
}

function markProgress(chartedIndexes, siteCount, relicCount) {
  state.charted = new Set(chartedIndexes);
  state.scanned = new Set(chartedIndexes);
  // A lived-in spread: some worlds finished, some only brushed past.
  const pattern = [4, 3, 2, 4, 1, 3, 4, 2, 3, 1, 4, 2, 3, 4, 1, 2, 3];
  const visitOrder = [1, 3, 0, 2];
  let marked = 0;
  for (let round = 0; round < 4 && marked < siteCount; round++) {
    chartedIndexes.forEach((worldIndex, order) => {
      if (marked >= siteCount || pattern[order % pattern.length] <= round) return;
      state.sitesDone.add(state.worlds[worldIndex].sites[visitOrder[round]].id);
      marked += 1;
    });
  }
  let relics = 0;
  const bySitesVisited = [...chartedIndexes].sort((a, b) =>
    state.worlds[b].sites.filter((s) => state.sitesDone.has(s.id)).length
    - state.worlds[a].sites.filter((s) => state.sitesDone.has(s.id)).length);
  for (const worldIndex of bySitesVisited) {
    const visited = state.worlds[worldIndex].sites.filter((s) => state.sitesDone.has(s.id)).length;
    for (const relic of state.worlds[worldIndex].relics.slice(0, Math.min(2, visited))) {
      if (relics >= relicCount) break;
      state.relicsFound.add(relic.id);
      relics += 1;
    }
  }
}

function placeShipAt(worldIndex, facingIndex) {
  const here = worldPoint(state.worlds[worldIndex]);
  const there = worldPoint(state.worlds[facingIndex]);
  state.current = worldIndex;
  state.selected = facingIndex;
  state.ship = {
    ...here,
    angle: Math.atan2(there.y - here.y, there.x - here.x),
    travelling: false, from: null, to: null, t: 0, target: worldIndex,
  };
}

export function seedShotOne() {
  markProgress([0, 1, 2, 3, 12, 13, 14, 15, 4, 5, 8], 17, 9);
  Object.assign(state, { day: 23, fuel: 58, fuelMax: 125, hull: 82, credits: 1240, science: 96, scienceTotal: 141 });
  state.upgrades = { engine: 1, scanner: 1, plating: 0, tanks: 1, rover: 1 };
  state.contractsClaimed = new Set(["chart6", "relic4", "sites12", "science80"]);
  state.storms[0] = { name: "The Veil", x: 0.545, y: 0.405, r: 0.092, drift: 0.008, phase: 0 };
  placeShipAt(12, 16);
  state.log = [];
  addLog(state, "Contract paid: Boots on the Ground (+300 credits).", "cyan");
  addLog(state, "Charted Nocturne (Violet twilight). 11/24 worlds in the atlas.", "gold");
  addLog(state, "Ruin of Bells: +64 cr, +11 science. Bells tuned to falling rain.", "cyan");
  addLog(state, "Relic recovered: Whispering Key of Nocturne! (9/48)", "gold");
  addLog(state, "The Veil is crossing the Glassmere route — hull risk if we burn now.", "coral");
  state.view = "map";
}

export function seedShotTwo() {
  markProgress([0, 1, 2, 3, 12, 13, 14, 15, 4, 5, 8, 10], 19, 10);
  Object.assign(state, { day: 31, fuel: 47, fuelMax: 125, hull: 76, credits: 1515, science: 128, scienceTotal: 186 });
  state.upgrades = { engine: 1, scanner: 2, plating: 1, tanks: 1, rover: 1 };
  state.contractsClaimed = new Set(["chart6", "relic4", "sites12", "science80", "regions"]);
  placeShipAt(12, 16);
  // Two Nocturne sites already visited; the rover closes on a relic beacon.
  const world = state.worlds[12];
  state.sitesDone.add(world.sites[0].id);
  state.sitesDone.add(world.sites[1].id);
  state.sitesDone.delete(world.sites[2].id);
  state.sitesDone.delete(world.sites[3].id);
  state.relicsFound.add(world.relics[0].id);
  state.relicsFound.delete(world.relics[1].id);
  state.rover = { x: 0.555, y: 0.735, angle: -0.15, battery: 76, moving: true };
  state.log = [];
  addLog(state, "Landed on Nocturne. Four beacons lit; two still calling.", "gold");
  addLog(state, "Sunken Observatory: relic recovered — Whispering Key of Nocturne.", "gold");
  addLog(state, "Crystal Field surveyed: +58 cr, +9 science. The crystals hum in thirds.", "cyan");
  addLog(state, "Scan complete: relic signature at the third beacon, due east.", "cyan");
  state.view = "surface";
}

export function seedShotThree() {
  markProgress([0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 14, 15, 16, 20, 21, 23], 43, 19);
  Object.assign(state, { day: 48, fuel: 71, fuelMax: 150, hull: 88, credits: 2380, science: 214, scienceTotal: 312 });
  state.upgrades = { engine: 2, scanner: 2, plating: 1, tanks: 2, rover: 2 };
  state.contractsClaimed = new Set(["chart6", "relic4", "sites12", "science80", "regions"]);
  placeShipAt(15, 22);
  state.log = [];
  addLog(state, "Pale Choir port: hull patched, tanks brimmed, choir audible through the hull.", "cyan");
  addLog(state, "Atlas review: 17/24 worlds charted, 43/96 sites, 19/48 relics.", "gold");
  addLog(state, "Ashen Crown still blank — danger 5, and the caldera is crowned in ash.", "coral");
  addLog(state, "Contract open: Nearly the Whole Atlas pays 650 at 18 worlds.", "cyan");
  state.view = "atlas";
}

export function seedShotFour() {
  markProgress([0, 1, 2, 3, 4, 5, 8, 10, 12, 13, 14, 15, 20, 23], 34, 15);
  Object.assign(state, { day: 39, fuel: 39, fuelMax: 125, hull: 64, credits: 1865, science: 167, scienceTotal: 244 });
  state.upgrades = { engine: 2, scanner: 1, plating: 1, tanks: 1, rover: 0 };
  state.contractsClaimed = new Set(["chart6", "relic4", "sites12", "science80", "regions"]);
  state.storms[1] = { name: "Widow's Weather", x: 0.565, y: 0.415, r: 0.098, drift: 0.01, phase: 2.1, labelAbove: true };
  placeShipAt(15, 22);
  state.log = [];
  addLog(state, "Ion Sails level 2 fitted at Pale Choir.", "gold");
  addLog(state, "Widow's Weather blocks Ashen Crown.", "coral");
  addLog(state, "Fuel low at 39 — Long Tanks would help.", "cyan");
  state.view = "refit";
}

export function applyShotMode() {
  const shot = Number(new URLSearchParams(window.location.search).get("shot") || 0);
  if (shot === 1) seedShotOne();
  else if (shot === 2) seedShotTwo();
  else if (shot === 3) seedShotThree();
  else if (shot === 4) seedShotFour();
  else return;
  state.shot = shot;
  state.time = 2.35;
  state.flash = "";
}

export function drawFrame() {
  state.buttons = [];
  drawSpaceBackdrop(ctx, state);
  if (state.view === "surface") drawSurface(ctx, state);
  else if (state.view === "atlas") drawAtlas(ctx, state);
  else drawStarMap(ctx, state);
  drawSidePanel(ctx, state);
  drawTopHud(ctx, state);
  drawBottomStrip(ctx, state);
  drawOverlays(ctx, state);
}

let lastTimestamp = performance.now();
export function frameLoop(timestamp) {
  // Thirty drawn frames a second is plenty for a chart table, and game time
  // follows the wall clock even on a slow software canvas.
  if (timestamp - lastTimestamp < 33 && !state.shot) {
    requestAnimationFrame(frameLoop);
    return;
  }
  const dt = Math.min(0.25, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  if (!state.paused && !state.shot) {
    state.time += dt;
    if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt * 0.55);
    updateShip(state, dt);
    updateRover(state, dt);
  }
  drawFrame();
  requestAnimationFrame(frameLoop);
}

applyShotMode();
// Aurora Ledger is painted on the hull now; the voyage beneath the name sails on exactly as charted.
attachInput(canvas, () => state, restartExpedition);
window.__aurora = { get state() { return state; } };
requestAnimationFrame(frameLoop);
