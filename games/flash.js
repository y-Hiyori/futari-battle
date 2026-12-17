import { COLOR, h, sfx } from "../ui.js";
const NEED = 3, FAKES = ["まだ！", "うま！", "いも！", "しま！", "いす！"];
export default {
  id: "flash", name: "早押し反射バトル", desc: "合図を見て、先にタップ", countdown: true, howto: "画面が黄色になって「いま！」と出たら、すぐタップします。ニセの合図で押すとお手つきで、相手の点になります。先に3点とった方が勝ちです。反応の速さはそれぞれのスマホで測るので、通信の遅れは関係ありません。",
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#ffd23e" }), h("path", { d: "M27 7 13 27h10l-3 14 15-20H25z", fill: "#17203a" })),
  create({ root, me, rand, send, turn, score, end }) {
    const big = h("b", {}), sub = h("span", {}), pad = h("button", { class: "flash" }, big, sub); root.append(pad); const sc = [0, 0]; score(0, 0); turn(-1, `${NEED}点先取`);
    let st = "idle", t0 = 0, n = -1, res = {}, timers = [], over = false; const later = (f, ms) => timers.push(setTimeout(f, ms)); const view = (c, a, b = "") => { pad.className = `flash ${c}`; big.textContent = a; sub.textContent = b; };
    const plan = Array.from({ length: 40 }, () => ({ wait: 1600 + rand() * 3600, fake: rand() < 0.55, at: 0.35 + rand() * 0.35, word: FAKES[Math.floor(rand() * FAKES.length)] }));
    function next() { if (over) return; n++; res = {}; st = "wait"; timers.forEach(clearTimeout); timers = []; const p = plan[n % 40]; view("wait", "まって…", "黄色の「いま！」でタップ"); if (p.fake) { later(() => st === "wait" && view("fake", p.word), p.wait * p.at); later(() => st === "wait" && view("wait", "まって…"), p.wait * p.at + 520); } later(() => { if (st !== "wait") return; st = "go"; view("now", "いま！"); requestAnimationFrame(() => (t0 = performance.now())); t0 = performance.now(); sfx.go(); later(() => st === "go" && mine(9999), 2500); }, p.wait); }
    function mine(ms) { st = "done"; if (ms < 0) { sfx.bad(); view("foul", "お手つき！"); } else view("sent", ms > 9000 ? "時間切れ" : `${ms}ms`, "あいてを待っています"); if (me === 0) judge(0, ms); else send({ n, ms }); }
    pad.addEventListener("pointerdown", (e) => { if (st === "wait") mine(-1); else if (st === "go") mine(Math.max(1, Math.round((e.timeStamp > t0 - 5 && e.timeStamp < t0 + 5000 ? e.timeStamp : performance.now()) - t0))); });
    // 判定は部屋を作った側がまとめて行う
    function judge(p, ms) { if (res.done) return; res[p] = ms; const dec = () => { if (res.done) return; res.done = true; const [a, b] = [res[0], res[1]]; const w = a === -1 && b === -1 ? -1 : a === -1 ? 1 : b === -1 ? 0 : a === b ? -1 : a < b ? 0 : 1; const m = { n, w, a, b }; send(m); apply(m); }; if (res[0] != null && res[1] != null) dec(); else if (ms === -1) later(dec, 300); }
    function apply({ w, a, b }) { st = "done"; const my = me === 0 ? a : b, op = me === 0 ? b : a, tx = (v) => (v == null ? "—" : v === -1 ? "お手つき" : v > 9000 ? "時間切れ" : `${v}ms`); if (w >= 0) sc[w]++; score(...sc); view(w === -1 ? "wait" : w === 0 ? "red" : "blue", w === -1 ? "ひきわけ" : w === me ? "とった！" : "とられた…", `あなた ${tx(my)} ／ あいて ${tx(op)}`); w === me ? sfx.point() : w >= 0 && sfx.bad(); if (w >= 0 && sc[w] >= NEED) { over = true; end(w); } else later(next, 2300); }
    view("wait", "よーい"); return { begin: next, onMsg(m) { if (m.w != null) { n = m.n; apply(m); } else if (me === 0 && m.n === n) judge(1, m.ms); }, destroy() { over = true; timers.forEach(clearTimeout); } };
  },
};
