import { COLOR, h, sfx } from "../ui.js";
const NEED = 2;
export default {
  id: "balloon", name: "風船チキンレース", desc: "割れないように、ふくらませる", howto: `自分の番に、1〜3回ふくらませて相手にわたします。何回で割れるかは分かりません。割った方の負けで、先に${NEED}回勝った方が勝ちです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#dff1ff" }), h("path", { d: "M24 34q-3 4 1 9", fill: "none", stroke: "#17203a", "stroke-width": 1.5 }), h("ellipse", { cx: 24, cy: 21, rx: 12, ry: 14, fill: "#ef4b86" }), h("path", { d: "m24 34-3 4h6z", fill: "#ef4b86" })),
  create({ root, me, first, rand, send, turn, ask, score, end }) {
    const lim = Array.from({ length: 5 }, () => 7 + Math.floor(rand() * 16)), sc = [0, 0]; let r = 0, n = 0, now = first, used = 0, over = false, wait = false, timer = 0; const q = [];
    const ball = h("div", { class: "ball" }), msg = h("p", { class: "imsg" }), pump = h("button", { class: "big pump", onclick: () => act("p") }, "ふくらませる"), pass = h("button", { class: "big passb", onclick: () => act("n") }, "わたす"); root.append(h("div", { class: "balloon" }, h("div", { class: "sky" }, ball), msg, h("div", { class: "bbtns" }, pump, pass)));
    function draw() { ball.style.setProperty("--s", 0.3 + n * 0.032); ball.style.setProperty("--c", ["#ef4b86", "#ff8a1f", "#8e5bef", "#1fa56b", "#2f8df0"][r % 5]); score(...sc); if (over) return; wait ? ask(null, "パーン！") : turn(now); const my = now === me && !wait; pump.disabled = !my || used >= 3; pass.disabled = !my || used < 1; if (!wait) msg.textContent = now === me ? (used ? `あと${3 - used}回まで、ふくらませてもいい` : "1〜3回ふくらませよう") : "あいてが、ふくらませています…"; }
    function act(a) { if (over || wait || now !== me || (a === "p" ? used >= 3 : used < 1)) return; send(a); doIt(a, me); }
    function doIt(a, p) {
      if (over || now !== p) return; if (a === "n") { now = 1 - p; used = 0; sfx.put(); draw(); return; }
      n++; used++; if (n < lim[r % 5]) { sfx.puff(n); ball.classList.remove("puff"); void ball.offsetWidth; ball.classList.add("puff"); draw(); return; }
      wait = true; sc[1 - p]++; sfx.boom(); ball.classList.add("pop"); msg.textContent = p === me ? "パーン！ あなたが割った" : "パーン！ あいてが割った"; draw(); if (sc[1 - p] >= NEED) { over = true; end(1 - p); return; }
      timer = setTimeout(() => { r++; n = 0; used = 0; now = p; wait = false; ball.className = "ball"; draw(); while (q.length && !wait) doIt(q.shift(), 1 - me); }, 2000);
    }
    draw(); return { onMsg: (a) => (wait ? q.push(a) : doIt(a, 1 - me)), destroy() { over = true; clearTimeout(timer); }, endDelay: 1500, _t: { lim } };
  },
};
