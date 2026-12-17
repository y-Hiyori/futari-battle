import { COLOR, h, sfx } from "../ui.js";
const SMALL = { ぁ: "あ", ぃ: "い", ぅ: "う", ぇ: "え", ぉ: "お", っ: "つ", ゃ: "や", ゅ: "ゆ", ょ: "よ", ゎ: "わ" }, VOW = { あ: "あかさたなはまやらわがざだばぱ", い: "いきしちにひみりぎじぢびぴ", う: "うくすつぬふむゆるぐずづぶぷ", え: "えけせてねへめれげぜでべぺ", お: "おこそとのほもよろをごぞどぼぽ" };
const PAL = ["#17203a", "#f0443e", "#ff9d2e", "#ffd23e", "#2fae62", "#2563eb", "#9b51e0", "#ff8fc0", "#8a5a2b", "#ffffff"], START = "あいうかきくこさしすたつとなねはひふまみもやゆら";
export const kana = (s) => s.trim().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s/g, "");
const base = (c) => (c ?? "").normalize("NFD").replace(/[゙゚]/g, "");
export const head = (w) => SMALL[w[0]] ?? w[0];
export function tail(w) { const s = w.replace(/ー+$/, ""); let c = s.at(-1); c = SMALL[c] ?? c; return c; }
/** つながっているか（「ー」は伸ばす前の字でも母音でもよい。濁点の違いは許す） */
export function links(a, b) { const t = tail(a), x = base(head(b)); if (base(t) === x) return true; if (/ー$/.test(a)) { const v = Object.keys(VOW).find((k) => VOW[k].includes(t)); return v === x; } return false; }
function paint(g, size, strokes) { g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.lineCap = g.lineJoin = "round"; for (const s of strokes) { g.strokeStyle = g.fillStyle = s.c; g.lineWidth = (s.w * size) / 1000; const p = s.p; g.beginPath(); if (p.length < 3) { g.arc((p[0] * size) / 1000, (p[1] * size) / 1000, g.lineWidth / 2, 0, 7); g.fill(); continue; } g.moveTo((p[0] * size) / 1000, (p[1] * size) / 1000); for (let i = 2; i < p.length; i += 2) g.lineTo((p[i] * size) / 1000, (p[i + 1] * size) / 1000); g.stroke(); } }
const pic = (strokes, cls, size = 480) => { const c = h("canvas", { class: cls, width: size, height: size }); paint(c.getContext("2d"), size, strokes); return c; };
export default {
  id: "shiritori", name: "絵しりとり", desc: "絵だけで、しりとり", endDelay: 300, howto: "前の絵が何かを考えて、しりとりになる絵を交互に描きます。言葉では教えません。最後に全部の答え合わせをします。",
  options: [{ key: "n", label: "絵の数", def: 8, values: [[6, "6枚"], [8, "8枚"], [10, "10枚"]] }, { key: "s", label: "1枚の時間", def: 60, values: [[30, "30秒"], [60, "60秒"], [0, "なし"]] }],
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#fff", stroke: "#c9d3e8", "stroke-width": 2 }), h("path", { d: "M10 33q6-17 12-6t14-10", fill: "none", stroke: COLOR[1], "stroke-width": 4, "stroke-linecap": "round" }), h("path", { d: "m30 37 9-9 3 3-9 9-4 1z", fill: "#ff9d2e" })),
  create({ root, me, first, rand, opt, send, turn, score, end }) {
    const start = START[Math.floor(rand() * START.length)], done = []; let cur = [], col = PAL[0], wid = 14, t = 0, iv = 0, dead = false, sent = 0; const who = (i) => (i % 2 ? 1 - first : first);
    function step() {
      clearInterval(iv); const i = done.length; if (i >= opt.n) { turn(-1, "答え合わせ"); score("", ""); end("none"); return; }
      const mine = who(i) === me; cur = []; sent = 0; score("", ""); turn(who(i), mine ? "あなたが描く番です" : "相手が描いています"); const size = 720, cv = h("canvas", { class: "draw", width: size, height: size }), g = cv.getContext("2d"); paint(g, size, []);
      const before = done[i - 1], clock = h("b", { class: "tm" }, opt.s && mine ? `${opt.s}` : ""), task = h("div", { class: "task" }, before ? h("div", { class: "prev" }, pic(before.s, "thumb", 240), h("small", {}, "前の絵")) : h("div", { class: "kana" }, start), h("p", {}, mine ? (before ? "この絵が何かを考えて、しりとりの続きを描いてください" : `「${start}」から始まるものを描いてください`) : before ? "あいてが続きを描いています。何の絵かな？" : `あいてが「${start}」から始まるものを描いています`), clock), count = h("div", { class: "cnt" }, `${i + 1}枚目／${opt.n}枚`);
      const re = () => paint(g, size, cur); root.replaceChildren(task, cv);
      if (mine) {
        let on = false; const at = (e) => { const b = cv.getBoundingClientRect(); return [Math.round(((e.clientX - b.left) / b.width) * 1000), Math.round(((e.clientY - b.top) / b.height) * 1000)]; };
        cv.addEventListener("pointerdown", (e) => { if (on) return; on = true; try { cv.setPointerCapture(e.pointerId); } catch { /* なくても描ける */ } cur.push({ c: col, w: wid, p: at(e) }); sent = 0; re(); push(true); }); cv.addEventListener("pointermove", (e) => { if (!on) return; const s = cur.at(-1), [x, y] = at(e), n = s.p.length; if (Math.hypot(x - s.p[n - 2], y - s.p[n - 1]) < 4) return; s.p.push(x, y); re(); if (s.p.length - sent >= 10) push(); }); const up = () => { if (on) { on = false; push(); } }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
        const push = (fresh) => { const s = cur.at(-1); if (!s) return; send(fresh ? { new: { c: s.c, w: s.w, p: s.p } } : { add: s.p.slice(sent) }); sent = s.p.length; };
        const sw = PAL.map((c) => h("button", { class: "sw", style: `background:${c}`, "aria-label": c === "#ffffff" ? "けしゴム" : "色", "aria-pressed": c === col, onclick: () => { col = c; sw.forEach((b, j) => b.setAttribute("aria-pressed", PAL[j] === c)); } })); const ws = [6, 14, 34].map((w) => h("button", { class: "wd", "aria-label": `太さ${w}`, "aria-pressed": w === wid, onclick: () => { wid = w; ws.forEach((b, j) => b.setAttribute("aria-pressed", [6, 14, 34][j] === w)); } }, h("i", { style: `width:${w * 0.6 + 3}px;height:${w * 0.6 + 3}px` })));
        const finish = () => { clearInterval(iv); const inp = h("input", { placeholder: "ひらがなで", maxlength: 16, autocomplete: "off", enterkeyhint: "done", "aria-label": "描いたもの" }), err = h("p", { class: "err" }); const ok = (e) => { e.preventDefault(); const w = kana(inp.value); if (!/^[ぁ-ゖー]+$/.test(w) || w[0] === "ー") { err.textContent = "ひらがなで入力してください"; return; } send({ word: w }); done.push({ s: cur, w, p: me }); sfx.put(); step(); }; root.append(h("form", { class: "ask", onsubmit: ok }, h("h3", {}, "何を描いた？"), h("p", {}, "最後の答え合わせまで、あいてには見えません"), inp, err, h("button", { class: "big" }, "わたす"))); inp.focus(); };
        root.append(h("div", { class: "tools" }, h("div", { class: "pal" }, sw), h("div", { class: "row" }, ws, h("button", { class: "tx", onclick: () => { cur.pop(); re(); send({ undo: 1 }); } }, "もどす"), h("button", { class: "tx", onclick: () => { cur = []; re(); send({ clear: 1 }); } }, "全部消す"), h("button", { class: "tx ok", onclick: () => { if (cur.length) finish(); } }, "できた"))), count);
        if (opt.s) { t = opt.s; iv = setInterval(() => { clock.textContent = --t; if (t <= 5 && t > 0) sfx.beep(); if (t <= 0) { on = false; finish(); } }, 1000); }
      } else { live = (d) => { if (d.new) cur.push(d.new); else if (d.add) cur.at(-1)?.p.push(...d.add); else if (d.undo) cur.pop(); else if (d.clear) cur = []; else if (d.word) { live = null; done.push({ s: cur, w: d.word, p: 1 - me }); sfx.point(); step(); for (const q of buf.splice(0)) inst.onMsg(q); return; } re(); }; root.append(count); for (const q of buf.splice(0)) inst.onMsg(q); }
    }
    let live = null; const buf = []; const inst = {
      begin: step, onMsg(d) { if (dead) return; live ? live(d) : buf.push(d); },
      summary() { let ok = 0; const items = done.map((d, i) => { const good = i === 0 ? links(start, d.w) || base(head(d.w)) === base(start) : links(done[i - 1].w, d.w); if (good) ok++; return h("li", {}, h("i", { class: good ? "ok" : "ng" }, good ? "○" : "×"), pic(d.s, "thumb", 240), h("div", {}, h("b", {}, d.w), h("small", { style: `color:${COLOR[d.p]}` }, d.p === me ? "あなたの絵" : "あいての絵"), tail(d.w) === "ん" ? h("small", {}, "「ん」で終わってる！") : null)); }); return h("div", {}, h("p", { class: "total" }, `${done.length}枚のうち ${ok}枚つながりました`), h("ol", { class: "answers" }, h("li", { class: "st" }, `「${start}」からスタート`), items)); },
      destroy() { dead = true; clearInterval(iv); }, endDelay: 300, _t: { done, get cur() { return cur; } },
    }; return inst;
  },
};
