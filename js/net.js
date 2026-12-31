// 联机：页面自带的 room 能力。每个人只广播自己的状态，房主另外广播对局 m；房主掉线后由最早进房的人接手。
const Net = {
  status: 'load', lobby: null, room: null, me: 'me', code: '', players: new Map(), auth: null, host: false, quiet: 0,
  onM: null, onEnd: null, onLobby: null, onPlayers: null, last: 0, mine: {}, M: null,
  async init() {
    const fail = setTimeout(() => { if (this.status === 'load') { this.status = 'off'; this.onLobby?.(); } }, 12000);
    try {
      const r = window.claude?.use ? await window.claude.use('room') : null;
      if (!r) throw 0;
      this.lobby = r;
      const bad = () => { this.status = 'off'; this.onLobby?.(); };
      r.onConnection(c => { if (c) { clearTimeout(fail); this.status = 'on'; r.presence({ on: 1 }).catch(() => {}); } else if (this.status === 'on') this.status = 'load'; this.onLobby?.(); }, bad);
      r.onPeers(() => this.onLobby?.(), bad);
    } catch (e) { clearTimeout(fail); this.status = 'off'; this.onLobby?.(); }
  },
  // 大厅里正在等人的房间
  openRooms() {
    const out = new Map();
    for (const p of this.lobby?.peers() || []) {
      const r = p.presence.rm;
      if (!p.sameTab && r && /^\d{4}$/.test(r.c) && r.n >= 1 && r.n < capM({ md: r.m, rk: r.k })) out.set(r.c, { c: r.c, n: r.n | 0, by: String(r.by || '').slice(0, 8), m: r.m | 0, k: r.k ? 1 : 0, p: Math.floor(+r.p) || 0 });
    }
    return [...out.values()].sort((a, b) => b.n - a.n || (a.c < b.c ? -1 : 1));
  },
  advertise(rm) { const k = JSON.stringify(rm); if (k === this.adv || !this.lobby) return; this.adv = k; this.lobby.presence({ rm }).catch(() => {}); },
  solo() { this.reset(); this.host = true; this.auth = 'me'; this.players.set('me', { id: 'me', ord: 1, seen: Date.now(), p: {} }); },
  reset() { this.players = new Map(); this.me = 'me'; this.auth = null; this.host = false; this.M = null; this.mine = {}; this.code = ''; },
  // create: 房间没人时是否直接当房主
  async join(code, create) {
    this.reset();
    const nr = this.table(code);
    this.room = nr; this.code = code; this.quiet = Date.now() + 5000;
    nr.onPeers(ch => { if (this.room === nr) this.sync(ch.peers); }, () => { if (this.room === nr) { this.room = null; this.onEnd?.(); } });
    const has = () => [...this.players.values()].filter(p => p.id !== this.me && p.ord > 0);
    const t0 = Date.now();
    while (Date.now() - t0 < 3500 && !(has().length && Date.now() - t0 > 500) && !(create === 'new' && Date.now() - t0 > 600)) await new Promise(r => setTimeout(r, 120));
    if (this.room !== nr) throw Error('gone');
    const o = has();
    if (!o.length && !create) { this.leave(); throw Error('empty'); }
    if (o.length >= capM(o.find(p => p.p.m)?.p.m)) { this.leave(); throw Error('full'); }
    this.mine.ord = o.length ? Math.max(...o.map(p => p.ord)) + 1 : 1;
    if (!o.length) { this.host = true; this.auth = this.me; }
    this.quiet = Date.now() + 5000;
  },
  // 一桌 = 大厅里 rc 相同的人。大家共用一个大厅，不依赖“命名房间”（部分账号没有开放）
  table(code) {
    const L = this.lobby, mine = q => q.sameTab || q.presence.rc === code; let un = null, keys = new Set(['rc']);
    L.presence({ rc: code }).catch(() => {});
    return {
      peers: () => L.peers().filter(mine),
      onPeers(fn, bad) { un = L.onPeers(ch => fn({ peers: ch.peers.filter(mine) }), bad); },
      presence(d) { Object.keys(d).forEach(k => keys.add(k)); return L.presence({ ...d, rc: code }); },
      async leave() { un?.(); await L.presence(Object.fromEntries([...keys].map(k => [k, null]))); }
    };
  },
  leave() { const r = this.room; this.room = null; this.advertise(null); r?.leave().catch(() => {}); this.reset(); },
  sync(peers) {
    const live = new Set();
    for (const p of peers) {
      if (p.kind !== 'viewer') continue;
      if (p.sameTab) { this.me = p.peer; continue; }
      const ord = Number(p.presence.ord) || 0;
      live.add(p.peer); this.players.set(p.peer, { id: p.peer, ord, seen: p.updatedAt, p: p.presence });
    }
    live.add(this.me);
    for (const id of this.players.keys()) if (!live.has(id)) this.players.delete(id);
    if (this.mine.ord) this.players.set(this.me, { id: this.me, ord: this.mine.ord, seen: Date.now(), p: this.mine });
    if (this.host) this.auth = this.me;
    this.resolve(); this.onPlayers?.();
  },
  resolve() {
    if (!this.room || !this.mine.ord) return;
    const now = Date.now(), fresh = q => q.id === this.me || now - q.seen < 6000;
    let best = this.host && this.M ? { id: this.me, ep: this.M.ep, ord: this.mine.ord } : null;
    for (const q of this.players.values()) {
      const m = q.p.m; if (q.id === this.me || !m || typeof m !== 'object' || !fresh(q)) continue;
      const c = { id: q.id, ep: Number(m.ep) || 0, ord: q.ord, m };
      if (!best || c.ep > best.ep || (c.ep === best.ep && (c.ord < best.ord || (c.ord === best.ord && c.id < best.id)))) best = c;
    }
    if (best) {
      this.auth = best.id;
      if (best.id !== this.me) { this.host = false; if (best.m !== this.last) { this.last = best.m; this.onM?.(best.m); } }
    } else if (now > this.quiet) {
      const first = [...this.players.values()].filter(q => q.ord > 0 && fresh(q)).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1))[0];
      if (first?.id === this.me) { this.host = true; this.auth = this.me; if (this.M) this.M = { ...this.M, ep: (this.M.ep || 0) + 1 }; this.onHost?.(); }
    }
  },
  send(state) {
    Object.assign(this.mine, state, { m: this.host ? this.M : null });
    const me = this.players.get(this.me); if (me) { me.p = this.mine; me.seen = Date.now(); }
    if (!this.room || !this.mine.ord) return;
    const s = JSON.stringify(this.mine), now = Date.now();
    if (s === this.sentS && now - this.sentT < 1000) return;
    this.sentS = s; this.sentT = now;
    this.room.presence({ ...this.mine, hb: now % 1e7 }).catch(() => {});
  }
};
