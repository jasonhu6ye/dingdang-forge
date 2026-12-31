{
// 冲到 +1…+15 的成功率；失败后碎掉的概率（其余为退1级）。改数值只改这两行。
const RATE = [100, 92, 84, 75, 60, 56, 50, 45, 40, 34, 28, 23, 18, 14, 10];
const BREAK = [0, .1, .1, .15, .2, .25, .3, .35, .4, .45, .5, .55, .6, .65, .7];
const MAX = 15, BLANKS = 10, TIME = 120;

const $ = id => document.getElementById(id);
const cv = $('cv'), c = cv.getContext('2d');
const load = (k, d) => { try { return localStorage.getItem('dd_' + k) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('dd_' + k, v); } catch (e) {} };
const rnd = n => Math.floor(Math.random() * n);
const clean = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 6);
const isBot = id => /^bot\d$/.test(id);

let VW = 0, VH = 0, T = 0, screen = 'menu', busy = false, solo = false;
let hero = clamp(+load('hero', rnd(6)) | 0, 0, 5), heroX = hero;
let F = null;            // 我的锻造台
let bots = {};           // 房主代管的电脑玩家
let phaseEnd = 0, duelT0 = 0, duelSfx = 0, key = '';
const parts = [], pops = [], seenEv = {};
$('nick').value = clean(load('nick', '')) || '铁匠' + (10 + rnd(90));
const nick = () => clean($('nick').value) || '无名铁匠';

/* ---------- 界面切换 ---------- */
function show(s) {
  screen = s; for (const x of ['menu', 'wait', 'forge', 'duel']) $(x).hidden = x !== s;
  if (s === 'menu') { shelf(); home(); }
  Sfx.setMode(s === 'forge' ? 'fight' : 'menu');
}
let toastT; function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 2200); }
function setText(id, s) { const e = $(id); if (e.textContent !== s) e.textContent = s; }

