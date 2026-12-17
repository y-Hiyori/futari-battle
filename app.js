import { Link, randomCode } from "./net.js";
import { drawQr } from "./qr.js";
import { COLOR, h, muted, rng, setMuted, sfx, unlock } from "./ui.js";
import { GAMES, GROUPS } from "./games/index.js";

const app = document.getElementById("app");
const joined = (location.hash.match(/^#([A-Z2-9]{6})$/) ?? [])[1];
const isHost = !joined, me = isHost ? 0 : 1;
let code = joined;
if (isHost) { try { code = sessionStorage.getItem("futari_room") || randomCode(); sessionStorage.setItem("futari_room", code); } catch { code = randomCode(); } }
const inviteUrl = `${location.origin}${location.pathname}#${code}`;

const wins = [0, 0];
let conn = "", game = null, round = 0, last = null, again = [false, false], wake = null;

/* ---------- 画面の部品 ---------- */
const status = h("button", { class: "status", onclick: () => (conn === "open" ? null : isHost ? showInvite() : link.retry()) });
const enter = h("button", { class: "enter", onclick: () => showEnter() }, "コードで入る");
const tally = h("div", { class: "tally" });
const grid = h("div", {}, GROUPS.map(([name, list]) => h("section", {}, h("h2", { class: "group" }, name), h("div", { class: "cards" }, list.map((g) => h("button", { class: "card", onclick: () => { unlock(); choose(g); } }, h("span", { class: "icon" }, g.icon()), h("b", {}, g.name), h("small", {}, g.desc)))))));
try { setMuted(localStorage.getItem("futari_sound") === "off"); } catch { /* 保存できなくても遊べる */ }
const soundBtns = [];
const showSound = () => soundBtns.forEach((b) => { b.textContent = muted ? "🔇 音 オフ" : "🔊 音 オン"; b.setAttribute("aria-pressed", String(!muted)); });
/** 音のオン・オフ。メニューとゲーム中のどちらで切り替えても、両方に反映する */
const soundButton = () => { const b = h("button", { class: "sound", "aria-label": "音", onclick: () => { unlock(); setMuted(!muted); try { localStorage.setItem("futari_sound", muted ? "off" : "on"); } catch { /* 同上 */ } showSound(); sfx.tap(); } }); soundBtns.push(b); showSound(); return b; };
const menuSound = soundButton(), gameSound = soundButton();
const home = h("main", { class: "home" },
  h("header", { class: "hero" }, menuSound, h("h1", {}, h("span", {}, "ふたり"), h("span", {}, "バトル")), h("p", {}, "スマホ2台で、いますぐ対戦"), status, enter, tally),
  grid, h("footer", {}, h("p", {}, "ゲームのデータは、2台のスマホの間で直接やりとりします。")));
const play = h("main", { class: "play", hidden: true });
const layer = h("div", { class: "layer", hidden: true });
const toastEl = h("div", { class: "toast", role: "status" });
app.append(home, play, layer, toastEl);

let toastT; const toast = (t) => { toastEl.textContent = t; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 1900); };
const show = (...kids) => { layer.replaceChildren(h("div", { class: "sheet", role: "dialog" }, ...kids)); layer.hidden = false; };
const hide = () => { layer.hidden = true; layer.replaceChildren(); };

function refresh() {
  const on = conn === "open";
  status.className = `status ${on ? "on" : ""}`;
  status.textContent = on ? `つながっています（あなたは${isHost ? "赤" : "青"}）` : isHost ? "友だちを呼ぶ" : { connecting: "つないでいます…", failed: "もう一度つなぐ", noroom: "もう一度つなぐ", lost: "つなぎ直しています…", offline: "ネットにつながっていません" }[conn] ?? "つないでいます…";
  enter.hidden = on; tally.hidden = !on; tally.replaceChildren(h("span", {}, `あなた ${wins[me]}勝`), h("span", {}, `あいて ${wins[1 - me]}勝`));
}

const HELP = h("div", { class: "help" }, h("b", {}, "つながらないときは"), h("p", {}, "学校やお店のWi-Fiは、スマホ同士の通信を止めていることがあります。1台のテザリングをオンにして、もう1台をそこにつなぐと遊べます。"));
let pending = null;
function showInvite(g) {
  pending = g ?? pending;
  const cv = h("canvas", { class: "qr", "aria-label": "参加用のQRコード" }); drawQr(cv, inviteUrl);
  const share = h("button", { class: "big", onclick: async () => {
    try { if (navigator.share) await navigator.share({ title: "ふたりバトル", url: inviteUrl }); else { await navigator.clipboard.writeText(inviteUrl); toast("リンクをコピーしました"); } } catch { /* やめたとき */ }
  } }, navigator.share ? "リンクを送る" : "リンクをコピー");
  show(h("h2", {}, pending ? `${pending.name}で対戦` : "友だちを呼ぶ"), h("p", {}, "もう1台のスマホのカメラで読み取るか、コードを入力してください"), cv, h("p", { class: "code", "aria-label": `コード ${[...code].join(" ")}` }, code), h("p", { class: "codehelp" }, "もう1台で「ふたりバトル」を開き、「コードで入る」を押してこのコードを入れます"), h("p", { class: "wait" }, "参加を待っています"), share, HELP, h("button", { class: "quiet", onclick: () => { pending = null; hide(); } }, "閉じる"));
}
/** 小文字・全角・空白が混ざっていても受け付ける */
const cleanCode = (s) => s.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
function showEnter() {
  const inp = h("input", { class: "codein", maxlength: 12, autocomplete: "off", autocapitalize: "characters", autocorrect: "off", spellcheck: "false", enterkeyhint: "go", placeholder: "ABC234", "aria-label": "部屋のコード" }), err = h("p", { class: "err", role: "alert" });
  const go = (e) => {
    e.preventDefault(); const c = cleanCode(inp.value);
    if (!/^[A-Z2-9]{6}$/.test(c)) { err.textContent = "コードは6文字です。もう一度確認してください"; return; }
    if (isHost && c === code) { err.textContent = "これは自分の部屋のコードです。相手のコードを入れてください"; return; }
    if (location.hash === `#${c}`) location.reload(); else location.hash = c; // 番号が変わると読み込み直して参加する
  };
  show(h("h2", {}, "コードで入る"), h("p", {}, "相手の画面に出ている6文字のコードを入れてください"), h("form", { class: "codeform", onsubmit: go }, inp, err, h("button", { class: "big" }, "部屋に入る")), h("button", { class: "quiet", type: "button", onclick: () => { hide(); if (!isHost) showJoin(); } }, "やめる"));
  inp.focus();
}
function showJoin() {
  if (document.querySelector(".codein")) return; // コードを入力している途中は、画面を変えない

  if (conn === "failed" || conn === "noroom") show(h("h2", {}, conn === "noroom" ? "相手を探しています" : "つながりませんでした"), h("p", {}, conn === "noroom" ? "相手のスマホで「ふたりバトル」の画面を開くと、自動でつながります。" : "2台の電波と、画面が開いているかを確認してください。すでに2人で遊んでいる部屋には入れません。"), h("p", { class: "total" }, `入力したコード：${code}`), h("button", { class: "big", onclick: () => link.retry() }, "もう一度つなぐ"), h("button", { class: "quiet", onclick: showEnter }, "コードを入れ直す"), HELP, h("a", { class: "quiet", href: location.pathname, onclick: (e) => { e.preventDefault(); history.replaceState(null, "", location.pathname); location.reload(); } }, "自分で部屋を作る"));
  else if (conn !== "open") show(h("h2", {}, conn === "lost" ? "つなぎ直しています" : "つないでいます"), h("div", { class: "spin" }), h("p", {}, "そのままお待ちください"));
}

/* ---------- 通信 ---------- */
const link = new Link(code, isHost, {
  state(s) {
    const before = conn; conn = s; refresh();
    if (s === "open") {
      hide(); toast("つながりました"); sfx.point();
      navigator.wakeLock?.request("screen").then((w) => (wake = w)).catch(() => {});
      if (pending) { const g = pending; pending = null; setTimeout(() => choose(g), 500); }
    } else {
      if (s === "lost") { wake?.release?.(); if (game) { leave(); } toast("接続が切れました"); }
      if (isHost) { if (s === "lost" || (s === "failed" && before === "connecting")) showInvite(); } else showJoin();
    }
  },
  message(m) {
    if (m.t === "start") start(m);
    else if (m.t === "g") { if (game && m.r === round) game.onMsg?.(m.d); }
    else if (m.t === "end") { if (m.r === round) finish(m.w, m.detail, true); }
    else if (m.t === "again") { again[1 - me] = true; markAgain(); }
    else if (m.t === "menu") { if (game || !play.hidden) { leave(); toast("あいてがメニューに戻りました"); } }
  },
});

/* ---------- ゲームの進行 ---------- */
function choose(g) {
  if (conn !== "open") return isHost ? showInvite(g) : showJoin();
  if (g.options) {
    const pick = Object.fromEntries(g.options.map((o) => [o.key, o.def]));
    show(h("h2", {}, g.name), h("p", {}, g.howto), g.options.map((o) => h("fieldset", { class: o.cols ? "grid4" : null }, h("legend", {}, o.label), o.values.map(([v, t]) => h("label", {}, h("input", { type: "radio", name: o.key, checked: v === o.def, onchange: () => (pick[o.key] = v) }), h("span", {}, t))))),
      h("button", { class: "big", onclick: () => launch(g, pick) }, "はじめる"), h("button", { class: "quiet", onclick: hide }, "やめる"));
  } else show(h("h2", {}, g.name), h("p", {}, g.howto), h("button", { class: "big", onclick: () => launch(g) }, "はじめる"), h("button", { class: "quiet", onclick: hide }, "やめる"));
}
function launch(g, opt = {}) {
  const prev = last?.id === g.id ? last : null;
  const m = { t: "start", id: g.id, opt, seed: crypto.getRandomValues(new Uint32Array(1))[0], first: prev ? 1 - prev.first : Math.random() < 0.5 ? 0 : 1, r: Math.floor(Math.random() * 1e9), by: me };
  link.send(m); start(m);
}
function start(m) {
  // 片方だけ古い画面のままだと、新しいゲームを知らないことがある
  if (!GAMES.some((x) => x.id === m.id)) { link.send({ t: "menu" }); toast("ゲームが新しくなりました。2台とも画面を開き直してください"); return; }
  // 2人が同時に始めたときは、部屋を作った人の方に合わせる
  if (game && m.by === 1 && last?.by === 0 && performance.now() - last.at < 1500) return;
  game?.destroy?.(); game = null; hide(); round = m.r; last = { ...m, at: performance.now() }; again = [false, false];
  const g = GAMES.find((x) => x.id === m.id), root = h("section", { class: `stage g-${g.id}` });
  const turnEl = h("div", { class: "turn" }), strip = h("div", { class: "strip", role: "status", hidden: true }), sc = [h("b", {}), h("b", {})];
  // 白黒の石で遊ぶゲームは、赤青の代わりに石の色で見分ける（先に打つ人が黒）
  const tint = g.stones ? ["#17203a", "#17203a"] : COLOR, stone = (p) => (g.stones ? h("i", { class: `stone ${p === m.first ? "black" : "white"}`, "aria-label": p === m.first ? "黒" : "白" }) : null);
  const side = (p, t) => h("div", { class: "who", style: `--c:${tint[p]}` }, h("span", {}, t), stone(p), sc[p]);
  play.replaceChildren(h("div", { class: "bar" }, side(me, "あなた"), turnEl, side(1 - me, "あいて")), strip, root, h("div", { class: "under" }, h("button", { onclick: () => show(h("h2", {}, g.name), h("p", {}, g.howto), h("button", { class: "big", onclick: hide }, "つづける"), h("button", { class: "quiet", onclick: () => { link.send({ t: "menu" }); leave(); } }, "やめてメニューに戻る")) }, "遊び方・やめる"), gameSound));
  home.hidden = true; play.hidden = false; scrollTo(0, 0);
  const r = round;
  const band = (mine, text) => {
    const kind = mine ? "mine" : mine === false ? "wait" : "", cls = `strip ${kind}`;
    if (strip.className === cls && strip.dataset.text === text) return;
    strip.className = cls; strip.dataset.text = text; strip.style.setProperty("--c", tint[me]);
    strip.replaceChildren(h("span", {}, text), ...(kind === "wait" ? [h("span", { class: "dots3", "aria-hidden": "true" }, h("i"), h("i"), h("i"))] : []));
  };
  const ctx = {
    root, me, first: m.first, opt: m.opt, rand: rng(m.seed), toast, link,
    send: (d) => link.send({ t: "g", r, d }), sendFast: (d) => link.sendFast({ t: "g", r, d }),
    /** 順番のあるゲームは、上に大きく帯を出す。p が -1 のときは、小さな文字だけ */
    turn(p, text) {
      if (game?.done) return; const own = p === me || p === 1 - me; turnEl.hidden = own; strip.hidden = !own;
      if (own) band(p === me, text ?? (p === me ? `あなたの番です${g.stones ? (p === m.first ? "（黒）" : "（白）") : ""}` : "相手の番です。待っていてね")); else turnEl.textContent = text;
    },
    /** 2人が同時に選ぶゲーム用。true = 選ぶ番 / false = 相手待ち / null = 結果を見せている間 */
    ask(mine, text) { if (game?.done) return; strip.hidden = false; band(mine, text ?? (mine ? "あなたが選ぶ番です" : "相手を待っています")); },
    score(a, b) { sc[0].textContent = a; sc[1].textContent = b; },
    end(w, detail) { if (r === round) { link.send({ t: "end", r, w, detail }); finish(w, detail); } },
  };
  const inst = g.create(ctx); game = inst;
  if (g.countdown) {
    const n = h("div", { class: "count" }); root.append(n); let i = 3;
    const tick = () => { if (game !== inst) return; if (i === 0) { n.remove(); sfx.go(); inst.begin?.(); return; } n.textContent = i--; n.classList.remove("pop"); void n.offsetWidth; n.classList.add("pop"); sfx.beep(); setTimeout(tick, 700); }; tick();
  } else inst.begin?.();
}
function finish(w, detail, remote) {
  if (!game || game.done) return;
  game.done = true; game.stop?.(); const bar = play.querySelector(".strip"); bar.className = "strip"; bar.textContent = "おしまい！";
  if (w === 0 || w === 1) { wins[w]++; refresh(); }
  const inst = game, r = round;
  setTimeout(() => {
    if (game !== inst || r !== round) return;
    const title = w === "none" ? "おしまい！" : w === -1 ? "ひきわけ" : w === me ? "あなたの勝ち！" : "あなたの負け…";
    if (w === me || w === "none") sfx.win(); else if (w !== -1) sfx.lose();
    show(h("h2", { class: "result", style: `color:${(w === 0 || w === 1) && !GAMES.find((x) => x.id === last.id).stones ? COLOR[w] : "#17203a"}` }, title), inst.summary?.() ?? (detail ? h("p", {}, detail) : null), w === "none" ? null : h("p", { class: "total" }, `通算　あなた ${wins[me]}勝 ／ あいて ${wins[1 - me]}勝`),
      h("button", { class: "big", id: "again", onclick: () => { if (again[me]) return; again[me] = true; link.send({ t: "again" }); markAgain(); } }, "もう一回"), h("button", { class: "quiet", onclick: () => { link.send({ t: "menu" }); leave(); } }, "ほかのゲームを選ぶ"));
    markAgain();
  }, inst.endDelay ?? 900);
}
function markAgain() {
  const b = document.getElementById("again");
  if (again[0] && again[1]) { if (isHost) launch(GAMES.find((g) => g.id === last.id), last.opt); return; }
  if (b) { b.textContent = again[me] ? "あいてを待っています" : again[1 - me] ? "もう一回（あいては準備OK）" : "もう一回"; b.disabled = again[me]; }
}
function leave() { game?.destroy?.(); game = null; round = 0; hide(); play.hidden = true; play.replaceChildren(); home.hidden = false; refresh(); }

document.addEventListener("visibilitychange", () => { if (!document.hidden && conn === "open") navigator.wakeLock?.request("screen").then((w) => (wake = w)).catch(() => {}); });
document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener("dblclick", (e) => e.preventDefault());
addEventListener("hashchange", () => location.reload());
refresh(); if (!isHost) showJoin();
if (location.hostname === "localhost" || location.hostname === "127.0.0.1") window.__t = { link, get game() { return game; }, GAMES, choose, launch, inviteUrl };
