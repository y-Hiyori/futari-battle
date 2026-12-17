import { COLOR, clamp, h, loop, sfx } from "../ui.js";
const TIME = 10, LEAD = 30;
export default {
  id: "tug", name: "綱引き連打", desc: "10秒、とにかく連打", countdown: true, howto: `10秒間、画面を連打して綱を引きます。時間になったときに引き寄せていた方の勝ち。途中で${LEAD}回以上の差がつくと、その場で決着です。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#ffe9c4" }), h("path", { d: "M7 24h34", stroke: "#a86a2c", "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": "5 3" }), h("circle", { cx: 12, cy: 24, r: 6, fill: COLOR[0] }), h("circle", { cx: 36, cy: 24, r: 6, fill: COLOR[1] }), h("path", { d: "M24 14v20", stroke: "#17203a", "stroke-width": 3 })),
  create({ root, me, send, sendFast, turn, score, end }) {
    const c = [0, 0]; let live = false, t = TIME, over = false, pos = 0, tick = 0, fin = null; const knot = h("div", { class: "knot" }), clock = h("div", { class: "clock" }, String(TIME)), hint = h("div", { class: "hint" }, "連打！"), pad = h("button", { class: "tug", style: `--a:${COLOR[1 - me]};--b:${COLOR[me]}` }, h("div", { class: "rope" }, knot), clock, hint); root.append(pad); turn(-1, "連打！"); score(0, 0);
    pad.addEventListener("pointerdown", (e) => { if (!live || over) return; c[me]++; sfx.tap(); const s = h("i", { class: "spark", style: `left:${e.offsetX}px;top:${e.offsetY}px` }); pad.append(s); setTimeout(() => s.remove(), 350); }); pad.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    const decide = (w) => { if (!over) { over = true; live = false; end(w); } };
    const stop = loop((dt) => { if (live) { t = Math.max(0, t - dt); clock.textContent = Math.ceil(t); tick += dt; if (tick > 0.07) { tick = 0; sendFast({ c: c[me] }); } if (me === 0 && Math.abs(c[0] - c[1]) >= LEAD) decide(c[0] > c[1] ? 0 : 1); if (t === 0 && live) { live = false; hint.textContent = "そこまで！"; send({ f: c[me] }); fin ??= setTimeout(check, 1500); check(); } } score(...c); pos += (clamp((c[me] - c[1 - me]) / LEAD, -1, 1) - pos) * Math.min(1, dt * 10); knot.style.transform = `translateY(${pos * 100}%)`; });
    let other = false; function check() { if (me === 0 && !live && t === 0 && other) decide(c[0] === c[1] ? -1 : c[0] > c[1] ? 0 : 1); }
    return { begin() { live = true; }, onMsg(d) { if (d.f != null) { c[1 - me] = d.f; other = true; check(); } else c[1 - me] = Math.max(c[1 - me], d.c); }, destroy() { stop(); clearTimeout(fin); }, stop() { live = false; over = true; } };
  },
};
