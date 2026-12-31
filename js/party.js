// 派对模式：见好就收、真假锤、拍卖会、淘汰赛。大家同时暗选，房主结算；选择放在自己的状态 pa 里，亮出来之前界面不显示。
const YSAY = ['稳了', '要碎了', '别信我', '快收手', '我还敢', '哎呀！'];
const YP = [0, 0, 96, 94, 92, 90, 87, 84, 81, 78, 75, 72, 70, 68, 66];   // 见好就收：从 +n 再敲一锤的成功率，失败必碎
const YH = [['稳锤', [85, 10, 5]], ['虚锤', [15, 70, 15]], ['猛锤', [30, 10, 60]]], YR = ['成功', '退级', '碎了'], YFOOL = [0, 0, 6, 4, 3, 3, 2];   // 真假锤：锤法的成、退、碎；每骗到一人得几分（按人数）
const YK = [['轻锤', 90, 1, 1], ['重锤', 65, 2, 2], ['拼命锤', 40, 4, 3]];   // 淘汰赛：成功率、成功升几级、失败退几级
const YTIME = [7, 10, 15, 8], yPot = lv => lv * (lv + 1) / 2, ySet = [0, 5, 10, 10];   // ySet：拍卖会里第2件、第3件同种武器的奖励
let YV = null, yBot = {}, ySig = '', yBid = 0;
const party = () => Net.M?.py, yName = i => bName(Net.M.pl[i]), yMe = () => Net.M.pl.indexOf(Net.me), yCnt = (z, w) => Math.floor(z / 10 ** w) % 10;
const yIn = (P, i) => P.g === 0 || P.g === 3 ? !P.x[i] : true;   // 这一步要不要他选
const yCan = (P, i) => yIn(P, i) || (P.g === 3 && P.x[i] > 0);   // 淘汰赛出局的人能当幽灵投票
const yScore = (P, i) => P.pt[i] + (P.g === 2 ? Math.floor(P.x[i] / 10) : 0);
/* ---------- 规则（只有房主运行） ---------- */
function partyStart() {
  const M = Net.M, pl = roster(M); if (pl.length < 2) return toast('至少要两个人，可以加电脑'); const n = pl.length, g = MODES[M.md].pg, z = v => pl.map(() => v);
  const used = new Set(pl.filter(i => !isBot(i)).map(i => info(i).ch)), free = [0, 1, 2, 3, 4, 5].filter(i => !used.has(i)).sort(() => Math.random() - .5);
  const P = { g, r: 0, rs: [5, n * (n < 4 ? 3 : 2), 8, n - 1][g], st: 0, ph: 'show', nx: 'round', t: 1.4, sn: 0, a: z(0), pt: z(0), x: z(g === 2 ? 100 : 0), z: z(g === 3 ? 3 : 0), u: z(0), v: z(-1), d: z(0), w: 0, lv: 0, lo: 0, hi: 0, who: rnd(n), res: 0, ev: 0, tb: 0, k: 0, win: [] };
  Net.M = { ...M, id: 1 + rnd(1e6), ph: 'party', pl, bc: M.cup?.r > 0 && M.bc.length ? M.bc : [...free, 0, 1, 2, 3, 4].slice(0, 5), left: 0, tw: 0, res: null, py: P }; bots = {}; yBot = {}; onM(Net.M);
}
const yHere = P => Net.M.pl.map((id, i) => i).filter(i => !gone(Net.M.pl[i]));
function yAsk(P) { P.ph = 'pick'; P.sn++; P.t = YTIME[P.g]; P.a = P.a.map(() => 0); yBot = {}; Net.M.pl.forEach((id, i) => { if (isBot(id)) yBot[i] = { t: .7 + Math.random() * 2.2 }; }); }
const yShow = (P, t, nx) => { P.ph = 'show'; P.t = t; P.nx = nx; P.ev++; };
function yRound(P) {
  const n = Net.M.pl.length; if (P.g === 3 ? P.x.filter(q => !q).length < 2 : P.r >= P.rs) return yEnd(P); P.r++; P.st = 0; P.v = P.v.map(() => -1); P.d = P.d.map(() => 0); P.w = rnd(6); P.res = 0;
  if (P.g === 0) { P.x = P.x.map(() => 0); P.lv = 2; P.who = (P.who + 1) % n; }
  if (P.g === 1) { let k = 0; do P.who = (P.who + 1) % n; while (gone(Net.M.pl[P.who]) && k++ < 6); P.lv = 3 + rnd(12); }
  if (P.g === 2) { P.w = rnd(3); P.k = P.r >= P.rs ? 2 : P.r % 3 ? 0 : 1; P.lo = P.k === 1 ? 1 : 2 + rnd(11); P.hi = P.k === 1 ? 20 : Math.min(20, P.lo + 2 + rnd(7)); P.lv = 0; P.who = -1; if (P.r > 1) P.x = P.x.map(q => q + 10); }
  if (P.g === 3) P.lv = P.x.filter(q => !q).length > 2 ? 3 : 4;   // 这里的 lv 是离淘汰还有几锤
  yAsk(P);
}
function yEnd(P) {
  if (P.g === 3) P.win = P.x.map((q, i) => q ? -1 : i).filter(i => i >= 0); else {
    const s = yHere(P).map(i => [yScore(P, i), i]), top = Math.max(...s.map(q => q[0])), w = s.filter(q => q[0] === top).map(q => q[1]); if (w.length > 1 && P.tb < 2 && yHere(P).length > 1) { P.tb++; P.rs++; return yRound(P); }   // 平分就加赛一回合，最多两次
    if (P.g === 2) { P.pt = P.pt.map((q, i) => yScore(P, i)); P.x = P.x.map(() => 0); } P.win = w; }
  P.ph = 'end';
}
function yPicks(P) {   // 收集大家的选择，没选的为 null
  return Net.M.pl.map((id, i) => { if (isBot(id)) return yBot[i]?.v ?? null; const a = id === Net.me ? YV?.pa : Net.players.get(id)?.p.pa; return Array.isArray(a) && a[1] === Net.M.id && a[2] === P.sn ? clamp(a[0] | 0, 0, 9999) : null; });
}
function yThink(P, i) {   // 电脑怎么选
  if (P.g === 0) { const lim = 5 + (i * 7 + P.r * 5 + Net.M.id) % 6; return P.lv >= lim || Math.random() < .05 ? P.lv < lim + 2 && !P.u[i] && Math.random() < .5 ? 2 : 1 : 0; }
  if (P.g === 1) return rnd(3);
  if (P.g === 2) { const v = ((P.lo + P.hi) / 2 + ySet[yCnt(P.z[i], P.w)]) * (1.4 + Math.random() * 2) * (P.r >= P.rs ? 2 : P.r >= P.rs - 1 ? 1.3 : 1); return Math.random() < .12 ? 0 : Math.min(P.x[i], Math.round(v)); }
  if (P.x[i]) return 5 + rnd(2); const al = P.z.filter((q, k) => !P.x[k]), lo = Math.min(...al), hi = Math.max(...al), me = P.z[i]; if (!P.u[i] && me < hi && Math.random() < .22) return 3; return me === lo ? (P.lv === 1 ? [1, 2, 1] : [1, 1, 0])[rnd(3)] : me === hi && hi > lo + 1 ? 0 : [0, 0, 1][rnd(3)];
}
function yResolve(P, got) {
  const n = Net.M.pl.length, all = [...Array(n).keys()], c0 = got.map((v, i) => v ?? [1, rnd(3), 0, 0][P.g]); P.d = P.d.map(() => 0); P.res = 0; P.st++; if (P.g === 0) c0.forEach((v, i) => { if (v === 2 && (P.u[i] || P.x[i])) c0[i] = 0; });
  if (P.g === 0) {
    const inn = all.filter(i => !P.x[i]), out = inn.filter(i => c0[i] === 1), go = inn.filter(i => c0[i] !== 1), k = P.r >= P.rs ? 2 : 1; P.v = P.v.map((q, i) => inn.includes(i) ? Math.min(2, c0[i]) : -1); for (const i of go) if (c0[i] === 2) P.u[i] = 1;
    for (const i of out) { P.x[i] = 1; P.d[i] = (yPot(P.lv) + (out.length === 1 ? 5 : 0)) * k; P.pt[i] += P.d[i]; }
    if (!go.length) { P.res = 3; return yShow(P, 3.2, 'round'); } P.who = go[P.st % go.length];
    if (Math.random() * 100 >= YP[P.lv]) { for (const i of go) { P.x[i] = 2; if (c0[i] === 2) { P.d[i] = Math.floor(yPot(P.lv) * k / 2); P.pt[i] += P.d[i]; } } P.res = 2; return yShow(P, 4, 'round'); }
    P.lv++; P.res = 1; if (P.lv >= 15) { for (const i of go) { P.x[i] = 1; P.d[i] = (yPot(15) + 10) * k; P.pt[i] += P.d[i]; } return yShow(P, 4, 'round'); } return yShow(P, 1.9, 'step');
  }
  if (P.g === 1) {
    const h = YH[c0[P.who] % 3][1], q = Math.random() * 100, R = q < h[0] ? 0 : q < h[0] + h[1] ? 1 : 2; let fool = 0; P.v = c0.map(v => v % 3); P.res = R;
    for (const i of all) if (i !== P.who && !gone(Net.M.pl[i])) { if (P.v[i] === R) P.d[i] = 5 + Math.min(3, P.z[i]++); else { P.z[i] = 0; fool++; } } const m = all.filter(i => i !== P.who && !gone(Net.M.pl[i])).length; P.d[P.who] = fool * YFOOL[n] + (fool === m && m > 1 ? 3 : 0);
    P.pt = P.pt.map((v, i) => v + P.d[i]); P.lv = R === 0 ? P.lv + 1 : R === 1 ? P.lv - 1 : P.lv; return yShow(P, 5, 'round');
  }
  if (P.g === 2) {
    P.v = c0.map((v, i) => Math.min(P.x[i], v)); const cnt = {}; for (const v of P.v) cnt[v] = (cnt[v] || 0) + 1; const ok = P.v.map((v, i) => [v, i]).filter(q => q[0] > 0 && cnt[q[0]] === 1).sort((a, b) => b[0] - a[0])[0];
    P.lv = P.lo + rnd(P.hi - P.lo + 1); P.res = P.v.some(v => v > 0 && cnt[v] > 1) ? 1 : 0; P.who = ok ? ok[1] : -1; if (ok) { const [v, i] = ok; P.x[i] -= v; P.d[i] = (P.lv + ySet[Math.min(3, yCnt(P.z[i], P.w))]) * (P.k === 2 ? 2 : 1); P.z[i] += 10 ** P.w; P.pt[i] += P.d[i]; } return yShow(P, 5, 'round');
  }
  const al = all.filter(i => !P.x[i]), was = [...P.z]; P.v = P.v.map((q, i) => al.includes(i) ? c0[i] === 3 && P.u[i] ? 0 : Math.min(3, c0[i]) : got[i] === 5 || got[i] === 6 ? got[i] : -1);
  for (const i of al) { const k = YK[P.v[i]]; if (k) P.z[i] = clamp(P.z[i] + (Math.random() * 100 < k[1] ? k[2] : -k[3]), 0, 20); }
  for (const i of al) if (P.v[i] === 3) { P.u[i] = 1; const o = al.filter(q => q !== i), t = Math.max(...o.map(q => P.z[q])), v = o.filter(q => P.z[q] === t), k = v[rnd(v.length)]; P.z[k] = Math.max(0, P.z[k] - 2); }
  const vote = P.v.filter(v => v === 5).length - P.v.filter(v => v === 6).length; P.k = 0;   // 幽灵投票
  if (vote) { const t = (vote > 0 ? Math.min : Math.max)(...al.map(i => P.z[i])), a = al.filter(i => P.z[i] === t), i = a[rnd(a.length)]; P.z[i] = clamp(P.z[i] + Math.sign(vote), 0, 20); P.k = vote > 0 ? 1 : 2; }
  P.d = P.z.map((v, i) => v - was[i] + 50); P.lv--; P.who = -1; if (P.lv > 0) return yShow(P, 2.6, 'step');
  const lo = Math.min(...al.map(i => P.z[i])), low = al.filter(i => P.z[i] === lo); if (low.length > 1 && P.st < 8) { P.lv = 1; P.res = 1; return yShow(P, 3, 'step'); }   // 最低的平级，再敲一锤
  P.who = low[rnd(low.length)]; P.x[P.who] = P.r; P.res = 2; yShow(P, 4, 'round');
}
const yPub = () => { Net.M = { ...Net.M, py: { ...Net.M.py } }; push(); partyDom(); };
function partyTick(dt) {   // 每0.2秒
  const P = party(); if (!P) return; if (Net.host && P.ph !== 'end') {
    P.t -= dt; if (yHere(P).length < 2 && P.r) { P.win = yHere(P); P.ph = 'end'; }
    else if (P.ph === 'pick') {
      for (const [i, b] of Object.entries(yBot)) if (b.v == null && (b.t -= dt) <= 0) b.v = yThink(P, +i);
      for (const [i, id] of Net.M.pl.entries()) if (isBot(id) && !yBot[i]) yBot[i] = { t: 1 };   // 刚接手当房主
      const got = yPicks(P); P.a = got.map(v => v == null ? 0 : 1); if (P.t <= -.3 || Net.M.pl.every((id, i) => got[i] != null || !yIn(P, i) || gone(id))) yResolve(P, got);
    } else if (P.t <= 0) P.nx === 'step' ? yAsk(P) : yRound(P);
    Net.M = { ...Net.M, py: { ...P } };
  }
  partyDom();
}
const packParty = P => ({ ...P, t: Math.max(0, Math.ceil(P.t)) });
function readParty(o, pl) {   // 校验别人发来的状态
  if (!o || typeof o !== 'object') return null; const N = (v, a, b) => clamp(Math.floor(Number(v) || 0), a, b), A = (v, a, b) => pl.map((_, i) => N(v?.[i], a, b)), n = pl.length;
  return { g: N(o.g, 0, 3), r: N(o.r, 0, 99), rs: N(o.rs, 1, 99), st: N(o.st, 0, 99), ph: ['pick', 'show', 'end'].includes(o.ph) ? o.ph : 'show', nx: o.nx === 'step' ? 'step' : 'round', t: N(o.t, 0, 30), sn: N(o.sn, 0, 1e5), a: A(o.a, 0, 1), pt: A(o.pt, 0, 1e5), x: A(o.x, 0, 1e4), z: A(o.z, 0, 1e4), u: A(o.u, 0, 9), v: A(o.v, -1, 1e4), d: A(o.d, 0, 1e4), w: N(o.w, 0, 5), lv: N(o.lv, 0, 20), lo: N(o.lo, 0, 20), hi: N(o.hi, 0, 20), who: N(o.who, -1, n - 1), res: N(o.res, 0, 9), ev: N(o.ev, 0, 1e5), tb: N(o.tb, 0, 2), k: N(o.k, 0, 2), win: (Array.isArray(o.win) ? o.win : []).slice(0, 6).map(v => N(v, 0, n - 1)) };
}
function yDo(v) { const P = party(), i = yMe(); if (!YV || P?.ph !== 'pick' || i < 0 || !yCan(P, i) || YV.pa?.[2] === P.sn && YV.pa[1] === Net.M.id) return; YV.pa = [v, Net.M.id, P.sn]; Sfx.play('good'); Net.host ? yPub() : (push(), partyDom()); }
/* ---------- 画面 ---------- */
function enterParty() { const P = party(); YV = { id: Net.M.id, ev: P.ev, r: -1, st: null, pa: null, be: YV?.be || [0, 0], se: {}, end: 0, shake: 0, old: P, face: {}, boom: 0, say: 0 }; F = SH = C = null; ySig = ''; yBid = 0; parts.length = pops.length = 0; news = null; $('ySays').hidden = $('yEnd').hidden = true; show('party'); Sfx.play('go'); partyDom(); }
function yBang(P) {   // 亮结果那一刻
  const V = YV, S = stagePos('yStage'), me = yMe(), hit = P.d[me] || 0, pop = (s, big, fill, col) => pops.push({ s, t: 0, big, fill, col }), tell = (s, bad) => news = { s, t: 0, bad }; V.old = P; V.st = null;
  const good = lv => { Sfx.play(lv >= 7 ? 'perfect' : 'good'); spark(S.x, S.y, 24, ELEMS[tierOf(lv)].c); }, crash = () => { V.boom = 1; V.shake = .5; Sfx.play('crack'); Sfx.play('boom'); shards(S.x, S.y, P.w, P.lv); spark(S.x, S.y - 20 * S.u, 40, '#ff7a2c'); };
  if (P.g === 0) {
    const o = P.v.map((v, i) => v === 1 ? i : -1).filter(i => i >= 0); if (P.res === 2) { crash(); pop('碎了！', 1, '#ff6a4a', '#5a0b14'); const sv = P.v.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0); tell(sv.length ? `${sv.length > 1 ? `${sv.length}人` : yName(sv[0])}护着敲，保住一半` : '还在敲的人，这回合都是0分', !sv.length); }
    else if (P.res === 3) { pop('都收了！', 1, '#a9f0c4', '#157a49'); Sfx.play('good'); } else { good(P.lv); pop(P.lv >= 15 ? '敲满了！' : `+${P.lv}！`, P.lv >= 8, '#ffe04a'); } if (o.length && P.res !== 2) tell(o.length === 1 ? `${yName(o[0])}独自收手，多拿5分` : `${o.length}人收手了`);
  } else if (P.g === 1) { if (P.res === 2) crash(); else if (P.res) Sfx.play('miss'); else good(P.lv); pop(YR[P.res] + '！', 1, ['#ffe04a', '#9fd3ff', '#ff6a4a'][P.res], ['', '#1b4fb0', '#5a0b14'][P.res] || undefined); tell(`${yName(P.who)}用的是${YH[P.v[P.who]][0]}`); }
  else if (P.g === 2) { if (P.who < 0) { pop('流拍！', 1, '#d9b8ff', '#5a2f9e'); Sfx.play('miss'); tell(P.res ? '最高的出价撞上了，没人拿到' : '没有人出价', 1); } else { good(P.lv); pop(`+${P.lv}！`, 1, '#ffe04a'); tell(`${yName(P.who)}花${P.v[P.who]}金币拍下，得${P.d[P.who]}分`); } }
  else { const d = P.d[me] - 50, on = me >= 0 && P.v[me] >= 0; if (on) { d > 0 ? good(P.z[me]) : Sfx.play('miss'); pop(P.v[me] === 3 ? '使坏！' : d > 0 ? `升${d}级` : d < 0 ? `退${-d}级` : '没变', 1, d > 0 ? '#ffe04a' : '#9fd3ff', d > 0 ? undefined : '#1b4fb0'); } if (P.res === 2) { tell(`${yName(P.who)}等级最低，出局`, 1); Sfx.play('hurt'); } else if (P.res === 1) tell('最低的平级，再敲一锤'); else if (P.k) tell(P.k === 1 ? '幽灵推了一把，最低的人升1级' : '幽灵绊了一脚，领先的人退1级'); }
  if (hit && P.g < 3) V.gain = [hit, T]; partyDom();
}
function drawParty(dt) {
  workshop(); const Q = party(), V = YV, S = stagePos('yStage'), u = S.u; if (!Q || !V) return; if (V.shake > 0) { V.shake -= dt; c.translate((Math.random() - .5) * 18, (Math.random() - .5) * 18); } furnace(S);
  if (Q.ev !== V.ev) { V.ev = Q.ev; if (Q.r) V.st = { t: 0 }; }
  let ham = -.9, heat = 0, wob = 0; const st = V.st, hold = Q.g === 2 ? .9 : Q.g === 1 || (Q.g === 0 && V.old.lv >= 6) ? .7 : .3;
  if (st) { st.t += dt; if (Q.g !== 2) { ham = swingAt(st.t); if (st.t >= HIT && !st.hit) { st.hit = 1; Sfx.play('fire'); Sfx.play('hit'); spark(S.x, S.y - 12 * u, 9, '#ffb52e'); } if (st.hit) { heat = .85; wob = Math.sin(st.t * 70) * 3.5; } } else { wob = Math.sin(st.t * 50) * 4; if (!st.hit) { st.hit = 1; Sfx.play('fire'); } } if (st.t > HIT + .1 + hold) yBang(Q); } else V.old = Q;
  const P = V.st ? { ...V.old, who: Q.who } : Q, me = yMe(), txt = (s, y, z, col) => text(c, s, S.x + 6 * u, S.top + y * u, z, col, { max: Math.min(VW - 20, 420) });
  if (Q.r !== V.r && !V.st && Q.ph === 'pick') { V.r = Q.r; V.boom = 0; yBid = 0; Sfx.play('go'); news = { s: Q.tb && Q.g < 3 && Q.r === Q.rs ? '最高分平分，加赛一回合' : Q.g === 1 ? `第${Q.r}回合，${yName(Q.who)}当铁匠` : Q.g === 0 && Q.r === Q.rs ? '最后一回合，积分双倍' : `第${Q.r}回合开始`, t: 0 }; }
  if (!Q.r) { text(c, MODES[8 + Q.g].n, S.x, S.top + S.h * .3, 40, '#ffd23f'); return fx(dt); }
  const f = V.st ? 'angry' : V.boom ? 'ko' : 'ok', z2 = 19 * Math.max(.8, u);
  if (P.g === 2) {   // 拍卖台
    const lv = P.lv || Math.round((P.lo + P.hi) / 2), own = Q.ph === 'show' && !V.st && Q.who >= 0; if (own) station(S, info(Net.M.pl[Q.who]).ch, { cur: { t: P.w, lv }, ham: -.9, face: 'happy' });
    else { box(c, '#8a3b2e', 5, S.x - 92 * u, S.y + 24 * u, 184 * u, 62 * u, 8); box(c, '#c9564a', 5, S.x - 106 * u, S.y + 8 * u, 212 * u, 24 * u, 8); c.save(); c.translate(S.x + wob, S.y - 34 * u + Math.sin(T * 2) * 5 * u); c.scale(u, u); glow(0, 0, 100, '#fff0a0aa'); c.translate(-62, 0); c.scale(1.45, 1.45); if (P.k === 1) { c.translate(43, 0); box(c, '#8a5a2b', 5, -46, -30, 92, 62, 8); box(c, '#ffcf3f', 4, -46, -8, 92, 12, 3); text(c, '?', 0, -2, 44, '#fff'); } else drawWeapon(c, P.w, tierOf(lv)); c.restore(); }
    txt(P.lv ? `+${P.lv}` : `+${P.lo}到+${P.hi}`, 34, 50 * u, ELEMS[tierOf(lv)].c); txt(P.lv ? WNAME[P.w] : P.k === 1 ? '神秘箱，可能是废铁也可能是神器' : P.k === 2 ? `压轴${WNAME[P.w]}，得分双倍` : `${WNAME[P.w]}，具体几级拍下才知道`, 74, z2, P.k ? '#ffd23f' : '#fff');
  } else if (P.g === 3) {
    const i = me >= 0 && !Q.x[me] || me >= 0 && Q.who === me && V.st ? me : P.z.reduce((a, v, k) => Q.x[k] ? a : a < 0 || v > P.z[a] ? k : a, -1), lv = P.z[Math.max(0, i)]; if (i >= 0) { station(S, info(Net.M.pl[i]).ch, { cur: { t: (i * 5 + Net.M.id) % 6, lv }, ham, heat, wob, face: V.st ? 'angry' : Q.ph === 'show' && Q.d[i] < 50 ? 'hit' : 'ok', mallet: i === me ? hammer() : 0 }); txt(`+${lv}`, 34, 58 * u, tierOf(lv) ? ELEMS[tierOf(lv)].c : '#fff'); txt(i === me ? '你的作品' : `${yName(i)}领先`, 74, z2, '#fff'); }
  } else {
    const h = Math.max(0, P.g === 0 && !V.st && Q.ph === 'pick' ? Q.x[Q.who] ? Q.x.findIndex(q => !q) : Q.who : Q.who); station(S, info(Net.M.pl[h]).ch, { cur: V.boom ? null : { t: P.w, lv: P.lv }, ham, heat, wob, face: f, mallet: h === me ? hammer() : 0 });
    if (!V.boom) { txt(`+${P.lv}`, 34, 58 * u, tierOf(P.lv) ? ELEMS[tierOf(P.lv)].c : '#fff'); txt(P.g ? `${yName(h)}在敲：${WNAME[P.w]}` : `现在值${yPot(P.lv) * (Q.r === Q.rs ? 2 : 1)}分`, 74, z2, P.g ? '#fff' : '#ffd23f'); }
  }
  if (V.gain && T - V.gain[1] < 2) text(c, `你得${V.gain[0]}分`, S.x - 6 * u, S.y - 74 * u - (T - V.gain[1]) * 16, 28 * Math.max(.8, u), '#a9f0c4');
  fx(dt); drawPops(dt, S.x + 92 * u, S.top + 116 * u, u); drawNews(dt, { ...S, h: S.h + 34 });
}
function ySeat(P, i, hide) {   // 座位卡的小字
  if (gone(Net.M.pl[i])) return '已离开'; const pick = P.ph === 'pick', w = P.a[i] ? '选好了' : '思考中', g = P.g; if (P.ph === 'end') return P.win.includes(i) ? '第一' : '';
  if (g === 0) return P.x[i] === 1 && !hide ? P.v[i] === 1 && !pick ? `收手+${P.d[i]}` : P.d[i] ? `敲满+${P.d[i]}` : '已收手' : hide ? '……' : P.x[i] === 2 ? P.d[i] ? `保住${P.d[i]}` : '碎了，0分' : pick ? w : P.v[i] === 2 ? '护着敲' : '继续敲';
  if (g === 1) return pick ? i === P.who ? '铁匠' : w : hide ? '……' : i === P.who ? `骗到${P.d[i]}分` : `猜${YR[P.v[i]]}${P.d[i] ? ` +${P.d[i]}` : ''}`;
  if (g === 2) return pick || hide ? `${P.x[i]}金币` : P.who === i ? `${P.v[i]}，拍下` : P.v[i] ? `出价${P.v[i]}` : '没出价';
  return hide ? '……' : P.x[i] && P.who !== i ? !pick && P.v[i] > 4 ? ['推一把', '绊一脚'][P.v[i] - 5] : `第${Net.M.pl.length + 1 - P.x[i]}名` : pick ? w : P.who === i ? '出局' : P.v[i] === 3 ? '使坏' : P.v[i] >= 0 ? `${YK[P.v[i]][0]}${P.d[i] >= 50 ? '+' : ''}${P.d[i] - 50}` : '';
}
function partyDom() {
  const M = Net.M, P = party(), V = YV; if (screen !== 'party' || !P || !V) return; const hide = P.ev !== V.ev || !!V.st, D = hide ? V.old : P, me = yMe(), pl = M.pl, mine = YV.pa && YV.pa[1] === M.id && YV.pa[2] === P.sn, can = P.ph === 'pick' && !hide && me >= 0 && yCan(P, me) && !mine, box = $('yRow');
  setText('yClock', P.ph === 'pick' ? String(Math.max(0, Math.ceil(P.t))) : P.ph === 'end' ? '结束' : MODES[8 + P.g].n); $('yClock').className = P.ph === 'pick' && P.t <= 3 ? 'hot' : ''; setText('yRound', P.ph === 'end' ? '比赛结束' : !P.r ? '准备' : P.g === 3 ? `还剩${D.x.filter(q => !q).length}人` : `第${P.r}回合，共${P.rs}回合`);
  const sig = M.id + pl.join(); if (ySig !== sig) { ySig = sig; box.style.setProperty('--n', pl.length > 4 ? 3 : pl.length); box.style.setProperty('--m', pl.length); box.replaceChildren(...pl.map((id, i) => { const d = tag('div', null, 'bp'), k = document.createElement('canvas'), t = tag('div'); t.append(tag('span', yName(i)), tag('b'), tag('small')); d.append(k, t); requestAnimationFrame(() => icon(k, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, id); })); return d; })); }
  const top = P.g === 3 ? Math.max(...D.z.map((v, i) => D.x[i] ? -1 : v)) : Math.max(1, ...D.pt);
  pl.forEach((id, i) => { const d = box.children[i], q = d.children[1].children, em = Net.players.get(id)?.p.be, e = id === Net.me ? V.be : Array.isArray(em) ? em : [0, 0]; if (e[0] !== (V.se[id]?.n || 0)) V.se[id] = { n: e[0], t: Date.now() }; const talk = e[0] && YSAY[e[1]] && Date.now() - V.se[id].t < 2600, val = P.g === 3 ? D.z[i] : D.pt[i], out = gone(id) || (P.g === 3 && D.x[i] > 0 && !(P.ph === 'show' && P.who === i));
    const cl = 'bp' + (P.g === 1 && i === P.who || P.g === 2 && !hide && P.ph === 'show' && i === P.who ? ' on' : P.ph === 'pick' && P.a[i] ? ' nx' : '') + (out ? ' off' : '') + (id === Net.me ? ' me' : '') + (P.r && val === top && !out && pl.some((_, k) => k !== i && (P.g === 3 ? D.x[k] || D.z[k] < top : D.pt[k] < top)) ? ' top' : ''), s = [P.g === 3 ? `+${val}` : `${val}分`, talk ? YSAY[e[1]] : ySeat(P, i, hide)]; if (d.className !== cl) d.className = cl; if (q[1].textContent !== s[0]) q[1].textContent = s[0]; if (q[2].textContent !== s[1]) q[2].textContent = s[1]; });
  const smith = P.g === 1 && P.who === me, ghost = P.g === 3 && me >= 0 && P.x[me] > 0; let tip = '', b = [];
  if (P.g === 0) { const k = P.r >= P.rs ? 2 : 1; tip = `再敲成功率${YP[P.lv] || 0}%，碎了这回合0分`; b = [['收手', `稳拿${yPot(P.lv) * k}分`, 1, 'y'], ['护着敲', P.u[me] ? '用过了' : `碎了保${Math.floor(yPot(P.lv) * k / 2)}分`, 2, ''], ['再敲', `成功值${yPot(P.lv + 1) * k}分`, 0, 'r']]; }
  else if (P.g === 1) { tip = smith ? '偷偷选锤法，别让人猜中结果' : `猜${P.r ? yName(P.who) : ''}这一锤的结果，猜中得${5 + Math.min(3, P.z[me] || 0)}分`; b = smith ? YH.map((h, i) => [h[0], `多半${YR[i]} ${h[1][i]}%`, i, '']) : YR.map((s, i) => [s, ['升1级', '退1级', '装备没了'][i], i, '']); }
  else if (P.g === 2) { const x = P.x[me] || 0, n = me < 0 ? 0 : yCnt(P.z[me], P.w); yBid = Math.min(yBid, x); tip = me < 0 ? '观战中' : `你有${x}金币，` + (n ? `已有${n}件${WNAME[P.w]}，再拿多得${ySet[Math.min(3, n)]}分` : '价钱最高且没人撞价的拿走'); b = [['清零', '', -1, ''], ['+1', '', 1, ''], ['+5', '', 5, ''], ['+20', '', 20, '']]; }
  else { tip = P.ph === 'end' ? '' : `再敲${Math.max(1, P.lv)}锤，等级最低的出局`; b = [...YK.map((k, i) => [k[0], `${k[1]}% 升${k[2]}退${k[3]}`, i, '']), ['使坏', P.u[me] ? '用过了' : '领先者退2级', 3, '']]; if (ghost) { tip = '你成了幽灵，每一锤投一票，票多的生效'; b = [['推一把', '最低的人升1级', 5, 'y'], ['绊一脚', '领先的人退1级', 6, '']]; } }
  if (P.ph === 'end') tip = '比赛结束'; else if (me < 0) tip = '观战中，下一局自动加入'; else if (!P.r) tip = MODES[8 + P.g].d; else if (P.ph === 'pick' && !yIn(P, me)) { if (!ghost) tip = '你收手了，等其他人'; if (mine) tip = '投好了，等其他人'; } else if (mine && P.ph === 'pick') tip = '选好了，等其他人';
  setText('yTip', tip); const w = $('yBtns'), bs = P.g + (smith ? 's' : '') + (ghost ? 'g' : ''); if (w.dataset.s !== bs) { w.dataset.s = bs; w.style.setProperty('--k', b.length); w.replaceChildren(...b.map(q => { const e = btn(null, q[3], () => { if (party()?.g !== 2) return yDo(q[2]); yBid = q[2] < 0 ? 0 : Math.min(party().x[yMe()] || 0, yBid + q[2]); Sfx.play('tap'); partyDom(); }); e.append(tag('span', q[0]), tag('small', q[1])); return e; })); }
  b.forEach((q, i) => { const e = w.children[i], s = e.children[1], on = can && !(P.u[me] && (P.g === 3 && q[2] === 3 || P.g === 0 && q[2] === 2)); e.disabled = !on; e.classList.toggle('arm', !!mine && P.g !== 2 && YV.pa[0] === q[2]); s.hidden = !q[1]; if (s.textContent !== q[1]) s.textContent = q[1]; });
  $('yGo').hidden = P.g !== 2; $('yGo').disabled = !can; setText('yGo', mine ? `已出价${YV.pa[0]}` : yBid ? `出价 ${yBid} 金币` : '这件不要'); $('yWork').hidden = me < 0 && P.ph === 'end';
  if (P.ph === 'end' && !hide) { if (!V.end) V.end = Date.now(); if (Date.now() - V.end > 900 && $('yEnd').hidden) partyEnd(P); $('yAgain').disabled = !Net.host; setText('yAgain', Net.M.cup ? Net.host ? '看总分' : '等房主继续' : Net.host ? '再来一局' : '等房主再开'); }
}
function partyEnd(P) {
  const M = Net.M, me = yMe(), key = i => P.win.includes(i) ? 1e6 : P.g === 3 ? P.x[i] : P.pt[i], L = M.pl.map((_, i) => i).sort((a, b) => key(b) - key(a)); $('yEnd').hidden = false; const won = P.win.includes(me); let no = 0;
  $('yList').replaceChildren(...L.map((i, k) => { if (!k || key(i) !== key(L[k - 1])) no = k + 1; const d = tag('div', null, 'bl' + (P.win.includes(i) ? ' win' : '')), n = document.createElement('canvas'), t = tag('div'); t.append(tag('span', yName(i))); if (P.g === 2) t.append(tag('small', [0, 1, 2].map(w => `${WNAME[w]}${yCnt(P.z[i], w)}`).join(' '))); d.append(tag('i', String(no)), n, t, tag('b', P.g === 3 ? `+${P.z[i]}` : `${P.pt[i]}分`)); requestAnimationFrame(() => icon(n, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, M.pl[i], P.win.includes(i) ? 'happy' : 'ok'); })); return d; }));
  setText('yWin', P.win.length > 1 ? won ? '并列第一！' : '有人并列第一' : won ? '你赢了！' : P.win.length ? `${yName(P.win[0])}赢了！` : '比赛结束'); Sfx.play(won || me < 0 ? 'win' : 'ko'); if (me >= 0) brag(Me.record({ games: 1, wins: won ? 1 : 0 }, [0, 0, won ? 1 : 0], { md: M.md, bots: M.pl.filter(isBot).length, r: L.map(i => [info(M.pl[i]).nm, P.g === 3 ? P.z[i] : P.pt[i], 1 + L.filter(j => key(j) > key(i)).length, i === me ? 1 : 0]) })); spark(VW / 2, VH * .3, 50, '#ffe04a');
}
/* ---------- 按钮 ---------- */
$('yGo').onclick = () => yDo(yBid); $('ySay').onclick = () => $('ySays').hidden = !$('ySays').hidden;
$('ySays').replaceChildren(...YSAY.map((s, i) => btn(s, '', () => { $('ySays').hidden = true; if (!YV || Date.now() - YV.say < 1200) return; YV.say = Date.now(); YV.be = [YV.be[0] + 1, i]; push(); partyDom(); })));
$('yBye').onclick = leave; $('yAgain').onclick = $('bAgain').onclick;
addEventListener('keydown', e => { if (screen !== 'party') return; const k = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[e.code]; if (k != null) { e.preventDefault(); if (!e.repeat) $('yBtns').children[k]?.click(); } else if (e.code === 'Space' && !$('yGo').hidden) { e.preventDefault(); if (!e.repeat) $('yGo').click(); } });
