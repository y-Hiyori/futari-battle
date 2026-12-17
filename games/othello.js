import { h, sfx } from "../ui.js";
const DIR = [-9, -8, -7, -1, 1, 7, 8, 9];
export function flips(b, i, p) {
  if (b[i] != null) return []; const out = [];
  for (const d of DIR) { const line = []; let x = i; for (;;) { const c = x % 8, n = x + d; if (n < 0 || n > 63 || Math.abs((n % 8) - c) > 1) { line.length = 0; break; } x = n; if (b[x] == null) { line.length = 0; break; } if (b[x] === p) break; line.push(x); } out.push(...line); }
  return out;
}
export const legal = (b, p) => b.map((_, i) => i).filter((i) => flips(b, i, p).length);
export default {
  id: "othello", name: "オセロ", stones: true, desc: "はさんで、ひっくり返す", howto: "先に打つ人が黒、あとの人が白です。相手の石をはさむと、自分の色になります。最後に石が多い方が勝ちです。置ける場所には印が出ます。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#1f9d63" }), h("path", { d: "M24 3v42M3 24h42", stroke: "#0f6f43", "stroke-width": 2 }), ...[[13.5, 13.5, 0], [34.5, 13.5, 1], [13.5, 34.5, 1], [34.5, 34.5, 0]].map(([x, y, p]) => h("circle", { cx: x, cy: y, r: 7.5, fill: p ? "#fff" : "#151a24" }))),
  create({ root, me, first, send, turn, score, end, toast }) {
    const b = Array(64).fill(null); b[27] = b[36] = 1 - first; b[28] = b[35] = first; let now = first, over = false, lastI = -1;
    const cells = b.map((_, i) => h("button", { class: "oc", "aria-label": `${Math.floor(i / 8) + 1}行${(i % 8) + 1}列`, onclick: () => { if (!over && now === me && flips(b, i, me).length) { send(i); put(i, me); } } }, h("i")));
    const board = h("div", { class: "oboard" }, cells); root.append(board);
    function draw(fl = []) {
      const ok = now === me && !over ? legal(b, me) : [];
      cells.forEach((c, i) => { c.className = `oc${ok.includes(i) ? " ok" : ""}${i === lastI ? " last" : ""}`; const d = c.firstChild; d.className = b[i] == null ? "" : `disc ${b[i] === first ? "black" : "white"}${fl.includes(i) ? " flip" : ""}`; });
      score(b.filter((x) => x === 0).length, b.filter((x) => x === 1).length); if (!over) turn(now);
    }
    function put(i, p) {
      const f = flips(b, i, p); if (over || now !== p || !f.length) return; b[i] = p; f.forEach((x) => (b[x] = p)); lastI = i; sfx.put();
      if (legal(b, 1 - p).length) now = 1 - p;
      else if (legal(b, p).length) toast(p === me ? "あいては置けないので、もう一度あなたの番" : "置ける場所がないので、パス");
      else { over = true; const a = b.filter((x) => x === 0).length, c = b.filter((x) => x === 1).length; draw(f); end(a === c ? -1 : a > c ? 0 : 1); return; }
      draw(f);
    }
    draw(); return { onMsg: (i) => put(i, 1 - me), destroy() {} };
  },
};
