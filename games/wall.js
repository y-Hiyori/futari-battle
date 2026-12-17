import { COLOR, SOFT, h, sfx } from "../ui.js";
const N = 7, WALLS = 6;
// 壁は交点 (r,c) を中心に2マス分。hz = 横向き / vt = 縦向き
export function blocked(w, r, c, r2, c2) {
  const has = (o, a, b) => w.some((x) => x.o === o && x.r === a && x.c === b);
  if (r !== r2) { const a = Math.min(r, r2); return has("h", a, c) || has("h", a, c - 1); }
  const a = Math.min(c, c2); return has("v", r, a) || has("v", r - 1, a);
}
const inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
const D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
export function moves(w, pos, p) {
  const [r, c] = pos[p], [er, ec] = pos[1 - p], out = [];
  for (const [y, x] of D) { const a = r + y, b = c + x; if (!inB(a, b) || blocked(w, r, c, a, b)) continue;
    if (a !== er || b !== ec) { out.push([a, b]); continue; }
    const a2 = a + y, b2 = b + x; if (inB(a2, b2) && !blocked(w, a, b, a2, b2)) { out.push([a2, b2]); continue; }
    for (const [y2, x2] of y ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) if (inB(a + y2, b + x2) && !blocked(w, a, b, a + y2, b + x2)) out.push([a + y2, b + x2]); }
  return out;
}
const goal = (p) => (p === 0 ? 0 : N - 1);
export function reach(w, [r, c], row) { const seen = new Set([r * N + c]), q = [[r, c]]; while (q.length) { const [a, b] = q.shift(); if (a === row) return true; for (const [y, x] of D) { const i = a + y, j = b + x, k = i * N + j; if (inB(i, j) && !seen.has(k) && !blocked(w, a, b, i, j)) { seen.add(k); q.push([i, j]); } } } return false; }
export function canPut(w, pos, n) {
  if (n.r < 0 || n.c < 0 || n.r > N - 2 || n.c > N - 2) return false;
  if (w.some((x) => (x.r === n.r && x.c === n.c) || (x.o === n.o && (n.o === "h" ? x.r === n.r && Math.abs(x.c - n.c) === 1 : x.c === n.c && Math.abs(x.r - n.r) === 1)))) return false;
  const t = [...w, n]; return reach(t, pos[0], goal(0)) && reach(t, pos[1], goal(1));
}
export default {
  id: "wall", name: "カベゲーム", desc: "進むか、壁でじゃまするか", howto: "自分の番に「1マス進む」か「壁を置く」のどちらかを選びます。先に反対側の端に着いた方が勝ちです。壁は1人6枚。道を完全にふさぐことはできません。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#e7ebf5" }), h("circle", { cx: 24, cy: 37, r: 6, fill: COLOR[0] }), h("circle", { cx: 24, cy: 11, r: 6, fill: COLOR[1] }), h("path", { d: "M9 24h22M36 15v19", stroke: "#8a5a2b", "stroke-width": 5, "stroke-linecap": "round" })),
  create({ root, me, first, send, turn, score, end, toast }) {
    const pos = [[N - 1, 3], [0, 3]], w = [], left = [WALLS, WALLS]; let now = first, over = false, mode = "move", plan = null;
    const f = (v) => (me === 0 ? v : N - 1 - v); // 自分がいつも下に見えるように回す
    const svg = h("svg", { class: "wboard", viewBox: "-8 -8 716 716", onclick: tap });
    const bMove = h("button", { onclick: () => setMode("move") }, "進む"), bWall = h("button", { onclick: () => setMode("wall") }, "壁を置く");
    const turnB = h("button", { class: "sub", onclick: () => { if (plan) { plan.o = plan.o === "h" ? "v" : "h"; sfx.tap(); draw(); } } }, "向きを変える"), putB = h("button", { class: "sub go", onclick: () => { if (plan && canPut(w, pos, plan)) { send({ w: plan }); doWall(plan, me); } } }, "ここに置く");
    const tools = h("div", { class: "wtools" }, h("div", { class: "seg" }, bMove, bWall), h("div", { class: "wsub" }, turnB, putB)); root.append(svg, tools);
    function setMode(m) { if (m === "wall" && !left[me]) return toast("壁はもうありません"); mode = m; plan = null; sfx.tap(); draw(); }
    const rect = (x) => { const r = me === 0 ? x.r : N - 2 - x.r, c = me === 0 ? x.c : N - 2 - x.c; return x.o === "h" ? { x: c * 100 + 8, y: (r + 1) * 100 - 9, width: 184, height: 18 } : { x: (c + 1) * 100 - 9, y: r * 100 + 8, width: 18, height: 184 }; };
    function draw() {
      const my = now === me && !over, ms = my && mode === "move" ? moves(w, pos, me) : [], k = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const ok = ms.some(([a, b]) => f(a) === r && f(b) === c); k.push(h("rect", { x: c * 100 + 6, y: r * 100 + 6, width: 88, height: 88, rx: 14, fill: ok ? "#ffe27a" : r === 0 ? SOFT[me] : r === N - 1 ? SOFT[1 - me] : "#fff" })); if (ok) k.push(h("circle", { cx: c * 100 + 50, cy: r * 100 + 50, r: 12, fill: "#c78a00" })); }
      for (const x of w) k.push(h("rect", { ...rect(x), rx: 8, fill: COLOR[x.p] }));
      if (plan) k.push(h("rect", { ...rect(plan), rx: 8, fill: canPut(w, pos, plan) ? "#17203a" : "#b8bfcc", opacity: 0.75 }));
      pos.forEach(([r, c], p) => k.push(h("circle", { cx: f(c) * 100 + 50, cy: f(r) * 100 + 50, r: 32, fill: COLOR[p], stroke: "#fff", "stroke-width": 6 })));
      svg.replaceChildren(...k); score(`壁${left[0]}`, `壁${left[1]}`);
      bMove.className = mode === "move" ? "on" : ""; bWall.className = mode === "wall" ? "on" : ""; bMove.disabled = bWall.disabled = !my; tools.lastChild.hidden = !(my && mode === "wall"); turnB.disabled = !plan; putB.disabled = !plan || !canPut(w, pos, plan); if (!over) turn(now);
    }
    function tap(e) {
      if (over || now !== me) return; const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if (mode === "move") { const r = f(Math.floor(y / 100)), c = f(Math.floor(x / 100)); if (moves(w, pos, me).some(([a, d]) => a === r && d === c)) { send({ m: [r, c] }); go([r, c], me); } }
      else { let r = Math.round(y / 100) - 1, c = Math.round(x / 100) - 1; r = Math.max(0, Math.min(N - 2, r)); c = Math.max(0, Math.min(N - 2, c)); if (me === 1) { r = N - 2 - r; c = N - 2 - c; } if (plan?.r === r && plan.c === c) plan.o = plan.o === "h" ? "v" : "h"; else plan = { r, c, o: plan?.o ?? "h" }; sfx.tap(); draw(); }
    }
    function next() { now = 1 - now; mode = "move"; plan = null; draw(); }
    function go(to, p) { if (over || now !== p || !moves(w, pos, p).some(([a, b]) => a === to[0] && b === to[1])) return; pos[p] = to; sfx.put(); if (to[0] === goal(p)) { over = true; draw(); end(p); } else next(); }
    function doWall(x, p) { if (over || now !== p || !left[p] || !canPut(w, pos, x)) return; w.push({ r: x.r, c: x.c, o: x.o, p }); left[p]--; sfx.hit(); next(); }
    draw(); return { onMsg: (d) => (d.m ? go(d.m, 1 - me) : doWall(d.w, 1 - me)), destroy() {} };
  },
};
