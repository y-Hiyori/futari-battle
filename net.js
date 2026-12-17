// 2台のスマホを直接つなぐ（WebRTC）。最初の引き合わせだけ、公開の無料サーバーを使う。
const SIGNAL = "wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4";
const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PREFIX = "futari-battle-";

export function randomCode(n = 6) {
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => CHARS[b % CHARS.length]).join("");
}

/** events: state("waiting"|"connecting"|"open"|"lost"|"failed"|"noroom"|"offline"), message(obj) */
export class Link {
  constructor(code, isHost, events) {
    this.code = code; this.isHost = isHost; this.ev = events;
    this.id = PREFIX + (isHost ? code : code + "-" + randomCode(5));
    this.peer = isHost ? null : PREFIX + code;
    this.rtt = 80; this.closed = false; this.state = "";
    this.signal();
  }
  set(s) { if (this.state === s || this.closed) return; this.state = s; this.ev.state(s); }

  signal() {
    if (this.closed) return;
    const ws = (this.ws = new WebSocket(`${SIGNAL}&id=${this.id}&token=${randomCode(8)}`));
    clearInterval(this.beat);
    this.beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000);
    ws.onmessage = (e) => this.onSignal(JSON.parse(e.data)).catch(() => this.set("failed"));
    ws.onclose = () => {
      if (this.closed || this.ws !== ws) return;
      if (this.state !== "open") this.set("offline");
      setTimeout(() => this.ws === ws && this.signal(), 2500);
    };
  }
  // 形は PeerJS の決まりどおり（項目が足りないとサーバーに切られる）
  relay(type, payload) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ type, dst: this.peer, payload: { ...payload, type: "data", connectionId: this.cid } })); }
  sdp() { const { type, sdp } = this.pc.localDescription; return { type, sdp }; }

  async onSignal(m) {
    if (m.type === "OPEN") {
      if (this.state === "open") return;
      if (this.isHost) this.set("waiting"); else await this.call();
    } else if (m.type === "ID-TAKEN") {
      this.ws.onclose = null; this.ws.close(); this.set("failed");
    } else if (m.type === "EXPIRE") {
      if (this.isHost || this.state === "open") return;
      // 相手が画面を開き直すまで、静かに探し続ける
      this.set("noroom"); clearTimeout(this.timer); this.timer = setTimeout(() => this.state === "noroom" && this.retry(), 3000);
    } else if (m.type === "OFFER" && this.isHost) {
      // すでに対戦中なら、別の人は入れない
      if (this.state === "open" && this.peer !== m.src && this.reliable?.readyState === "open" && performance.now() - this.heard < 4000) return;
      this.peer = m.src; this.cid = m.payload.connectionId; this.make();
      await this.pc.setRemoteDescription(m.payload.sdp);
      await this.flush();
      await this.pc.setLocalDescription(await this.pc.createAnswer());
      this.relay("ANSWER", { sdp: this.sdp(), browser: "web" });
    } else if (m.type === "ANSWER" && !this.isHost && m.src === this.peer && m.payload.connectionId === this.cid && this.pc?.signalingState === "have-local-offer") {
      await this.pc.setRemoteDescription(m.payload.sdp);
      await this.flush();
    } else if (m.type === "CANDIDATE" && m.src === this.peer && m.payload.connectionId === this.cid) {
      if (this.pc?.remoteDescription) await this.pc.addIceCandidate(m.payload.candidate).catch(() => {});
      else this.early.push(m.payload.candidate);
    }
  }
  async flush() { for (const c of this.early.splice(0)) await this.pc.addIceCandidate(c).catch(() => {}); }

  make() {
    this.pc?.close();
    this.early = [];
    const pc = (this.pc = new RTCPeerConnection({ iceServers: ICE }));
    // どちら側も同じ番号で作る（片方の通知を待たなくてよい）
    this.reliable = pc.createDataChannel("main", { negotiated: true, id: 0 });
    this.fast = pc.createDataChannel("fast", { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    for (const ch of [this.reliable, this.fast]) ch.onmessage = (e) => this.receive(e.data);
    this.reliable.onopen = () => {
      if (this.pc !== pc) return;
      clearTimeout(this.timer); this.heard = performance.now(); this.set("open");
      clearInterval(this.pinger);
      this.pinger = setInterval(() => {
        this.sendFast({ _p: performance.now() });
        if (performance.now() - this.heard > 6000) this.lost(pc);
      }, 1000);
      this.sendFast({ _p: performance.now() });
    };
    this.reliable.onclose = () => this.lost(pc);
    pc.onicecandidate = (e) => e.candidate && this.relay("CANDIDATE", { candidate: e.candidate.toJSON() });
    pc.onconnectionstatechange = () => { if (pc.connectionState === "failed") this.state === "open" ? this.lost(pc) : this.fail(pc); };
    if (this.state !== "noroom") this.set("connecting");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.state === "connecting") this.fail(pc); else if (this.state === "noroom") this.retry(); }, 15000);
  }
  async call() {
    this.cid = "dc_" + randomCode(10).toLowerCase();
    this.make();
    await this.pc.setLocalDescription(await this.pc.createOffer());
    this.relay("OFFER", { sdp: this.sdp(), label: this.cid, reliable: true, serialization: "json", browser: "web" });
  }
  fail(pc) { if (this.pc === pc) this.set("failed"); }
  lost(pc) {
    if (this.closed || this.pc !== pc || this.state !== "open") return;
    clearInterval(this.pinger); this.set("lost");
    // 参加した側から、つなぎ直す
    if (!this.isHost) this.retry();
  }
  retry() { if (!this.isHost && !this.closed) { if (this.ws?.readyState === 1) this.call().catch(() => this.set("failed")); else this.signal(); } }

  receive(text) {
    this.heard = performance.now();
    const m = JSON.parse(text);
    if (m._p) return this.sendFast({ _q: m._p });
    if (m._q) { const r = performance.now() - m._q; this.rtt += (r - this.rtt) * 0.3; return; }
    this.ev.message(m);
  }
  send(m) { if (this.reliable?.readyState === "open") this.reliable.send(JSON.stringify(m)); }
  sendFast(m) { if (this.fast?.readyState === "open" && this.fast.bufferedAmount < 4000) this.fast.send(JSON.stringify(m)); }
  close() { this.closed = true; clearInterval(this.beat); clearInterval(this.pinger); clearTimeout(this.timer); this.pc?.close(); this.ws?.close(); }
}
