import { h, sfx } from "./ui.js";
/** 同じ問題を2台で同時に解いて、先に need 問正解した方が勝ち。時間は各自のスマホで測るので、通信の遅れは関係ない */
export function race({ root, me, send, turn, score, end }, need, render) {
  const n = [0, 0], time = [null, null]; let t0 = 0, live = false, over = false, lock = false, timers = []; const box = h("div", { class: "race" }); root.append(box); score(0, 0); turn(-1, `先に${need}問`);
  const later = (f, ms) => timers.push(setTimeout(f, ms)), now = () => Math.round(performance.now() - t0);
  // 判定は部屋を作った側がまとめて行う
  const judge = () => { if (me !== 0 || over || time[0] == null || time[1] == null) return; over = true; end(time[0] === time[1] ? -1 : time[0] < time[1] ? 0 : 1); };
  const finish = (t) => { if (time[me] != null) return; live = false; time[me] = t; send({ t }); judge(); };
  function ask() { lock = false; box.replaceChildren(...render(n[me], answer)); }
  function answer(ok, el) {
    if (!live || lock) return; lock = true;
    if (ok) { n[me]++; score(...n); sfx.point(); if (n[me] >= need) { box.replaceChildren(h("p", { class: "big-t" }, "ゴール！")); finish(now()); return; } send({ n: n[me] }); later(ask, 120); }
    else { sfx.bad(); el?.classList.add("ng"); later(() => { lock = false; el?.classList.remove("ng"); }, 1000); }
  }
  return {
    begin() { t0 = performance.now(); live = true; ask(); },
    onMsg(d) { if (d.n != null) { n[1 - me] = d.n; score(...n); return; } if (d.t != null) { time[1 - me] = d.t; if (d.t < 1e8) { n[1 - me] = need; score(...n); if (time[me] == null) later(() => finish(1e9), Math.max(0, d.t - now())); } judge(); } },
    destroy() { over = true; live = false; timers.forEach(clearTimeout); },
  };
}
