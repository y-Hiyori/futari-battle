import { COLOR, h, loop, sfx } from "../ui.js";
const LOSE = 2, WORDS = [["あか", "#e0332d"], ["あお", "#2563eb"], ["みどり", "#1d9a57"], ["きいろ", "#d99a00"]];
const pick = (n) => Math.floor(Math.random() * n), mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
/** その場で解ける問題。{ q, color?, a: 答え, c: 選択肢 } */
export function quiz() {
  const k = pick(4);
  if (k === 0) { const a = 2 + pick(8), b = 2 + pick(8), s = a + b; return { q: `${a} + ${b} = ?`, a: `${s}`, c: mix([s, s + 1 + pick(2), s - 1 - pick(2)]).map(String) }; }
  if (k === 1) { const a = 10 + pick(9), b = 1 + pick(9), s = a - b; return { q: `${a} − ${b} = ?`, a: `${s}`, c: mix([s, s + 1, s - 1]).map(String) }; }
  if (k === 2) { const n = new Set(); while (n.size < 3) n.add(10 + pick(90)); const c = [...n], big = pick(2); return { q: big ? "いちばん大きい数は？" : "いちばん小さい数は？", a: `${big ? Math.max(...c) : Math.min(...c)}`, c: c.map(String) }; }
  const [w, ink] = mix(WORDS); return { q: w[0], color: ink[1], sub: "文字の色は？", a: ink[0], c: mix([ink[0], w[0], mix(WORDS.filter((x) => x !== w && x !== ink))[0][0]]) };
}
const bombSvg = () => h("svg", { viewBox: "0 0 120 120", class: "bombpic" }, h("path", { d: "M74 34q8-20 26-16", fill: "none", stroke: "#a86a2c", "stroke-width": 6, "stroke-linecap": "round" }), h("circle", { cx: 101, cy: 18, r: 8, fill: "#ffb300", class: "fuse" }), h("rect", { x: 62, y: 28, width: 24, height: 16, rx: 4, fill: "#3a4356", transform: "rotate(28 74 36)" }), h("circle", { cx: 54, cy: 70, r: 40, fill: "#17203a" }), h("circle", { cx: 40, cy: 55, r: 9, fill: "#fff", opacity: 0.35 }));
export default {
  id: "bomb", name: "爆弾回し", desc: "答えて、爆発する前にわたす", countdown: true, howto: `爆弾を持っている人に問題が出ます。正解すると、爆弾が相手にわたります。いつ爆発するかは分かりません。先に${LOSE}回爆発した方が負けです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#ffe1c9" }), h("path", { d: "M29 17q3-8 10-7", fill: "none", stroke: "#a86a2c", "stroke-width": 3 }), h("circle", { cx: 39, cy: 10, r: 3.5, fill: "#ff8a1f" }), h("circle", { cx: 22, cy: 28, r: 13, fill: "#17203a" })),
  create({ root, me, first, rand, send, turn, score, end }) {
    const fuse = Array.from({ length: 9 }, () => 11 + rand() * 17), lost = [0, 0]; let r = -1, hold = first, t = 0, live = false, over = false, tick = 0, lock = false, timer = 0;
    const bomb = h("div", { class: "bomb" }, bombSvg()), ask = h("div", { class: "quiz" }), view = h("div", { class: "bombgame" }, bomb, ask); root.append(view);
    const show = () => { score(`💥${lost[0]}`, `💥${lost[1]}`); if (over) return; turn(hold, hold === me ? "爆弾を持っています！ 答えて！" : "相手が爆弾を持っています"); view.style.setProperty("--c", COLOR[hold]); };
    function question() {
      lock = false; if (hold !== me) { ask.replaceChildren(h("p", { class: "big-t" }, "あいてが答えています…")); return; }
      const z = quiz(); ask.replaceChildren(z.sub ? h("small", {}, z.sub) : null ?? "", h("p", { class: "big-t", style: z.color ? `color:${z.color}` : "" }, z.q), h("div", { class: "choices" }, z.c.map((c) => h("button", { onclick: (e) => { if (!live || lock || hold !== me) return; if (c === z.a) { sfx.point(); send({ pass: r }); hold = 1 - me; show(); question(); } else { lock = true; sfx.bad(); e.currentTarget.classList.add("ng"); setTimeout(() => live && hold === me && question(), 900); } } }, c))));
    }
    function next() { if (over) return; r++; t = 0; tick = 0; live = true; bomb.className = "bomb"; show(); question(); }
    function boom(p) { live = false; lost[p]++; show(); sfx.boom(); bomb.className = "bomb boom"; ask.replaceChildren(h("p", { class: "big-t" }, p === me ? "ドカーン！ あなたが爆発" : "ドカーン！ あいてが爆発")); if (lost[p] >= LOSE) { over = true; end(1 - p); return; } hold = p; timer = setTimeout(next, 2400); }
    const stop = loop((dt) => { if (!live) return; t += dt; tick -= dt; if (tick <= 0) { tick = Math.max(0.16, 0.85 - t * 0.03); sfx.tick(); bomb.classList.toggle("beat"); } if (hold === me && t >= fuse[r % 9]) { send({ boom: r }); boom(me); } });
    show(); return { begin: next, onMsg(d) { if (d.pass != null && d.pass === r && live) { hold = me; show(); question(); } else if (d.boom != null && live) boom(1 - me); }, destroy() { over = true; live = false; stop(); clearTimeout(timer); }, endDelay: 1500 };
  },
};
