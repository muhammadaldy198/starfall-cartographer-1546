// Game state and every rule that changes it: travel, scanning, landing, contracts, refits.
import { buildWorlds, CONTRACTS, REFITS, STORM_NAMES } from "./world-data.js";
import { seededRandom } from "./draw-kit.js";

export const MAP = { x: 16, y: 68, w: 856, h: 552 };
export const SIDE = { x: 888, y: 68, w: 376, h: 552 };
export const BOTTOM = { x: 16, y: 632, w: 1248, h: 152 };
export const DAY_LIMIT = 72;

export function worldPoint(world) {
  return { x: MAP.x + world.x * MAP.w, y: MAP.y + world.y * MAP.h };
}

export function createGameState(seed = 1546) {
  const worlds = buildWorlds();
  const state = {
    worlds,
    random: seededRandom(seed),
    seed,
    view: "map",
    paused: false,
    over: "",
    time: 0,
    day: 1,
    fuel: 86,
    fuelMax: 100,
    hull: 100,
    credits: 430,
    science: 0,
    scienceTotal: 0,
    current: 0,
    selected: 12,
    charted: new Set([0]),
    scanned: new Set(),
    sitesDone: new Set(),
    relicsFound: new Set(),
    contractsClaimed: new Set(),
    upgrades: { engine: 0, scanner: 0, plating: 0, tanks: 0, rover: 0 },
    log: [],
    buttons: [],
    hoverButton: "",
    hoverWorld: -1,
    ship: { ...worldPoint(worlds[0]), angle: -0.6, travelling: false, from: null, to: null, t: 0, target: 0 },
    rover: { x: 0.10, y: 0.78, angle: 0, battery: 100, moving: false },
    storms: STORM_NAMES.map((name, i) => ({
      name,
      x: 0.34 + i * 0.22,
      y: 0.30 + (i % 2) * 0.34,
      r: 0.085 + i * 0.012,
      drift: 0.008 + i * 0.003,
      phase: i * 2.1,
    })),
    scanPulse: 0,
    flash: "",
    flashUntil: 0,
    muted: false,
    keys: new Set(),
    shot: 0,
  };
  addLog(state, "Day 1 — Veyra Prime charted. The atlas has 23 blank pages.", "gold");
  addLog(state, "Contract posted: chart 6 worlds for 180 credits.", "cyan");
  addLog(state, "Storm warning: The Veil is drifting across the Violet Deep.", "coral");
  return state;
}

export function addLog(state, text, tone = "plain") {
  state.log.unshift({ day: state.day, text, tone });
  state.log = state.log.slice(0, 40);
}

export function routeForecast(state, targetIndex) {
  const from = state.worlds[state.current];
  const to = state.worlds[targetIndex];
  const dx = (to.x - from.x) * MAP.w;
  const dy = (to.y - from.y) * MAP.h;
  const distance = Math.hypot(dx, dy);
  const engineFactor = 1 - state.upgrades.engine * 0.18;
  const fuel = Math.max(3, Math.round(distance / 17 * engineFactor));
  const days = Math.max(1, Math.round(distance / 300));
  const storm = stormOnRoute(state, from, to);
  return { distance: Math.round(distance), fuel, days, storm };
}

export function stormOnRoute(state, from, to) {
  for (const storm of state.storms) {
    for (let step = 1; step < 10; step++) {
      const t = step / 10;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      if (Math.hypot(x - storm.x, (y - storm.y) * 1.45) < storm.r) return storm;
    }
  }
  return null;
}

export function metricValue(state, metric) {
  if (metric === "charted") return state.charted.size;
  if (metric === "relics") return state.relicsFound.size;
  if (metric === "sites") return state.sitesDone.size;
  if (metric === "scienceTotal") return state.scienceTotal;
  if (metric === "regions") return new Set([...state.charted].map((i) => state.worlds[i].region)).size;
  return 0;
}

