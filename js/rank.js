// 排位赛：匹配、升降段、结果；还有主页面的底部导航和按钮图标。段位规则在 plan.js
const RK = { end: 0, run: false, res: null, done: 0, at: 0, seeking: 0 };
const starEl = (box, q, n = 3) => box.replaceChildren(...(q.top ? [tag('i', '★', 'on'), tag('b', `×${q.st}`)] : Array.from({ length: n }, (_, i) => tag('i', '★', i < q.st ? 'on' : ''))));
function rankCard(d, cv$) {   // 两格：现在的段位、历史最高段位；d 是档案或名片里的排位数据
  const now = segOf(rpNow({ sea: d.sea, rp: d.rp })), hi = segOf(d.rb), box = tag('div', null, 'rkc'), a = tag('div'), b = tag('div', null, 'hi'), st = tag('div', null, 'stars'), br = tag('div', null, 'bar'), i = tag('i'); starEl(st, now); i.style.width = now.bar * 100 + '%'; br.append(i);
  a.append(tag('span', `S${seaOf(seaNo())}赛季`, 'tg'), cv$(k => drawTier(k, now.t)), tag('b', now.n), st, br, tag('small', `当前段位，${d.rp}分`)); b.append(tag('span', '历史最高', 'tg'), cv$(k => drawTier(k, hi.t)), tag('b', hi.n), tag('small', `S${d.rbs}赛季达到`));
  const c = tag('div', null, 'bt'); for (const [n, v] of [['本季局数', d.rg], ['拿第一', d.rw], ['夺冠率', d.rg ? Math.round(d.rw / d.rg * 100) + '%' : '0%']]) { const e = tag('span', n); e.prepend(tag('b', v)); c.append(e); } box.append(a, b, c); return box;
}
/* ---------- 一局打完 ---------- */
function rankDone(p, n, rk, cnt, bots) {   // 在 planGo 里改存档 n，结果留给 rankDraw 弹出来
  const a = n.rp, win = rk === 1, rs = win ? p.rs + 1 : 0, real = cnt - 1 - bots > 0, ex = win && real ? streakPay(rs) : 0, v = rankGain(a, rk, cnt, bots) + ex, t = tierAt(v);
  n.rp = v; n.rt = Date.now(); n.sea = n.sea || seaNo(); n.rs = rs; n.rg = p.rg + 1; n.rw = p.rw + (win ? 1 : 0); n.rh = Math.max(n.rh, t); if (v > p.rb) { n.rb = v; n.rbs = seaOf(n.sea); }
  RK.done = Net.M.id; RK.res = { a, v, rk, cnt, ex, rs, id: Net.M.id, cap: !real && v === a && win, fr: t > p.rh ? t : -1, at: Date.now() };
}
const rankLive = () => { const M = Net.M; return !!M?.rk && M.ph !== 'wait' && M.ph !== 'duel' && M.pl.includes(Net.me) && RK.done !== M.id; };
function rankQuit() { if (!rankLive()) return; const p = Profile.v, v = Math.max(TIERS[tierAt(p.rp)][1], p.rp - RANK_QUIT); RK.done = Net.M.id; Profile.set({ ...p, rp: v, rt: Date.now(), rs: 0, rg: p.rg + 1 }); toast(`中途离开，段位分-${p.rp - v}`); }
function rankResult() {
  const R = RK.res, A = segOf(R.a), B = segOf(R.v), d = R.v - R.a, up = B.t > A.t || B.t === A.t && !B.top && Math.floor(R.v * 1) > R.a && B.n !== A.n; RK.show = { ...R, B, up, t: T, from: up || d < 0 && B.n !== A.n ? 0 : A.bar };
  setText('rkR1', up ? '升段了！' : R.rk === 1 ? '第一名！' : `第${Math.min(R.rk, R.cnt)}名`); setText('rkRN', B.n); starEl($('rkRS'), B); $('rkRB').style.width = B.bar * 100 + '%';
  setText('rkRP', [`段位分${d < 0 ? '' : '+'}${d}，现在${R.v}分`, R.ex ? `${R.rs}连胜多加${R.ex}分` : '', R.cap ? '只打电脑最多升到黄金，和真人打才能再往上' : d === 0 && !R.cap ? '大段不会掉，这局没扣分' : '', R.fr >= 0 ? `拿到头像框“${TIERS[R.fr][0]}框”，去装扮里戴上` : ''].filter(Boolean).join('。')); setText('rkRG', '再排一局');
  $('rkR').hidden = false; Sfx.play(up || d > 0 ? 'win' : 'ko');
}
function rankDraw() {   // 每帧：该弹结果就弹，画动的图标
  if (screen === 'menu' && [10, 15, 16].includes(Profile.v.lk[1]) && Math.floor(T * 20) !== RK.ft) { RK.ft = Math.floor(T * 20); meFace(1); }
  if (RK.res) { if (screen === 'menu' || Net.M?.ph === 'wait') { const d = RK.res.v - RK.res.a; toast(`段位分${d < 0 ? '' : '+'}${d}`); RK.res = null; } else if (screen === 'duel' ? T - duelT0 > duelLen() + 1.6 : Date.now() - RK.res.at > 2200) { rankResult(); RK.res = null; } }
  if (!$('rkR').hidden) { if (screen === 'menu' || Net.M?.ph === 'wait') $('rkR').hidden = true; else { const s = RK.show; if (!ECO || !(Math.floor(T * 30) % 2)) { const cn = $('rkRK'); icon(cn, (q, w, h) => { const z = Math.min(1, (T - s.t) * 4), k = z < 1 ? 1.6 - z * .6 : 1 + Math.sin(T * 2.5) * .02; if (s.v >= s.a) rays(q, w / 2, h / 2, w * .55, 12, s.up ? 'rgba(255,190,40,.55)' : 'rgba(255,210,63,.3)', T * .6); q.translate(w / 2, h / 2); q.scale(k * 1.5, k * 1.5); tierArt(q, s.B.t); }); } } }
  if (!$('rank').hidden && screen === 'menu') { const k = $('rkLive'); if (k?.isConnected && (!ECO || !(Math.floor(T * 30) % 2))) icon(k, (q, w, h) => { const s = h / 112; q.translate(w / 2, h / 2); q.scale(s, s); ell(q, '#cdb8ff', 0, 0, 0, 33, 33); q.save(); q.beginPath(); q.arc(0, 0, 33, 0, TAU); q.clip(); q.translate(0, 5); q.scale(.62, .62); drawHead(q, hero, 'happy'); q.restore(); drawRing(q, 16, 0, 0, 35); }); }
}
$('rkRX').onclick = () => { $('rkR').hidden = true; };
$('rkRG').onclick = () => { $('rkR').hidden = true; if (Net.host && Net.M) { Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', res: null, bm: null, py: null, pl: [], rl: RANK_WAIT }; bots = {}; RK.end = 0; onM(Net.M); } else { leave(); rankGo(); } };
/* ---------- 匹配 ---------- */
const rankMd = () => { const a = rankPool(); return a[rnd(a.length)]; };
const rankRooms = () => Net.openRooms().filter(r => r.k && r.c !== Net.code).sort((a, b) => Math.abs(a.p - Profile.v.rp) - Math.abs(b.p - Profile.v.rp) || b.n - a.n);
function rankOwn(s = RANK_WAIT) { Net.M = { ...Net.M, rk: 1, md: rankMd(), bn: 0, rl: s }; RK.end = Date.now() + s * 1000; dom(); push(); }
async function rankGo() {
  if (busy) return; $('rank').hidden = true; RK.seeking = Date.now();
  if (Net.status !== 'on') { solo = true; Net.solo(); Net.M = { ...newM(1), rk: 1, md: rankMd(), rl: 3 }; RK.end = Date.now() + 3000; key = ''; onM(Net.M); return dom(); }
  for (const r of rankRooms().slice(0, 2)) { await enter(r.c, false); if (screen === 'wait' && Net.M?.rk) return; if (screen !== 'menu') leave(); }
  await enter(code4(), 'new'); if (screen === 'wait' && Net.host) rankOwn();
}
setInterval(() => {   // 房主：倒计时、和别的空桌并桌、开打
  const M = Net.M; if (screen !== 'wait' || !M?.rk || !Net.host || busy) return; if (!RK.end || RK.id !== M.id) { if (RK.id !== M.id) { RK.id = M.id; if (M.id) { Net.M = { ...M, md: rankMd(), bn: 0 }; RK.end = Date.now() + RANK_WAIT * 1000; } } RK.end ||= Date.now() + clamp(+M.rl || RANK_WAIT, 1, RANK_WAIT) * 1000; }
  const n = people().length; if (n >= RANK_N) RK.end = Math.min(RK.end, Date.now() + 3000); const l = Math.max(0, Math.ceil((RK.end - Date.now()) / 1000));
  if (!solo && n < 2 && l > 2) { const r = rankRooms().find(r => r.n > 1 || r.c < Net.code); if (r) { Net.leave(); return enter(r.c, false).then(() => { if (screen === 'wait' && Net.M?.rk) return; leave(); rankGo(); }); } }
  if (l !== Net.M.rl) { Net.M = { ...Net.M, rl: l }; dom(); push(); } if (l <= 0) { RK.end = 0; Net.M = { ...Net.M, bn: Math.max(0, RANK_N - n) }; startMatch(); }
}, 300);
function rankWait(M) {
  $('wait').classList.toggle('rkw', !!M.rk); $('rkW').hidden = !M.rk; if (!M.rk) return; const n = people().length, l = clamp(M.rl | 0, 0, 99); setText('rkW1', `找到${n}人，满${RANK_N}人开打`); $('rkWB').style.width = (1 - l / RANK_WAIT) * 100 + '%'; setText('rkW2', `这局打${mode().n}：${mode().d}。${l}秒后开始，缺的人由电脑补上。`);
}
$('rkWX').onclick = leave;
function rankOpen() { $('rank').hidden = false; rankUI(); }
function rankUI() {
  const p = Profile.v, draw = [], cv$ = f => { const k = document.createElement('canvas'); draw.push(() => f(k)); return k; }, m = tag('div', null, 'rkm'), out = []; for (const i of rankPool()) m.append(tag('span', MODES[i].n));
  out.push(rankCard({ ...p, rp: rpNow(p) , sea: seaNo() }, cv$), tag('h3', '今天的排位模式，每局抽一种'), m, tag('p', `${RANK_N}人一局，等${RANK_WAIT}秒，缺人补电脑。名次越靠前分越多，连胜每局再多3到10分。中途离开扣${RANK_QUIT}分。只打电脑最多升到黄金。S${seaOf(seaNo())}赛季还剩${seaLeft()}天。`));
  const f = tag('div', null, 'rkf'), live = tag('div', null, 'rkl'), lk = document.createElement('canvas'); lk.id = 'rkLive'; TIERS.forEach((x, i) => { if (i > 6) return; const e = tag('div', null, p.rh >= i && (i || p.rg || p.rh) ? '' : 'no'); e.append(cv$(k => icon(k, (q, w, h) => { const s = w / 92; q.translate(w / 2, h / 2); q.scale(s, s); ell(q, '#e6dcf4', 0, 0, 0, 33, 33); drawRing(q, RING_OF[i], 0, 0, 35, 1.2); })), tag('span', x[0])); f.append(e); }); live.append(lk, tag('span', '传说框，2000分解锁'));
  out.push(tag('h3', '到过哪个段位，就送哪个头像框'), tag('div', null, 'rkfs')); out.at(-1).append(f, live); $('rankB').replaceChildren(...out); requestAnimationFrame(() => draw.forEach(f => f()));
}
$('rankBtn').onclick = rankOpen; $('rankX').onclick = () => { $('rank').hidden = true; }; $('rankGoB').onclick = () => { Sfx.play('go'); rankGo(); };
/* ---------- 主页面 ---------- */
const ART = {
  quick: q => { for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.translate(-20, 22); q.rotate(-.85); q.scale(.78, .78); drawMallet(q, s > 0 ? 0 : 1); q.restore(); } burst(q, 0, -8, 11, '', '#fff'); },
  coopBtn: q => { box(q, '#fffaf0', 3.5, -26, -8, 52, 32, 3); box(q, '#a5673a', 3.5, -30, 8, 60, 17, 3); ell(q, '#ffcf3f', 3, 0, 0, 8, 8); for (let i = 0; i < 5; i++) shape(q, i % 2 ? '#fff' : '#e8372c', 3, k => { const x = -32 + i * 12.8; k.moveTo(x, -26); k.lineTo(x + 12.8, -26); k.lineTo(x + 12.8, -8); k.quadraticCurveTo(x + 6.4, 0, x, -8); k.closePath(); }); },
  solo: q => { q.translate(6, 4); q.scale(.33, .33); drawAnvil(q); q.translate(-20, -40); q.rotate(-.6); q.scale(1.3, 1.3); drawMallet(q, 0); },
  tower: q => { [[24, 44, 16], [8, 34, 16], [-8, 24, 16]].forEach(([y, w, h], i) => { box(q, ['#8a5cff', '#a98bff', '#cbb0ff'][i], 3.5, -w / 2, y - h / 2, w, h, 2); box(q, '#ffe27a', 2, -4, y - 5, 8, 10, 2); }); poly(q, '#e8372c', 3.5, [[-18, -16], [0, -34], [18, -16]]); },
  roomBtn: q => { box(q, '#a5673a', 4, -18, -26, 36, 54, 4); box(q, '#ffdf9e', 3, -11, -19, 22, 18, 2); ell(q, '#ffd23f', 2.5, 10, 8, 4, 4); box(q, '#6b4030', 3, -26, 24, 52, 7, 2); },
  play: q => { q.save(); q.translate(-20, 18); q.rotate(-.7); q.scale(.85, .85); drawMallet(q, 0); q.restore(); burst(q, 25, 14, 9, '', '#ff8a2b'); },
  task: q => { box(q, '#a5673a', 4, -21, -24, 42, 52, 5); box(q, '#fff', 2, -15, -16, 30, 39, 2); box(q, '#c9d4e2', 3, -9, -29, 18, 10, 3); for (const y of [-6, 5, 16]) { ell(q, y < 10 ? '#1fa99a' : '#e6dcdf', 0, -8, y, 4, 4); box(q, '#8d7a92', 0, -1, y - 2, 13, 4, 1); } },
  hub: q => { box(q, '#e8372c', 4, -24, -6, 48, 32, 4); box(q, '#ff6b5a', 4, -28, -16, 56, 13, 4); box(q, '#ffd23f', 3, -5, -16, 10, 42, 0); for (const s of [-1, 1]) ell(q, '#ffd23f', 3.5, s * 10, -22, 9, 6, s * -.4); },
  pals: q => { for (const [x, y, z, i] of [[13, -4, .42, (hero + 2) % 6], [-12, 5, .52, (hero + 4) % 6]]) { q.save(); q.translate(x, y); q.scale(z, z); drawHead(q, i, 'happy'); q.restore(); } },
  den: q => { q.scale(.92, .92); goodOn(q, GK.chest, -9, 4, 1); goodOn(q, GK.sock, 18, -10, .62); goodOn(q, GK.w5, 20, 14, .6); },
  fun: q => { mxGem(q, { k: 0, s: 0 }, -17, 12, 30); mxGem(q, { k: 3, s: 0 }, 17, 12, 30); q.save(); q.translate(0, -10); q.rotate(.1); fpCard(q, 0, 0, 27, 35, GK.crown); q.restore(); },
  fly: q => { q.save(); q.translate(-2, 8); q.rotate(-.16); box(q, '#fbf3df', 3.5, -25, -21, 50, 42, 4); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) box(q, FYC[(i + j * 2) % 4][0], 0, -21 + i * 11, -17 + j * 12, 9, 10, 2); q.restore(); fyPlane(q, 7, -9, 40, FYC[0][0], hero, { face: 'happy', rot: .12 }); },
  mom: q => { box(q, '#fff', 4, -27, -21, 54, 44, 6); box(q, '#7ddcff', 0, -21, -15, 42, 32, 2); ell(q, '#ffd23f', 2.5, 11, -6, 5.5, 5.5); poly(q, '#5fae52', 3, [[-21, 17], [-6, -4], [4, 8], [10, 2], [21, 17]]); ell(q, '#ff5f8f', 3, 21, -20, 7, 7); ell(q, '#ff5f8f', 3, 31, -20, 7, 7); poly(q, '#ff5f8f', 3, [[15, -17], [37, -17], [26, -4]]); box(q, '#ff5f8f', 0, 18, -23, 16, 7, 3); },
  guild: q => { box(q, '#a5673a', 3.5, -24, -32, 6, 62, 2); shape(q, '#1fa99a', 4, k => { k.moveTo(-18, -28); k.lineTo(26, -28); k.lineTo(26, 14); k.lineTo(4, 4); k.lineTo(-18, 14); k.closePath(); }); q.save(); q.translate(-8, 0); q.rotate(-.75); q.scale(.42, .42); drawMallet(q, 3); q.restore(); },
  me: q => { q.translate(0, 4); q.scale(.68, .68); drawHead(q, hero, 'happy'); hatOn(q, hero, Profile.v.lk[2]); }
};
const artOn = (cn, k) => { if (cn.clientWidth) icon(cn, (q, w, h) => { const s = Math.min(w / 72, h / 68); q.translate(w / 2, h / 2); q.scale(s, s); q.lineJoin = 'round'; ART[k](q); }); };
let menuPg = 0;
function meFace(top) {   // 左上角和“我的”：玩家自己的头像，带着头像框；没登录就用选中的角色
  if (screen !== 'menu') return; const f = Cloud.token ? Cloud.get('face') : `p:${hero}:0:0`, n = Cloud.token ? Cloud.name : '', r = Profile.v.lk[1]; for (const k of top ? [$('meBtn').firstElementChild] : [$('meBtn').firstElementChild, $('nav').lastElementChild.firstElementChild]) if (k.clientWidth) drawFace(k, f, n, r);
}
function menuUI() {   // 顶栏、排位卡片、图标
  const p = Profile.v, L = Me.level(), q = segOf(rpNow(p)); setText('hudL', `${L.n}级 ${L.title}`); $('hudB').style.width = L.now / L.need * 100 + '%'; setText('coinN', String(coins(p)));
  setText('rkS', `S${seaOf(seaNo())}赛季排位赛`); setText('rkN', q.n); setText('rkH', `历史最高 ${segOf(p.rb).n}`); starEl($('rkSt'), q);
  requestAnimationFrame(() => { if (screen !== 'menu') return; for (const k of ['quick', 'coopBtn', 'solo', 'tower', 'roomBtn']) artOn($(k).firstElementChild, k); [...$('nav').children].forEach((b, i) => i < 5 && artOn(b.firstElementChild, ['play', 'task', 'hub', 'pals', 'guild', 'me'][i])); meFace(); if ($('denBtn').clientWidth) artOn($('denBtn').firstElementChild, typeof TV === 'undefined' ? 'den' : 'fun'), typeof FYC !== 'undefined' && artOn($('flyBtn').firstElementChild, 'fly'); if ($('momBtn').clientWidth) artOn($('momBtn').firstElementChild, 'mom'); if ($('rankBtn').clientWidth) drawTier($('rankBtn').firstElementChild, q.t); if ($('coinB').clientWidth) icon($('coinB').firstElementChild, (q, w, h) => { ell(q, '#ffcf3f', 3, w / 2, h / 2, 11, 11); text(q, '币', w / 2, h / 2, 12, '#8a4a00', { line: 0 }); }); });
}
function menuGo(p) { menuPg = p; document.activeElement?.blur(); $('menu').dataset.p = p; $('menu').scrollTop = 0; for (const b of $('nav').querySelectorAll('[data-p]')) { b.className = +b.dataset.p === p ? 'on' : ''; b.setAttribute('aria-pressed', +b.dataset.p === p); } shelf(); home(); if (Cloud.token && typeof meUI === 'function') meUI(); }
for (const b of $('nav').querySelectorAll('[data-p]')) b.onclick = () => { Sfx.play('tap'); menuGo(+b.dataset.p); };
$('roomBtn').onclick = () => { $('roomBox').hidden = false; }; $('roomX').onclick = () => { $('roomBox').hidden = true; };
$('meBtn').onclick = myHome; $('coinB').onclick = () => { myHome(); HT.tab = 3; homeUI(); };
// 昵称存在档案里，换设备也跟着；改它不会动登录用的玩家ID
function setNick(v) { v = clean(v); if (!v) { $('nick').value = clean(load('nick', '')) || Profile.v.nk || '无名铁匠'; return false; } $('nick').value = v; save('nick', v); Profile.set({ ...Profile.v, nk: v, nkAt: Date.now() }); push(); return true; }
function nickSync() { const p = Profile.v; if (p.nk) { if (document.activeElement !== $('nick') && $('nick').value !== p.nk) { $('nick').value = p.nk; save('nick', p.nk); } } else { const v = clean(load('nick', '')); if (v) Profile.set({ ...p, nk: v, nkAt: 1 }); } }
$('nmF').onsubmit = e => { e.preventDefault(); document.activeElement?.blur(); if (!setNick($('nmI').value)) return toast('昵称不能是空的'); $('nmPop').hidden = true; toast('昵称改好了'); homeUI(); }; $('nmX').onclick = () => { $('nmPop').hidden = true; };
$('nick').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
nickSync(); if (screen === 'menu') home();
