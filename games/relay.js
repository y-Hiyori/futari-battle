import { h, sfx } from "../ui.js";
const C = ["#f0443e", "#2563eb", "#f5b400", "#1fa56b"];
export default {
  id: "relay", name: "記憶リレー", desc: "光った順番を、覚えてつなぐ", howto: "相手が押した順番を、最初から全部そのまま押します。最後に好きな色を1つ足して、相手に交代。まちがえたら負けです。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, [[4, 4], [25, 4], [4, 25], [25, 25]].map(([x, y], i) => h("rect", { x, y, width: 19, height: 19, rx: 5, fill: C[i] }))),
  create({ root, me, first, send, turn, score, end }) {
    const seq = []; let now = first, k = 0, over = false, best = 0; const msg = h("p", { class: "imsg" }), dots = h("div", { class: "rdots" }), pads = C.map((c, i) => h("button", { class: "pad", style: `--c:${c}`, "aria-label": ["赤", "青", "黄", "緑"][i], onpointerdown: (e) => { e.preventDefault(); if (now === me && !over) { send(i); press(i, me); } } })); root.append(h("div", { class: "relay" }, msg, dots, h("div", { class: "pads" }, pads)));
    function show() { score("", ""); if (over) return; turn(now); const add = k === seq.length; msg.textContent = now === me ? (add ? (seq.length ? "好きな色を1つ足そう" : "好きな色を1つ押そう") : `${k + 1}番目は？`) : "あいてが押しています。よく見て！"; dots.replaceChildren(...Array.from({ length: seq.length + (now === me ? 1 : 0) }, (_, i) => h("i", { class: i < k ? "on" : "" }))); }
    function press(i, p) {
      if (over || now !== p) return; pads[i].classList.remove("lit"); void pads[i].offsetWidth; pads[i].classList.add("lit");
      if (k < seq.length) { if (seq[k] !== i) { over = true; sfx.bad(); msg.textContent = p === me ? "ちがう色でした…" : "あいてが、まちがえた！"; pads[seq[k]].classList.add("right"); end(1 - p); return; } sfx.note(i); k++; best = Math.max(best, k); }
      else { sfx.note(i); seq.push(i); k = 0; now = 1 - p; }
      show();
    }
    show(); return { onMsg: (i) => press(i, 1 - me), destroy() { over = true; }, endDelay: 1600, summary: () => h("p", {}, `${seq.length}個まで、つながりました`), _t: { seq } };
  },
};
