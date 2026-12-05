// Small canvas drawing kit shared by every Starfall Cartographer screen.
export const INK = "#eaf6ff";
export const DIM = "#9db8cc";
export const CYAN = "#43e8d8";
export const AMBER = "#ffc857";
export const CORAL = "#ff7a66";
export const VIOLET = "#b18cff";
export const PANEL = "rgba(10,18,38,0.92)";
export const PANEL_LINE = "rgba(110,205,230,0.42)";

export function roundedPanel(ctx, x, y, w, h, fill = PANEL, line = PANEL_LINE) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

export function label(ctx, text, x, y, size = 14, color = INK, weight = 700, align = "left") {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function monoLabel(ctx, text, x, y, size = 14, color = INK, align = "left") {
  ctx.font = `700 ${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

const wrapCache = new Map();

export function wrappedLines(ctx, text, maxWidth, size = 13) {
  const cacheKey = `${size}|${maxWidth}|${text}`;
  if (wrapCache.has(cacheKey)) return wrapCache.get(cacheKey);
  ctx.font = `600 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  if (wrapCache.size > 300) wrapCache.clear();
  wrapCache.set(cacheKey, lines);
  return lines;
}

export function wrappedText(ctx, text, x, y, maxWidth, size = 13, color = DIM, lineHeight = 17, maxLines = 3) {
  const lines = wrappedLines(ctx, text, maxWidth, size).slice(0, maxLines);
  lines.forEach((line, i) => label(ctx, line, x, y + i * lineHeight, size, color, 600));
  return lines.length * lineHeight;
}

export function meterBar(ctx, x, y, w, h, fraction, color) {
  const clamped = Math.max(0, Math.min(1, fraction));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(255,255,255,0.13)";
  ctx.fill();
  if (clamped > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * clamped), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function actionButton(state, ctx, x, y, w, h, text, action, options = {}) {
  const enabled = options.enabled !== false;
  const hot = state.hoverButton === action;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = !enabled ? "rgba(70,84,104,0.55)" : hot ? "#1d6f7a" : options.fill || "#12344d";
  ctx.fill();
  ctx.strokeStyle = !enabled ? "rgba(160,175,190,0.35)" : options.line || CYAN;
  ctx.lineWidth = hot && enabled ? 2.2 : 1.3;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 0.5, options.size || 13.5, enabled ? INK : "#8fa2b2", 800, "center");
  if (enabled) state.buttons.push({ x, y, w, h, action });
}

export function diamond(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function seededRandom(seed) {
  let value = seed >>> 0;
  return function nextRandom() {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
