import { COLOR, h, sfx } from "../ui.js";
const HINTS = ["偶数？", "半分より大きい？", "3で割り切れる？", "1けた？", "同じ数字が入ってる？", "5がつく？"];
export default {
  id: "number", name: "ひみつの数字", desc: "自分だけ見えない数字を当てる", howto: "お互いに、相手の数字を決めます。自分の数字だけが見えません。話したり電話したりして、「はい」か「いいえ」で答えられる質問を交互にします。分かったら「答える」を押して、先に当てた方が勝ちです。",
  options: [{ key: "max", label: "数字の範囲", def: 50, values: [[20, "1〜20"], [50, "1〜50"], [100, "1〜100"]] }, { key: "how", label: "数字の決め方", def: "each", values: [["each", "相手が決める"], ["auto", "おまかせ"]] }],
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#e6dcff" }), h("circle", { cx: 24, cy: 34, r: 9, fill: "#ffcf9f" }), h("rect", { x: 11, y: 8, width: 26, height: 17, rx: 3, fill: "#fff", stroke: "#17203a", "stroke-width": 2 }), h("text", { x: 24, y: 21.5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#17203a" }, "?")),
  create({ root, me, rand, opt, send, turn, score, end, toast }) {
    const auto = [1 + Math.floor(rand() * opt.max), 1 + Math.floor(rand() * opt.max)]; let mine = null, theirs = null, over = false; const miss = [0, 0]; score("", "");
    const numIn = (label) => h("input", { class: "numin", type: "text", inputmode: "numeric", maxlength: 3, autocomplete: "off", "aria-label": label });
    const read = (i) => { const v = Number(i.value.normalize("NFKC")); return Number.isInteger(v) && v >= 1 && v <= opt.max ? v : null; };
    function setup() {
      turn(-1, "数字を決める"); const i = numIn("相手の数字"), err = h("p", { class: "err", role: "alert" });
      root.replaceChildren(h("form", { class: "numform", onsubmit: (e) => { e.preventDefault(); const v = read(i); if (v == null) { err.textContent = `1〜${opt.max}の数字を入れてください`; return; } theirs = v; send({ set: v }); sfx.put(); ready(); } }, h("h3", {}, "相手の数字を決めてください"), h("p", {}, `1〜${opt.max}の中から、当てにくそうな数字を`), i, err, h("button", { class: "big" }, "これに決める"))); i.focus();
    }
    function ready() { if (mine != null && theirs != null) table(); else root.replaceChildren(h("div", { class: "numform" }, h("h3", {}, "決まりました"), h("p", {}, "あいてが、あなたの数字を決めています"), h("div", { class: "spin" }))); }
    function table() {
      turn(-1, "質問タイム"); const err = h("p", { class: "err", role: "alert" }), i = numIn("自分の数字の予想");
      root.replaceChildren(h("div", { class: "heads" }, h("div", { class: "head", style: `--c:${COLOR[1 - me]}` }, h("small", {}, "あいての数字"), h("b", {}, String(theirs))), h("div", { class: "head", style: `--c:${COLOR[me]}` }, h("small", {}, "あなたの数字"), h("b", {}, "？"))),
        h("p", { class: "numtip" }, "あいての数字は、言わないでね。質問は「はい」「いいえ」で答えます。"), h("p", { class: "numtip" }, `質問の例：${HINTS.slice().sort(() => Math.random() - 0.5).slice(0, 3).join("　")}`),
        h("form", { class: "guess", onsubmit: (e) => { e.preventDefault(); if (over) return; const v = read(i); if (v == null) { err.textContent = `1〜${opt.max}の数字を入れてください`; return; } i.value = ""; if (v === mine) { over = true; send({ win: 1 }); if (me === 0) end(0); } else { miss[me]++; sfx.bad(); err.textContent = `${v} ではありませんでした`; send({ miss: v }); } } }, i, h("button", { class: "big" }, "答える")), err);
    }
    return {
      begin() { if (opt.how === "auto") { mine = auto[me]; theirs = auto[1 - me]; table(); } else setup(); },
      onMsg(d) { if (d.set != null) { mine = d.set; if (theirs != null) table(); } else if (d.miss != null) { miss[1 - me]++; toast(`あいては ${d.miss} と答えて、はずれました`); } else if (d.win && me === 0 && !over) { over = true; end(1); } },
      summary: () => h("p", {}, `あなたの数字は ${mine}、あいての数字は ${theirs} でした`), destroy() { over = true; },
    };
  },
};