/* ---------- 房间 ---------- */
const newM = ep => ({ id: 0, ep, ph: 'wait', bn: 0, pl: [], bc: [], left: 0, res: null });
function lobbyUI() {
  const on = Net.status === 'on';
  for (const b of ['quick', 'make', 'joinBtn']) $(b).disabled = !on || busy;
  $('solo').disabled = busy;
  setText('netNote', on ? `已连上联机大厅，现在 ${Math.max(1, new Set(Net.lobby.peers().filter(p => p.kind === 'viewer' && p.presence.on).map(p => p.by || p.peer)).size)} 人在线` : Net.status === 'off' ? '当前连不上联机服务器，可以先单人练习，稍后刷新再试' : '正在连接联机大厅…');
  if (screen !== 'menu') return;
  const rs = on ? Net.openRooms().slice(0, 6) : []; $('rooms').hidden = !rs.length;
  const sig = JSON.stringify(rs); if (sig === $('rooms').dataset.s) return; $('rooms').dataset.s = sig;
  $('rooms').replaceChildren(...rs.map(r => { const b = document.createElement('button'); b.textContent = `${clean(r.by) || '朋友'}的房间 ${r.n}/4`; b.onclick = () => enter(r.c, false); return b; }));
}
async function enter(code, create) {
  if (busy) return; busy = true; lobbyUI(); toast('正在进入房间…');
  try {
    solo = false; await Net.join(code, create);
    if (Net.host) Net.M = newM(1);
    key = ''; F = null; location.hash = 'r-' + code; $('toast').hidden = true;
    show('wait'); push(); Net.sync(Net.room.peers()); if (Net.M && !Net.host) onM(Net.M);
  } catch (e) {
    Net.leave(); toast(e.message === 'empty' ? '没有找到这个房间' : e.message === 'full' ? '房间已经满了' : '进房失败，请再试一次');
  }
  busy = false; lobbyUI();
}
const code4 = () => String(1000 + rnd(9000));
function leave() {
  Net.leave(); F = null; key = ''; bots = {}; solo = false; show('menu'); lobbyUI();
  try { history.replaceState(null, '', '#'); } catch (e) { location.hash = ''; }
}
Net.onEnd = () => { toast('和房间断开了'); leave(); };
Net.onLobby = () => { lobbyUI(); if (Net.status === 'on' && !autoJoined) { autoJoined = true; const m = /^#r-(\d{4})$/.exec(location.hash); if (m && screen === 'menu') enter(m[1], true); } };
let autoJoined = false;
Net.onHost = () => { if (!Net.M) Net.M = newM(1); if (Net.M.ph === 'forge') { phaseEnd = Date.now() + Net.M.left * 1000; for (const id of Net.M.pl) if (isBot(id) && !bots[id]) bots[id] = newBot(); } toast('原房主离开，你来当房主'); };
Net.onM = m => onM(m);

/* ---------- 对局：房主推进，其他人跟随 ---------- */
function people() { return [...Net.players.values()].filter(p => p.ord > 0).sort((a, b) => a.ord - b.ord); }
function roster(M) {   // 等待室里的四个位置
  const a = people().slice(0, 4).map(p => p.id); for (let i = 0; i < (M?.bn || 0) && a.length < 4; i++) a.push('bot' + i); return a;
}
function info(id) {
  const M = Net.M; const r = M?.res?.find?.(x => x.id === id); 
  if (id === Net.me) return { nm: nick(), ch: hero };
  if (isBot(id)) { const i = +id[3], ch = M?.bc?.[i] ?? (hero + 1 + i) % 6; return { nm: '电脑' + HEROES[clamp(ch | 0, 0, 5)].n, ch: clamp(ch | 0, 0, 5) }; }
  const p = Net.players.get(id)?.p || r; return { nm: clean(p?.nm) || '玩家', ch: clamp(p?.ch | 0, 0, 5) };
}
function stat(id) {   // 某人在本局的锻造状态
  const M = Net.M, s = id === Net.me ? F && F.pub : isBot(id) ? (Net.host ? bots[id]?.pub : Net.players.get(Net.auth)?.p.b?.[id]) : Net.players.get(id)?.p.s;
  if (!s || s.k !== M?.id) return null;
  return { best: clamp(s.best | 0, -1, MAX), left: clamp(s.left | 0, 0, BLANKS), sub: Array.isArray(s.sub) ? [clamp(s.sub[0] | 0, 0, 5), clamp(s.sub[1] | 0, -1, MAX)] : null, ev: Array.isArray(s.ev) ? s.ev : [0], w: clamp(s.w | 0, 0, 5) };
}
function startMatch() {
  const M = Net.M, pl = roster(M); if (pl.length < 2) return toast('至少要两个人，可以加电脑');
  const used = new Set(pl.filter(i => !isBot(i)).map(i => info(i).ch)), free = [0, 1, 2, 3, 4, 5].filter(i => !used.has(i)).sort(() => Math.random() - .5);
  Net.M = { ...M, id: 1 + rnd(1e6), ph: 'forge', pl, bc: free.slice(0, 3), left: TIME, res: null };
  bots = {}; for (const id of pl) if (isBot(id)) bots[id] = newBot();
  onM(Net.M);
}
function finish() {
  const M = Net.M;
  const res = M.pl.map(id => { const s = stat(id), i = info(id), sub = s?.sub || [s?.w || 0, s ? s.best : -1]; return { id, nm: i.nm, ch: i.ch, t: sub[0], lv: sub[1], left: s ? s.left : 0 }; });
  const score = r => r.lv * 100 + r.left; res.forEach(r => r.rk = r.lv < 0 ? 9 : 1 + res.filter(o => score(o) > score(r)).length);
  Net.M = { ...M, ph: 'duel', res }; onM(Net.M);
}
function onM(m) {   // 收到（或自己产生）新的对局状态
  if (!['wait', 'forge', 'duel'].includes(m.ph)) return;
  if (!Array.isArray(m.pl) || (m.ph === 'duel' && !Array.isArray(m.res))) return;
  if (!Net.host) m = { ...m, pl: m.pl.slice(0, 4).map(String), res: Array.isArray(m.res) ? m.res.slice(0, 4).map(r => ({ id: String(r.id), nm: clean(r.nm), ch: clamp(r.ch | 0, 0, 5), t: clamp(r.t | 0, 0, 5), lv: clamp(r.lv | 0, -1, MAX), left: clamp(r.left | 0, 0, BLANKS), rk: r.rk | 0 })) : null };
  Net.M = m;
  const k = m.id + m.ph, isNew = k !== key;
  if (m.ph === 'forge') { const e = Date.now() + clamp(+m.left || 0, 0, TIME) * 1000; if (isNew || Math.abs(e - phaseEnd) > 1500) phaseEnd = e; }
  if (!isNew) return; key = k; $('help').hidden = true;
  if (m.ph === 'wait') { F = null; show('wait'); }
  else if (m.ph === 'forge') { F = m.pl.includes(Net.me) ? newForge(m.id) : null; parts.length = pops.length = 0; for (const x in seenEv) delete seenEv[x]; show('forge'); buildTray(); if (F) { pops.push({ s: '开锤！', t: 0, big: 1, fill: '#ffe04a' }); Sfx.play('go'); } }
  else { duelT0 = T; duelSfx = 0; parts.length = pops.length = 0; $('endBox').hidden = true; show('duel'); Sfx.play('go'); const me = m.res.find(r => r.id === Net.me); if (me) { const w = me.rk === 1 ? 1 : 0; duelNews = Me.record({ games: 1, wins: w }, [0, 0, w]); } else duelNews = []; }
  push();
}
const gone = id => { if (isBot(id) || id === Net.me) return false; const q = Net.players.get(id); return !q || Date.now() - q.seen > 20000; };
function push() {
  const b = Net.host ? Object.fromEntries(Object.entries(bots).map(([k, v]) => [k, v.pub])) : null;
  Net.send({ nm: nick(), ch: hero, s: F?.pub || null, b });
}

/* ---------- 强化 ---------- */
function roll(lv) { if (Math.random() * 100 < RATE[lv]) return 'up'; return Math.random() < BREAK[lv] ? 'break' : 'down'; }
function newForge(k) {
  const f = { items: Array.from({ length: BLANKS }, (_, i) => ({ t: rnd(6), lv: 0, dead: false, id: `${Date.now().toString(36)}-${i}` })), sel: 0, strike: null, sub: null, ask: 0, ev: 0, face: 'ok', faceT: 0, shake: 0 };
  f.pub = { k, best: 0, left: BLANKS, sub: null, ev: [0], w: f.items[0].t }; return f;
}
function pubForge(ev) {
  const live = F.items.filter(i => !i.dead), top = live.reduce((a, b) => b.lv > a.lv ? b : a, live[0] || { lv: -1, t: 0 });
  F.pub = { ...F.pub, best: top.lv, w: top.t, left: live.length, sub: F.sub ? [F.sub.t, F.sub.lv] : null, ev: ev ? [++F.ev, ...ev] : F.pub.ev };
  push();
}
function strike() {
  if (!F || F.strike || F.sub || screen !== 'forge' || Date.now() > phaseEnd) return;
  const it = F.items[F.sel]; if (it.dead) return toast('先选一个没碎的胚子'); if (it.lv >= MAX) return toast('已经满级了，快提交');
  F.ask = 0; F.strike = { t: 0, r: roll(it.lv), hold: it.lv >= 9 ? .62 : it.lv >= 6 ? .34 : 0, hit: false }; tray();
}
const HIT = .2;
function resolveStrike() {
  const s = F.strike, it = F.items[F.sel], st = stagePos(); F.strike = null; let ev = null;
  if (s.r === 'up') {
    it.lv++; Gallery.set({ items: [{ id: it.id, t: it.t, lv: it.lv, at: Date.now() }] }); const big = it.lv >= 7; Sfx.play(big ? 'perfect' : 'good'); F.face = 'happy';
    spark(st.x, st.y, big ? 40 : 16, ELEMS[tierOf(it.lv)].c); pops.push({ s: big ? '神锤！' : ['叮！', '当！', '铛！'][rnd(3)], t: 0, big, fill: big ? '#ffe04a' : '#fff' }); if (big) ev = [1, it.lv];
  } else if (s.r === 'down') { it.lv--; Sfx.play('miss'); F.face = 'hit'; pops.push({ s: '退级！', t: 0, fill: '#9fd3ff', col: '#1b4fb0' }); }
  else {
    const lost = it.lv; Sfx.play('crack'); F.face = 'ko'; F.shake = .4; shards(st.x, st.y, it.t, it.lv); it.dead = true; it.was = it.lv; pops.push({ s: '碎了！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); if (lost >= 5) ev = [2, lost];
    const live = F.items.map((x, i) => i).filter(i => !F.items[i].dead);
    if (live.length) F.sel = live.reduce((a, b) => F.items[b].lv > F.items[a].lv ? b : a);
  }
  const up = s.r === 'up'; brag(Me.record({ hits: 1, broke: s.r === 'break' ? 1 : 0 }, [1, up && it.lv === 7 ? 1 : 0, 0], up ? { t: it.t, lv: it.lv } : {}));
  F.faceT = .9; pubForge(ev); tray();
  if (F.items.every(i => i.dead)) { F.sub = { t: 0, lv: -1 }; pubForge(); toast('十个胚子全碎了，这局只能看戏'); tray(); }
}
function submit(auto) {
  if (!F || F.sub || (F.strike && !auto)) return;
  if (F.strike) resolveStrike(); if (F.sub) return;
  if (auto) { const live = F.items.filter(i => !i.dead); F.sel = F.items.indexOf(live.reduce((a, b) => b.lv > a.lv ? b : a)); }
  const it = F.items[F.sel]; if (it.dead) return toast('碎掉的不能参赛');
  if (!auto && !F.ask) { F.ask = 2.6; return tray(); }
  F.sub = { t: it.t, lv: it.lv }; pubForge(); Sfx.play('go'); tray();
}
/* 电脑：敲到目标等级就收手 */
function newBot() { return { items: Array(BLANKS).fill(0), goal: 8 + rnd(3), wait: 1.5 + Math.random() * 2, ev: 0, pub: { k: Net.M.id, best: 0, left: BLANKS, sub: null, ev: [0], w: rnd(6) } }; }
function botTick(b, dt) {
  if (b.pub.sub) return; b.wait -= dt; if (b.wait > 0) return; b.wait = .75 + Math.random() * .75;
  const best = Math.max(...b.items), i = b.items.indexOf(best), end = phaseEnd - Date.now() < 4000;
  if (best >= b.goal || (b.items.length <= 1 && best >= 5) || !b.items.length || end) { b.pub = { ...b.pub, sub: [b.pub.w, b.items.length ? best : -1] }; return; }
  const r = roll(best); let ev = b.pub.ev;
  if (r === 'up') { b.items[i]++; if (best + 1 >= 7) ev = [++b.ev, 1, best + 1]; } else if (r === 'down') b.items[i]--; else { b.items.splice(i, 1); if (best >= 5) ev = [++b.ev, 2, best]; }
  b.pub = { ...b.pub, best: Math.max(-1, ...b.items), left: b.items.length, ev };
}

/* ---------- 每 0.2 秒的逻辑 ---------- */
let lastTick = Date.now();
setInterval(() => {
  const now = Date.now(), dt = Math.min(1, (now - lastTick) / 1000); if (now - lastTick > 2500) Net.quiet = now + 4000; lastTick = now;
  Net.resolve(); const M = Net.M;
  if (M && screen !== 'menu') {
    if (M.ph === 'forge') {
      if (now > phaseEnd) submit(true);
      if (Net.host) {
        const rush = M.pl.every(id => isBot(id) || stat(id)?.sub || gone(id)) ? 8 : 1;   // 真人都交了，电脑加快收尾
        for (const b of Object.values(bots)) for (let i = 0; i < rush; i++) botTick(b, dt);
        Net.M = { ...M, left: Math.max(0, Math.round((phaseEnd - now) / 1000)) };
        const all = M.pl.every(id => stat(id)?.sub || gone(id));
        if ((all && !F?.strike) || now > phaseEnd + 1800) { if (!doneAt) doneAt = now; if (now - doneAt > 900) { doneAt = 0; finish(); } } else doneAt = 0;
      }
      feed();
    }
    push();
    if (!solo) Net.advertise(Net.host && M.ph === 'wait' && roster(M).length < 4 ? { c: Net.code, n: people().length, by: nick() } : null);
  }
  dom();
}, 200);
let doneAt = 0;
function feed() {   // 对手的大新闻
  for (const id of Net.M.pl) { if (id === Net.me) continue; const e = stat(id)?.ev; if (!e || e[0] === (seenEv[id] || 0)) continue; seenEv[id] = e[0]; const n = info(id).nm; if (F && !F.sub || !F) news = { s: e[1] === 1 ? `${n} 敲出了 +${e[2] | 0}！` : `${n} 的 +${e[2] | 0} 碎了！`, t: 0, bad: e[1] !== 1 }; }
}
let news = null;

/* ---------- 页面元素 ---------- */
function icon(cn, draw) { const d = Math.min(2, devicePixelRatio || 1), w = cn.clientWidth || 60, h = cn.clientHeight || 50; cn.width = w * d; cn.height = h * d; const k = cn.getContext('2d'); k.scale(d, d); draw(k, w, h); }
function buildTray() {
  $('work').hidden = !F; if (!F) return;
  $('tray').replaceChildren(...F.items.map((it, i) => { const b = document.createElement('button'); b.append(document.createElement('canvas'), document.createElement('i')); b.onclick = () => { if (F?.strike || F?.sub || it.dead) return; F.sel = i; F.ask = 0; Sfx.play('tap'); tray(); }; return b; })); tray();
}
const TINT = ['#6b5a52', '#5b6b80', '#1f5f94', '#5a2f9e', '#a8660a', '#9c1f2e'];
function shelf() {   // 主页展品栏
  $('show').replaceChildren(...[0, 1, 2].map(i => {
    const x = Gallery.v.items[i], d = document.createElement('div'); d.className = 'ex' + (x ? '' : ' no'); if (!x) { d.textContent = '虚位以待'; return d; }
    const k = document.createElement('canvas'), b = document.createElement('b'), n = document.createElement('span'), tr = tierOf(x.lv), E = ELEMS[tr];
    b.textContent = '+' + x.lv; b.style.color = E.c; n.textContent = E.n + WNAME[x.t]; d.append(k, b, n); d.style.background = TINT[tr];
    requestAnimationFrame(() => { if (k.clientWidth) icon(k, (q, w, h) => { rays(q, w * .36, h * .4, w, 10, 'rgba(255,255,255,.13)', .2); weaponIcon(q, w * .72, h * .8, x.t, x.lv); }); }); return d;
  }));
}
let duelNews = [], bragQ = [], bragOn = false;
function brag(a) { bragQ.push(...a); if (!bragOn && bragQ.length) { bragOn = true; (function go() { const s = bragQ.shift(); if (!s) { bragOn = false; return; } toast(s); setTimeout(go, 2300); })(); } }
function home() {   // 档案、任务、成就、图鉴
  const p = Profile.v, L = Me.level(), dq = Me.day(), el = (t, s) => { const e = document.createElement(t); if (s != null) e.textContent = s; return e; };
  setText('lvN', String(L.n)); setText('lvT', L.title); setText('lvX', `经验 ${L.now} / ${L.need}`); $('lvB').style.width = L.now / L.need * 100 + '%';
  $('stats').replaceChildren(...[['胜场', p.wins], ['总局数', p.games], ['胜率', p.games ? Math.round(p.wins / p.games * 100) + '%' : '0%'], ['总锤数', p.hits], ['敲碎', p.broke], ['最高', '+' + p.best]].map(([n, v]) => { const d = el('div'), b = el('b', v); d.append(b, n); return d; }));
  $('quests').replaceChildren(...QUESTS.map(([n, g], i) => { const v = Math.min(dq[i], g), d = el('div'), b = el('div'), f = el('i'); d.className = 'q' + (v >= g ? ' ok' : ''); b.className = 'bar'; f.style.width = v / g * 100 + '%'; b.append(f); d.append(el('span', n), el('span', v >= g ? '已完成' : `${v}/${g}`), b); return d; }));
  const cs = []; $('medals').replaceChildren(...MEDALS.map(m => { const v = m[4](p), ok = v >= m[5], d = el('div'), k = el('canvas'); d.className = ok ? '' : 'no'; cs.push([k, m, ok]); d.append(k, el('span', m[0]), el('small', ok ? '已达成' : m[1])); return d; }));
  setText('dexN', `${p.dex.reduce((a, v) => a + [1, 2, 3, 4, 5].filter(i => v >> i & 1).length, 0)}/30`);
  requestAnimationFrame(() => {
    if (screen !== 'menu') return;
    for (const [k, m, ok] of cs) icon(k, (q, w, h) => { const R = h / 2 - 4, E = ELEMS[m[3]]; q.translate(w / 2, h / 2); ell(q, ok ? E.d : '#cbbfc4', 4, 0, 0, R, R); ell(q, ok ? E.glow || '#fff' : '#e6dcdf', 0, 0, 0, R - 6, R - 6); q.save(); if (!ok) q.globalAlpha = .28; q.rotate(-.7); q.scale(R / 62, R / 62); q.translate(-38, 0); drawWeapon(q, m[2], ok ? m[3] : 0); q.restore(); });
    icon($('dex'), (q, w, h) => {
      const l = 44, cw = (w - l) / 5, rh = (h - 22) / 6;
      for (let j = 1; j < 6; j++) text(q, ELEMS[j].n, l + cw * (j - .5), 10, 14, INK, { line: 0 });
      for (let i = 0; i < 6; i++) { const y = 22 + rh * i; text(q, WNAME[i], 0, y + rh / 2, 15, INK, { line: 0, align: 'left' });
        for (let j = 1; j < 6; j++) { const x = l + cw * (j - 1), on = p.dex[i] >> j & 1; box(q, on ? TINT[j] : '#e9dcc6', on ? 2.5 : 0, x + 2, y + 2, cw - 4, rh - 4, 8); q.save(); q.translate(x + cw * .12, y + rh * .12); if (!on) q.globalAlpha = .16; weaponIcon(q, cw * .76, rh * .76, i, on ? j * 3 : 0); q.restore(); } }
    });
  });
}
Gallery.onChange = () => { if (screen === 'menu') { shelf(); home(); } };
Profile.onChange = () => { if (screen === 'menu') home(); };
function weaponIcon(k, w, h, t, lv, dead) {
  const s = Math.min(w / 100, h / 62); k.translate(w * .5, h * .5); k.rotate(-.5); k.scale(s * .8, s * .8); k.translate(-38, 0); if (dead) k.globalAlpha = .35; drawWeapon(k, t, tierOf(lv));
}
function tray() {
  if (!F) return; const it = F.items[F.sel], lock = !!F.sub;
  [...$('tray').children].forEach((b, i) => {
    const x = F.items[i], sig = x.lv + '|' + x.dead; b.className = x.dead ? 'dead' : i === F.sel ? 'on' : ''; b.disabled = lock;
    b.setAttribute('aria-label', `${i + 1}号${WNAME[x.t]}${x.dead ? '已碎' : '+' + x.lv}`);
    if (b.dataset.s !== sig) { b.dataset.s = sig; b.lastChild.textContent = x.dead ? '碎' : '+' + x.lv; icon(b.firstChild, (k, w, h) => weaponIcon(k, w, h, x.t, x.lv, x.dead)); }
  });
  const full = it.lv >= MAX, up = full ? 0 : RATE[it.lv], br = full ? 0 : Math.round((100 - up) * BREAK[it.lv]), dn = full ? 0 : 100 - up - br;
  for (const [id, v, n] of [['o1', up, '成功'], ['o2', dn, '退级'], ['o3', br, '碎']]) { const e = $(id); e.hidden = !v; e.style.flexGrow = Math.max(v, 13); e.style.flexBasis = '0'; setText(id, `${n}${v}%`); }
  $('odds').style.visibility = full || lock || it.dead ? 'hidden' : '';
  $('hit').disabled = lock || full || !!F.strike || it.dead; $('sub').disabled = lock || !!F.strike || it.dead;
  setText('hit', full ? '满级！' : `强化到+${it.lv + 1}`); setText('sub', lock ? '已提交' : F.ask ? `确定交+${it.lv}？` : '提交参赛');
}
function dom() {
  const M = Net.M; if (!M || screen === 'menu') return;
  if (screen === 'wait') {
    const n = roster(M).length; setText('code', Net.code); $('codeBox').hidden = $('inv').hidden = solo; $('botRow').hidden = $('start').hidden = !Net.host;
    setText('botN', `电脑对手 ${roster(M).filter(isBot).length} 个`); $('start').disabled = n < 2; $('bm').disabled = !M.bn; $('bp').disabled = n >= 4;
    setText('waitNote', Net.host ? (n < 2 ? '等朋友进来，或者加个电脑对手' : `${n} 人就位，随时可以开锤`) : '等房主开始');
  }
  if (screen === 'forge') {
    const l = Math.max(0, Math.ceil((phaseEnd - Date.now()) / 1000)); setText('clock', `${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`); $('clock').className = l <= 15 ? 'hot' : '';
    if (l <= 5 && l > 0 && l !== lastL && F && !F.sub) Sfx.play('tick'); lastL = l;
    const ids = M.pl.filter(i => i !== Net.me); const box = $('riv');
    if (box.dataset.k !== M.id + ids.join()) { box.dataset.k = M.id + ids.join(); box.replaceChildren(...ids.map(id => { const d = document.createElement('div'), t = document.createElement('div'), k = document.createElement('canvas'); d.append(k, t); t.append(document.createElement('span'), document.createElement('b'), document.createElement('span')); t.firstChild.textContent = info(id).nm; requestAnimationFrame(() => icon(k, (q, w, h) => { q.translate(w / 2, h * .62); q.scale(.44, .44); drawHead(q, info(id).ch); })); return d; })); }
    ids.forEach((id, i) => { const s = stat(id), d = box.children[i], off = gone(id); d.className = 'rv' + (s?.sub ? ' ok' : '') + (off ? ' off' : ''); const [, b, z] = d.lastChild.children; const bt = !s ? '+0' : s.best < 0 ? '全碎' : '+' + s.best, zt = off ? '已离开' : s?.sub ? '已提交' : `剩${s ? s.left : BLANKS}个`; if (b.textContent !== bt) b.textContent = bt; if (z.textContent !== zt) z.textContent = zt; });
  }
  if (screen === 'duel') { const d = $('endBox'), v = T - duelT0 > duelLen() + 1; if (d.hidden === v) d.hidden = !v; $('again').disabled = !Net.host; setText('again', Net.host ? '再来一局' : '等房主再开'); }
}
let lastL = 0;

/* ---------- 特效 ---------- */
function stagePos() { const r = $('stage').getBoundingClientRect(), u = clamp(Math.min(r.height / 262, r.width / 350), .45, 1.7); return { x: r.left + r.width / 2, y: r.top + r.height - 92 * u, u, top: r.top, h: r.height }; }
function spark(x, y, n, col) { for (let i = 0; i < n; i++) { const a = -Math.random() * Math.PI, v = 120 + Math.random() * 380; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: .4 + Math.random() * .5, c: i % 3 ? col : '#fff6c0', r: 3 + Math.random() * 5 }); } }
function shards(x, y, t, lv) { const E = ELEMS[tierOf(lv)]; for (let i = 0; i < 16; i++) { const a = -Math.random() * Math.PI, v = 150 + Math.random() * 330; parts.push({ x: x + (i - 8) * 8, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: 1.1, c: i % 2 ? E.c : E.d, k: i % 4, a: i, s: .8 + Math.random() * .7 }); } }
function fx(dt) {
  for (let i = parts.length; i--;) {
    const p = parts[i]; p.t += dt; if (p.t > p.l) { parts.splice(i, 1); continue; } p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = 1 - p.t / p.l;
    if (p.k != null) { c.save(); c.translate(p.x, p.y); c.rotate(p.a + p.t * 9); c.scale(p.s, p.s); c.globalAlpha = Math.min(1, q * 3); poly(c, p.c, 3.5, SHARDS[p.k]); c.restore(); }
    else { c.lineCap = 'round'; for (const [w, s] of [[p.r * q + 4, INK], [p.r * q, p.c]]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); } }
  }
}

/* ---------- 画面 ---------- */
function glow(x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function sunburst(a, b, x, y) { c.fillStyle = a; c.fillRect(0, 0, VW, VH); rays(c, x, y, Math.hypot(VW, VH), 14, b, T * .06); dots(c, 0, 0, VW, VH * .3, 'rgba(255,255,255,.35)', 14); }
function ground(y, a, b) { c.fillStyle = b; c.fillRect(0, y, VW, VH - y); c.fillStyle = a; c.beginPath(); c.ellipse(VW / 2, y + 20, Math.max(VW * .62, 300), 46, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); }
function drawMenu() {
  sunburst('#ff8a2b', '#ffa53d', VW / 2, VH * .4);
  const r = $('prev').parentElement.getBoundingClientRect(), y = r.bottom - 26, s = clamp(r.height / 145, .7, 2);
  ground(y - 14, '#ffcf73', '#c94a24'); dots(c, 0, y + 20, VW, VH - y, 'rgba(43,26,46,.14)', 14);
  heroX += (hero - heroX) * .18;
  for (const i of [0, 1, 2, 3, 4, 5].sort((a, b) => Math.abs(b - heroX) - Math.abs(a - heroX))) {
    const d = i - heroX, k = Math.max(0, 1 - Math.abs(d) * .28); if (Math.abs(d) * 98 * s > (VW >= 1000 ? 230 : VW / 2 + 80)) continue;
    c.save(); c.translate(VW / 2 + d * 98 * s, y + 6 - Math.abs(d) * 10); c.fillStyle = 'rgba(43,26,46,.3)'; c.beginPath(); c.ellipse(0, 0, 34 * s * k, 9 * s * k, 0, 0, TAU); c.fill(); c.scale(s * k, s * k);
    const on = i === hero; drawHero(c, i, { t: T, ang: -.35, w: on ? [i, 5 - i % 3] : [i, 1], face: on ? 'happy' : 'ok', ws: .68 }); c.restore();
  }
  text(c, HEROES[hero].n, VW / 2, y + 12, 22, '#fff');
}
function drawWait() {
  sunburst('#1fa99a', '#35bfae', VW / 2, VH * .3);
  const r = $('wait').querySelector('.gap').getBoundingClientRect(), y = r.bottom - 28, ids = roster(Net.M), w = Math.min(VW, 560) / 4, s = clamp(Math.min(w / 88, r.height / 170), .6, 1.5);
  ground(y - 8, '#8fe0c8', '#0f6a66');
  text(c, solo ? '单人练习' : '铁匠集合！', VW / 2, r.top + 16, 36, '#ffd23f', { rot: -.04 });
  for (let i = 0; i < 4; i++) {
    const x = VW / 2 + (i - 1.5) * w, id = ids[i]; c.fillStyle = 'rgba(43,26,46,.28)'; c.beginPath(); c.ellipse(x, y, 32 * s, 9 * s, 0, 0, TAU); c.fill();
    if (!id) { text(c, '空位', x, y - 34 * s, 17, 'rgba(255,255,255,.9)'); continue; }
    const n = info(id); c.save(); c.translate(x, y); c.scale(s, s); drawHero(c, n.ch, { t: T + i, ang: i < 2 ? -.3 : Math.PI + .3, face: 'ok' }); c.restore();
    text(c, n.nm, x, y + 20, 16, id === Net.me ? '#ffd23f' : '#fff', { max: w - 6 }); if (id === Net.auth) text(c, '房主', x, y - 122 * s, 15, '#fff', { ink: '#e8372c' });
  }
}
function workshop() {
  c.fillStyle = '#54305a'; c.fillRect(0, 0, VW, VH); c.strokeStyle = '#432449'; c.lineWidth = 4;
  for (let y = 0, r = 0; y < VH; y += 38, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); for (let x = r % 2 * 45; x < VW + 90; x += 90) { c.moveTo(x, y); c.lineTo(x, y + 38); } c.stroke(); }
}
function drawForge(dt) {
  workshop(); const S = stagePos(), u = S.u, y = S.y; if (F?.shake > 0) { F.shake -= dt; c.translate((Math.random() - .5) * 16, (Math.random() - .5) * 16); }
  // 炉子
  const fy = y + 88 * u; c.fillStyle = '#2f1836'; c.fillRect(-20, fy - 8, VW + 40, VH); c.fillStyle = '#7b4a4f'; c.fillRect(-20, fy - 12, VW + 40, 12);
  c.save(); c.translate(S.x + 118 * u, fy - 10); c.scale(u, u); glow(0, -60, 210, 'rgba(255,150,40,.5)');
  box(c, '#8d8196', 5, -20, -232, 46, 110, 6); shape(c, '#a99bb0', 5, k => { k.moveTo(-62, 0); k.lineTo(-62, -84); k.quadraticCurveTo(-58, -146, 2, -146); k.quadraticCurveTo(64, -146, 66, -84); k.lineTo(66, 0); k.closePath(); });
  for (const [a, b] of [[-50, -100], [30, -118], [44, -60], [-54, -44], [-14, -134]]) box(c, '#8d8196', 0, a, b, 18, 10, 4);
  shape(c, '#3b1220', 5, k => { k.moveTo(-38, -6); k.lineTo(-38, -58); k.quadraticCurveTo(2, -112, 42, -58); k.lineTo(42, -6); k.closePath(); }); flame(c, 2, -8, .98, T); c.restore();
  if (!F) { text(c, '本局进行中', S.x, S.top + S.h * .3, 32, '#ffd23f'); text(c, '结束后自动加入', S.x, S.top + S.h * .3 + 38, 20); return drawNews(dt, S); }
  const it = F.items[F.sel], st = F.strike; F.faceT -= dt; if (F.faceT <= 0) F.face = 'ok'; if (F.ask) { F.ask -= dt; if (F.ask <= 0) { F.ask = 0; tray(); } }
  let ham = -.9, heat = 0, wob = 0;
  if (st) {
    st.t += dt; const p = st.t; ham = p < HIT * .55 ? -.9 - p / HIT * 1.6 : p < HIT ? -1.8 + (p - HIT * .55) / (HIT * .45) * 2.35 : .55 - Math.min(1, (p - HIT) * 5) * 1.45;
    if (p >= HIT && !st.hit) { st.hit = true; Sfx.play('fire'); Sfx.play('hit'); spark(S.x, y - 12 * u, 9, '#ffb52e'); }
    if (st.hit) { heat = .85; wob = st.hold ? Math.sin(p * 70) * 3.5 : 0; }
    if (p > HIT + .1 + st.hold) { resolveStrike(); }
  }
  // 铁匠
  c.save(); c.translate(S.x - 92 * u, y + 84 * u); c.fillStyle = 'rgba(20,8,24,.4)'; c.beginPath(); c.ellipse(0, 0, 48 * u, 12 * u, 0, 0, TAU); c.fill(); c.scale(u * 1.55, u * 1.55); drawHero(c, hero, { t: T, ang: 0, face: st ? 'angry' : F.face }); c.restore();
  c.save(); c.translate(S.x, y); c.scale(u, u); drawAnvil(c); c.restore();
  // 作品
  const cur = F.items[F.sel], tier = tierOf(cur.lv);
  if (!cur.dead) {
    c.save(); c.translate(S.x + 4 * u + wob, y - 22 * u); c.scale(u, u); const E = ELEMS[tier];
    if (E.glow) { glow(0, 0, 92 + 8 * Math.sin(T * 5), E.glow + '99'); }
    if (F.sub) { c.translate(0, -10 + Math.sin(T * 3) * 5); }
    c.translate(-58, 0); c.scale(1.35, 1.35); drawWeapon(c, cur.t, tier, heat); c.restore();
    if (tier >= 4) for (let i = 0; i < 6; i++) { const a = T * 1.6 + i * TAU / 6; star(S.x + Math.cos(a) * 95 * u, y - 28 * u + Math.sin(a) * 34 * u, 7 * u, ELEMS[tier].glow); }
  } else text(c, F.sub ? '全碎了…' : '', S.x, S.top + 50 * u, 40 * u, '#ff8d7a');
  if (!F.sub) { c.save(); c.translate(S.x - 62 * u, y - 40 * u); c.rotate(ham); c.scale(u * 1.25, u * 1.25); drawMallet(c); c.restore(); }
  if (!cur.dead) {
    const ly = S.top + 30 * u; const pulse = pops.length ? 1 + .25 * Math.max(0, 1 - pops[pops.length - 1].t * 4) : 1;
    text(c, '+' + cur.lv, S.x + (F.sub ? 0 : -8 * u), ly + 10 * u, 62 * u * pulse, tier ? ELEMS[tier].c : '#fff'); text(c, F.sub ? '已提交，等对手亮兵器' : `${ELEMS[tier].n}${WNAME[cur.t]}`, S.x, ly + 52 * u, 20 * Math.max(.8, u), '#fff');
  }
  fx(dt); drawPops(dt, S.x + 74 * u, S.top + 92 * u, u); drawNews(dt, S);
}
function star(x, y, r, col) { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? r * .4 : r * 1.4; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(c, col, 2.5, p); }
function drawPops(dt, x, y, u) { for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; const l = p.big ? 1 : .6; if (p.t > l) { pops.splice(i, 1); continue; } if (i < pops.length - 1) continue; const k = Math.min(1, p.t * 9) * (p.t > l - .12 ? (l - p.t) / .12 : 1); if (k > 0) burst(c, x, y, (p.big ? 50 : 36) * k * Math.max(.8, u), p.s, p.fill, -.12, p.col); } }
function drawNews(dt, S) {
  if (!news) return; news.t += dt; if (news.t > 2.2) { news = null; return; } const k = Math.min(1, news.t * 7, (2.2 - news.t) * 7), w = 230, x = VW / 2 - Math.min(VW, 480) / 2 - w + (w + 12) * k;
  box(c, news.bad ? '#5b4bb5' : '#e8372c', 4, x - 20, S.top + S.h - 32, w + 20, 32, 10); text(c, news.s, x + w / 2, S.top + S.h - 15, 17, '#fff', { line: 0, max: w - 14 });
}

