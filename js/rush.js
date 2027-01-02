// 对战栏的十种新模式（33到42）的规则，接在 game.js 后面；game.js 里的锻造流程在几个地方来问这里。
// 模式标记：soul 碎了从头来，hill 占着第一计时，steal 连中3锤偷1级，all 所有胚子加起来，del 按单交货，blind 看不见等级，swap 定时换作品，storm 炉子一直变，lim 总锤数，team 红蓝两队
const TEAMC = ['#e8503c', '#2f86e0'], TEAMN = ['红队', '蓝队'], SWT = 25;
const STORM = [{ n: '旺火', d: '成功率+25%', hot: 25 }, { n: '护炉', d: '失败不会碎', safe: 1 }, { n: '爆火', d: '一半机会连升2级', crit: .5 }, { n: '冷炉', d: '成功率-20%', hot: -20 }, { n: '脆炉', d: '成功率+20%，失败必碎', hot: 20, dead: 1 }, { n: '猛火', d: '成功率-15%，敲中必升2级', hot: -15, crit: 1 }];
function stormNow(M, t, s) { const k = Math.floor(t / 12), at = j => { let v = (M.id >> 2) % 6; for (let i = 1; i <= j; i++) v = (v + 1 + (M.id >> i % 12) % 5) % 6; return v; }; return t < 0 || t >= s ? null : { ...STORM[at(Math.min(k, 30))], left: Math.ceil(Math.min(s, k * 12 + 12) - t) }; }
const R$n = () => Net.M?.res?.length || 0, big$ = () => { const m = mode(); return m.sum || m.all || m.hill || m.del; }, fmt$ = v => mode().hill ? v + '秒' : mode().del ? v + '分' : '+' + v;
const sumAll = a => a.reduce((x, y) => x + y.lv, 0), F$live = () => F.items.filter(i => !i.dead);
const score$ = () => { const m = mode(), L = F$live(); return m.sum ? sum3(L) : m.all ? sumAll(L) : m.hill || m.del ? Math.floor(F.hs || 0) : L.reduce((a, b) => Math.max(a, b.lv), -1); };
const duty = i => { const r = fdRng(Net.M.id * 31 + i * 7919)(); return clamp(3 + Math.floor(r * 3) + Math.floor(i / 2), 3, 9); }, dutyPay = v => v + (v > 6 ? 3 : 0);
const teamOf = i => i % 2, teamSum = t => Net.M.pl.reduce((a, id, i) => a + (teamOf(i) === t ? Math.max(0, stat(id)?.sub ? stat(id).sub[1] : stat(id)?.best || 0) : 0), 0);
function deliver() {   // 赶工赛：手上这件正好是单子要的等级，就交出去换新胚子
  if (!F || F.sub || F.strike) return; const it = F.items[F.sel], v = duty(F.dl || 0); if (it.lv !== v) return toast(`这单要正好+${v}`); const p = dutyPay(v); F.hs = (F.hs || 0) + p; F.dl = (F.dl || 0) + 1; F.items[F.sel] = { t: rnd(6), lv: 0, dead: false, id: `${Date.now().toString(36)}-d` }; $('tray').children[F.sel].dataset.s = ''; const o = F.items.findIndex(x => x.lv === duty(F.dl)); if (o >= 0) F.sel = o; else F.sel = F.items.reduce((a, x, i) => x.lv < duty(F.dl) && x.lv > (F.items[a].lv < duty(F.dl) ? F.items[a].lv : -1) ? i : a, F.sel);
  pops.push({ s: `+${p}分`, t: 0, big: 1, fill: '#a9f0c4', col: '#157a49' }); Sfx.play('win'); { const s = stagePos(); spark(s.x, s.y, 26, '#ffe04a'); } pubForge(); tray();
}
function swapMe() {   // 大挪移：拿到上家的作品
  const w = Net.M?.sw; if (!mode().swap || !w || !F || F.sub || F.strike || F.sw === w.n) return; F.sw = w.n; const g = w.g.find(x => x[0] === Net.me), L = F$live(); if (!g || !L.length) return; const it = L.reduce((a, b) => b.lv > a.lv ? b : a), was = it.lv; it.lv = clamp(g[3] | 0, 0, MAX); it.t = clamp(g[2] | 0, 0, 5); F.sel = F.items.indexOf(it); F.ask = 0; $('tray').children[F.sel].dataset.s = '';
  pops.push({ s: '换！', t: 0, big: 1, fill: '#d9b8ff', col: '#5a2f9e' }); Sfx.play(it.lv >= was ? 'perfect' : 'miss'); toast(`你的+${was}给了下家，拿到${info(g[1]).nm}的+${it.lv}`); pubForge(); tray();
}
function rushTick(dt, M) {   // 每0.2秒：擂主计时、换作品
  const m = mode(), left = (phaseEnd - Date.now()) / 1000;
  if (m.hill && left > 0) { const top = Math.max(1, ...M.pl.map(id => stat(id)?.sub ? 0 : stat(id)?.best || 0)); if (F && !F.sub && F.pub.best >= top) { F.hs = (F.hs || 0) + dt; } if (F && !F.sub) F.pub = { ...F.pub, hp: Math.floor(F.hs || 0) }; if (Net.host) for (const b of Object.values(bots)) if (!b.pub.sub) { if (b.pub.best >= top) b.hs = (b.hs || 0) + dt; b.pub = { ...b.pub, hp: Math.floor(b.hs || 0) }; } }
  if (m.swap) { const el = m.s - left, k = Math.floor(el / SWT); if (F && !F.sub) { const r = SWT - el % SWT; if (r < 5 && left > r + 6 && F.wn !== k) { F.wn = k; news = { s: '5秒后传给下家！', t: 0, bad: true }; Sfx.play('tick'); } }
    if (Net.host && k > (M.sw?.n || 0) && left > 6) { const a = M.pl.filter(id => { const s = stat(id); return s && !s.sub && s.best >= 0 && !gone(id); }), g = a.length > 1 ? a.map((id, i) => { const f = a[(i + a.length - 1) % a.length], s = stat(f); return [id, f, s.w, Math.max(0, s.best)]; }) : []; Net.M = { ...Net.M, sw: { n: k, g } }; for (const [to, , , lv] of g) { const b = bots[to]; if (b && b.items.length) { b.items[b.items.indexOf(Math.max(...b.items))] = lv; b.pub = { ...b.pub, best: botBest(b) }; } } } swapMe(); }
  if (m.lim && F && !F.sub && !F.strike && F.n >= m.lim) { toast(`${m.lim}锤用完了`); submit(true); }
}
function rushBot(b, dt, id, left) {   // 返回1就不走原来那套
  const m = mode(), put = (o = {}) => { b.pub = { ...b.pub, best: botBest(b), left: b.items.length, n: b.n, hp: Math.floor(b.hs || 0), ...o }; };
  if (m.hill || m.del) { if (left < .5) { put({ sub: [b.pub.w, Math.floor(b.hs || 0), Math.max(0, ...b.items)] }); return 1; } }
  if (m.lim && b.n >= m.lim) { put({ sub: [b.pub.w, botBest(b), Math.max(0, ...b.items)] }); return 1; }
  if (m.hill && Math.max(-1, ...b.items) >= b.goal + 3) return 1;
  if (m.del) { const v = duty(b.dl || 0); let i = b.items.indexOf(v); if (i >= 0) { b.hs = (b.hs || 0) + dutyPay(v); b.dl = (b.dl || 0) + 1; b.items[i] = 0; put(); return 1; } const o = b.items.filter(x => x < v); i = b.items.indexOf(o.length ? Math.max(...o) : Math.max(...b.items)); const x = roll(b.items[i], 0, b); b.n++; if (x === 'up') b.items[i]++; else if (x === 'down') b.items[i] = Math.max(0, b.items[i] - 1); else b.items[i] = 0; put(); return 1; }
  if (m.all) { if (left < 4) return 0; const t = Math.min(7, b.goal), o = b.items.filter(x => x < t); if (!o.length) { put({ sub: [b.pub.w, botBest(b), Math.max(0, ...b.items)] }); return 1; } const i = b.items.indexOf(Math.max(...o)), x = roll(b.items[i], 0, b); b.n++; if (x === 'up') b.items[i]++; else if (x === 'down') b.items[i]--; else b.items.splice(i, 1); put(b.items.length ? {} : { sub: [b.pub.w, -1, 0] }); return 1; }
  return 0;
}
const nbOf = (m, me) => m.md < 33 ? 0 : m.md === 35 ? F?.stl || 0 : m.md === 42 && me.rk !== 1 ? 0 : Math.max(0, me.lv);   // 挑战看的单局成绩
function rushRes(res) {   // 红蓝战：两队等级加起来比
  if (!mode().team) return; const s = [0, 1].map(t => res.reduce((a, r, i) => a + (teamOf(i) === t ? Math.max(0, r.lv) : 0), 0)); res.forEach((r, i) => { r.rk = s[teamOf(i)] >= s[1 - teamOf(i)] ? 1 : 2; });
}
function rushText(c, S, u, x, y, z) {   // 台子上的提示
  const m = mode(), on = Math.max(.8, u), put = (s, col = '#ffd23f') => text(c, s, x, y, 19 * on, col, { max: z }); if (F.sub) return m.team ? put(`红队+${teamSum(0)}，蓝队+${teamSum(1)}`) : 0;
  if (m.all) put(`全部加起来 +${score$()}`); else if (m.hill) { const top = Math.max(1, ...Net.M.pl.map(id => stat(id)?.sub ? 0 : stat(id)?.best || 0)), me = F.pub.best >= top; put(me ? `你是擂主，已占${Math.floor(F.hs || 0)}秒` : `超过+${top}就能抢擂，已占${Math.floor(F.hs || 0)}秒`, me ? '#a9f0c4' : '#ffd23f'); } else if (m.del) put(`这单要正好+${duty(F.dl || 0)}，下一单+${duty((F.dl || 0) + 1)}，已赚${F.hs || 0}分`); else if (m.lim) put(`还剩${Math.max(0, m.lim - F.n)}锤`); else if (m.swap) { const el = m.s - (phaseEnd - Date.now()) / 1000, r = Math.ceil(SWT - el % SWT); put(m.s - el > r + 6 ? `${r}秒后最好的一件传给下家` : '不再换了，敲到的都是你的', r < 6 ? '#ff8d7a' : '#ffd23f'); } else if (m.steal) put(`连中${F.cb % 3}/3，满3锤偷对手1级`); else if (m.team) put(`红队+${teamSum(0)}，蓝队+${teamSum(1)}，你是${TEAMN[teamOf(Net.M.pl.indexOf(Net.me))]}`); else if (m.soul) put('碎了回到+0，接着敲'); else if (m.blind) put('记住自己敲中了几锤');
}