export function checkContracts(state) {
  for (const contract of CONTRACTS) {
    if (state.contractsClaimed.has(contract.id)) continue;
    if (metricValue(state, contract.metric) >= contract.goal) {
      state.contractsClaimed.add(contract.id);
      state.credits += contract.reward;
      addLog(state, `Contract complete: ${contract.title} (+${contract.reward} credits).`, "gold");
      flash(state, `CONTRACT PAID  +${contract.reward} cr`);
    }
  }
}

export function flash(state, text) {
  state.flash = text;
  state.flashUntil = state.time + 2.4;
}

function spendDays(state, days) {
  state.day += days;
  for (const storm of state.storms) {
    storm.x += Math.sin(state.day * 0.7 + storm.phase) * storm.drift * days;
    storm.y += Math.cos(state.day * 0.5 + storm.phase) * storm.drift * 0.7 * days;
    storm.x = Math.max(0.12, Math.min(0.9, storm.x));
    storm.y = Math.max(0.14, Math.min(0.86, storm.y));
  }
  if (state.day > DAY_LIMIT && !state.over) {
    state.over = state.charted.size >= 24 ? "win" : "time";
    addLog(state, state.over === "win" ? "The atlas is complete." : "Day 72 ends the charter. The atlas is judged as it stands.", "gold");
  }
}

export function travelToSelected(state) {
  if (state.over || state.ship.travelling || state.view !== "map") return false;
  const target = state.selected;
  if (target === state.current) return false;
  const route = routeForecast(state, target);
  if (state.fuel < route.fuel) {
    addLog(state, `Not enough fuel for ${state.worlds[target].name}: need ${route.fuel}, have ${state.fuel}.`, "coral");
    flash(state, "NOT ENOUGH FUEL");
    return false;
  }
  state.fuel -= route.fuel;
  spendDays(state, route.days);
  const from = worldPoint(state.worlds[state.current]);
  const to = worldPoint(state.worlds[target]);
  state.ship = {
    ...from, angle: Math.atan2(to.y - from.y, to.x - from.x),
    travelling: true, from, to, t: 0, target,
  };
  if (route.storm) {
    const damage = state.upgrades.plating > 0 ? 4 : 9;
    state.hull = Math.max(0, state.hull - damage);
    addLog(state, `${route.storm.name} tore at the hull on the way (-${damage} hull).`, "coral");
  }
  addLog(state, `Burn for ${state.worlds[target].name}: -${route.fuel} fuel, ${route.days} day${route.days > 1 ? "s" : ""}.`, "cyan");
  return true;
}

export function updateShip(state, dt) {
  if (!state.ship.travelling) return;
  state.ship.t = Math.min(1, state.ship.t + dt / 1.15);
  const t = state.ship.t;
  const ease = t * t * (3 - 2 * t);
  state.ship.x = state.ship.from.x + (state.ship.to.x - state.ship.from.x) * ease;
  state.ship.y = state.ship.from.y + (state.ship.to.y - state.ship.from.y) * ease - Math.sin(ease * Math.PI) * 26;
  if (t >= 1) {
    state.ship.travelling = false;
    state.current = state.ship.target;
    const world = state.worlds[state.current];
    const fresh = !state.charted.has(state.current);
    state.charted.add(state.current);
    if (fresh) {
      const science = 4 + world.danger * 2;
      state.science += science;
      state.scienceTotal += science;
      addLog(state, `Charted ${world.name} (${world.kind}). +${science} science. ${state.charted.size}/24 worlds.`, "gold");
      flash(state, `CHARTED ${world.name.toUpperCase()}`);
    } else {
      addLog(state, `Back in orbit at ${world.name}.`, "plain");
    }
    if (state.hull <= 0) state.over = "hull";
    if (state.charted.size >= 24 && !state.over) state.over = "win";
    checkContracts(state);
  }
}

export function scanCurrentWorld(state) {
  if (state.over || state.ship.travelling) return false;
  const world = state.worlds[state.current];
  const first = !state.scanned.has(state.current);
  state.scanned.add(state.current);
  state.scanPulse = 1;
  spendDays(state, 1);
  const science = first ? 10 + state.upgrades.scanner * 6 + world.danger * 2 : 2;
  state.science += science;
  state.scienceTotal += science;
  const openSites = world.sites.filter((s) => !state.sitesDone.has(s.id)).length;
  addLog(state, `Scan of ${world.name}: +${science} science, ${openSites} sites marked, ${world.relics.length} relic signatures.`, "cyan");
  flash(state, `SCAN +${science} SCIENCE`);
  checkContracts(state);
  return true;
}

