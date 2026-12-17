import { h } from "../ui.js";
import { race } from "../race.js";
const C = [["あか", "#e0332d"], ["あお", "#2563eb"], ["みどり", "#1d9a57"], ["きいろ", "#f0b000"], ["むらさき", "#8e44d6"], ["ピンク", "#ff7ab5"]], NEED = 12;
export default {
  id: "color", name: "色どれ早押し", desc: "文字にだまされず、色を選ぶ", countdown: true, howto: `「あか」と書いてあっても、文字の色が青なら「あお」が正解。文字の意味にだまされずに、文字の色を選びます。まちがえると1秒休み。先に${NEED}問正解した方が勝ちです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#fff3c4" }), h("text", { x: 24, y: 30, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#2563eb" }, "あか")),
  create(ctx) {
    const qs = []; while (qs.length < NEED) { const w = Math.floor(ctx.rand() * 6), i = Math.floor(ctx.rand() * 6), s = C.map((_, j) => [ctx.rand(), j]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (w !== i && i !== qs.at(-1)?.i) qs.push({ w, i, c: [i, w, ...s.filter((j) => j !== i && j !== w)].slice(0, 4).sort((a, b) => s.indexOf(a) - s.indexOf(b)) }); }
    return race(ctx, NEED, (k, ans) => { const q = qs[k]; return [h("small", {}, "文字の色は？"), h("p", { class: "word", style: `color:${C[q.i][1]}` }, C[q.w][0]), h("div", { class: "choices two" }, q.c.map((j) => h("button", { onclick: (e) => ans(j === q.i, e.currentTarget) }, C[j][0])))]; });
  },
};
