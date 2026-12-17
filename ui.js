export const COLOR = ["#f0443e", "#2563eb"]; // 0 = 部屋を作った人（赤） / 1 = 参加した人（青）
export const SOFT = ["#ffd9d6", "#d5e3ff"];
export const INK = "#17203a";

export function h(tag, props = {}, ...kids) {
  const svg = /^(svg|g|path|rect|circle|ellipse|line|text|polygon)$/.test(tag);
  const e = svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.setAttribute("class", v);
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}
/** 同じ種から、2台で同じ乱数を作る（整数の計算だけなので機種でずれない） */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let ac = null; export let muted = false;
export const setMuted = (v) => { muted = v; };
export function unlock() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch { /* 音が出せなくても遊べる */ } }
function tone(f, d = 0.12, type = "triangle", v = 0.16, to = f, at = 0) {
  if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
}
export const sfx = {
  tap: () => tone(520, 0.07), put: () => tone(330, 0.1, "triangle", 0.22, 180), beep: () => tone(660, 0.14, "square", 0.06), go: () => tone(990, 0.3, "square", 0.08),
  hit: () => tone(240, 0.07, "square", 0.1, 120), wall: () => tone(420, 0.04, "sine", 0.08), bad: () => tone(200, 0.25, "sawtooth", 0.08, 90), point: () => { tone(660, 0.1); tone(990, 0.18, "triangle", 0.16, 990, 0.09); },
  boom: () => { tone(130, 0.4, "sawtooth", 0.2, 35); tone(70, 0.5, "square", 0.12, 30); }, shot: () => tone(500, 0.18, "square", 0.08, 120),
  tick: () => tone(1100, 0.03, "square", 0.05), note: (i) => tone([262, 330, 392, 523][i], 0.28, "triangle", 0.2), puff: (n) => tone(180 + n * 22, 0.16, "sine", 0.2, 260 + n * 26),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.18, f, i * 0.11)), lose: () => [440, 370, 294].forEach((f, i) => tone(f, 0.25, "triangle", 0.14, f, i * 0.16)),
};
/** canvas を、表示サイズにぴったり合わせる */
export function fitCanvas(canvas, onSize) {
  const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); onSize(r.width, r.height, d); };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit(); return () => ro.disconnect();
}
export function loop(fn) { let id, last = 0; const f = (t) => { id = requestAnimationFrame(f); const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t; fn(dt); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }
