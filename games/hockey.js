import { COLOR, SOFT, clamp, fitCanvas, h, loop, sfx } from "../ui.js";
// 座標は「部屋を作った人」から見た向き。参加した人の画面では180度回す。
// パックの動きは、パックがある側のスマホが計算する。だから自分が打つときに遅れない。
export const W = 100, H = 160, PR = 5.2, MR = 8.5, GOAL = 22, WIN = 7;
const flip = (x, y) => [W - x, H - y];
/** 持ち主の側で1コマ進める。my = 自分のマレット（前の位置つき）。戻り値 "goal" | "cross" | null */
export function step(p, my, dt, side) {
  const n = 4, t = dt / n; let hit = null;
  for (let i = 1; i <= n; i++) {
    p.x += p.vx * t; p.y += p.vy * t;
    const mx = my.px + (my.x - my.px) * (i / n), myy = my.py + (my.y - my.py) * (i / n), mvx = (my.x - my.px) / dt, mvy = (my.y - my.py) / dt;
    let dx = p.x - mx, dy = p.y - myy, d = Math.hypot(dx, dy) || 0.01;
    if (d < PR + MR) { dx /= d; dy /= d; p.x = mx + dx * (PR + MR); p.y = myy + dy * (PR + MR); const rel = (p.vx - mvx) * dx + (p.vy - mvy) * dy; if (rel < 0) { p.vx -= 1.85 * rel * dx; p.vy -= 1.85 * rel * dy; hit = "hit"; } }
    const s = Math.hypot(p.vx, p.vy), max = 200; if (s > max) { p.vx *= max / s; p.vy *= max / s; }
    if (p.x < PR) { p.x = PR; p.vx = Math.abs(p.vx) * 0.94; hit ??= "wall"; } if (p.x > W - PR) { p.x = W - PR; p.vx = -Math.abs(p.vx) * 0.94; hit ??= "wall"; }
    const inGoal = Math.abs(p.x - W / 2) < GOAL - 2;
    if (side === 0 && p.y > H - PR) { if (inGoal) { if (p.y > H + PR) return "goal"; } else { p.y = H - PR; p.vy = -Math.abs(p.vy) * 0.94; hit ??= "wall"; } }
    if (side === 1 && p.y < PR) { if (inGoal) { if (p.y < -PR) return "goal"; } else { p.y = PR; p.vy = Math.abs(p.vy) * 0.94; hit ??= "wall"; } }
  }
  const k = Math.pow(0.82, dt); p.vx *= k; p.vy *= k;
  if (side === 0 ? p.y < H / 2 - 1 : p.y > H / 2 + 1) return "cross";
  return hit;
}
export default {
  id: "hockey", name: "エアホッケー", desc: "指で打って、ゴールを決める", countdown: true, howto: `指でマレットを動かして、パックを相手のゴールに打ちこみます。先に${WIN}点とった方が勝ちです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#e9f4ff" }), h("path", { d: "M3 24h42", stroke: "#b7cfee", "stroke-width": 2 }), h("circle", { cx: 15, cy: 36, r: 6, fill: COLOR[0] }), h("circle", { cx: 33, cy: 12, r: 6, fill: COLOR[1] }), h("circle", { cx: 27, cy: 27, r: 4, fill: "#17203a" })),
  create(ctx) {
    const { root, me, first, send, sendFast, turn, score, end, link } = ctx;
    const cv = h("canvas", { class: "hockey" }); root.append(cv); const g = cv.getContext("2d"); let k = 1, ox = 0, oy = 0, live = false, over = false;
    const unfit = fitCanvas(cv, (w, hh, d) => { k = Math.min(w / (W + 4), hh / (H + 10)) * d; ox = (w * d - W * k) / 2; oy = (hh * d - H * k) / 2; });
    const start = () => ({ x: W / 2, y: first === 0 ? H * 0.68 : H * 0.32, vx: 0, vy: 0 });
    const p = start(), sc = [0, 0], mal = [{ x: W / 2, y: H - 20 }, { x: W / 2, y: 20 }], my = mal[me], op = mal[1 - me]; my.px = my.x; my.py = my.y;
    let owner = first, want = { x: my.x, y: my.y }, seen = { ...op }, seq = 0, got = 0, n = 0, trail = [], flash = 0, wait = 0; turn(-1, `${WIN}点先取`); score(0, 0);
    const at = (e) => { const b = cv.getBoundingClientRect(), d = cv.width / b.width; let x = ((e.clientX - b.left) * d - ox) / k, y = ((e.clientY - b.top) * d - oy) / k - 5; if (me === 1) [x, y] = flip(x, y); want = { x: clamp(x, MR, W - MR), y: me === 0 ? clamp(y, H / 2 + MR, H - MR) : clamp(y, MR, H / 2 - MR) }; };
    cv.addEventListener("pointerdown", (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } at(e); }); cv.addEventListener("pointermove", (e) => (e.pointerType !== "mouse" || e.buttons) && at(e)); cv.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    const set = (s) => { p.x = s[0]; p.y = s[1]; p.vx = s[2]; p.vy = s[3]; }; const pack = () => [p.x, p.y, p.vx, p.vy].map((v) => Math.round(v * 100) / 100);
    function goal(by) { sc[by]++; score(...sc); flash = 1; trail = []; sfx.point(); owner = 1 - by; Object.assign(p, { x: W / 2, y: owner === 0 ? H * 0.68 : H * 0.32, vx: 0, vy: 0 }); wait = 0.8; if (sc[by] >= WIN) { over = true; end(by); } }
    const stop = loop((dt) => {
      my.px = my.x; my.py = my.y; const dx = want.x - my.x, dy = want.y - my.y, d = Math.hypot(dx, dy), m = Math.min(d, 420 * dt); if (d > 0.01) { my.x += (dx / d) * m; my.y += (dy / d) * m; }
      op.x += (seen.x - op.x) * Math.min(1, dt * 22); op.y += (seen.y - op.y) * Math.min(1, dt * 22); wait = Math.max(0, wait - dt); flash = Math.max(0, flash - dt * 2);
      if (live && !over && !wait) {
        if (owner === me) { const r = step(p, my, dt, me); if (r === "hit") sfx.hit(); else if (r === "wall") sfx.wall(); else if (r === "goal") { send({ goal: 1 - me, q: ++seq }); goal(1 - me); } else if (r === "cross") { owner = 1 - me; send({ own: pack(), q: ++seq }); } }
        else { // 相手側にあるあいだは、届いた動きの続きを表示する
          p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < PR || p.x > W - PR) { p.vx *= -0.94; p.x = clamp(p.x, PR, W - PR); } p.y = clamp(p.y, me === 0 ? -PR : H / 2, me === 0 ? H / 2 : H + PR); }
      }
      if (++n % 2 === 0) sendFast({ m: [Math.round(my.x * 10) / 10, Math.round(my.y * 10) / 10], p: owner === me ? pack() : null, q: seq, n });
      trail.push([p.x, p.y]); if (trail.length > 9) trail.shift(); draw();
    });
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, ox, oy); if (me === 1) { g.translate(W, H); g.rotate(Math.PI); }
      g.fillStyle = "#fff"; g.beginPath(); g.roundRect(0, 0, W, H, 7); g.fill(); g.save(); g.clip(); g.fillStyle = SOFT[1]; g.fillRect(0, 0, W, H / 2); g.fillStyle = SOFT[0]; g.fillRect(0, H / 2, W, H / 2); if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * 0.8})`; g.fillRect(0, 0, W, H); } g.restore();
      g.strokeStyle = "#fff"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2 + 15, H / 2); g.arc(W / 2, H / 2, 15, 0, 7); g.stroke();
      g.lineWidth = 3; g.lineCap = "round"; for (const [y, c] of [[0, 1], [H, 0]]) { g.strokeStyle = COLOR[c]; g.beginPath(); g.moveTo(W / 2 - GOAL, y); g.lineTo(W / 2 + GOAL, y); g.stroke(); }
      trail.forEach(([x, y], i) => { g.globalAlpha = (i / trail.length) * 0.25; g.fillStyle = "#17203a"; g.beginPath(); g.arc(x, y, PR * (0.5 + i / 20), 0, 7); g.fill(); }); g.globalAlpha = 1;
      mal.forEach((q, i) => { g.fillStyle = COLOR[i]; g.beginPath(); g.arc(q.x, q.y, MR, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.arc(q.x, q.y, MR * 0.55, 0, 7); g.fill(); });
      g.fillStyle = "#17203a"; g.beginPath(); g.arc(p.x, p.y, PR, 0, 7); g.fill(); g.strokeStyle = "#ffd23e"; g.lineWidth = 1.2; g.beginPath(); g.arc(p.x, p.y, PR * 0.6, 0, 7); g.stroke();
    }
    return {
      begin() { live = true; },
      onMsg(d) {
        if (d.goal != null) { seq = d.q; if (!over) goal(d.goal); return; }
        if (d.own) { seq = d.q; owner = me; set(d.own); const lag = Math.min(0.12, link.rtt / 2000); p.x = clamp(p.x + p.vx * lag, PR, W - PR); p.y += p.vy * lag; return; }
        if (d.m && d.n > got) { got = d.n; seen = { x: d.m[0], y: d.m[1] }; if (d.p && owner !== me && d.q === seq && !wait) set(d.p); }
      },
      destroy() { stop(); unfit(); }, _t: { p, sc, setWant: (x, y) => (want = { x, y }), owner: () => owner },
    };
  },
};
