// 社交：个人主页、房间聊天、互动动作、赛后点赞、最近玩伴。房间里的内容都放在各自的状态里，不经过服务器。
const ACTS = [['送花', '送了', '一朵花'], ['击掌', '和', '击了个掌'], ['扔番茄', '朝', '扔了个番茄'], ['敲一下', '敲了', '一锤']], QUICK = ['你好！', '快开始吧', '打得好', '再来一局', '运气真好', '下次赢你'];
const line = (s, n) => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, n);
const SO = { n: 0, ct: [], ia: null, lk: [], log: [], seen: {}, mute: new Set(), fly: [], face: {}, say: {}, got: new Set(), liked: new Set(), unread: 0, view: null, last: 0, code: '' };
const maskOf = p => MEDALS.reduce((a, m, i) => a + (m[4](p) >= m[5] ? 2 ** i : 0), 0), hasBit = (m, i) => Math.floor(m / 2 ** i) % 2 === 1;
/* ---------- 名片：别人点你时看到的资料 ---------- */
const packCard = () => { const p = Profile.v; return { n: Cloud.token ? Cloud.name : '', l: Me.level().n, w: p.wins, g: p.games, b: p.best, t: p.tower, d: p.shop, k: p.likes, h: p.hits, r: p.wear, m: maskOf(p), s: p.sig, e: Gallery.v.items.map(x => [x.t, x.lv]) }; };
function readCard(o) {
  const N = (v, h) => clamp(Math.floor(Number(v) || 0), 0, h); o = o && typeof o === 'object' ? o : {};
  return { acct: /^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(o.n) ? o.n : '', lvl: Math.max(1, N(o.l, 999)), sig: line(o.s, 20), wear: N(o.r, MEDALS.length), got: N(o.m, 2 ** MEDALS.length - 1), items: (Array.isArray(o.e) ? o.e : []).slice(0, 3).map(x => ({ t: N(x?.[0], 14), lv: N(x?.[1], 20) })).filter(x => x.lv), s: { wins: N(o.w, 1e7), games: N(o.g, 1e7), best: N(o.b, 20), tower: N(o.t, 20), shop: N(o.d, 999), likes: N(o.k, 1e7), hits: N(o.h, 1e7) } };
}
const fromProfile = (name, p, g) => ({ name, acct: name, lvl: lvOf(p), sig: p.sig, wear: p.wear, got: maskOf(p), items: g.items, s: p, md: p.md, log: p.log, dex: p.dex.reduce((a, v) => a + [1, 2, 3, 4, 5].filter(i => v >> i & 1).length, 0) });
/* ---------- 个人主页 ---------- */
function myHome() { SO.view = { me: 1 }; $('pro').hidden = false; homeUI(); }
function palHome(name) { SO.view = { pal: name }; $('pro').hidden = false; homeUI(); }
function seatHome(id) { if (id === Net.me) return myHome(); SO.view = { id }; $('pro').hidden = false; homeUI(); }
function homeData() {
  const v = SO.view; if (v.me) return { ...fromProfile(Cloud.token ? Cloud.name : nick(), Profile.v, Gallery.v), face: Cloud.token ? Cloud.get('face') : `p:${hero}:0:0`, me: 1 };
  if (v.pal) { const f = Pals.d?.list?.find(x => x.name === v.pal); return f && { ...fromProfile(String(f.name).slice(0, 12), Profile.tidy(f.p || {}), Gallery.tidy(f.g || {})), face: Pals.faces.get(f.name)?.face, pal: f }; }
  const i = info(v.id); if (isBot(v.id)) return { name: i.nm, bot: 1, lvl: 1, sig: '我是电脑，陪你练手', wear: 0, got: 0, items: [], s: {}, face: `p:${i.ch}:1:0`, id: v.id }; const q = Net.players.get(v.id)?.p; return q && { ...readCard(q.pc), name: i.nm, face: `p:${i.ch}:2:0`, id: v.id };
}
function homeUI() {
  if ($('pro').hidden) return; const d = homeData(); if (!d) { $('pro').hidden = true; return; } const draw = [], cv$ = (fn, cls) => { const k = document.createElement('canvas'); if (cls) k.className = cls; draw.push(() => fn(k)); return k; }, out = [], sec = (t, ...e) => { if (e.length) out.push(tag('h3', t), ...e); };
  setText('proT', d.me ? '我的主页' : `${d.name}的主页`); const T = TITLES.find(t => d.lvl >= t[0])[1], s = d.s, f = d.pal;
  const top = tag('div', null, 'ptop'), t = tag('div'), w = MEDALS[d.wear - 1]; t.append(tag('b', d.name), tag('span', d.bot ? '电脑对手' : `${d.lvl}级 ${T}`)); if (w && hasBit(d.got, d.wear - 1)) { const g = tag('span', null, 'wear'); g.append(cv$(k => drawMedal(k, w, true)), tag('span', w[0])); t.append(g); } top.append(cv$(k => drawFace(k, d.face, d.name)), t); out.push(top);
  if (d.me) { const r = tag('form', null, 'row'), i = document.createElement('input'); i.maxLength = 20; i.value = d.sig; i.placeholder = '写一句签名，最多20个字'; i.setAttribute('aria-label', '个性签名'); r.append(i, btn('保存', 'y')); r.onsubmit = e => { e.preventDefault(); Profile.set({ sig: line(i.value, 20), wear: Profile.v.wear, sigAt: Date.now() }); toast('签名保存好了'); i.blur(); homeUI(); }; out.push(r); } else out.push(tag('p', d.sig || '这个人很懒，还没写签名', 'sig'));
  const act = tag('div', null, 'pact');
  if (f) { const here = f.room && f.room === Pals.room(); if (f.on && !here) act.append(/^\d{4}$/.test(f.room) && !Pals.room() ? btn('加入他的房间', 't', () => { $('pro').hidden = true; goRoom(f.room); }) : btn(Pals.room() ? '邀请进房' : '一起玩', 't', () => { $('pro').hidden = true; askPlay(f.name); })); const g = btn(f.gave ? '今天已送礼' : '送礼', 'y', async () => { await Pals.act('gift', f.name); homeUI(); }); g.disabled = !!f.gave; const del = btn(SO.sure === f.name ? '确定删除' : '删除好友', '', async () => { if (SO.sure !== f.name) { SO.sure = f.name; return homeUI(); } SO.sure = ''; $('pro').hidden = true; Pals.act('del', f.name); }); act.append(g, del); }
  if (d.id) { ACTS.forEach((a, k) => act.append(btn(a[0], k === 0 ? 'y' : '', () => { doAct(k, d.id); $('pro').hidden = true; })));
    if (!d.bot) { if (Cloud.token && d.acct && d.acct !== Cloud.name && !Pals.d?.list?.some(x => x.name === d.acct)) act.append(btn('加好友', 't', async () => { await Pals.act('add', d.acct); toast($('frMsg').textContent); })); act.append(btn(SO.mute.has(d.id) ? '取消屏蔽' : '屏蔽聊天', '', () => { SO.mute.has(d.id) ? SO.mute.delete(d.id) : SO.mute.add(d.id); homeUI(); })); } }
  if (act.children.length) out.push(act); if (f || d.acct) { const m = mates$().find(x => x.n === d.acct); const p = [f && `友情${f.bond}`, m && `一起玩过${m.c}局`].filter(Boolean).join('，'); if (p && !d.me) out.push(tag('p', p, 'sig')); }
  if (!d.bot) {
    const st = tag('div', null, 'pst'), mine = Profile.v, pct = q => q.games ? Math.round(q.wins / q.games * 100) + '%' : '0%'; [['胜场', s.wins, mine.wins], ['总局数', s.games, mine.games], ['胜率', pct(s), pct(mine)], ['最高强化', '+' + s.best, '+' + mine.best], ['百炼塔', s.tower + '层', mine.tower + '层'], ['开店', s.shop + '天', mine.shop + '天'], ['总锤数', s.hits, mine.hits], ['获赞', s.likes, mine.likes], ['勋章', MEDALS.filter((_, i) => hasBit(d.got, i)).length, MEDALS.filter((_, i) => hasBit(maskOf(mine), i)).length]].forEach(([n, v, m]) => { const e = tag('div'); e.append(tag('b', v), tag('span', n)); if (!d.me) e.append(tag('small', `我${m}`)); st.append(e); }); sec('战绩', st);
    if (d.log?.length) { const r = tag('div', null, 'plog'); for (const [m, win] of d.log) r.append(tag('span', `${MODES[m]?.n || ''} ${win ? '胜' : '负'}`, win ? 'w' : '')); sec(`最近${d.log.length}局`, r); }
    const ms = (d.md || []).map(([g, w], i) => ({ g, w, i })).filter(x => x.g).sort((a, b) => b.g - a.g); if (ms.length) { const r = tag('div', null, 'pmd'); for (const x of ms) { const e = tag('div'), b = tag('div', null, 'bar'), i = tag('i'); i.style.width = x.w / x.g * 100 + '%'; b.append(i); e.append(tag('span', MODES[x.i].n), b, tag('span', `赢${x.w}局，共${x.g}局`)); r.append(e); } sec('各模式战绩', r); }
    const ex = tag('div', null, 'pex'); for (let i = 0; i < 3; i++) ex.append(exCard(d.items[i])); sec('展品', ex);
    const md = tag('div', null, 'pmed'), list = MEDALS.map((m, i) => [m, i, hasBit(d.got, i)]).sort((a, b) => b[2] - a[2]); for (const [m, i, ok] of list) { const e = d.me && ok ? btn(null, d.wear === i + 1 ? 'on' : '', () => { Profile.set({ sig: Profile.v.sig, wear: d.wear === i + 1 ? 0 : i + 1, sigAt: Date.now() }); homeUI(); }) : tag('div', null, ok ? '' : 'no'); e.append(cv$(k => drawMedal(k, m, ok)), tag('span', m[0])); if (!ok) e.append(tag('small', m[1])); md.append(e); } sec(d.me ? '勋章（点一枚戴上）' : '勋章', md); if (d.dex != null) out.push(tag('p', `兵器图鉴点亮${d.dex}格，共30格`, 'sig'));
  }
  const b = $('proB'), y = b.scrollTop, same = b.dataset.k === JSON.stringify(SO.view); b.dataset.k = JSON.stringify(SO.view); b.replaceChildren(...out); b.scrollTop = same ? y : 0; requestAnimationFrame(() => draw.forEach(f => f()));
}
/* ---------- 最近玩伴：只存在本机 ---------- */
function mates$() { try { const a = JSON.parse(load('mates', '[]')); return Array.isArray(a) ? a.filter(x => x && typeof x.n === 'string').slice(0, 20) : []; } catch (e) { return []; } }
function metToday() {   // 打完一局记一次
  if (solo) return; const a = mates$(); for (const q of people()) { const n = readCard(q.p.pc).acct; if (q.id === Net.me || !n || n === Cloud.name) continue; const o = a.find(x => x.n === n); if (o) { o.c = num(o.c) + 1; o.at = Date.now(); } else a.push({ n, c: 1, at: Date.now() }); } save('mates', JSON.stringify(a.sort((x, y) => y.at - x.at).slice(0, 20)));
}
/* ---------- 聊天和互动 ---------- */
const soState = () => ({ pc: packCard(), ct: SO.ct.length ? SO.ct : null, ia: SO.ia, lk: SO.lk.length ? SO.lk : null });
function addLog(id, s, sys) { SO.log.push({ id, nm: id ? info(id).nm : '', ch: id ? info(id).ch : 0, s, sys }); if (SO.log.length > 40) SO.log.shift(); if ($('chat').hidden && id !== Net.me && !sys) SO.unread++; chatUI(); }
function sendChat(s) { s = line(s, 40); if (!s || Date.now() - SO.last < 800) return false; SO.last = Date.now(); SO.ct = [...SO.ct, [++SO.n, s]].slice(-3); SO.say[Net.me] = [s, T]; addLog(Net.me, s); push(); Sfx.play('tap'); return true; }
function doAct(k, to) { if (Date.now() - SO.last < 700) return; SO.last = Date.now(); SO.ia = [++SO.n, k, to]; showAct(k, Net.me, to); push(); }
function showAct(k, a, b) { const A = ACTS[k], me = b === Net.me, n = x => x === Net.me ? '你' : info(x).nm; SO.fly.push({ k, a, b, t: 0 }); const s = `${n(a)}${A[1]}${n(b)}${A[2]}`; addLog('', s, 1); if (me || a !== Net.me && screen !== 'wait') toast(s); }
function soTick() {   // 看看别人新发了什么
  if (SO.code !== Net.code) { SO.code = Net.code; Object.assign(SO, { ct: [], ia: null, lk: [], log: [], seen: {}, fly: [], say: {}, unread: 0, in: false, got: new Set(), liked: new Set() }); SO.mute.clear(); chatUI(); }
  const N = v => Math.floor(Number(v)) || 0; for (const q of people()) {
    if (q.id === Net.me) continue; const ct = Array.isArray(q.p.ct) ? q.p.ct.slice(-3) : [], ia = Array.isArray(q.p.ia) ? q.p.ia : null, lk = Array.isArray(q.p.lk) ? q.p.lk.slice(-6) : [], all = [...ct, ...lk, ia || [0]].map(x => N(x?.[0])), old = SO.seen[q.id], top = Math.max(0, ...all);
    if (old == null) { SO.seen[q.id] = top; if (SO.in) addLog('', `${info(q.id).nm}进来了`, 1); continue; } if (top <= old) continue; SO.seen[q.id] = top; const mute = SO.mute.has(q.id);
    for (const x of ct) if (N(x?.[0]) > old && !mute) { const s = line(x[1], 40); if (!s) continue; SO.say[q.id] = [s, T]; addLog(q.id, s); if (screen !== 'wait' && screen !== 'forge' && $('chat').hidden) toast(`${info(q.id).nm}：${s}`); }
    if (ia && N(ia[0]) > old && !mute && ACTS[ia[1]] && (Net.players.get(String(ia[2])) || isBot(String(ia[2])))) showAct(ia[1], q.id, String(ia[2]));
    for (const x of lk) if (N(x?.[0]) > old && x[1] === Net.me) { const k = q.id + '|' + N(x[2]); if (SO.got.has(k) || N(x[2]) !== Net.M?.id) continue; SO.got.add(k); brag([`${info(q.id).nm}给你点了赞`, ...Me.record({ likes: 1 })]); Sfx.play('perfect'); }
  }
  SO.in = !!Net.code; const on = !!Net.code && !solo; $('chatBtn').hidden = !on; setText('chatN', String(Math.min(99, SO.unread))); $('chatN').hidden = !SO.unread; if (!on && !$('chat').hidden) $('chat').hidden = true;
  if (screen !== 'menu' && screen !== 'wait' && !$('pro').hidden && !SO.view?.pal) $('pro').hidden = true; if (!endOn()) $('like').hidden = true; for (const id of ['likeB', 'likeY', 'likeD']) $(id).hidden = !on || people().length < 2 || !Net.M?.pl.includes(Net.me);
}
function chatUI() {
  if ($('chat').hidden) return; SO.unread = 0; const b = $('chatL'), draw = []; b.replaceChildren(...(SO.log.length ? SO.log : [{ sys: 1, s: '还没有人说话，打个招呼吧' }]).map(x => { if (x.sys) return tag('p', x.s, 'sys'); const e = tag('div', null, 'msg' + (x.id === Net.me ? ' me' : '')), k = document.createElement('canvas'), t = tag('div'); draw.push(() => drawFace(k, `p:${x.ch}:${x.id === Net.me ? 0 : 3}:0`, x.nm)); t.append(tag('small', x.nm), tag('span', x.s)); e.append(k, t); return e; })); b.scrollTop = 1e6; requestAnimationFrame(() => { draw.forEach(f => f()); b.scrollTop = 1e6; });
}
/* ---------- 赛后点赞 ---------- */
const endOn = () => screen === 'duel' && !$('endBox').hidden || screen === 'bomb' && !$('bEnd').hidden || screen === 'party' && !$('yEnd').hidden;
function likeUI() {
  const draw = []; $('likeL').replaceChildren(...people().filter(q => q.id !== Net.me).map(q => { const e = tag('div', null, 'fr'), k = document.createElement('canvas'), n = info(q.id), key = Net.M.id + q.id, done = SO.liked.has(key), t = tag('div', n.nm), c$ = readCard(q.p.pc), bt = tag('div', null, 'bt'); draw.push(() => drawFace(k, `p:${n.ch}:2:0`, n.nm)); t.append(tag('small', `${c$.lvl}级，获赞${c$.s.likes}`)); const b = btn(done ? '已点赞' : '点赞', 'y', () => { if (SO.liked.has(key)) return; SO.liked.add(key); SO.lk = [...SO.lk, [++SO.n, q.id, Net.M.id]].slice(-6); push(); Sfx.play('good'); likeUI(); }); b.disabled = done; bt.append(b); if (Cloud.token && c$.acct && !Pals.d?.list?.some(x => x.name === c$.acct)) bt.append(btn('加好友', 't', async () => { await Pals.act('add', c$.acct); toast($('frMsg').textContent); })); e.append(k, t, bt); return e; }));
  requestAnimationFrame(() => draw.forEach(f => f()));
}
/* ---------- 等待室里的动画 ---------- */
function waitSeats() { const r = $('wait').querySelector('.gap').getBoundingClientRect(), cap = capOf(Net.M.md), w = Math.min(VW, cap > 4 ? 780 : 560) / cap, s = clamp(Math.min(w / 88, r.height / 170), .6, 1.5); return { r, cap, w, s, y: r.bottom - 28, x: i => VW / 2 + (i - (cap - 1) / 2) * w }; }
function drawThing(k, s) {
  c.save(); c.scale(s, s); if (k === 0) { box(c, '#3a9a4a', 3, -2, 4, 5, 22, 2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ell(c, '#ff7ab8', 3, Math.cos(a) * 9, Math.sin(a) * 9 - 2, 7, 7); } ell(c, '#ffd23f', 3, 0, -2, 5, 5); }
  else if (k === 1) { ell(c, '#ffd9b0', 3.5, 0, 4, 11, 10); for (let i = 0; i < 4; i++) box(c, '#ffd9b0', 3, -11 + i * 6, -14, 6, 16, 3); box(c, '#ffd9b0', 3, 8, -2, 11, 7, 3); }
  else if (k === 2) { ell(c, '#e8372c', 3.5, 0, 0, 14, 12); poly(c, '#3a9a4a', 2.5, [[-8, -9], [0, -6], [8, -9], [3, -13], [0, -17], [-3, -13]]); } else { c.rotate(-.6); drawMallet(c, 0); } c.restore();
}
function drawSocial(ids, dt) {
  const G = waitSeats(), at = id => ids.indexOf(id); SO.fly = SO.fly.filter(f => f.t < 1.6); for (const f of SO.fly) {
    const i = at(f.a), j = at(f.b); f.t += dt; if (i < 0 || j < 0) continue; const x0 = G.x(i), x1 = G.x(j), hy = G.y - 62 * G.s, p = Math.min(1, f.t / .6); if (p < 1) { c.save(); c.translate(x0 + (x1 - x0) * p, hy - Math.sin(p * Math.PI) * 70 * G.s); c.rotate(f.k === 1 ? 0 : p * TAU); drawThing(f.k, G.s * 1.1); c.restore(); continue; }
    if (!f.hit) { f.hit = 1; SO.face[f.b] = [f.k === 0 ? 'happy' : f.k === 1 ? 'happy' : f.k === 2 ? 'hit' : 'ko', T + 1.4]; if (f.k === 1) SO.face[f.a] = ['happy', T + 1.4]; Sfx.play(['good', 'perfect', 'miss', 'hit'][f.k]); spark(x1, hy, 14, ['#ff7ab8', '#ffd23f', '#e8372c', '#ffb52e'][f.k]); }
    if (f.k === 2) { c.globalAlpha = Math.min(1, (1.6 - f.t) * 2); for (const [a, b, q] of [[-8, -4, 13], [9, 3, 10], [0, 12, 8]]) ell(c, '#e8372c', 0, x1 + a * G.s, hy + b * G.s, q * G.s, q * .8 * G.s); c.globalAlpha = 1; } burst(c, x1 + 14 * G.s, hy - 34 * G.s, 26 * G.s * Math.min(1, (f.t - .6) * 9), ['好看！', '击掌！', '啪！', '咚！'][f.k], ['#ffc2e0', '#ffe04a', '#ff8d7a', '#ffe04a'][f.k], -.1);
  }
  fx(dt); ids.forEach((id, i) => { const b = SO.say[id]; if (!b || T - b[1] > 5) return; const n = 9, L = []; for (let k = 0; k < b[0].length && L.length < 3; k += n) L.push(b[0].slice(k, k + n)); if (b[0].length > n * 3) L[2] = L[2].slice(0, n - 1) + '…'; const w = Math.max(...L.map(q => q.length)) * 14 + 18, h = L.length * 18 + 12, x = clamp(G.x(i), w / 2 + 6, VW - w / 2 - 6), y = Math.max(G.r.top + 4, G.y - 128 * G.s - h); poly(c, '#fff', 3.5, [[G.x(i) - 6, y + h - 3], [G.x(i) + 6, y + h - 3], [G.x(i), y + h + 10]]); box(c, '#fff', 3.5, x - w / 2, y, w, h, 11); L.forEach((q, k) => text(c, q, x, y + 15 + k * 18, 14, INK, { line: 0 })); });
}
/* ---------- 按钮 ---------- */
$('wait').querySelector('.gap').onclick = e => { const G = waitSeats(), i = Math.round((e.clientX - VW / 2) / G.w + (G.cap - 1) / 2), id = roster(Net.M)[i]; if (id) seatHome(id); };
$('proX').onclick = () => $('pro').hidden = true; $('homeBtn').onclick = $('frMe').onclick = myHome;
$('chatBtn').onclick = () => { $('chat').hidden = false; chatUI(); }; $('chatX').onclick = () => $('chat').hidden = true;
$('chatF').onsubmit = e => { e.preventDefault(); if (sendChat($('chatI').value)) $('chatI').value = ''; };
$('chatQ').replaceChildren(...QUICK.map(s => btn(s, '', () => sendChat(s))));
for (const id of ['likeB', 'likeY', 'likeD']) $(id).onclick = () => { $('like').hidden = false; likeUI(); }; $('likeX').onclick = () => $('like').hidden = true; $('likeQ').replaceChildren(...QUICK.slice(2).map(s => btn(s, '', () => { if (sendChat(s)) toast(`你：${s}`); })));
