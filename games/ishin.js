import { h, sfx } from "../ui.js";
const Q = [["旅行に行くなら？", "海", "山", "都会", "温泉"], ["朝ごはんは？", "パン", "ごはん", "シリアル", "食べない"], ["飼うなら？", "犬", "猫", "うさぎ", "鳥"], ["好きな季節は？", "春", "夏", "秋", "冬"], ["アイスを選ぶなら？", "バニラ", "チョコ", "いちご", "抹茶"], ["無人島に1つ持っていくなら？", "ナイフ", "スマホ", "水", "テント"], ["休みの日は？", "家でゴロゴロ", "買い物", "ゲーム", "体を動かす"], ["ほしい能力は？", "空を飛ぶ", "時間を止める", "透明になる", "心を読む"], ["ラーメンといえば？", "しょうゆ", "みそ", "とんこつ", "しお"], ["遊園地で最初に乗るのは？", "ジェットコースター", "観覧車", "おばけ屋敷", "コーヒーカップ"], ["プレゼントでうれしいのは？", "手紙", "お菓子", "服", "サプライズ"], ["2人で見るなら？", "アニメ", "ホラー", "恋愛もの", "お笑い"], ["カラオケで最初に入れるのは？", "盛り上がる曲", "バラード", "アニメの曲", "相手にゆずる"], ["お祭りで買うのは？", "たこ焼き", "わたあめ", "かき氷", "りんごあめ"], ["魔法で1日だけなるなら？", "有名人", "動物", "大人か子ども", "相手"], ["おにぎりの具は？", "さけ", "ツナマヨ", "うめ", "こんぶ"], ["雨の日は？", "映画", "ゲーム", "お昼寝", "料理"], ["100万円もらったら？", "貯金", "旅行", "買い物", "プレゼント"], ["けんかしたら？", "すぐあやまる", "時間をおく", "話し合う", "忘れる"], ["お弁当のおかずといえば？", "からあげ", "卵焼き", "ハンバーグ", "ウインナー"], ["好きな時間は？", "朝", "昼", "夕方", "夜中"], ["連絡するなら？", "電話", "メッセージ", "スタンプだけ", "会いに行く"], ["タイムマシンで行くなら？", "昔の自分", "未来の自分", "恐竜の時代", "100年後"], ["ピザを頼むなら？", "マルゲリータ", "照り焼き", "シーフード", "チーズ"], ["苦手なものは？", "虫", "おばけ", "高い所", "早起き"], ["写真を撮るなら？", "変顔", "ピース", "後ろ姿", "撮る係"], ["デザートは？", "ケーキ", "プリン", "パフェ", "フルーツ"], ["学校で好きな時間は？", "給食・お弁当", "休み時間", "体育", "帰り道"], ["冬にしたいのは？", "雪合戦", "こたつ", "イルミネーション", "鍋"], ["おそろいにするなら？", "キーホルダー", "服", "スマホケース", "くつ"]];
export default {
  id: "ishin", name: "以心伝心", desc: "せーので、同じ答えを選ぶ", endDelay: 200, howto: "同じ質問に、2人が同時に答えます。相手が選びそうな答えを考えて、ぴったりそろえましょう。勝ち負けのない、協力ゲームです。",
  options: [{ key: "n", label: "質問の数", def: 7, values: [[5, "5問"], [7, "7問"], [10, "10問"]] }],
  icon: () => h("svg", { viewBox: "0 0 48 48" }, h("rect", { x: 3, y: 3, width: 42, height: 42, rx: 8, fill: "#ffdfea" }), h("path", { d: "M24 38S9 29 9 19.5C9 14 13 11 17 11c3 0 5.500 1.800 7 4 1.500-2.200 4-4 7-4 4 0 8 3 8 8.500C39 29 24 38 24 38z", fill: "#ef4b86" })),
  create({ root, me, rand, opt, send, turn, ask: band, score, end }) {
    const order = Q.map((q) => [rand(), q]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, opt.n), got = [{}, {}], log = []; let k = 0, hit = 0, timer = 0;
    function ask() {
      const [q, ...c] = order[k]; score("", ""); turn(-1, `${k + 1}／${opt.n}　一致 ${hit}`); band(true);
      const bs = c.map((t, i) => h("button", { onclick: () => { if (got[me][k] != null) return; got[me][k] = i; bs[i].classList.add("mine"); bs.forEach((b) => (b.disabled = true)); msg.textContent = ""; band(false); sfx.tap(); send({ k, i }); check(); } }, t)), msg = h("p", { class: "imsg" }, "あいてと同じものを選ぼう");
      root.replaceChildren(h("div", { class: "ishin" }, h("h3", {}, q), h("div", { class: "ichoices" }, bs), msg));
    }
    function check() {
      const a = got[me][k], b = got[1 - me][k]; if (a == null || b == null) return; const [q, ...c] = order[k], same = a === b; if (same) hit++; log.push([q, c[a], c[b], same]);
      const bs = root.querySelectorAll(".ichoices button"); bs[b].classList.add("other"); if (same) bs[a].classList.add("same"); root.querySelector(".imsg").textContent = same ? "ぴったり！" : `あいては「${c[b]}」`; same ? sfx.point() : sfx.wall(); turn(-1, `${k + 1}／${opt.n}　一致 ${hit}`); band(null, "答え合わせ");
      timer = setTimeout(() => { k++; if (k >= opt.n) end("none"); else { ask(); check(); } }, 1900);
    }
    return { begin: ask, onMsg(d) { got[1 - me][d.k] = d.i; if (d.k === k) check(); }, destroy() { clearTimeout(timer); }, endDelay: 200,
      summary() { const p = Math.round((hit / opt.n) * 100); return h("div", {}, h("p", { class: "pct" }, `${p}%`), h("p", { class: "total" }, p === 100 ? "心が通じ合ってる！" : p >= 60 ? "息ぴったり！" : p >= 30 ? "いい感じ！" : "これから、もっと知れる！"), h("ol", { class: "ilog" }, log.map(([q, a, b, s]) => h("li", { class: s ? "ok" : "" }, h("small", {}, q), s ? `2人とも「${a}」` : `あなた「${a}」／あいて「${b}」`)))); } };
  },
};