/* 亮兵器：等级一起往上数，撑不住的先碎，最后站着的赢 */
const duelLen = () => 2 + Math.max(0, ...(Net.M?.res || []).map(r => r.lv)) * .34 + .9;
const PAN = ['#ff8a2b', '#2f86e0', '#8a5cff', '#1fa99a'];
function drawDuel(dt) {
  const R = Net.M?.res; if (!R) return; const n = R.length, t = T - duelT0, end = duelLen(), cnt = Math.floor((t - 2) / .34), over = t > end;
  const top = 0, bot = over ? VH - 84 : VH, h = (bot - top) / n, sk = Math.min(34, h * .2);
  if (cnt > duelSfx && !over && t > 2) { duelSfx = cnt; Sfx.play('tick'); }
  c.fillStyle = INK; c.fillRect(0, 0, VW, VH); const win = R.filter(r => r.rk === 1);
  R.forEach((r, i) => {
    const y = top + h * i, L = i % 2 ? -1 : 1, slide = 1 - (1 - clamp(t * 2.4 - i * .35, 0, 1)) ** 3, out = (r.rk !== 1 && (cnt > r.lv || over)), at = 2 + (r.lv + 1) * .34, W = r.rk === 1;
    c.save(); c.translate((1 - slide) * -L * VW, 0);
    c.beginPath(); c.moveTo(0, y + (i ? sk / 2 + 3 : 0)); c.lineTo(VW, y + (i ? -sk / 2 + 3 : 0)); c.lineTo(VW, y + h - (i < n - 1 ? sk / 2 + 3 : 0)); c.lineTo(0, y + h + (i < n - 1 ? sk / 2 - 3 : 0)); c.closePath(); c.save(); c.clip();
    c.fillStyle = out ? '#6d6470' : PAN[i]; c.fillRect(0, y - sk, VW, h + sk * 2); const cx = VW / 2 - L * Math.min(VW * .29, 210), wx = VW / 2 + L * Math.min(VW * .17, 130), my = y + h / 2;
    if (!out) rays(c, wx, my, VW, 12, 'rgba(255,255,255,.2)', T * .3); dots(c, 0, y - sk, VW, h * .4, 'rgba(255,255,255,.22)', 14);
    const s = clamp(h / 150, .7, 2.1) * (VW < 420 ? .92 : 1), sh = !out && t > 2 && !over ? Math.sin(T * 60) * 2.5 : 0;
    c.save(); c.translate(cx, Math.min(my + 58 * s, y + h - 36)); c.scale(s, s); drawHero(c, r.ch, { t: T + i, ang: L > 0 ? 0 : Math.PI, face: out ? 'ko' : over && W ? 'happy' : 'angry' }); c.restore();
    if (r.lv >= 0 && !(out && t > at)) { const lvN = clamp(cnt, 0, r.lv), E = ELEMS[tierOf(lvN)]; c.save(); c.translate(wx + sh, my - 8 * s); if (E.glow) glow(0, 0, 90 * s, E.glow + 'bb'); c.scale(L * s * 1.15, s * 1.15); c.rotate(-.3); c.translate(-36, 0); drawWeapon(c, r.t, tierOf(lvN)); c.restore(); }
    if (r.lv >= 0 && r.rk !== 1 && out && !r.pop) { r.pop = 1; shards(wx, my, r.t, r.lv); Sfx.play('crack'); }
    if (t > 2) text(c, r.lv < 0 ? '全碎' : '+' + clamp(cnt, 0, r.lv), wx + L * 52 * s, my + 34 * s, 46 * s, out ? '#d8d0da' : '#fff', { max: 130 * s });
    else text(c, '?', wx + L * 60 * s, my + 30 * s, 44 * s, '#fff');
    text(c, r.nm, cx, Math.min(my + 58 * s, y + h - 36) + 13, 18, r.id === Net.me ? '#ffd23f' : '#fff', { max: VW * .36 });
    if (over && W) burst(c, wx - L * 40 * s, my - 48 * s, 34 * s, win.length > 1 ? '平局' : '胜！', '#ffe04a', -.15);
    if (over && !W && r.lv >= 0) text(c, `剩${r.left}个胚子`, wx, my - 36 * s, 16, '#fff');
    c.restore(); c.restore();
  });
  if (t < 1.9 && t > .9) burst(c, VW / 2, VH / 2, 62 * Math.min(1, (t - .9) * 6), 'PK！', '#ffe04a', -.1);
  if (over && duelSfx !== 99) { duelSfx = 99; brag(duelNews); duelNews = []; const me = R.find(r => r.id === Net.me); Sfx.play(!me || me.rk === 1 ? 'win' : 'ko'); for (const w of win) { const i = R.indexOf(w); spark(VW / 2, top + h * (i + .5), 46, '#ffe04a'); } }
  fx(dt);
  if (over) { const ld = win[0], tie = win.length === 1 && R.some(r => r !== ld && r.lv === ld.lv); if (tie) { box(c, INK, 0, VW / 2 - 130, bot - 34, 260, 28, 10); text(c, `同为+${ld.lv}，剩余胚子多者胜`, VW / 2, bot - 20, 17, '#fff', { line: 0 }); } text(c, `我的战绩 ${Profile.v.wins}胜 / ${Profile.v.games}局`, VW / 2, bot + 12, 15, '#fff', { line: 0 }); }
}
let prev = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - prev) / 1000 || 0); prev = ms; T += dt;
  const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (screen === 'forge') for (const b of $('tray').children) b.dataset.s = ''; VW = w; VH = h; tray(); if (screen === 'menu') { shelf(); home(); } }
  c.setTransform(d, 0, 0, d, 0, 0); c.lineJoin = 'round';
  if (screen === 'menu') drawMenu(); else if (screen === 'wait') drawWait(); else if (screen === 'forge') drawForge(dt); else drawDuel(dt);
}

