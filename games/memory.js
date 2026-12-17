import { COLOR, h, sfx } from "../ui.js";
const P = ["🐶", "🐱", "🐼", "🦊", "🐸", "🐵", "🦁", "🐷", "🐙", "🦄", "🍓", "🍉", "🍩", "🍔", "🚀", "🌈", "⚽", "🎸"], PAIRS = 10;
export default {
  id: "memory", name: "神経衰弱", desc: "同じ絵を2枚そろえる", howto: "自分の番に、カードを2枚めくります。同じ絵なら自分のものになり、もう一度めくれます。たくさん集めた方が勝ちです。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#dfe8ff" }), h("rect", { x: 9, y: 12, width: 14, height: 24, rx: 3, fill: "#5b7bd8" }), h("rect", { x: 26, y: 12, width: 14, height: 24, rx: 3, fill: "#fff", stroke: "#5b7bd8", "stroke-width": 2 }), h("text", { x: 33, y: 28, "text-anchor": "middle", "font-size": 11 }, "🐶")),
  create({ root, me, first, rand, send, turn, score, end }) {
    const pics = P.map((p) => [rand(), p]).sort((a, b) => a[0] - b[0]).slice(0, PAIRS).map((x) => x[1]), deck = [...pics, ...pics].map((p) => [rand(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), own = deck.map(() => null), sc = [0, 0]; let now = first, up = [], busy = false, over = false, timer = 0; const q = [];
    const cards = deck.map((p, i) => h("button", { class: "mc", "aria-label": `カード${i + 1}`, onclick: () => { if (now === me && !busy && !over && own[i] == null && !up.includes(i)) { send(i); flip(i, me); } } }, h("span", { class: "back" }), h("span", { class: "face" }, p))); root.append(h("div", { class: "mboard" }, cards));
    const show = () => { score(...sc); if (!over) turn(now); };
    function flip(i, p) {
      if (over || now !== p || own[i] != null || up.includes(i)) return; up.push(i); cards[i].classList.add("up"); sfx.tap(); if (up.length < 2) return; const [a, b] = up; busy = true;
      if (deck[a] === deck[b]) { own[a] = own[b] = p; sc[p]++; timer = setTimeout(() => { for (const c of [a, b]) { cards[c].classList.add("got"); cards[c].style.setProperty("--c", COLOR[p]); } sfx.point(); done(); }, 450); }
      else timer = setTimeout(() => { for (const c of [a, b]) cards[c].classList.remove("up"); now = 1 - p; done(); }, 1150);
    }
    function done() { up = []; busy = false; if (own.every((x) => x != null)) { over = true; show(); end(sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1); return; } show(); while (q.length && !busy) flip(q.shift(), 1 - me); }
    show(); return { onMsg: (i) => (busy ? q.push(i) : flip(i, 1 - me)), destroy() { over = true; clearTimeout(timer); }, _t: { deck, own, busy: () => busy, now: () => now } };
  },
};
