import { COLOR, h, sfx } from "../ui.js";
/** 12345678 → 「1234万5678」 */
export const yomi = (n) => { const o = Math.floor(n / 1e8), m = Math.floor((n % 1e8) / 1e4), r = n % 1e4; return `${o ? `${o}億` : ""}${m ? `${m}万` : ""}${r || !n ? r : ""}`; };
const hints = (max) => { const half = `${yomi(max === 9999e8 ? 5e11 : max / 2)}より大きい？`; return max <= 100 ? [half, "偶数？", "3で割り切れる？", "1けた？", "5がつく？"] : [half, `${String(max).length - 2}けた以上？`, "偶数？", "0が入ってる？", "いちばん左は5以上？"]; };
export default {
  id: "number", name: "ひみつの数字", desc: "自分だけ見えない数字を当てる", howto: "お互いに、相手の数字を決めます。自分の数字だけが見えません。話したり電話したりして、「はい」か「いいえ」で答えられる質問を交互にします。予想が決まったら2人ともボタンを押すと、せーので両方の数字が出ます。",
  options: [{ key: "max", label: "数字の範囲（1から）", def: 50, cols: 4, values: [20, 50, 100, 1000, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 9999e8].map((n) => [n, `${yomi(n)}まで`]) }, { key: "how", label: "数字の決め方", def: "each", values: [["each", "相手が決める"], ["auto", "おまかせ"]] }],
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#e6dcff" }), h("circle", { cx: 24, cy: 34, r: 9, fill: "#ffcf9f" }), h("rect", { x: 11, y: 8, width: 26, height: 17, rx: 3, fill: "#fff", stroke: "#17203a", "stroke-width": 2 }), h("text", { x: 24, y: 21.5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#17203a" }, "?")),
  create({ root, me, rand, opt, send, turn, ask, score, end }) {
    // 乱数1つでは億の下の桁まで決まらないので、2つを合わせる
    const draw = () => 1 + Math.floor((rand() + rand() / 4294967296) * opt.max), auto = [draw(), draw()]; let mine = null, theirs = null, over = false, gone = false, timer = 0, mark = null, reveal = null; const ready2 = [false, false]; score("", "");
    const numIn = (label) => h("input", { class: "numin", type: "text", inputmode: "numeric", maxlength: 20, autocomplete: "off", "aria-label": label });
    const read = (i) => { const v = Number(i.value.normalize("NFKC").replace(/[,、\s]/g, "")); return /^\d+$/.test(i.value.normalize("NFKC").replace(/[,、\s]/g, "")) && v >= 1 && v <= opt.max ? v : null; };
    const big = opt.max > 1000, top = yomi(opt.max);
    /** 大きい数字は、入力しながら「1234万5678」のように読み方を出す */
    const reader = (i) => { const r = h("p", { class: "yomi" }); if (big) i.addEventListener("input", () => { const v = read(i); r.textContent = v == null ? "" : yomi(v); }); return r; };
    const card = (n) => [h("b", { class: big ? "long" : "" }, n.toLocaleString("ja-JP")), big ? h("small", {}, yomi(n)) : null];
    function setup() {
      turn(-1, "数字を決める"); ask(true, "あなたが数字を決める番です"); const i = numIn("相手の数字"), err = h("p", { class: "err", role: "alert" });
      root.replaceChildren(h("form", { class: "numform", onsubmit: (e) => { e.preventDefault(); const v = read(i); if (v == null) { err.textContent = `1〜${top}の数字を入れてください`; return; } theirs = v; send({ set: v }); sfx.put(); ready(); } }, h("h3", {}, "相手の数字を決めてください"), h("p", {}, `1〜${top}の中から、当てにくそうな数字を`), i, reader(i), err, h("button", { class: "big" }, "これに決める"))); i.focus();
    }
    function ready() { if (mine != null && theirs != null) table(); else ask(false), root.replaceChildren(h("div", { class: "numform" }, h("h3", {}, "決まりました"), h("p", {}, "あいてが、あなたの数字を決めています"), h("div", { class: "spin" }))); }
    function table() {
      turn(-1, "質問タイム"); const own = h("div", { class: "head", style: `--c:${COLOR[me]}` }, h("small", {}, "あなたの数字"), h("b", { class: big ? "long" : "" }, "？"));
      const note = h("p", { class: "imsg" }), btn = h("button", { class: "big", onclick: () => { if (over) return; ready2[me] = !ready2[me]; sfx.tap(); send({ ready: ready2[me] }); mark(); } });
      mark = () => {
        btn.textContent = ready2[me] ? "やっぱりまだ質問する" : "せーので数字を見る"; btn.classList.toggle("off", ready2[me]);
        note.textContent = ready2[me] ? "相手が押すのを待っています" : ready2[1 - me] ? "相手は準備OK！ 予想を言ったら、ボタンを押そう" : "予想が決まったら、2人ともボタンを押します";
        // 片方が取り消すのと同時でもずれないように、部屋を作った側が決める
        if (me === 0 && ready2[0] && ready2[1] && !over) { send({ show: 1 }); reveal(); }
      };
      reveal = () => {
        if (over) return; over = true; btn.disabled = true; note.textContent = ""; let i = 0; const words = ["せー", "の！"];
        const step = () => { if (gone) return; if (i < 2) { btn.textContent = words[i++]; sfx.beep(); timer = setTimeout(step, 700); return; } own.replaceChildren(h("small", {}, "あなたの数字"), ...card(mine).filter(Boolean)); own.classList.add("open"); btn.hidden = true; note.textContent = "当たっていたかな？"; sfx.go(); if (me === 0) end("none"); };
        step();
      };
      root.replaceChildren(h("div", { class: `heads ${opt.max > 1e8 ? "tall" : ""}` }, h("div", { class: "head", style: `--c:${COLOR[1 - me]}` }, h("small", {}, "あいての数字"), card(theirs)), own),
        h("p", { class: "numtip" }, "あいての数字は、言わないでね。質問は「はい」「いいえ」で答えます。"), h("p", { class: "numtip" }, `質問の例：${hints(opt.max).sort(() => Math.random() - 0.5).slice(0, 3).join("　")}`),
        h("div", { class: "numgo" }, btn, note));
      mark();
    }
    return {
      begin() { if (opt.how === "auto") { mine = auto[me]; theirs = auto[1 - me]; table(); } else setup(); },
      onMsg(d) { if (d.set != null) { mine = d.set; if (theirs != null) table(); } else if (d.ready != null) { ready2[1 - me] = d.ready; mark?.(); } else if (d.show) reveal?.(); },
      summary: () => h("p", {}, `あなたの数字は ${yomi(mine)}、あいての数字は ${yomi(theirs)} でした`), destroy() { gone = true; clearTimeout(timer); }, endDelay: 3500,
    };
  },
};