/* ---------- 按钮 ---------- */
const spk = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M17 9c1.6 1.8 1.6 4.200 0 6"/>' : '<path d="M17 9.500l5 5m0-5l-5 5"/>'}</svg>`;
const sndUI = () => document.querySelectorAll('.snd').forEach(b => b.innerHTML = spk(Sfx.on)); sndUI();
document.querySelectorAll('.snd').forEach(b => b.onclick = () => { Sfx.toggle(); sndUI(); });
let quitT = 0;
document.querySelectorAll('.quit').forEach(b => { b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'; b.onclick = () => { if (screen === 'forge' && Date.now() - quitT > 2500) { quitT = Date.now(); return toast('再点一次离开本局'); } leave(); }; });
addEventListener('pointerdown', () => Sfx.init(), true); addEventListener('keydown', () => Sfx.init(), true);
const pick = d => { hero = (hero + d + 6) % 6; save('hero', hero); Sfx.play('tap'); };
$('prev').onclick = () => pick(-1); $('next').onclick = () => pick(1);
$('nick').onchange = () => save('nick', nick());
$('quick').onclick = () => { const r = Net.openRooms()[0]; r ? enter(r.c, true) : enter(code4(), 'new'); };
$('make').onclick = () => enter(code4(), 'new');
$('joinBtn').onclick = () => { const v = $('codeIn').value.trim(); /^\d{4}$/.test(v) ? enter(v, false) : toast('请输入四位数字房间码'); };
$('codeIn').onkeydown = e => { if (e.key === 'Enter') $('joinBtn').click(); };
$('solo').onclick = () => { solo = true; Net.solo(); Net.M = { ...newM(1), bn: 2 }; key = ''; onM(Net.M); dom(); };
const setBots = d => { if (!Net.host || Net.M.ph !== 'wait') return; Net.M = { ...Net.M, bn: clamp(roster(Net.M).filter(isBot).length + d, 0, 3) }; dom(); push(); };
$('bm').onclick = () => setBots(-1); $('bp').onclick = () => setBots(1);
$('start').onclick = () => { if (Net.host && Net.M?.ph === 'wait') startMatch(); };
$('copy').onclick = () => { const s = `来「叮当大乱锻」比打铁！房间码 ${Net.code}，点开直接进房：${location.href.split("#")[0]}#r-${Net.code}`; navigator.clipboard?.writeText(s).then(() => toast('邀请已复制'), () => toast(`房间码是 ${Net.code}`)); };
$('hit').onclick = strike; $('sub').onclick = () => submit(false);
$('again').onclick = () => { if (!Net.host) return; Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', res: null, pl: [] }; bots = {}; onM(Net.M); };
$('bye').onclick = leave;
$('qBtn').onclick = () => $('help').hidden = false; $('hOk').onclick = () => $('help').hidden = true;
$('tab').innerHTML = RATE.map((r, i) => `<div>+${i + 1}<br>${r}%</div>`).join('');
addEventListener('keydown', e => { if (screen !== 'forge' || !F) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) strike(); } const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.code]; if (d) { e.preventDefault(); $('tray').children[(F.sel + d + 10) % 10].click(); } });

Me.init(); show('menu'); lobbyUI(); Net.init(); requestAnimationFrame(frame);
}
