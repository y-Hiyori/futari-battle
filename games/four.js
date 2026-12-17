import { COLOR, h, sfx } from "../ui.js";
const C = 7, R = 6;
export function line4(b) {
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const p = b[r * C + c]; if (p == null) continue; const L = [0, 1, 2, 3].map((k) => [r + y * k, c + x * k]); if (L.every(([a, d]) => a >= 0 && a < R && d >= 0 && d < C && b[a * C + d] === p)) return L.map(([a, d]) => a * C + d); }
  return null;
}
export default {
  id: "four", name: "四目ならべ", desc: "落として、4つそろえる", howto: "列をタップすると、上からコマが落ちます。縦・横・ななめのどれかで、先に4つ並べた方が勝ちです。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#f7b928" }), ...[[13, 13, "#fff"], [24, 13, "#fff"], [35, 13, COLOR[0]], [13, 24, "#fff"], [24, 24, COLOR[0]], [35, 24, COLOR[1]], [13, 35, COLOR[0]], [24, 35, COLOR[1]], [35, 35, COLOR[1]]].map(([x, y, f]) => h("circle", { cx: x, cy: y, r: 4.6, fill: f }))),
  create({ root, me, first, send, turn, end }) {
    const b = Array(C * R).fill(null); let now = first, over = false;
    const cells = b.map(() => h("span", { class: "fc" }, h("i")));
    const cols = Array.from({ length: C }, (_, c) => h("button", { class: "fcol", "aria-label": `${c + 1}列目に落とす`, onclick: () => { if (!over && now === me && b[c] == null) { send(c); drop(c, me); } } }, Array.from({ length: R }, (_, r) => cells[r * C + c])));
    root.append(h("div", { class: "fboard" }, cols)); turn(now);
    function drop(c, p) {
      if (over || now !== p || b[c] != null) return; let r = R - 1; while (b[r * C + c] != null) r--;
      const i = r * C + c; b[i] = p; const d = cells[i].firstChild; d.style.background = COLOR[p]; d.style.setProperty("--n", r + 1); d.className = "fdisc"; root.querySelector(".fc.last")?.classList.remove("last"); cells[i].classList.add("last"); sfx.put();
      const L = line4(b); if (L) { over = true; L.forEach((x) => cells[x].classList.add("win")); end(p); } else if (b.every((x) => x != null)) { over = true; end(-1); } else { now = 1 - p; turn(now); }
    }
    return { onMsg: (c) => drop(c, 1 - me), destroy() {}, endDelay: 1500 };
  },
};
