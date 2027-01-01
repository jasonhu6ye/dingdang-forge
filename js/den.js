// “翻个底朝天”的大厅和单人玩法：闯关、无尽、每日一翻、排行、奖励。规则和画面在 find.js，货堆和题目在 pile.js。
const DEN = { run: null, tab: clamp(+load('dtab', 0) | 0, 0, 3), from: 0, pick: [15, 19], ch: -1, rk: 0, all: 0, bd: {}, hit: 0 };
const DMULT = [[15, ['mail', 'glass']], [16, ['magnet', 'ingot']], [17, ['broom', 'keg']], [18, ['kite', 'horn']]], DCOOP = [[19, ['horn', 'p3']], [20, ['f0', 'w5']]], DICON = Object.fromEntries([...DMULT, ...DCOOP]);
const DTAP = [['黄圈', 0, '#ffe04a'], ['火花', 20, '#ff8a2b'], ['爱心', 60, '#ff5f8f'], ['金光', 120, '#ffcf3f']];   // 找到东西时的特效：名字、要几颗星
const isDen = md => md >= 15 && md <= 20, starSum = p => p.zs.reduce((a, v) => a + v, 0), lvOpen = (p, l) => l < 2 || p.zs[l - 2] > 0, lvNext = p => { const i = p.zs.findIndex(v => !v); return i < 0 ? 60 : i + 1; };
const dSec = ms => (ms / 1000).toFixed(1) + '秒', dBar = v => { const b = tag('div', null, 'bar'), i = tag('i'); i.style.width = clamp(v, 0, 1) * 100 + '%'; b.append(i); return b; };
const goodCv = (ids, cls) => { const k = document.createElement('canvas'); if (cls) k.className = cls; requestAnimationFrame(() => k.isConnected && icon(k, (q, w, h) => { const s = h / 66; if (ids[1]) goodOn(q, GK[ids[1]], w / 2 + 13 * s, h / 2 + 7 * s, s * .62); goodOn(q, GK[ids[0]], w / 2 - (ids[1] ? 9 : 0) * s, h / 2 - (ids[1] ? 4 : 0) * s, s * (ids[1] ? .82 : 1)); })); return k; };
/* ---------- 奖励 ---------- */
function fdPay(o) {   // 一局打完：累计找对多少、最高连击、零失误，推进任务和今日活动
  const p = Profile.v, n = { ...p, zt: p.zt + o.n, zc: Math.max(p.zc, o.mx), zp: p.zp + (o.pf || 0) }, had = MEDALS.map(m => m[4](p) >= m[5]), lk = drawRingOn(p), news = weekGo(p, n, [0, 0, 0, 0, 0, 0, o.n]), q = evDay(p).slice(); q[5]++; if (n.ad !== dayNo()) n.ac = 0; n.ad = dayNo(); n.aq = q; Object.assign(n, o.set || {}); n.bonus += o.pay || 0; if (o.n) guildHit(o.n);
  Profile.set(n); MEDALS.forEach((m, i) => { if (!had[i] && m[4](Profile.v) >= m[5]) news.push('获得成就：' + m[0]); }); if (!lk && drawRingOn(Profile.v)) news.push('拿到头像框“火眼金睛框”，去装扮里戴上'); hubDot(); return news;
}
const drawRingOn = p => p.zt >= 500;
/* ---------- 单人：出题、计时、结算 ---------- */
function denRun(m, l = 1) {
  const day = dayNo(), L = m === 'lv' ? fdLevel(l) : null, S = { m, L, l, over: 0, w: 0, ok: 0, day, qs: L ? L.qs : m === 'day' ? fdDaily(day) : null, max: L ? L.sec : 120, left: L ? L.sec : 65, used: 0, base: 0, t0: 0, bad: 9, seed: 1 + rnd(1e6) }; DEN.run = S; DEN.from = 1; solo = true; Net.solo(); key = '';
  const q = denQ(S, 1), P = { g: 6, o: q, r: 1, rs: S.qs?.length || 0, sn: 1, sd: q.seed, d: q.d, th: q.th, fe: -1, ph: 'ready', t: 2.4, pt: [0], gp: [0], dn: [0], pr: [0], out: [0], wr: [0], mx: [0], cd: [0], im: [0], tm: [0], cl: [], ce: [], en: 0, ek: 0, who: -1, hp: 0, hm: 0, ms: 0, cu: 0, sk: 0, sy: [], win: [], no: 1 };
  Net.M = { ...newM(1), id: 1 + rnd(1e6), ph: 'find', md: 15, bn: 0, pl: [Net.me], fd: P }; $('fMap').hidden = true; onM(Net.M);
}
function denQ(S, r) {
  if (S.qs) return S.qs[r - 1]; const ks = r < 4 ? [1, 2, 4] : r < 8 ? [1, 2, 3, 4, 9, 11, 14, 15, 18, 19] : FDK.slice(1).map((_, i) => i + 1), pool = ks.filter(k => k !== S.lk); S.lk = pool[fdRng(S.seed + r * 31)() * pool.length | 0];
  return { seed: S.seed + r * 7919, d: Math.min(10, .8 + r * .32), th: 1 + Math.floor((r - 1) / 5) % 6, fe: festNow()?.i ?? -1, kinds: [S.lk], rows: Math.min(92, 34 + r * 3), trap: r > 14 ? 2 : r > 5 ? 1 : 0, gold: 1 };
}
function denTick(dt) {
  const P = fdNow(), S = DEN.run, V = FV; if (!S || !V) return;
  if (S.over) { if (P.ph === 'show' && Date.now() > S.over) { P.ph = 'end'; denEnd(); } return; }
  if (P.ph === 'ready') { P.t -= dt; if (P.t <= 0) { P.ph = 'play'; S.t0 = Date.now(); } return; } if (P.ph !== 'play') return;
  if (V.done) { if (T - V.done < .6) return; S.ok++; if (S.m === 'end') denTime(6 + P.o.rows * .3); if (P.rs && P.r >= P.rs) return denStop(true); P.r++; const q = denQ(S, P.r); P.o = q; P.sn++; P.sd = q.seed; P.d = q.d; P.th = q.th; P.ph = 'ready'; P.t = S.m === 'day' ? 1.2 : 1.6; return; }
  if (S.m === 'day') S.used = S.base + (Date.now() - S.t0) / 1000; else { S.left -= dt; if (S.left <= 0) { S.left = 0; return denStop(false); } }
  if ((S.L?.boss || S.m === 'end' && P.r > 6) && (S.bad -= dt) <= 0 && !V.fx) { S.bad = S.L ? 9 + rnd(4) : 15 + rnd(6); const k = [0, 1, 2, 4, 5, 3][rnd(S.L && S.L.ch < 2 ? 3 : 6)]; toast(`${S.L ? '妖怪' : '老鼠'}使坏：${FDCARD[k][0]}`); fdFx(k); }
}
const denLeft = () => DEN.run ? DEN.run.m === 'day' ? DEN.run.used : DEN.run.left : 0;
const denTime = s => { const S = DEN.run; if (S && S.m !== 'day') S.left = Math.min(S.max, S.left + s); };
const denGood = () => { const S = DEN.run; if (S.m !== 'day') return denTime(1.5); if (FV.done) S.used = S.base = S.base + (Date.now() - S.t0) / 1000; };
function denBad(X, Y) { const S = DEN.run; S.w++; if (S.m === 'day') { S.base += 3; fdPop('+3秒', X, Y - 34, '#ff8d7a', 24); } else { S.left = Math.max(0, S.left - 4); fdPop('-4秒', X, Y - 34, '#ff8d7a', 24); } }
function denHint() {   // 第一关手把手圈出来；闯关里找了很久没找到也圈一下
  const S = DEN.run, V = FV; if (!S || S.over || S.m !== 'lv' || V.done || fdNow().ph !== 'play') return -1; const wait = S.l === 1 && V.found < 2 ? 2.5 : 22; if (T - V.last < wait) return -1; if (V.hk == null || fdTook(V.hk) || V.hsn !== V.sn) { V.hk = fdOpen()[0] ?? -1; V.hsn = V.sn; } return V.hk;
}
function denStop(win) { const S = DEN.run, P = fdNow(); S.win = win; S.over = Date.now() + (win ? 350 : 1900); FV.fx = null; P.ph = 'show'; if (!win) { Sfx.play('ko'); pops.push({ s: '时间到！', t: 0, big: 1, fill: '#ff8d7a' }); } fdHand(); findDom(); }
function denEnd() {
  const S = DEN.run, V = FV, p = Profile.v, set = {}, li = []; let pay = 0, st = 0, ttl = '', next = '再来一次', sh = null; const add = (a, b) => li.push([a, b]);
  if (S.m === 'lv') {
    if (S.win) { st = 1 + (S.w < 3 ? 1 : 0) + (S.left > S.max / 3 ? 1 : 0); const was = p.zs[S.l - 1], up = Math.max(0, st - was); pay = up * 15 + (S.L.boss && !was ? 40 : 0); if (up) set.zs = p.zs.map((v, i) => i === S.l - 1 ? st : v); ttl = S.L.boss ? `${FDCH[S.L.ch][0]}收拾干净了！` : `第${S.l}关通过！`; if (S.l < 60) next = '下一关'; add('剩余时间', `${Math.ceil(S.left)}秒${S.left > S.max / 3 ? '' : `，剩${Math.ceil(S.max / 3)}秒以上加一星`}`); add('点错', `${S.w}次${S.w < 3 ? '' : '，不超过2次加一星'}`); }
    else { ttl = '没找完，差一点'; add('找完', `${S.ok}单，共${S.qs.length}单`); add('点错', `${S.w}次，每次扣4秒`); }
  } else if (S.m === 'end') { const day = p.zr[0] === dayNo() ? p.zr[1] : 0, best = S.ok > p.ze; if (S.ok) { set.zr = [dayNo(), day + 1]; if (day < 3) pay = Math.min(60, S.ok * 3); } if (best) set.ze = S.ok; ttl = best ? `新纪录，${S.ok}单！` : `撑过${S.ok}单`; next = '再来一局'; add('最好成绩', `${Math.max(p.ze, S.ok)}单`); add('最高连击', `${V.mxAll}件`); add('点错', `${S.w}次`); if (S.ok && day >= 3) add('奖励', '今天的3次已经领完'); if (best) sh = `“翻个底朝天”无尽翻了${S.ok}单，来比一比！\n⟦e:${S.ok}⟧`; }
  else { const ms = Math.max(1000, Math.round(S.used * 1000)), first = p.zd[0] !== S.day; if (first) { set.zd = [S.day, ms]; pay = 30; } ttl = `用了${dSec(ms)}`; add('点错', `${S.w}次，每次加3秒`); add('今天的成绩', dSec(first ? ms : p.zd[1])); if (!first) add('说明', '只算每天第一次，这次是练习'); next = '再练一次'; sh = `今天的“每日一翻”我用了${dSec(first ? ms : p.zd[1])}，谁更快？\n⟦d:${first ? ms : p.zd[1]}⟧`; }
  $('fWin').textContent = ttl; $('fStars').hidden = S.m !== 'lv'; $('fStars').replaceChildren(...[1, 2, 3].map(v => tag('i', '★', st >= v ? 'on' : ''))); $('fList').replaceChildren(...li.map(([a, b]) => { const e = tag('div', null, 'fl'); e.append(tag('span', a), tag('b', b)); return e; })); setText('fPay', pay ? `+${pay}装扮币` : ''); setText('fAgain', next); $('fAgain').disabled = false; const s$ = $('fShare'); s$.hidden = !sh || !Cloud.token; s$.disabled = false; setText('fShare', '晒到朋友圈'); s$.onclick = async () => { s$.disabled = true; if (await momDo('add', { p_body: sh, p_pics: [] })) { setText('fShare', '晒好了'); Sfx.play('win'); } else s$.disabled = false; };
  $('fEnd').hidden = false; S.pay = pay; if (S.win || S.m !== 'lv') { Sfx.play('win'); spark(VW / 2, VH * .3, 50, '#ffe04a'); } brag(fdPay({ n: V.found, mx: V.mxAll, pf: V.perf, set, pay }));
}
function denAgain() { const S = DEN.run; if (!S) return leave(); denRun(S.m, S.m === 'lv' && S.win ? Math.min(60, S.l + 1) : S.l); }
/* ---------- 大厅 ---------- */
function denOpen(tab) { if (tab != null) DEN.tab = tab; DEN.from = 1; FLY.from = HUB.from = 0; FUN.run = null; DEN.run = null; show('den'); denUI(); }
function denClose() { DEN.from = 0; Sfx.play('tap'); show('menu'); lobbyUI(); }
const denTab = i => { DEN.tab = i; save('dtab', i); Sfx.play('tap'); denUI(); $('dBody').scrollTop = 0; };
async function denGo(md, how) {   // 开一桌：和电脑练、开房间、快速加入
  if (busy) return; DEN.from = 1; Sfx.play('go'); if (how === 'bot') { solo = true; Net.solo(); Net.M = { ...newM(1), md, bn: { 15: 3, 16: 3, 17: 5, 18: 3, 19: 1, 20: 1 }[md] }; key = ''; return startMatch(); }
  if (Net.status !== 'on') return toast('现在连不上联机，先和电脑练练'); const old = load('mode', 0); save('mode', md); const r = how === 'quick' && Net.openRooms().find(r => r.m === md && !r.k); try { await enter(r ? r.c : code4(), r ? true : 'new'); } finally { save('mode', old); }
  if (screen === 'wait' && how === 'quick' && !r) toast('还没人开这个，先等等，或加电脑开始');
}
function denUI() {
  if (screen !== 'den') return; const p = Profile.v, out = []; setText('dStar', `★${starSum(p)}`); setText('dCoin', `${coins(p)}币`); [...$('dTabs').children].forEach((b, i) => { b.className = i === DEN.tab ? 'on' : ''; b.setAttribute('aria-pressed', i === DEN.tab); });
  if (DEN.tab < 2) {
    const L = DEN.tab ? DCOOP : DMULT, md = DEN.pick[DEN.tab], g = tag('div', null, 'dg'); for (const [m, ic] of L) { const M = MODES[m], b = btn(null, 'dk' + (m === md ? ' on' : ''), () => { DEN.pick[DEN.tab] = m; Sfx.play('tap'); denUI(); }), t = tag('span'); b.setAttribute('aria-pressed', m === md); t.append(tag('b', M.n), tag('small', M.who)); b.append(goodCv(ic), t); g.append(b); } out.push(g);
    const s = tag('div', null, 'dsl'); s.append(tag('p', MODES[md].h)); const r = tag('div', null, 'row'), on = Net.status === 'on'; const a = btn('和电脑练', '', () => denGo(md, 'bot')), c$ = btn('开房间', 'y', () => denGo(md, 'make')), q = btn('快速加入', 'r', () => denGo(md, 'quick')); c$.disabled = q.disabled = !on; r.append(a, c$, q); s.append(r); out.push(s);
    const rs = on ? Net.openRooms().filter(r => isDen(r.m) && !r.k).slice(0, 4) : []; if (rs.length) { const d = tag('div', null, 'drm'); for (const x of rs) d.append(btn(`${clean(x.by) || '朋友'}的${MODES[x.m].n} ${x.n}/${capOf(x.m)}`, '', () => { DEN.from = 1; enter(x.c, false); })); out.push(d); }
  } else if (DEN.tab === 2) {
    const nx = lvNext(p), ch = Math.floor((nx - 1) / 10), a = btn(null, 'dbig', () => denMap()), t = tag('span'); t.append(tag('b', '闯关'), tag('small', starSum(p) === 180 ? '六十关全三星，仓库归你管' : `${FDCH[ch][0]}，第${nx}关`), dBar(starSum(p) / 180)); a.append(goodCv(['chest', 'lamp']), t, tag('em', `${starSum(p)}/180星`)); out.push(a);
    const e = btn(null, 'dbig', () => denRun('end')), et = tag('span'), left = p.zr[0] === dayNo() ? Math.max(0, 3 - p.zr[1]) : 3; et.append(tag('b', '无尽'), tag('small', `时间用完为止，今天还有${left}次奖励`)); e.append(goodCv(['clock', 'rocket']), et, tag('em', p.ze ? `最好${p.ze}单` : '还没玩过')); out.push(e);
    const done = p.zd[0] === dayNo(), d = btn(null, 'dbig', () => denRun('day')), dt = tag('span'); dt.append(tag('b', '每日一翻'), tag('small', '每天全服同一套题，只算第一次')); d.append(goodCv(['mail', 'medal' in GK ? 'medal' : 'crown']), dt, tag('em', done ? dSec(p.zd[1]) : '奖30币')); out.push(d);
  } else {
    const f = tag('div', null, 'dseg'), z = tag('div', null, 'dseg'); ['闯关星数', '无尽', '今日一翻'].forEach((n, i) => f.append(btn(n, i === DEN.rk ? 'on' : '', () => { DEN.rk = i; Sfx.play('tap'); denUI(); }))); ['好友', '全服'].forEach((n, i) => z.append(btn(n, i === DEN.all ? 'on' : '', () => { DEN.all = i; Sfx.play('tap'); denUI(); }))); out.push(f, z);
    const val = q => DEN.rk === 0 ? starSum(q) : DEN.rk === 1 ? q.ze : q.zd[0] === dayNo() ? q.zd[1] : 0, txt = v => DEN.rk === 0 ? `${v}星` : DEN.rk === 1 ? `${v}单` : dSec(v), kd = ['zs', 'ze', 'zd'][DEN.rk]; let L, msg = '';
    if (!DEN.all) L = [{ n: Cloud.name || nick(), v: val(p), me: 1 }, ...(Pals.d?.list || []).map(x => ({ n: line(x.name, 12), v: val(Profile.tidy(x.p || {})) }))]; else { const b = DEN.bd[kd]; if (!Cloud.token) msg = '登录以后才能看全服榜。'; else if (!b || Date.now() - b.at > 6e4 && !b.busy) denBoard(kd); L = (b?.list || []).map(x => ({ n: line(x.name, 12), v: num(x.v), me: line(x.name, 12) === Cloud.name })); if (b?.msg) msg = b.msg; else if (!L.length && !msg) msg = b && !b.busy ? '还没有人上榜，去当第一个。' : '正在读取…'; if (b?.me > 50) msg = `你现在排第${num(b.me)}名`; }
    L = L.filter(x => x.v > 0).sort((a, b) => DEN.rk === 2 ? a.v - b.v : b.v - a.v); if (!DEN.all && !L.length) msg = DEN.rk === 2 ? '今天还没有成绩，先去翻一次。' : '还没有成绩，先去玩一局。'; const o = tag('ol', null, 'brd'); L.slice(0, 50).forEach(x => { const l = tag('li', null, x.me ? 'me' : ''), k = document.createElement('canvas'); l.append(tag('i', String(1 + L.filter(y => DEN.rk === 2 ? y.v < x.v : y.v > x.v).length)), k, tag('span', x.n), tag('b', txt(x.v))); requestAnimationFrame(() => k.isConnected && drawFace(k, x.me ? Cloud.get('face') : Pals.faces.get(x.n)?.face, x.n)); o.append(l); }); if (L.length) out.push(o); if (msg) out.push(tag('p', msg, 'dmsg'));
  }
  $('dBody').replaceChildren(...out);
}
async function denBoard(k) { const b = DEN.bd[k] = { at: Date.now(), busy: 1, list: DEN.bd[k]?.list || [] }; try { const r = await svcErr('eyes', { p_kind: k, p_day: dayNo() }); if (r.err) b.msg = r.err === 'old' ? NEEDSQL : '没读到，稍后再试'; else { b.list = Array.isArray(r.list) ? r.list : []; b.me = num(r.me); } } catch (e) { b.msg = '连不上服务器，稍后再试'; } b.busy = 0; denUI(); }
function denMap(ch) {   // 关卡地图：一章一页，每章十关
  const p = Profile.v, nx = lvNext(p); DEN.ch = ch ?? (DEN.ch < 0 || $('fMap').hidden ? Math.floor((nx - 1) / 10) : DEN.ch); $('fMap').hidden = false; const c0 = DEN.ch, C = FDCH[c0], st = p.zs.slice(c0 * 10, c0 * 10 + 10).reduce((a, v) => a + v, 0); setText('fmT', C[0]); setText('fmS', `${st}/30星`); $('fMap').firstElementChild.style.setProperty('--c', C[1]);
  $('fmC').replaceChildren(...FDCH.map((x, i) => { const ok = lvOpen(p, i * 10 + 1), b = btn(String(i + 1), i === c0 ? 'on' : ok ? '' : 'no', () => { Sfx.play('tap'); denMap(i); }); b.setAttribute('aria-label', x[0] + (ok ? '' : '，还没打开')); return b; }));
  $('fmG').replaceChildren(...Array.from({ length: 10 }, (_, i) => { const l = c0 * 10 + i + 1, ok = lvOpen(p, l), v = p.zs[l - 1], b = btn(null, (i === 9 ? 'bos ' : '') + (ok ? l === nx ? 'now' : '' : 'no'), () => ok ? denRun('lv', l) : toast(`先过第${l - 1}关`)); b.append(i === 9 ? goodCv(['f' + c0 % 5]) : tag('b', String(l)), tag('small', v ? '★'.repeat(v) + '☆'.repeat(3 - v) : ok ? i === 9 ? '打妖怪' : '去翻' : '锁着')); b.setAttribute('aria-label', `第${l}关，${ok ? `${v}颗星` : '锁着'}`); return b; }));
  const nw = Object.entries(FDNEW).filter(([l]) => Math.ceil(l / 10) === c0 + 1).map(([, k]) => FDK[k]); setText('fmN', nw.length ? `这一章新题型：${nw.join('、')}` : c0 === 5 ? '最后一章，什么题都会来，妖怪还会使坏' : '老题型混着来，货更多');
}
function denHelp() { $('dRule').hidden = false; const r = load('norot', ''), t = clamp(+load('dtap', 0) | 0, 0, 3), s = starSum(Profile.v); $('dRot').textContent = `画面旋转：${r ? '关' : '开'}`; $('dTapB').replaceChildren(...DTAP.map(([n, need], i) => { const b = btn(s >= need ? n : `${n} ${need}星`, i === t ? 'on' : '', () => { save('dtap', i); Sfx.play('good'); denHelp(); }); b.disabled = s < need; return b; })); }
function drawDen(dt) {   // 半夜的仓库：架子、灯笼、一堆货，老鼠跑来跑去
  shelves('#17404a', '#0c2830', 14); glow(VW * .5, VH * .24, Math.max(VW, 420) * .7, 'rgba(255,196,92,.42)'); const r = $('dStage').getBoundingClientRect(), y = r.bottom - 6, s = clamp(r.height / 150, .42, 1.5), cx = VW / 2; c.save(); c.translate(cx, r.top - 6); c.rotate(Math.sin(T * 1.3) * .05); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -r.top); c.lineTo(0, 8 * s); c.stroke(); goodOn(c, GK.lamp, 0, 30 * s, s); c.restore();
  const W = Math.min(VW * .46, 230) / s; c.save(); c.translate(cx, y); c.scale(s, s); ell(c, 'rgba(0,0,0,.35)', 0, 0, 2, W, 12); const pile = [[-W * .72, -16, 'chest', .95], [W * .7, -17, 'keg', .9], [-W * .38, -13, 'melon', .85], [W * .36, -14, 'pot', .95], [-W * .1, -14, 'sock', .85], [W * .14, -15, 'gong', .9], [-W * .56, -48, 'w5', .8], [W * .52, -48, 'fish', .85], [W * .24, -46, 'slip', .8], [-W * .26, -44, 'book', .8]]; const q = Math.floor(T * 1.2) % pile.length; pile.forEach(([x, Y, id, z], i) => { const h = i === q ? Math.abs(Math.sin(T * 1.2 * Math.PI)) * 7 : 0; c.save(); c.translate(x, Y - h); c.rotate(((i * 37) % 9 - 4) * .07); goodOn(c, GK[id], 0, 0, z); c.restore(); });
  c.save(); c.translate(0, -34); drawHero(c, hero, { ht: Profile.v.lk[2], t: T, ang: -.4 + Math.sin(T * 5) * .12, face: 'happy', w: [5, 2], ws: .6 }); c.restore(); const m = (T * 46) % (W * 2 + 120) - W - 60; goodOn(c, GK.p3, m, 4 - Math.abs(Math.sin(T * 9)) * 5, .5); c.restore(); fx(dt);
}
/* ---------- 接到大厅的按钮上 ---------- */
$('dTabs').replaceChildren(...['对战', '合作', '单人', '排行'].map((n, i) => btn(n, '', () => denTab(i)))); $('denBtn').onclick = () => { Sfx.play('go'); denOpen(); }; $('dBack').onclick = denClose; $('dHelp').onclick = denHelp; $('dRX').onclick = () => { $('dRule').hidden = true; }; $('fmX').onclick = () => { $('fMap').hidden = true; denUI(); }; $('dRot').onclick = () => { save('norot', load('norot', '') ? '' : '1'); denHelp(); };
$('ncBtn').onclick = () => { if (!Net.host || Net.M?.ph !== 'wait') return; if (isHh(Net.M.md)) { Sfx.play('tap'); return hhOwnUI(); } Net.M = isFly(Net.M.md) ? { ...Net.M, mp: ((Net.M.mp | 0) + 1) % 3 } : { ...Net.M, nc: Net.M.nc ? 0 : 1 }; Sfx.play('tap'); dom(); push(); };
$('dKinds').replaceChildren(...FDK.slice(1).map(k => tag('span', k))); $('dCards').replaceChildren(...FDCARD.map(([n, d], i) => { const e = tag('div'), k = document.createElement('canvas'); e.append(k, tag('b', n), tag('small', d)); k.dataset.k = i; return e; }));
new MutationObserver(() => { if (!$('dRule').hidden) requestAnimationFrame(() => $('dCards').querySelectorAll('canvas').forEach(k => icon(k, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(h / 54, h / 54); fdFace(q, +k.dataset.k); }))); }).observe($('dRule'), { attributes: true, attributeFilter: ['hidden'] });
setInterval(() => { if (screen === 'den') { const s = JSON.stringify([Net.status, Net.status === 'on' ? Net.openRooms().filter(r => isDen(r.m)).map(r => [r.c, r.n]) : 0]); if (s !== DEN.sig) { DEN.sig = s; if (DEN.tab < 2) denUI(); } } }, 1200);
