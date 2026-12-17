import { COLOR, SOFT, h, sfx } from "../ui.js";
const N = 5;
export default {
  id: "dots", name: "ドット&ボックス", desc: "線をつないで、四角をとる", howto: "点と点の間をタップして、線を1本ずつ引きます。四角の最後の1本を引くと自分の陣地になり、もう一度引けます。陣地が多い方が勝ちです。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#e7ebf5" }), h("rect", { x: 11, y: 11, width: 13, height: 13, fill: "#ffb3ae" }), h("path", { d: "M11 11h13v13H11zM24 24h13", fill: "none", stroke: "#17203a", "stroke-width": 3 }), ...[11, 24, 37].flatMap((x) => [11, 24, 37].map((y) => h("circle", { cx: x, cy: y, r: 3.2, fill: "#17203a" })))),
  create({ root, me, first, send, turn, score, end }) {
    const E = {}, box = Array(N * N).fill(null); let now = first, over = false; const S = 100, svg = h("svg", { class: "dboard", viewBox: `-30 -30 ${N * S + 60} ${N * S + 60}` });
    const boxes = box.map((_, i) => h("rect", { x: (i % N) * S, y: Math.floor(i / N) * S, width: S, height: S, fill: "transparent" })), lines = {};
    const hits = []; for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) for (const o of ["h", "v"]) { if ((o === "h" && c === N) || (o === "v" && r === N)) continue; const k = `${o}${r}${c}`, x = c * S, y = r * S; lines[k] = h("line", { x1: x, y1: y, x2: o === "h" ? x + S : x, y2: o === "h" ? y : y + S, class: "dl" }); const a = x + (o === "h" ? S / 2 : 0), b = y + (o === "h" ? 0 : S / 2); hits.push(h("polygon", { points: `${a - 48},${b} ${a},${b - 48} ${a + 48},${b} ${a},${b + 48}`, class: "dh", onclick: () => { if (!over && now === me && E[k] == null) { send(k); play(k, me); } } })); }
    const dots = []; for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) dots.push(h("circle", { cx: c * S, cy: r * S, r: 11, fill: "#17203a" })); svg.append(...boxes, ...Object.values(lines), ...dots, ...hits); root.append(svg);
    const show = () => { score(box.filter((x) => x === 0).length, box.filter((x) => x === 1).length); if (!over) turn(now); };
    function play(k, p) {
      if (over || now !== p || E[k] != null || !lines[k]) return; E[k] = p; for (const l of Object.values(lines)) l.classList.remove("last"); lines[k].classList.add("on", "last"); lines[k].style.stroke = COLOR[p]; let got = 0;
      box.forEach((o, i) => { const r = Math.floor(i / N), c = i % N; if (o == null && [`h${r}${c}`, `h${r + 1}${c}`, `v${r}${c}`, `v${r}${c + 1}`].every((x) => E[x] != null)) { box[i] = p; boxes[i].style.fill = SOFT[p]; got++; } });
      if (got) sfx.point(); else { sfx.put(); now = 1 - p; } if (box.every((x) => x != null)) { over = true; const a = box.filter((x) => x === 0).length; show(); end(a * 2 > N * N ? 0 : 1); return; } show();
    }
    show(); return { onMsg: (k) => play(k, 1 - me), destroy() {} };
  },
};