export function landOnCurrentWorld(state) {
  if (state.over || state.ship.travelling || state.view === "surface") return false;
  const world = state.worlds[state.current];
  const rough = world.danger >= 4 && state.upgrades.plating === 0;
  if (rough) state.hull = Math.max(0, state.hull - 5);
  state.view = "surface";
  state.rover = { x: 0.10, y: 0.78, angle: 0, battery: 100, moving: false };
  spendDays(state, 1);
  addLog(state, `Landed on ${world.name}. Rover away${rough ? "; rough touchdown (-5 hull)" : ""}.`, "gold");
  if (state.hull <= 0) state.over = "hull";
  return true;
}

export function collectSite(state, site) {
  if (state.sitesDone.has(site.id)) return false;
  const world = state.worlds[site.world];
  state.sitesDone.add(site.id);
  const credits = Math.round(site.credits * (1 + state.upgrades.rover * 0.4));
  state.credits += credits;
  state.science += site.science;
  state.scienceTotal += site.science;
  let relicText = "";
  if (site.relic) {
    const relic = world.relics[site.slot === 0 ? 0 : 1];
    if (!state.relicsFound.has(relic.id)) {
      state.relicsFound.add(relic.id);
      relicText = ` Relic recovered: ${relic.name}!`;
      flash(state, `RELIC ${state.relicsFound.size}/48`);
    }
  }
  addLog(state, `${site.name} on ${world.name}: +${credits} cr, +${site.science} science.${relicText}`, site.relic ? "gold" : "cyan");
  checkContracts(state);
  return true;
}

export function refuelAndRepair(state, kind) {
  const world = state.worlds[state.current];
  if (!world.port || state.ship.travelling) return false;
  if (kind === "fuel") {
    const wanted = state.fuelMax - state.fuel;
    const affordable = Math.floor(state.credits / world.fuelPrice);
    const bought = Math.min(wanted, affordable);
    if (bought <= 0) return false;
    state.fuel += bought;
    state.credits -= bought * world.fuelPrice;
    addLog(state, `Bought ${bought} fuel at ${world.name} for ${bought * world.fuelPrice} credits.`, "cyan");
  } else {
    const wanted = 100 - state.hull;
    const affordable = Math.floor(state.credits / world.repairPrice);
    const fixed = Math.min(wanted, affordable);
    if (fixed <= 0) return false;
    state.hull += fixed;
    state.credits -= fixed * world.repairPrice;
    addLog(state, `Repaired ${fixed} hull at ${world.name} for ${fixed * world.repairPrice} credits.`, "cyan");
  }
  return true;
}

export function refitCost(state, refit) {
  return refit.base + state.upgrades[refit.id] * 90;
}

export function buyRefit(state, refitId) {
  const refit = REFITS.find((r) => r.id === refitId);
  const world = state.worlds[state.current];
  if (!refit || !world.port || state.upgrades[refitId] >= 3) return false;
  const cost = refitCost(state, refit);
  if (state.credits < cost) {
    flash(state, "NOT ENOUGH CREDITS");
    return false;
  }
  state.credits -= cost;
  state.upgrades[refitId] += 1;
  if (refitId === "tanks") {
    state.fuelMax += 25;
    state.fuel += 25;
  }
  addLog(state, `Refit fitted at ${world.name}: ${refit.name} level ${state.upgrades[refitId]} (-${cost} cr).`, "gold");
  flash(state, `${refit.name.toUpperCase()} LV ${state.upgrades[refitId]}`);
  return true;
}

export function finalScore(state) {
  return state.charted.size * 400 + state.relicsFound.size * 220
    + state.sitesDone.size * 90 + state.scienceTotal * 6
    + state.credits + state.hull * 3 + Math.max(0, DAY_LIMIT - state.day) * 25;
}
