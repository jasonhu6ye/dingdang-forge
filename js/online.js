// GitHub 网页版的联机：用公共 MQTT 消息服务转发玩家状态，提供和 claude.ai 版一样的 room 接口。
// 公共服务没有加密隔离，只会发送昵称、角色和对局状态，不要在昵称里写私人信息。
{
const HOSTS = window.DD_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ROOT = 'dingdang-forge-v1/', fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
let peer = fresh();
// 刷新或闪退后15分钟内沿用同一个编号，才能接回原来的座位；同时开两个网页时只有第一个能用
async function claim() {
  const KEY = 'dd_peer'; let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!navigator.locks) return;
  const hold = id => new Promise(ok => navigator.locks.request('dd-peer-' + id, { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(() => {}) : null; }).catch(() => ok(false)));
  if (o && /^[0-9a-f]{16}$/.test(o.id) && Date.now() - o.at < 9e5) for (let i = 0; i < 4; i++) { if (await hold(o.id)) { peer = o.id; break; } await new Promise(r => setTimeout(r, 250)); }
  if (peer !== o?.id && !await hold(peer)) return; const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ id: peer, at: Date.now() })); } catch (e) {} };
  let mineKey = true; const cur = o?.id; if (cur && cur !== peer && Date.now() - o.at < 6e4) mineKey = false; if (mineKey) { keep(); setInterval(keep, 5000); }
}
let room = null;
function open() {
  const peers = new Map(), hear = new Set(), conn = new Set(), links = []; let mine = {}, n = Date.now(), timer = 0, up = false, last = 0, tick = Date.now();
  const row = (id, presence) => ({ peer: id, by: null, isMe: id === peer, sameTab: id === peer, kind: 'viewer', guest: false, presence, updatedAt: Date.now() });
  peers.set(peer, row(peer, mine));
  const fire = () => { const list = [...peers.values()]; hear.forEach(f => f({ peers: list })); };
  const send = (t, body) => links.forEach(l => { if (l.connected) l.publish(ROOT + t, body, { qos: 0 }); });
  const say = () => { timer = 0; last = Date.now(); send('p/' + peer, JSON.stringify({ n: ++n, d: mine })); };
  const soon = () => { if (!timer) timer = setTimeout(say, 90); };
  const state = () => { const s = links.some(l => l.connected); if (s !== up) { up = s; conn.forEach(f => f(up)); } };
  function got(topic, buf) {
    if (buf.length > 6000) return; const t = topic.slice(ROOT.length);
    if (t === 'hi') return soon();
    const m = /^(p|bye)\/([0-9a-f]{16})$/.exec(t); if (!m || m[2] === peer) return;
    if (m[1] === 'bye') { if (peers.delete(m[2])) fire(); return; }
    let o; try { o = JSON.parse(buf.toString()); } catch (e) { return; }
    if (!o || typeof o.d !== 'object' || !o.d || !(o.n > 0)) return;
    const old = peers.get(m[2]); if (old && o.n <= old.n) return;   // 两个服务都会送到，只收新的
    if (!old && peers.size > 300) return;
    peers.set(m[2], { ...row(m[2], o.d), n: o.n }); fire();
  }
  for (const h of HOSTS) {
    const l = mqtt.connect(h, { clientId: 'dd-' + peer, clean: true, keepalive: 20, reconnectPeriod: 3000, connectTimeout: 9000 });
    l.on('connect', () => l.subscribe([ROOT + 'p/+', ROOT + 'bye/+', ROOT + 'hi'], () => { state(); l.publish(ROOT + 'hi', '1'); soon(); }));
    l.on('close', state); l.on('error', () => {}); l.on('message', got); links.push(l);
  }
  setInterval(() => {   // 心跳，并清掉没声音的人
    const now = Date.now(); if (now - tick > 6000) { for (const p of peers.values()) p.updatedAt = Math.max(p.updatedAt, now - 13000); send('hi', '1'); }   // 刚从后台回来：先别当别人都走了
    tick = now; if (now - last > 8000) say(); let cut = false;
    for (const [id, p] of peers) if (id !== peer && now - p.updatedAt > 25000) { peers.delete(id); cut = true; } if (cut) fire();
  }, 2000);
  addEventListener('pagehide', () => send('bye/' + peer, '1')); addEventListener('pageshow', soon);
  return {
    peers: () => [...peers.values()],
    onPeers(f) { hear.add(f); setTimeout(fire); return () => hear.delete(f); },
    onConnection(f) { conn.add(f); if (up) setTimeout(() => f(true)); return () => conn.delete(f); },
    async presence(d) { mine = { ...mine, ...d }; for (const k in mine) if (mine[k] === null) delete mine[k]; peers.set(peer, row(peer, mine)); soon(); fire(); }
  };
}
window.claude = { use: async name => name === 'room' && window.mqtt ? (room ??= claim().then(open, open)) : null };
}
