import { h } from "../ui.js";
import { race } from "../race.js";
const P = [["🐶", "🐻"], ["🍎", "🍅"], ["😀", "😃"], ["🐱", "🐯"], ["🌕", "🌝"], ["🍋", "🍊"], ["🚗", "🚙"], ["😺", "😸"], ["🐥", "🐤"], ["🍙", "🍘"], ["🐰", "🐹"], ["🌸", "🌺"], ["😴", "😪"], ["🍓", "🍒"], ["⚽", "🏀"], ["🐸", "🐲"]], NEED = 8;
export default {
  id: "odd", name: "ちがうのどれ？", desc: "1つだけちがう絵を見つける", countdown: true, howto: `たくさんの絵の中に、1つだけちがう絵があります。見つけてタップ！ まちがえると1秒休み。だんだん数が増えます。先に${NEED}問見つけた方が勝ちです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#e9f7d8" }), [13, 24, 35].flatMap((y, r) => [13, 24, 35].map((x, c) => h("circle", { cx: x, cy: y, r: 4.500, fill: r === 1 && c === 2 ? "#ef4b86" : "#7cbf4a" })))),
  create(ctx) {
    const ps = P.map((p) => [ctx.rand(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), qs = Array.from({ length: NEED }, (_, k) => { const s = 3 + Math.floor(k / 2), [a, b] = ctx.rand() < 0.5 ? ps[k] : [...ps[k]].reverse(); return { s, a, b, at: Math.floor(ctx.rand() * s * s) }; });
    return race(ctx, NEED, (k, ans) => { const q = qs[k]; return [h("small", {}, `${k + 1}問目：ちがうのはどれ？`), h("div", { class: "odd", style: `--n:${q.s}` }, Array.from({ length: q.s * q.s }, (_, i) => h("button", { onclick: (e) => ans(i === q.at, e.currentTarget) }, i === q.at ? q.b : q.a)))]; });
  },
};
