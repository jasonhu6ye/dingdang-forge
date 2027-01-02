// 社交：个人主页、房间聊天、互动动作、赛后点赞、最近玩伴。房间里的内容都放在各自的状态里，不经过服务器。
const ACTS = [['送花', '送了', '一朵花'], ['击掌', '和', '击了个掌'], ['扔番茄', '朝', '扔了个番茄'], ['敲一下', '敲了', '一锤']], QUICK = ['你好！', '快开始吧', '打得好', '再来一局', '运气真好', '下次赢你'];
const line = (s, n) => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, n);
const SO = { n: 0, ct: [], ia: null, lk: [], log: [], seen: {}, mute: new Set(), fly: [], face: {}, say: {}, got: new Set(), liked: new Set(), unread: 0, view: null, last: 0, code: '' };
const maskOf = p => MEDALS.reduce((a, m, i) => a + (m[4](p) >= m[5] ? '1' : '0'), '').replace(/0+$/, '').replace(/.{1,30}/g, s => parseInt(s.padEnd(30, '0').split('').reverse().join(''), 2).toString(36) + '.'), hasBit = (m, i) => typeof m === 'number' ? Math.floor(m / 2 ** i) % 2 === 1 : (parseInt(String(m || '').split('.')[Math.floor(i / 30)] || '0', 36) >> i % 30 & 1) === 1;   // 勋章超过53枚，每30枚一段存成字符串；旧版传来的数字也认
/* ---------- 名片：别人点你时看到的资料 ---------- */
const packCard = () => { const p = Profile.v; return { n: Cloud.token ? Cloud.name : '', l: Me.level().n, w: p.wins, g: p.games, b: p.best, t: p.tower, d: p.shop, k: p.likes, h: p.hits, r: p.wear, m: maskOf(p), s: p.sig, z: p.bg === MYPIC ? 0 : p.bg, y: p.lk, u: [rpNow(p), p.rb, p.rbs, p.rg, p.rw], v: p.gn, e: Gallery.v.items.map(x => [x.t, x.lv]) }; };
function readCard(o) {
  const N = (v, h) => clamp(Math.floor(Number(v) || 0), 0, h); o = o && typeof o === 'object' ? o : {};
  return { bg: N(o.z, 11), lk: tidyLook(o.y), rk: Array.isArray(o.u) ? { rp: N(o.u[0], 99999), rb: N(o.u[1], 99999), rbs: Math.max(1, N(o.u[2], 9999)), rg: N(o.u[3], 1e6), rw: N(o.u[4], 1e6) } : null, gn: line(o.v, 8), acct: /^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(o.n) ? o.n : '', lvl: Math.max(1, N(o.l, 999)), sig: line(o.s, 20), wear: N(o.r, MEDALS.length), got: typeof o.m === 'string' ? (/^[0-9a-z.]{0,40}$/.test(o.m) ? o.m : '') : N(o.m, 2 ** 53 - 1), items: (Array.isArray(o.e) ? o.e : []).slice(0, 3).map(x => ({ t: N(x?.[0], 14), lv: N(x?.[1], 20) })).filter(x => x.lv), s: { wins: N(o.w, 1e7), games: N(o.g, 1e7), best: N(o.b, 20), tower: N(o.t, 20), shop: N(o.d, 999), likes: N(o.k, 1e7), hits: N(o.h, 1e7) } };
}
const fromProfile = (name, p, g) => ({ name: p.nk || name, acct: name, lvl: lvOf(p), sig: p.sig, wear: p.wear, got: maskOf(p), items: g.items, s: p, p, bg: p.bg, lk: p.lk, pic: p.pic, rk: { rp: rpNow(p), rb: p.rb, rbs: p.rbs, rg: p.sea === seaNo() ? p.rg : 0, rw: p.sea === seaNo() ? p.rw : 0 }, gn: p.gn, ch: p.ch ? p.ch - 1 : null, md: p.md, log: p.log, dex: p.dex.reduce((a, v) => a + [1, 2, 3, 4, 5].filter(i => v >> i & 1).length, 0) });
/* ---------- 个人主页 ---------- */
function myHome() { SO.view = { me: 1 }; $('pro').hidden = false; homeUI(); }
function palHome(name) { SO.view = { pal: name }; $('pro').hidden = false; homeUI(); }
function seatHome(id) { if (id === Net.me) return myHome(); SO.view = { id }; $('pro').hidden = false; homeUI(); }
function homeData() {
  const v = SO.view; if (v.me) return { ...fromProfile(Cloud.token ? Cloud.name : '', Profile.v, Gallery.v), name: nick(), ch: hero, face: Cloud.token ? Cloud.get('face') : `p:${hero}:0:0`, me: 1 };
  if (v.pal) { const f = Pals.d?.list?.find(x => x.name === v.pal); if (!f) return null; const o = fromProfile(String(f.name).slice(0, 12), Profile.tidy(f.p || {}), Gallery.tidy(f.g || {})), face = Pals.faces.get(f.name)?.face, q = /^p:([0-5]):/.exec(face || ''); o.ch ??= q ? +q[1] : nameHash(f.name) % 6; return { ...o, face, pal: f }; }
  const i = info(v.id); if (isBot(v.id)) return { name: i.nm, bot: 1, lvl: 1, sig: '我是电脑，陪你练手', wear: 0, got: 0, items: [], s: {}, ch: i.ch, bg: 0, lk: tidyLook(), face: `p:${i.ch}:1:0`, id: v.id }; const q = Net.players.get(v.id)?.p; return q && { ...readCard(q.pc), name: i.nm, ch: i.ch, face: `p:${i.ch}:2:0`, id: v.id };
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
  if (screen !== 'menu' && screen !== 'wait' && !$('pro').hidden && !SO.view?.pal) $('pro').hidden = true; if (!endOn()) $('like').hidden = true; for (const id of ['likeB', 'likeY', 'likeD', 'likeF', 'likeL', 'likeT', 'likeH']) $(id).hidden = !on || people().length < 2 || !Net.M?.pl.includes(Net.me);
}
function chatUI() {
  if ($('chat').hidden) return; SO.unread = 0; const b = $('chatL'), draw = []; b.replaceChildren(...(SO.log.length ? SO.log : [{ sys: 1, s: '还没有人说话，打个招呼吧' }]).map(x => { if (x.sys) return tag('p', x.s, 'sys'); const e = tag('div', null, 'msg' + (x.id === Net.me ? ' me' : '')), k = document.createElement('canvas'), t = tag('div'); draw.push(() => drawFace(k, `p:${x.ch}:${x.id === Net.me ? 0 : 3}:0`, x.nm)); t.append(tag('small', x.nm), tag('span', x.s)); e.append(k, t); return e; })); b.scrollTop = 1e6; requestAnimationFrame(() => { draw.forEach(f => f()); b.scrollTop = 1e6; });
}
/* ---------- 赛后点赞 ---------- */
const endOn = () => screen === 'duel' && !$('endBox').hidden || screen === 'bomb' && !$('bEnd').hidden || screen === 'party' && !$('yEnd').hidden || screen === 'find' && !solo && !$('fEnd').hidden || screen === 'ludo' && !solo && !$('lEnd').hidden || screen === 'toy' && !solo && !$('tEnd').hidden || screen === 'easel' && !solo && !$('hhEnd').hidden;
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
$('proX').onclick = () => { if (CV.big) cvZoom(false); else $('pro').hidden = true; }; $('homeBtn').onclick = $('frMe').onclick = myHome;
$('chatBtn').onclick = () => { $('chat').hidden = false; chatUI(); }; $('chatX').onclick = () => $('chat').hidden = true;
$('chatF').onsubmit = e => { e.preventDefault(); if (sendChat($('chatI').value)) $('chatI').value = ''; };
$('chatQ').replaceChildren(...QUICK.map(s => btn(s, '', () => sendChat(s))));
for (const id of ['likeB', 'likeY', 'likeD', 'likeF', 'likeL', 'likeT', 'likeH']) $(id).onclick = () => { $('like').hidden = false; likeUI(); }; $('likeX').onclick = () => $('like').hidden = true; $('likeQ').replaceChildren(...QUICK.slice(2).map(s => btn(s, '', () => { if (sendChat(s)) toast(`你：${s}`); })));
