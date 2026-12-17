import { COLOR, clamp, fitCanvas, h, loop, sfx } from "../ui.js";
const TIME = 30, W = 100, KIND = { "🍎": 1, "🍊": 1, "🍇": 1, "🍓": 1, "🍌": 1, "⭐": 3, "💣": -3 }, F = ["🍎", "🍊", "🍇", "🍓", "🍌"];
export default {
  id: "fruit", name: "フルーツキャッチ", desc: "かごで、たくさん受けとめる", countdown: true, howto: `指でかごを左右に動かして、落ちてくるフルーツを受けとめます。フルーツは1点、星は3点、爆弾は3点マイナス。2人に同じものが落ちてくるので、${TIME}秒でたくさん取った方が勝ちです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#d9f1ff" }), h("text", { x: 24, y: 23, "text-anchor": "middle", "font-size": 16 }, "🍓"), h("path", { d: "M10 29h28l-4 11H14z", fill: "#c98a45" })),
  create({ root, me, rand, send, sendFast, turn, score, end }) {
    const items = []; for (let t = 0.2; t < TIME - 2.4; t += 0.62 - t * 0.011) { const r = rand(); items.push({ t, x: 8 + rand() * 84, k: r < 0.2 ? "💣" : r < 0.28 ? "⭐" : F[Math.floor(rand() * 5)], v: 0.42 + rand() * 0.2 + t * 0.008, s: 0 }); }
    const cv = h("canvas", { class: "fruit" }); root.append(cv); const g = cv.getContext("2d"), sc = [0, 0], fin = [null, null]; let k = 1, H = 150, x = 50, want = 50, t0 = 0, live = false, over = false, pops = [], sent = 0, shown = -1, timer = 0; score(0, 0); turn(-1, `のこり ${TIME}`);
    const unfit = fitCanvas(cv, (w, hh, d) => { k = (w * d) / W; H = (hh * d) / k; }); const at = (e) => { const b = cv.getBoundingClientRect(); want = clamp(((e.clientX - b.left) / b.width) * W, 11, W - 11); };
    cv.addEventListener("pointerdown", (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } at(e); }); cv.addEventListener("pointermove", (e) => (e.pointerType !== "mouse" || e.buttons) && at(e)); cv.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    const judge = () => { if (me !== 0 || over || fin[0] == null || fin[1] == null) return; over = true; end(fin[0] === fin[1] ? -1 : fin[0] > fin[1] ? 0 : 1); };
    const close = () => { if (!live) return; live = false; turn(-1, "そこまで！"); fin[me] = sc[me]; send({ f: sc[me] }); judge(); };
    const stop = loop((dt) => {
      x += clamp(want - x, -240 * dt, 240 * dt); const t = live ? (performance.now() - t0) / 1000 : 0, by = H - 13;
      if (live) { const s = Math.max(0, Math.ceil(TIME - t)); if (s !== shown) { shown = s; turn(-1, `のこり ${s}`); if (s <= 3 && s) sfx.beep(); } if (performance.now() - sent > 250) { sent = performance.now(); sendFast({ s: sc[me] }); } }
      for (const o of items) { if (!live || o.s || t < o.t) continue; const y = (t - o.t) * o.v * H - 6; o.y = y; if (y > by - 4 && y < by + 7 && Math.abs(o.x - x) < 12.5) { o.s = 1; const v = KIND[o.k]; sc[me] = Math.max(0, sc[me] + v); score(...sc); pops.push({ x: o.x, y: by - 8, s: v > 0 ? `+${v}` : `${v}`, l: 0.8, c: v > 0 ? "#12804a" : "#d11f1a" }); v < 0 ? sfx.boom() : v > 1 ? sfx.point() : sfx.tap(); } else if (y > H + 8) o.s = 2; }
      if (live && t >= TIME) close(); for (const o of pops) { o.l -= dt; o.y -= 22 * dt; } pops = pops.filter((o) => o.l > 0);
      g.setTransform(1, 0, 0, 1, 0, 0); const s = g.createLinearGradient(0, 0, 0, cv.height); s.addColorStop(0, "#9ed8ff"); s.addColorStop(1, "#f0fbff"); g.fillStyle = s; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = "#6cc47a"; g.fillRect(0, H - 5, W, 6); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.font = "10px sans-serif"; for (const o of items) if (live && !o.s && o.y != null && t >= o.t) g.fillText(o.k, o.x, o.y);
      g.fillStyle = COLOR[me]; g.beginPath(); g.moveTo(x - 12, by); g.lineTo(x + 12, by); g.lineTo(x + 9, by + 9); g.lineTo(x - 9, by + 9); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x - 10.5, by + 3, 21, 1.5); g.beginPath(); g.roundRect(x - 13, by - 1.5, 26, 3, 1.500); g.fillStyle = "#17203a"; g.fill();
      g.font = "900 7px sans-serif"; for (const o of pops) { g.globalAlpha = Math.min(1, o.l * 2); g.fillStyle = o.c; g.fillText(o.s, o.x, o.y); } g.globalAlpha = 1;
    });
    return { begin() { t0 = performance.now(); live = true; timer = setTimeout(close, TIME * 1000 + 300); }, onMsg(d) { if (d.f != null) { fin[1 - me] = sc[1 - me] = d.f; score(...sc); judge(); } else if (fin[1 - me] == null) { sc[1 - me] = d.s; score(...sc); } }, destroy() { over = true; live = false; stop(); unfit(); clearTimeout(timer); }, _t: { items, set: (v) => (want = clamp(v, 11, 89)), get x() { return x; } } };
  },
};
