import { COLOR, h, sfx } from "../ui.js";
const HAND = ["✊", "✌️", "✋"], NAME = ["グー", "チョキ", "パー"], DIR = ["👆", "👉", "👇", "👈"], DN = ["上", "右", "下", "左"], NEED = 3;
export default {
  id: "hoi", name: "あっち向いてホイ", desc: "じゃんけんして、ホイ！", howto: `じゃんけんで勝った人は指をさす方向を、負けた人は顔を向ける方向を選びます。同じ方向なら、勝った人に1点。先に${NEED}点とった方が勝ちです。`,
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#d6f5e3" }), h("text", { x: 24, y: 34, "text-anchor": "middle", "font-size": 27 }, "👉")),
  create({ root, me, send, turn, ask: band, score, end }) {
    const got = [{}, {}], sc = [0, 0]; let k = 0, phase = "hand", win = -1, timer = 0, over = false; score(0, 0);
    function ask(note) {
      const dir = phase === "dir", set = dir ? DIR : HAND; turn(-1, dir ? "あっち向いて…" : "じゃんけん"); band(true);
      const bs = set.map((s, i) => h("button", { class: `hb d${i}`, "aria-label": dir ? DN[i] : NAME[i], onclick: () => { if (got[me][k] != null) return; got[me][k] = i; bs.forEach((b, j) => { b.disabled = true; b.classList.toggle("on", j === i); }); p.textContent = ""; band(false); sfx.tap(); send({ k, i }); check(); } }, s)), p = h("p", { class: "imsg" }, note ?? (dir ? (win === me ? "指をさす方向を選ぼう" : "顔を向ける方向を選ぼう（同じだと負け）") : "じゃんけん…"));
      root.replaceChildren(h("div", { class: "hoi" }, h("h3", {}, dir ? (win === me ? "あなたが、さす番" : "あなたは、よける番") : "最初はグー！"), h("div", { class: dir ? "dirs" : "hands" }, bs), p));
    }
    function check() {
      const a = got[me][k], b = got[1 - me][k]; if (a == null || b == null || over) return; const set = phase === "dir" ? DIR : HAND; let title, next; band(null, phase === "dir" ? "ホイ！" : "じゃんけん、ポン！");
      if (phase === "hand") { const d = (b - a + 3) % 3; win = d === 0 ? -1 : d === 1 ? me : 1 - me; title = d === 0 ? "あいこ！" : win === me ? "じゃんけんに勝った！" : "じゃんけんに負けた…"; next = d === 0 ? "hand" : "dir"; sfx.put(); }
      else { const hit = a === b; if (hit) { sc[win]++; score(...sc); } title = hit ? (win === me ? "ホイ！ 当たった！" : "ホイ！ つられた…") : win === me ? "よけられた！" : "よけた！"; next = "hand"; hit === (win === me) ? sfx.point() : sfx.bad(); }
      root.replaceChildren(h("div", { class: "hoi" }, h("div", { class: "reveal" }, [me, 1 - me].map((p) => h("div", { style: `--c:${COLOR[p]}` }, h("span", {}, set[p === me ? a : b]), h("small", {}, p === me ? "あなた" : "あいて")))), h("h3", {}, title)));
      const w = sc[0] >= NEED ? 0 : sc[1] >= NEED ? 1 : -1; if (w >= 0) { over = true; end(w); return; } timer = setTimeout(() => { k++; phase = next; ask(); check(); }, 1500);
    }
    return { begin: () => ask(), onMsg(d) { got[1 - me][d.k] = d.i; if (d.k === k) check(); }, destroy() { over = true; clearTimeout(timer); }, endDelay: 1300 };
  },
};
