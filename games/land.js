import { COLOR, h, loop, sfx } from "../ui.js";
const C = 5, R = 6, TIME = 20, LOCK = 700;
export default {
  id: "land", name: "陣取りタップ", desc: "20秒、色をぬり合う", countdown: true, howto: "マスをタップすると自分の色になります。相手のマスも取り返せます。ぬった直後のマスは少しの間だけ守られます。20秒後に、マスが多い方が勝ちです。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, [[3, 3, 0], [17.5, 3, 1], [32, 3, 1], [3, 17.5, 0], [17.5, 17.5, 0], [32, 17.5, 1], [3, 32, 1], [17.5, 32, 0], [32, 32, 0]].map(([x, y, p]) => h("rect", { x, y, width: 13, height: 13, rx: 3, fill: COLOR[p] }))),
  create({ root, me, send, turn, score, end }) {
    const own = Array(C * R).fill(null), lock = Array(C * R).fill(0); let live = false, t = TIME, over = false, shown = -1; score(0, 0); turn(-1, `${TIME}`);
    const cells = own.map((_, i) => h("button", { class: "lc", onpointerdown: (e) => { e.preventDefault(); if (!live || own[i] === me || performance.now() < lock[i]) return; sfx.tap(); if (me === 0) take(i, 0); else { paint(i, me); send({ i }); } } })); root.append(h("div", { class: "lboard" }, cells));
    const count = () => score(own.filter((x) => x === 0).length, own.filter((x) => x === 1).length);
    function paint(i, p) { own[i] = p; lock[i] = performance.now() + LOCK; const c = cells[i]; c.style.background = COLOR[p]; c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); count(); }
    // 同時に押したときの順番は、部屋を作った側で決める
    function take(i, p) { if (over || performance.now() < lock[i] || own[i] === p) { if (p === 1) send({ i, p: own[i] }); return; } paint(i, p); send({ i, p }); }
    const stop = loop((dt) => { if (!live) return; t = Math.max(0, t - dt); const s = Math.ceil(t); if (s !== shown) { shown = s; turn(-1, `のこり ${s}`); if (s <= 3 && s) sfx.beep(); } if (t === 0) { live = false; if (me === 0) setTimeout(() => { if (over) return; over = true; const a = own.filter((x) => x === 0).length, b = own.filter((x) => x === 1).length; send({ all: own }); end(a === b ? -1 : a > b ? 0 : 1); }, 250); } });
    return { begin() { live = true; }, onMsg(d) { if (d.all) { d.all.forEach((p, i) => { own[i] = p; cells[i].style.background = p == null ? "" : COLOR[p]; }); count(); } else if (me === 0) { if (t > 0 || !over) take(d.i, 1); } else paint(d.i, d.p); }, destroy() { over = true; stop(); }, stop() { live = false; } };
  },
};
