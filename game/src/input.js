// Keyboard and mouse: selecting worlds, pressing panel buttons, driving the rover.
import {
  MAP, worldPoint, travelToSelected, scanCurrentWorld, landOnCurrentWorld,
  refuelAndRepair, buyRefit, collectSite,
} from "./state.js";
import { soundForAction, soundForDiscovery } from "./audio.js";

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 800,
  };
}

export function worldAtPoint(state, point) {
  let best = -1;
  let bestDistance = 46;
  state.worlds.forEach((world) => {
    const centre = worldPoint(world);
    const distance = Math.hypot(point.x - centre.x, point.y - centre.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = world.index;
    }
  });
  return best;
}

export function runAction(state, action, restart) {
  if (action.startsWith("select:")) {
    state.selected = Number(action.split(":")[1]);
    soundForAction(state, "select");
    return true;
  }
  if (action.startsWith("refit:")) {
    const bought = buyRefit(state, action.split(":")[1]);
    if (bought) soundForAction(state, action);
    return bought;
  }
  switch (action) {
    case "travel": {
      const started = travelToSelected(state);
      if (started) soundForAction(state, action);
      return started;
    }
    case "scan": {
      const scanned = scanCurrentWorld(state);
      if (scanned) soundForAction(state, action);
      return scanned;
    }
    case "land": {
      const landed = landOnCurrentWorld(state);
      if (landed) soundForAction(state, action);
      return landed;
    }
    case "orbit":
      state.view = "map";
      soundForAction(state, action);
      return true;
    case "atlas":
      state.view = "atlas";
      soundForAction(state, action);
      return true;
    case "map":
      state.view = "map";
      soundForAction(state, action);
      return true;
    case "refits":
      if (state.worlds[state.current].port) state.view = "refit";
      soundForAction(state, action);
      return true;
    case "fuel":
    case "repair": {
      const done = refuelAndRepair(state, action);
      if (done) soundForAction(state, action);
      return done;
    }
    case "pause":
      state.paused = !state.paused;
      return true;
    case "mute":
      state.muted = !state.muted;
      return true;
    case "restart":
      restart();
      return true;
    default:
      return false;
  }
}

export function attachInput(canvas, getState, restart) {
  canvas.addEventListener("pointermove", (event) => {
    const state = getState();
    const point = canvasPoint(canvas, event);
    const button = [...state.buttons].reverse().find((b) =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    state.hoverButton = button ? button.action : "";
    state.hoverWorld = state.view === "map" || state.view === "refit" ? worldAtPoint(state, point) : -1;
    canvas.style.cursor = button || state.hoverWorld >= 0 ? "pointer" : "crosshair";
  });

  canvas.addEventListener("pointerdown", (event) => {
    const state = getState();
    const point = canvasPoint(canvas, event);
    const button = [...state.buttons].reverse().find((b) =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (button) {
      runAction(state, button.action, restart);
      return;
    }
    if ((state.view === "map" || state.view === "refit")
      && point.x >= MAP.x && point.x <= MAP.x + MAP.w
      && point.y >= MAP.y && point.y <= MAP.y + MAP.h) {
      const world = worldAtPoint(state, point);
      if (world >= 0) {
        if (world === state.selected && world !== state.current) runAction(state, "travel", restart);
        else {
          state.selected = world;
          soundForAction(state, "select");
        }
      }
    }
  });

  window.addEventListener("keydown", (event) => {
    const state = getState();
    const key = event.key.toLowerCase();
    state.keys.add(key);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (key === "p" || key === " ") runAction(state, "pause", restart);
    else if (key === "t" || key === "enter") runAction(state, "travel", restart);
    else if (key === "s" && state.view !== "surface") runAction(state, "scan", restart);
    else if (key === "l") runAction(state, "land", restart);
    else if (key === "o") runAction(state, "orbit", restart);
    else if (key === "a" && state.view !== "surface") runAction(state, "atlas", restart);
    else if (key === "m") runAction(state, "map", restart);
    else if (key === "r" && state.view !== "surface") runAction(state, "refits", restart);
    else if (key === "n") runAction(state, "mute", restart);
    else if (key === "escape") runAction(state, "map", restart);
    else if (key === "tab") {
      event.preventDefault();
      state.selected = (state.selected + 1) % state.worlds.length;
    }
  });
  window.addEventListener("keyup", (event) => {
    getState().keys.delete(event.key.toLowerCase());
  });
}

export function updateRover(state, dt) {
  if (state.view !== "surface" || state.paused || state.over) return;
  let dx = 0;
  let dy = 0;
  if (state.keys.has("a") || state.keys.has("arrowleft")) dx -= 1;
  if (state.keys.has("d") || state.keys.has("arrowright")) dx += 1;
  if (state.keys.has("w") || state.keys.has("arrowup")) dy -= 1;
  if (state.keys.has("s") || state.keys.has("arrowdown")) dy += 1;
  state.rover.moving = dx !== 0 || dy !== 0;
  const nearLander = Math.hypot(state.rover.x - 0.087, state.rover.y - 0.80) < 0.09;
  if (nearLander) state.rover.battery = Math.min(100, state.rover.battery + dt * 26);
  if (!state.rover.moving || state.rover.battery <= 0) return;
  const length = Math.hypot(dx, dy);
  const speed = 0.16 + state.upgrades.rover * 0.035;
  state.rover.x = Math.max(0.045, Math.min(0.965, state.rover.x + dx / length * speed * dt));
  state.rover.y = Math.max(0.55, Math.min(0.93, state.rover.y + dy / length * speed * dt * 0.72));
  state.rover.angle = Math.atan2(dy, dx);
  state.rover.battery = Math.max(0, state.rover.battery - dt * 3.2);
  const world = state.worlds[state.current];
  for (const site of world.sites) {
    if (!state.sitesDone.has(site.id)
      && Math.hypot(state.rover.x - site.sx, (state.rover.y - site.sy) * 1.4) < 0.052) {
      if (collectSite(state, site)) soundForDiscovery(state);
    }
  }
}
