// 活动面板（签到、周任务、赛季、节日）、锦标赛、断线重连、新手教学、省电模式。规则在 plan.js。
/* ---------- 省电模式 ---------- */
const ecoUI = () => setText('ecoBtn', ECO ? '省电模式：开' : '省电模式：关');
function setEco(v) { ECO = v; save('eco', v ? '1' : ''); ecoUI(); toast(v ? '省电模式开了，画面会简单一些' : '省电模式关了'); }
$('ecoBtn').onclick = () => setEco(!ECO); ecoUI();
/* ---------- 模式分类 ---------- */
let mdTab = -1; const MDG = ['对战', '聚会', '合作', '翻货', '棋盘', '娱乐', '画画', '常用'];
function modeTabs(M) {
  const g = +$('modes').children[M.md | 0].dataset.g, cup = M.cup, run = cup && cup.r < CUP_N, n = people().length; if (!Net.host) mdTab = g; else if (modeTabs.rm !== Net.code + solo) mdTab = pkHall(M) ? g : PKT; else if (modeTabs.md !== M.md && !pkUI.keep) mdTab = g; pkUI.keep = 0; modeTabs.md = M.md; modeTabs.rm = Net.code + solo;
  $('mdTabs').hidden = run || !Net.host || pkHall(M); $('modes').hidden = run; [...$('mdTabs').children].forEach((b, i) => { b.className = i === mdTab ? 'on' : ''; b.setAttribute('aria-pressed', i === mdTab); });
  const best = pkFit(n); [...$('modes').children].forEach((b, i) => { b.hidden = +b.dataset.g !== mdTab || MODES[i].fest && !festOpen() && M.md !== i; b.dataset.b = best.includes(i) ? '1' : i > 32 ? '2' : ''; }); { const q = $('modes'), b = q.children[M.md | 0], k = M.md + '|' + mdTab; if (modeTabs.k !== k && !b.hidden && b.offsetHeight) { modeTabs.k = k; if (q.scrollHeight > q.clientHeight + 4) q.scrollTop = b.offsetTop - q.offsetTop - q.clientHeight / 2; } } pkUI(M, mdTab); cupUI(M);
}
$('mdTabs').replaceChildren(...MDG.map((n, i) => btn(n, '', () => { mdTab = i; Sfx.play('tap'); dom(); })));
/* ---------- 锦标赛 ---------- */
function cupRanks(M) {   // 这一场每个人的名次
  let k; if (M.res) return M.res.map(r => [r.id, r.rk === 9 ? M.res.length : r.rk]); const B = M.bm, P = M.py; if (B) k = id => id === B.win ? 1e9 : B.pt[id] * 10 + (B.out.includes(id) ? B.out.indexOf(id) / 10 : 0); else if (P) k = id => { const i = M.pl.indexOf(id); return P.win.includes(i) ? 1e6 : P.g === 3 ? P.x[i] : P.pt[i]; }; else return [];
  return M.pl.map(id => [id, 1 + M.pl.filter(o => k(o) > k(id)).length]);
}
function cupStep(M) {
  const q = tidyCup(M.cup); if (!q || q.r >= CUP_N) return M; for (const [id, rk] of cupRanks(M)) { const i = info(id), o = q.p[id]?.[0] || 0; q.p[id] = [o + (CUP_PT[rk - 1] || 0), i.nm, i.ch]; }
  q.r++; return { ...M, cup: q, md: q.r < CUP_N ? q.q[q.r] : 12 };
}
let cupSeen = 0;
function cupEnd(m) {
  const q = m.cup; if (!q || q.r < CUP_N || cupSeen === q.id) return; cupSeen = q.id; const me = q.p[Net.me]; if (!me) return; const win = me[0] === Math.max(...Object.values(q.p).map(x => x[0])), pay = win ? 80 : 20;
  Profile.set({ ...Profile.v, cups: Profile.v.cups + (win ? 1 : 0), bonus: Profile.v.bonus + pay }); Sfx.play(win ? 'win' : 'go'); spark(VW / 2, VH * .25, 50, '#ffe04a'); brag([win ? `锦标赛冠军！+${pay}币` : `锦标赛结束，+${pay}币`]);
}
function cupUI(M) {
  const q = M.cup, box = $('cupB'); box.hidden = !q; if (!q) return; const key = JSON.stringify([q, Net.host]); if (box.dataset.s === key) return; box.dataset.s = key; const done = q.r >= CUP_N, L = Object.entries(q.p).sort((a, b) => b[1][0] - a[1][0]), top = L[0]?.[1][0], out = [tag('b', done ? `冠军：${L.filter(x => x[1][0] === top).map(x => x[1][1]).join('、')}` : `锦标赛第${q.r + 1}场，共${CUP_N}场`)];
  const s = tag('div', null, 'cups'); q.q.forEach((m, i) => s.append(tag('span', MODES[m].n, i < q.r ? 'ok' : i === q.r ? 'on' : ''))); out.push(s); if (L.length) { const o = tag('ol'); L.forEach(([id, x]) => { const li = tag('li', null, id === Net.me ? 'me' : ''), k = document.createElement('canvas'); li.append(tag('i', String(1 + L.filter(y => y[1][0] > x[0]).length)), k, tag('span', x[1]), tag('b', `${x[0]}分`)); o.append(li); requestAnimationFrame(() => icon(k, (c2, w, h) => { c2.translate(w / 2, h * .62); c2.scale(h / 110, h / 110); drawHead(c2, x[2], done && x[0] === top ? 'happy' : 'ok'); })); }); out.push(o); }
  if (Net.host && !done) out.push(btn('不打了，结束锦标赛', 'lnk', () => { Net.M = { ...Net.M, cup: null, md: 12 }; dom(); push(); })); box.replaceChildren(...out);
}
/* ---------- 断线重连 ---------- */
const BACK_MS = 6e5;
const keepBack = code => save('back', JSON.stringify({ code, at: Date.now() })), dropBack = () => { save('back', ''); save('run', ''); };
const backInfo = () => { try { const b = JSON.parse(load('back', '') || 'null'); return b && /^\d{4}$/.test(b.code) && Date.now() - b.at < BACK_MS ? b : null; } catch (e) { return null; } };
let runAt = 0; function keepGame(now) { if (solo || !Net.room || !F || F.strike) return; if (!now && Date.now() - runAt < 400) return; runAt = Date.now(); try { localStorage.setItem('dd_run', JSON.stringify({ k: F.pub.k, me: Net.me, f: F })); } catch (e) {} }
function backGame(k) {   // 刷新或掉线后回来，接着用原来的胚子
  if (solo) return null; try { const o = JSON.parse(load('run', '') || 'null'); if (!o || o.k !== k || o.me !== Net.me || !Array.isArray(o.f?.items)) return null; toast('接上了，继续敲'); return { ...o.f, strike: null, ask: 0 }; } catch (e) { return null; }
}
const known = { code: '', m: new Map() };
function seeDrops() {   // 告诉大家谁掉线、谁回来
  if (!Net.mine.ord) return; if (known.code !== Net.code) { known.code = Net.code; known.m = new Map(); known.t = Date.now(); }
  const now = new Map(people().filter(p => p.id !== Net.me && p.p.nm).map(p => [p.id, clean(p.p.nm) || '玩家'])), play = Net.M && Net.M.ph !== 'wait', quiet = Date.now() - known.t < 4000 || Date.now() < Net.quiet;
  for (const [id, x] of known.m) if (!now.has(id) && x.on) { x.on = false; if (!quiet) toast(play ? `${x.n}断开了，回来会自动接上` : `${x.n}离开了房间`); }
  for (const [id, n] of now) { const x = known.m.get(id); if (!x) { if (!quiet) toast(`${n}进来了`); known.m.set(id, { n, on: true }); } else if (!x.on) { x.on = true; toast(`${n}回来了`); } }
}
const backBtn = () => { const b = screen === 'menu' && Net.status === 'on' && !busy && backInfo(); $('backB').hidden = !b; if (b) setText('backB', `回到刚才的房间${b.code}`); };
$('backB').onclick = () => { const b = backInfo(); if (b) enter(b.code, false).then(() => { if (screen === 'menu') { dropBack(); backBtn(); } }); };
/* ---------- 新手教学：自己的小画面，不影响正式对局 ---------- */
const TU = { s: -1, lv: 0, t: 0, hit: 0, sel: -1, face: 'ok', pend: null, pop: '', pt: 9, end: 0, items: [[0, 2], [1, 6], [4, 4]] };
const TSEQ = ['up', 'up', 'up', 'up', 'down', 'up', 'break'];
const TSAY = ['点“强化”敲一锤，成功就升1级', '真不错！继续敲，看看能到几级', '等级越高越容易失败。失败会退1级，也可能直接碎掉', '碎了！别怕，每局有10个胚子，换一个接着敲', '时间到，从剩下的里挑一件最满意的', '就它了！点“提交参赛”，等级高的人赢'];
function tutStart() { Object.assign(TU, { s: 0, lv: 0, n: 0, sel: -1, face: 'ok', pend: null, pt: 9, end: 0 }); save('tut', '1'); $('help').hidden = true; $('tut').hidden = false; tutUI(); }
function tutUI() {
  const s = TU.s, done = s === 6; setText('tutS', done ? `你赢了！${TU.pay ? `送你${TU.pay}装扮币，可以去主页换装扮` : '可以去打真的了'}` : TSAY[s]); setText('tutN', done ? '学会了' : `第${s < 4 ? 1 : s < 5 ? 2 : 3}步，共3步`);
  const b = $('tutB'); b.replaceChildren(...(s === 4 ? TU.items.map(([t, lv], i) => btn(`+${lv}${WNAME[t]}`, i === 1 ? 'y' : '', () => { if (i !== 1) return toast('等级最高的那件更容易赢'); TU.sel = i; TU.s = 5; Sfx.play('good'); tutUI(); })) : s === 3 ? [btn('换一个胚子', 'y', () => { TU.s = 4; TU.face = 'ok'; Sfx.play('tap'); tutUI(); })] : s === 5 ? [btn('提交参赛', 'y', () => { if (TU.end) return; TU.end = T; Sfx.play('go'); })] : done ? [btn('开始玩', 'r', tutClose)] : [btn('强化！', 'r', tutHit)]));
}
function tutHit() { if (TU.pend || TU.s > 2) return; TU.pend = TSEQ[TU.n++]; TU.hit = T; }
function tutClose() { $('tut').hidden = true; TU.s = -1; if (screen === 'menu') home(); }
$('tutX').onclick = tutClose; $('tutGo').onclick = tutStart;
function tutTick() {
  if (TU.pend && T - TU.hit > .35) {
    const r = TU.pend; TU.pend = null; TU.pt = 0; if (r === 'up') { TU.lv++; TU.pop = '叮！'; TU.face = 'happy'; Sfx.play('good'); } else if (r === 'down') { TU.lv--; TU.pop = '退级'; TU.face = 'hit'; Sfx.play('ko'); } else { TU.pop = '碎了'; TU.face = 'ko'; TU.s = 3; Sfx.play('crack'); }
    if (TU.s < 3) TU.s = TU.n > 3 ? 2 : 1; tutUI();
  }
  if (TU.end && TU.s === 5 && T - TU.end > 2.4) { TU.s = 6; TU.face = 'happy'; TU.pay = Profile.v.tut ? 0 : 60; if (TU.pay) Profile.set({ ...Profile.v, tut: 1, bonus: Profile.v.bonus + TU.pay }); Sfx.play('win'); tutUI(); }
}
function tutDraw() {
  if ($('tut').hidden || TU.s < 0) return; tutTick(); icon($('tutK'), (k, w, h) => {
    const s = h / 210, gy = h * .86, x = w / 2, p = T - TU.hit; k.lineJoin = 'round'; homeScene(k, w, h, 0, T);
    if (TU.s >= 4) {
      if (TU.s === 4) return TU.items.forEach(([t, lv], i) => { const X = w * (.2 + i * .3); box(k, i === 1 ? '#ffd23f' : '#fffaf0', 4, X - 42 * s, gy - 100 * s, 84 * s, 84 * s, 10); k.save(); k.translate(X - 34 * s, gy - 92 * s); weaponIcon(k, 68 * s, 68 * s, t, lv); k.restore(); text(k, `+${lv}`, X, gy - 116 * s, 26 * s, ELEMS[tierOf(lv)].c || '#fff'); });
      const e = TU.end ? T - TU.end : 0, n = Math.floor(Math.max(0, e - .5) / .25), L = [[w * .26, hero, 0, 6], [w * .74, (hero + 3) % 6, 2, 3]]; L.forEach(([X, ch, t, lv], i) => { const lost = i && n > lv; k.save(); k.translate(X, gy); k.scale(s * (i ? -1.05 : 1.05), s * 1.05); drawHero(k, ch, { t: T, ang: 0, face: TU.s === 6 ? i ? 'ko' : 'happy' : 'ok', w: lost ? null : [i ? 0 : 1, tierOf(lv)], ws: .8 }); k.restore(); text(k, TU.end ? '+' + Math.min(n, lv) : i ? '?' : '+6', X, 30 * s, 34 * s, i ? '#fff' : '#ffd23f'); text(k, i ? '电脑' : '你', X, gy + 13 * s, 16 * s); }); if (TU.s === 6) burst(k, w * .26, h * .36, 30 * s, '胜！'); else text(k, 'PK', x, h * .5, 34 * s, '#ffe04a'); return;
    }
    k.save(); k.translate(x - 78 * s, gy); k.scale(s * 1.25, s * 1.25); drawHero(k, hero, { t: T, ang: 0, face: TU.pend ? 'angry' : TU.face }); k.restore(); k.save(); k.translate(x + 30 * s, gy - 58 * s); k.scale(s * .8, s * .8); drawAnvil(k); if (TU.s < 3) { k.translate(-42, -20); drawWeapon(k, 0, tierOf(TU.lv), TU.pend && p > .2 ? .8 : 0); } k.restore();
    if (TU.s < 3) { k.save(); k.translate(x - 26 * s, gy - 88 * s); k.rotate(TU.pend ? swingAt(p) : -.9); k.scale(s, s); drawMallet(k, 0); k.restore(); text(k, '+' + TU.lv, x + 34 * s, 34 * s, 44 * s, ELEMS[tierOf(TU.lv)].c || '#fff'); }
    TU.pt += .016; if (TU.pt < .8) burst(k, x + 96 * s, gy - 100 * s, 30 * s * Math.min(1, TU.pt * 8), TU.pop, TU.pop === '叮！' ? '#ffe04a' : '#fff');
  });
}
/* ---------- 活动面板 ---------- */
const HB = { tab: 4, board: null, at: 0 };
const newDay = () => Profile.v.sd < dayNo();
const drawTier = (cn, t) => icon(cn, (q, w, h) => { const s = h / 80; q.translate(w / 2, h / 2); q.scale(s, s); tierArt(q, t); });
function tierArt(q, t) { const C = TIERS[Math.max(0, t)][2]; for (const d of [-1, 1]) for (let i = 0; i < Math.min(3, t); i++) { q.save(); q.scale(d, 1); poly(q, C, 3, [[18, 4 - i * 11], [36 - i * 2, -6 - i * 11], [20, -8 - i * 11]]); q.restore(); } shape(q, C, 4, k => { k.moveTo(-23, -26); k.quadraticCurveTo(0, -36, 23, -26); k.quadraticCurveTo(26, 14, 0, 33); k.quadraticCurveTo(-26, 14, -23, -26); k.closePath(); }); q.save(); q.rotate(-.8); q.scale(.62, .62); q.translate(-24, 0); drawMallet(q, Math.min(4, t)); q.restore(); if (t === 7) for (const x of [-26, 26]) burst(q, x, 24, 9, '', '#ffe04a'); if (t >= 5) { q.save(); q.translate(0, -30); crown(q, 0, 0, .5); q.restore(); } }
async function loadBoard() { if (!Cloud.token || Date.now() - HB.at < 6e4) return; HB.at = Date.now(); try { const r = await Cloud.call('board', { p_token: Cloud.token, p_sea: seaNo() }); HB.board = r.err ? null : r; } catch (e) { HB.board = null; } hubUI(); }
function hubUI() {
  if ($('hub').hidden) return; const p = Profile.v, box = $('hubB'), out = [], draw = [], cv$ = (f, cls) => { const k = document.createElement('canvas'); if (cls) k.className = cls; draw.push(() => f(k)); return k; }, top = box.scrollTop, bar = v => { const b = tag('div', null, 'bar'), i = tag('i'); i.style.width = clamp(v, 0, 1) * 100 + '%'; b.append(i); return b; };
  const rd = evReady(p); $('hubT').replaceChildren(...[['今日', 4, rd.day], ['签到', 0, rd.sign], ['周任务', 1], ['挑战', 5, rd.track], ['赛季', 2], ['节日', 3]].map(([n, i, dot]) => { const b = btn(n, i === HB.tab ? 'on' : '', () => hubTo(i)); b.setAttribute('aria-pressed', i === HB.tab); if (dot) b.append(tag('u')); return b; }));
  if (HB.tab === 4) evToday(p, out, cv$, bar); else if (HB.tab === 5) evTracks(p, out, bar); else
  if (HB.tab === 0) {
    const can = newDay(), live = p.sd >= dayNo() - 1, ss = live ? p.ss : 0, at = can ? ss % 7 : (ss - 1) % 7, g = tag('div', null, 'sign'); SIGN.forEach((v, i) => { const e = tag('div', null, i < at || !can && i === at ? 'ok' : i === at ? 'on' : ''); e.append(tag('small', `第${i + 1}天`), cv$(k => icon(k, (q, w, h) => { const n = i === 6 ? 3 : i > 3 ? 2 : 1; for (let j = 0; j < n; j++) ell(q, '#ffcf3f', 3, w / 2 + (j - (n - 1) / 2) * 12, h / 2 - j % 2 * 5, 11, 11); })), tag('b', String(v))); g.append(e); });
    out.push(tag('p', ss ? `已经连签${ss}天，累计签到${p.sn}天` : '每天来签到，断了从第1天重来，累计天数不会清掉。'), g); const b = btn(can ? `签到，领${SIGN[at]}装扮币` : '今天签过了，明天再来', 'r', () => { const v = Me.sign(); if (v) { Sfx.play('win'); toast(`签到成功，+${v}装扮币`); hubUI(); hubDot(); } }); b.disabled = !can; out.push(b);
    for (const [n, d, c, i] of [[7, '头饰“四叶草”', 3, 10], [30, '头像框“日月框”', 2, 11]]) { const e = tag('div', null, 'rw' + (p.sn >= n ? ' ok' : '')), t = tag('div'); t.append(tag('b', `累计签到${n}天`), tag('small', p.sn >= n ? `${d}已经送给你了，去装扮里戴上` : `送${d}，还差${n - p.sn}天`), bar(p.sn / n)); e.append(cv$(k => icon(k, (q, w, h) => dressTile(q, w, h, c, i, {}))), t); out.push(e); }
    evSign(p, out, bar);
  } else if (HB.tab === 1) {
    const v = p.wk === weekNo() ? p.wq : WEEK.map(() => 0); out.push(tag('p', `每完成一个得${WEEK_PAY}装扮币，全部完成再送${WEEK_ALL}。每周一刷新，还剩${7 - (dayNo() + 3) % 7}天。`)); WEEK.forEach(([n, g], i) => { const x = Math.min(v[i], g), e = tag('div', null, 'wk' + (x >= g ? ' ok' : '')); e.append(tag('span', n), tag('b', x >= g ? '已领' : `${x}/${g}`), bar(x / g)); out.push(e); });
  } else if (HB.tab === 2) {
    out.push(rankCard(p, cv$)); out.push(tag('p', `S${seaOf(seaNo())}赛季还剩${seaLeft()}天。只有排位赛算段位，到过的大段不会掉。换季时按段位送装扮币，分数留一半。`)); const go = btn('去打排位赛', 'r', () => { $('hub').hidden = true; rankOpen(); }); go.disabled = screen !== 'menu'; out.push(go);
    const f = tag('div', null, 'tiers'); TIERS.forEach((x, i) => { const q = tag('div', null, i <= p.rh ? '' : 'no'); q.append(cv$(k => drawTier(k, i)), tag('span', x[0])); f.append(q); }); out.push(f);
    const all = HB.board?.list?.length ? HB.board.list.map(x => ({ n: line(x.name, 12), v: num(x.rp), me: x.name === Cloud.name })) : [...(Pals.d?.list || []).map(x => ({ n: line(x.name, 12), q: Profile.tidy(x.p || {}) })).filter(x => x.q.sea === seaNo()).map(x => ({ n: x.n, v: x.q.rp })), { n: Cloud.name || nick(), v: p.rp, me: 1 }].sort((a, b) => b.v - a.v);
    out.push(tag('h3', HB.board?.list?.length ? '全服排行' : '好友排行')); const o = tag('ol', null, 'brd'); all.slice(0, 50).forEach(x => { const l = tag('li', null, x.me ? 'me' : ''); l.append(tag('i', String(1 + all.filter(y => y.v > x.v).length)), cv$(k => drawTier(k, tierAt(x.v))), tag('span', x.n), tag('b', segOf(x.v).n)); o.append(l); }); out.push(o); if (HB.board?.me && !all.some(x => x.me)) out.push(tag('p', `你现在排第${num(HB.board.me)}名`)); loadBoard();
  } else {
    const f = festNow(), e = tag('div', null, 'fest'); e.append(cv$(k => icon(k, (q, w, h) => { homeScene(q, w, h, [5, 7, 3, 1, 5, 6, 4][f ? f.i : 0], T); drawFx(q, FESTFX[f ? f.i : 7], w, h, T); text(q, festOpen() ? festName() : '节日赛', w / 2, h / 2, 34, '#ffd23f'); }))); out.push(e);
    if (f) { const n = p.fk === f.key ? p.fq : 0, got = p.fs >> f.i & 1 && n >= FEST_NEED; const w = tag('div', null, 'wk' + (got ? ' ok' : '')); w.append(tag('span', `节日赛打满${FEST_NEED}局`), tag('b', got ? '已领' : `${Math.min(n, FEST_NEED)}/${FEST_NEED}`), bar(n / FEST_NEED)); out.push(w, tag('p', `奖励${FESTS[f.i][3]}和100装扮币，还剩${f.left}天。`)); }
    else { let d = 1, nx = null; for (; d < 200 && !nx; d++) { const q = new Date(); q.setDate(q.getDate() + d); nx = festNow(q); } if (nx) out.push(tag('p', `下一个节日是${FESTS[nx.i][0]}，还有${d - 1}天，奖励${FESTS[nx.i][3]}。`)); }
    out.push(tag('p', MODES[13].h)); const b = btn(festOpen() ? '去打节日赛' : '周六周日再来', 'r', () => { $('hub').hidden = true; save('mode', 13); if (Net.status === 'on') enter(code4(), 'new'); else $('solo').click(); }); b.disabled = !festOpen() || screen !== 'menu'; out.push(b);
  }
  box.replaceChildren(...out); box.scrollTop = top; requestAnimationFrame(() => draw.forEach(f => f()));
}
const hubDot = () => { const r = evReady(Profile.v); $('hubDot').hidden = !(r.day || r.sign || r.track); };
$('hubBtn').onclick = () => { HB.tab = 4; $('hub').hidden = false; hubUI(); }; $('hubX').onclick = () => { $('hub').hidden = true; if (screen === 'menu') home(); };
/* ---------- 每秒看一眼 ---------- */
let ecoAsk = load('ecoask', ''), booted = 0;
setInterval(() => {
  if (document.hidden || document.readyState !== 'complete') return; booted++; if (Net.room && Net.code) keepBack(Net.code); if (F && screen === 'forge') keepGame(1); $('off').hidden = !(Net.room && Net.status !== 'on'); backBtn(); hubDot();
  const free = screen === 'menu' && !gated() && !/读取|请稍/.test(Cloud.state) && ['acct', 'help', 'hub', 'tut', 'frd', 'pro', 'invite'].every(x => $(x).hidden);
  if (free && booted > 2) { const s = Me.season(); if (s) brag([s]); if (!load('tut', '') && !Profile.v.tut && !Profile.v.hits && !Profile.v.games) tutStart(); }
  if (!ECO && !ecoAsk && booted > 8 && slow > 36) { ecoAsk = '1'; save('ecoask', '1'); toast('画面有点卡？点问号，打开省电模式'); }
}, 1000);
const moreDraw = () => { tutDraw(); rankDraw(); wheelDraw(); pkDraw(); skinLive(); momDraw(); };
