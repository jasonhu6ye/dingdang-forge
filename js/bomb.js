// 传炸弹：大家轮流敲同一件装备，碎在谁手上，谁这回合没分。房主计算，其他人把动作放进自己的状态 ba。
const BRATE = [100, 95, 90, 86, 82, 79, 77, 76, 75, 75, 75, 75, 75, 75, 75, 75, 75, 75, 75, 75];   // 冲到 +1…+20 的成功率
const BBOOM = [0, .2, .25, .32, .4, .46, .52, .56, .6, .62, .64, .66, .68, .7, .72, .74, .76, .78, .8, .8];   // 失败后碎掉的概率，其余退1级
const BGATE = [[5, 3], [10, 6], [15, 10], [20, 20]], BPASS = 3;   // 冲关奖：本回合第一个敲到这一级的人；甩锅奖：把装备递给敲碎的那个人
const BTURN = 7, BSAFE = 3, BPROP = [['幸运粉', '这一锤成功率+20%', 1], ['免碎符', '这一锤就算碎也只退1级', 0], ['跳过', '不敲，直接传给下一个人', 5]];
let BV = null, bSeq = 1, bBot = 0, bSig = '';
const bomb = () => Net.M?.bm, bHolder = B => B.ph === 'end' ? '' : B.od[B.i] || '', bHot = B => B.ot.length > 0 || B.left <= 0;   // 时间到以后和加时赛：失败必碎
const BKIND = [['', ''], ['金胚', '冲关奖翻倍'], ['硬胚', '不容易碎'], ['急胚', '每锤4秒，多2分']];
const bUp = B => Math.min(100, BRATE[Math.min(19, B.lv)] + (B.lk ? 20 : 0)), bBreak = B => bHot(B) ? 1 : BBOOM[Math.min(19, B.lv)] * (B.kd === 2 ? .6 : 1);
const bX = (B, id) => B.xs[Net.M.pl.indexOf(id)] || [0, 0, 0, 0, 0, 0, 0, 0];   // 每人：连中数、敲锤分、连中分、冲关分、本回合进账、碎了几次、最好一回合、最高敲到
const bGain = (B, id) => { const g = BGATE[B.mk], lv = B.lv + 1; return [lv + (B.kd === 3 ? 2 : 0), Math.min(4, bX(B, id)[0]), g && lv >= g[0] ? g[1] * (B.kd === 1 ? 2 : 1) : 0]; };   // 敲成这一锤能得的分
/* ---------- 规则（只有房主运行） ---------- */
function bombStart() {
  const M = Net.M, pl = roster(M); if (pl.length < 2) return toast('至少要两个人，可以加电脑');
  const used = new Set(pl.filter(i => !isBot(i)).map(i => info(i).ch)), free = [0, 1, 2, 3, 4, 5].filter(i => !used.has(i)).sort(() => Math.random() - .5);
  const B = { r: 0, tn: 0, ph: 'show', nx: 'round', t: 1.2, tl: 0, left: MODES[7].s, od: [], i: 0, w: 0, lv: 0, lk: 0, gd: 0, pt: {}, rp: {}, pr: {}, ot: [], out: [], win: '', ev: [0, '', '', 0, 0, 0, 0], ak: {}, xs: pl.map(() => [0, 0, 0, 0, 0, 0, 0, 0]), mk: 0, lp: '', db: 1, kd: 0 };
  for (const id of pl) { B.pt[id] = 0; B.pr[id] = [1, 1, 1]; }
  Net.M = { ...M, id: 1 + rnd(1e6), ph: 'bomb', pl, bc: M.cup?.r > 0 && M.bc.length ? M.bc : [...free, 0, 1, 2, 3, 4].slice(0, 5), left: 0, tw: 0, res: null, bm: B }; bots = {}; onM(Net.M);
}
const bEvt = (B, k, id, v = 0, g = [0, 0, 0]) => { B.ev = [B.ev[0] + 1, k, id, v, ...g]; };
const bWait = (B, t, nx) => { B.ph = 'show'; B.t = t; B.nx = nx; };
function bTurn(B) { B.ph = 'turn'; B.tl = B.kd === 3 ? 4 : BTURN; B.lk = B.gd = 0; B.tn++; bBot = .8 + Math.random() * 1.2; }
function bRound(B) {
  const inn = (B.ot.length ? B.ot.filter(x => !B.out.includes(x)) : Net.M.pl).filter(id => !gone(id)); if (inn.length < 2) return bEnd(B, inn[0]);
  B.r++; B.od = inn.sort(() => Math.random() - .5); B.i = 0; B.lv = B.ot.length ? 3 : 0; B.w = rnd(WNAME.length); B.rp = {}; B.mk = 0; B.kd = B.ot.length || B.r < 2 || Math.random() < .5 ? 0 : 1 + rnd(3); B.lp = ''; B.db = 1; for (const x of B.xs) x[1] = x[2] = x[3] = x[4] = 0; bTurn(B);
}
function bEnd(B, win) { B.ph = 'end'; const top = Math.max(...Object.values(B.pt)); B.win = win || Net.M.pl.find(id => B.pt[id] === top) || ''; }
function bAfter(B) {   // 一回合结束：看时间、看平分
  if (B.ot.length) { const l = B.ot.filter(x => !B.out.includes(x) && !gone(x)); return l.length < 2 ? bEnd(B, l[0]) : bRound(B); }
  const here = Net.M.pl.filter(id => !gone(id)); if (here.length < 2) return bEnd(B, here[0]); if (B.left > 0) return bRound(B);
  const top = Math.max(...here.map(id => B.pt[id])), tie = here.filter(id => B.pt[id] === top); if (tie.length < 2) return bEnd(B, tie[0]); B.ot = tie; bEvt(B, 'ot', '', tie.length); bWait(B, 3, 'round');
}
function bBank(B, win, bad) {   // 回合结算：win 独赢，或者除了 bad 都进账
  B.db = B.left <= 0 ? 2 : 1;
  for (const p of B.od) { const x = bX(B, p); if (win ? p !== win : p === bad) { B.rp[p] = 0; if (p === bad) x[5]++; continue; } x[4] = ((B.rp[p] || 0) + BSAFE + (bad && p === B.lp ? BPASS : 0)) * B.db; B.pt[p] += x[4]; x[6] = Math.max(x[6], x[4]); }
}
function bNext(B) { B.lp = B.od[B.i] || ''; B.i = (B.i + 1) % B.od.length; if (B.od.length < 2) return bAfter(B); bTurn(B); }
function bHit(B) {
  const id = bHolder(B), ok = Math.random() * 100 < bUp(B);
  const ot = B.ot.length, x = bX(B, id);
  if (ok) {
    const g = ot ? [0, 0, 0] : bGain(B, id); B.lv++; x[7] = Math.max(x[7], B.lv);
    if (!ot) { x[0]++; g.forEach((v, i) => x[i + 1] += v); B.rp[id] = (B.rp[id] || 0) + g[0] + g[1] + g[2]; if (g[2]) B.mk++; }
    bEvt(B, 'up', id, B.lv, g); if (B.lv < 20) return bWait(B, g[2] ? 1.6 : 1.15, 'pass');
    if (ot) B.out.push(...B.od.filter(p => p !== id)); else bBank(B, id); return bWait(B, ot ? 3.6 : 6, 'after');   // 敲到+20的人独赢这回合
  }
  x[0] = 0; if (Math.random() >= bBreak(B)) { B.lv = Math.max(0, B.lv - 1); bEvt(B, 'down', id, B.lv); return bWait(B, 1.15, 'pass'); }
  if (B.gd) { B.lv = Math.max(0, B.lv - 1); bEvt(B, 'save', id, B.lv); return bWait(B, 1.6, 'pass'); }
  if (ot) B.out.push(id); else bBank(B, '', id); bEvt(B, 'break', id, B.lv); bWait(B, ot ? 3.6 : 6, 'after');
}
function bAct(id, k, tn) {   // k：0幸运粉 1免碎符 2跳过 3敲
  const B = bomb(); if (!B || B.ph !== 'turn' || bHolder(B) !== id || tn !== B.tn) return false; if (k === 3) { bHit(B); return true; }
  if (!B.pr[id]?.[k] || B.ot.length || (k === 0 && B.lk) || (k === 1 && B.gd)) return false; B.pr[id][k] = 0; if (k === 0) B.lk = 1; else if (k === 1) B.gd = 1; bEvt(B, ['luck', 'guard', 'skip'][k], id); if (k === 2) bWait(B, .9, 'pass'); return true;
}
function bombActs() { const B = bomb(); if (!Net.host || !B) return; for (const p of people()) { const a = p.p.ba; if (p.id === Net.me || !Array.isArray(a) || a[2] !== Net.M.id || !(a[0] > (B.ak[p.id] || 0))) continue; B.ak[p.id] = +a[0]; if (bAct(p.id, a[1] | 0, a[3] | 0)) bPub(); } }
const bPub = () => { Net.M = { ...Net.M, bm: { ...Net.M.bm } }; push(); bombDom(); };
function bombTick(dt) {   // 每0.2秒
  const B = bomb(); if (!B) return; if (Net.host && B.ph !== 'end') {
    bombActs(); if (!B.ot.length && B.r && !(B.ph === 'show' && B.nx === 'after')) B.left = Math.max(0, B.left - dt);
    if (B.ph === 'turn') {
      const id = bHolder(B); B.tl -= dt;
      if (gone(id)) { const lp = B.lp; B.od.splice(B.i, 1); B.i--; bNext(B); B.lp = lp; }
      else if (isBot(id) && (bBot -= dt) <= 0) {   // 电脑：越危险越舍得用道具
        const risk = (100 - bUp(B)) / 100 * bBreak(B), p = B.pr[id]; bBot = .7; if (!B.ot.length && risk > .28 && p[2] && Math.random() < .5) bAct(id, 2, B.tn); else if (!B.ot.length && risk > .2 && p[1] && !B.gd && Math.random() < .5) bAct(id, 1, B.tn); else if (!B.ot.length && risk > .15 && p[0] && !B.lk && Math.random() < .4) bAct(id, 0, B.tn); else bHit(B);
      } else if (B.tl <= 0) bHit(B);
    } else if ((B.t -= dt) <= 0) { if (B.nx === 'pass') bNext(B); else if (B.nx === 'after') bAfter(B); else bRound(B); }
    Net.M = { ...Net.M, bm: { ...bomb(), } };
  }
  bombDom();
}
const packBomb = B => ({ ...B, left: Math.ceil(B.left), t: Math.ceil(B.t), tl: Math.ceil(B.tl) });
function readBomb(o, pl) {   // 校验别人发来的状态
  if (!o || typeof o !== 'object') return null; const N = (v, a, b) => clamp(Math.floor(Number(v) || 0), a, b), L = v => Array.isArray(v) ? v.map(String).filter(x => pl.includes(x)).slice(0, 6) : [], O = (v, f) => Object.fromEntries(pl.map(id => [id, f(v?.[id])]));
  return { r: N(o.r, 0, 999), tn: N(o.tn, 0, 1e6), ph: ['turn', 'show', 'end'].includes(o.ph) ? o.ph : 'show', nx: ['pass', 'after', 'round'].includes(o.nx) ? o.nx : 'round', t: N(o.t, 0, 9), tl: N(o.tl, 0, 20), left: N(o.left, 0, 600), od: L(o.od), i: N(o.i, 0, 5), w: N(o.w, 0, WNAME.length - 1), lv: N(o.lv, 0, 20), lk: o.lk ? 1 : 0, gd: o.gd ? 1 : 0, pt: O(o.pt, v => N(v, 0, 1e6)), rp: O(o.rp, v => N(v, 0, 1e4)), pr: O(o.pr, v => [0, 1, 2].map(i => v?.[i] ? 1 : 0)), ot: L(o.ot), out: L(o.out), win: L([o.win])[0] || '', ev: [N(o.ev?.[0], 0, 1e7), String(o.ev?.[1] || '').slice(0, 8), L([o.ev?.[2]])[0] || '', N(o.ev?.[3], 0, 99), N(o.ev?.[4], 0, 99), N(o.ev?.[5], 0, 99), N(o.ev?.[6], 0, 99)], xs: pl.map((_, i) => [0, 1, 2, 3, 4, 5, 6, 7].map(j => N(o.xs?.[i]?.[j], 0, 1e5))), mk: N(o.mk, 0, 4), lp: L([o.lp])[0] || '', db: o.db === 2 ? 2 : 1, kd: N(o.kd, 0, 3), ak: O(o.ak, v => N(v, 0, 1e9)) };
}
function bDo(k) {   // 我按了按钮
  const B = bomb(); if (!BV || B?.ph !== 'turn' || bHolder(B) !== Net.me || BV.st || BV.wait === B.tn + '-' + k) return; if (k < 3 && (!B.pr[Net.me]?.[k] || B.ot.length)) return;
  BV.wait = B.tn + '-' + k; if (k === 3) BV.st = { t: 0, k: '' }; Sfx.play(k === 3 ? 'tap' : 'good'); if (Net.host) { bAct(Net.me, k, B.tn); bPub(); } else { BV.ba = [++bSeq, k, Net.M.id, B.tn]; push(); bombDom(); }
}
/* ---------- 画面 ---------- */
function enterBomb() { const B = bomb(); BV = { id: Net.M.id, ev: B.ev[0], r: -1, lv: B.lv, w: B.w, hid: '', from: '', sl: 1, st: null, faces: {}, tick: 0, shake: 0, end: 0, be: BV?.be || [0, 0], se: {} }; F = SH = C = null; bSig = ''; parts.length = pops.length = 0; news = null; $('bSays').hidden = true; show('bomb'); Sfx.play('go'); bombDom(); }
const bName = id => id === Net.me ? '你' : info(id).nm;
function bombEvt() {   // 新事件变成动画
  const B = bomb(), V = BV, [n, k, id, v, ...g] = B.ev;
  if (n !== V.ev) { V.ev = n;
    if (['up', 'down', 'break', 'save'].includes(k)) { if (!V.st) V.st = { t: 0 }; Object.assign(V.st, { k, id, v, g, hold: v >= 7 ? .55 : v >= 4 ? .3 : .08 }); if (V.hid !== id) { V.hid = id; V.sl = 1; } }
    else if (k === 'luck' || k === 'guard') { news = { s: `${bName(id)}用了${k === 'luck' ? '幸运粉' : '免碎符'}`, t: 0 }; Sfx.play('good'); }
    else if (k === 'skip') { news = { s: `${bName(id)}跳过了！`, t: 0 }; Sfx.play('go'); pops.push({ s: '跳过！', t: 0, big: 1, fill: '#a9d4ff', col: '#1b4fb0' }); }
    else if (k === 'ot') { news = { s: `平分！${v}人加时赛，失败必碎`, t: 0, bad: 1 }; Sfx.play('hurt'); pops.push({ s: '加时！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); } }
  if (V.st) return; const h = bHolder(B); if (B.r && B.left <= 0 && !B.ot.length && B.ph === 'turn' && !V.last) { V.last = 1; news = { s: '最后一回合！积分双倍，失败必碎', t: 0, bad: 1 }; Sfx.play('hurt'); pops.push({ s: '双倍！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); }
  if (B.ph === 'turn') { if (B.r !== V.r) { V.r = B.r; V.lv = B.lv; V.w = B.w; V.hid = ''; V.boom = 0; news = { s: B.ot.length ? '加时赛：最后没碎的人赢' : B.kd ? `${BKIND[B.kd][0]}！${BKIND[B.kd][1]}` : `第${B.r}回合，新装备：${WNAME[B.w]}`, t: 0 }; if (B.kd) pops.push({ s: BKIND[B.kd][0] + '！', t: 0, big: 1, fill: ['', '#ffe04a', '#cfe3f5', '#ff8d7a'][B.kd], col: ['', '', '#2d4a6b', '#7a0f1c'][B.kd] || undefined }); Sfx.play('go'); } V.lv = B.lv; V.w = B.w; if (h && (h !== V.hid || V.tn !== B.tn)) { V.from = V.hid; V.hid = h; V.sl = V.from === h ? 1 : 0; if (h === Net.me) { Sfx.play('perfect'); pops.push({ s: '到你了！', t: 0, big: 1, fill: '#ffe04a' }); } else Sfx.play('tap'); } V.tn = B.tn; }
}
function bombReveal() {
  const V = BV, s = V.st, S = stagePos('bStage'); V.st = null; V.lv = s.k === 'break' ? s.v : s.v; const mine = s.id === Net.me;
  if (s.k === 'up') { const big = s.v >= 7; Sfx.play(big ? 'perfect' : 'good'); V.faces[s.id] = ['happy', 1]; (s.id === Net.me ? hitFx(S.x, S.y, big, ELEMS[tierOf(s.v)].c) : spark(S.x, S.y, big ? 34 : 14, ELEMS[tierOf(s.v)].c)); const [a, b, g] = s.g; pops.push({ s: a ? `+${a + b + g}分` : '成功！', t: 0, big: big || g, fill: '#ffe04a' });
    if (g) { news = { s: `${bName(s.id)}第一个敲到+${s.v}，冲关多得${g}分`, t: 0 }; Sfx.play('perfect'); } else if (b > 1) news = { s: `${bName(s.id)}连中${bX(bomb(), s.id)[0]}锤，多得${b}分`, t: 0 };
    if (s.v >= 20) { news = { s: `${bName(s.id)}敲到+20，独赢这回合！`, t: 0 }; pops.push({ s: '独赢！', t: 0, big: 1, fill: '#ff9df0', col: '#8a1f86' }); Sfx.play('win'); } }
  else if (s.k === 'down') { Sfx.play('miss'); V.faces[s.id] = ['hit', 1]; pops.push({ s: '退级！', t: 0, fill: '#9fd3ff', col: '#1b4fb0' }); }
  else if (s.k === 'save') { Sfx.play('good'); V.faces[s.id] = ['happy', 1.2]; pops.push({ s: '护住了！', t: 0, big: 1, fill: '#a9f0c4', col: '#157a49' }); }
  else { V.boom = 1; V.shake = .6; V.faces[s.id] = ['ko', 9]; Sfx.play('crack'); Sfx.play('boom'); shards(S.x, S.y, V.w, s.v); spark(S.x, S.y - 20 * S.u, 50, '#ff7a2c'); pops.push({ s: '炸了！', t: 0, big: 1, fill: '#ff6a4a', col: '#5a0b14' }); const ot = bomb()?.ot.length; news = { s: `${bName(s.id)}敲碎了，${ot ? '淘汰' : '这回合没分'}`, t: 0, bad: 1 }; }
  if (mine) { const up = s.k === 'up'; brag(Me.record({ hits: 1, broke: s.k === 'break' ? 1 : 0 }, [1, up && s.v >= 7 ? 1 : 0, 0])); }
}
function drawBomb(dt) {
  workshop(); const B = bomb(), V = BV, S = stagePos('bStage'), u = S.u; if (!B || !V) return; bombEvt(); if (V.shake > 0) { V.shake -= dt; c.translate((Math.random() - .5) * 20, (Math.random() - .5) * 20); }
  const risk = B.ph === 'end' ? 0 : (100 - bUp(B)) / 100 * bBreak(B); furnace(S, 1 + risk * .6); let ham = -.9, heat = 0, wob = 0; const st = V.st;
  if (st) { st.t += dt; if (st.k || st.t < HIT * .5) { const p = st.t; ham = swingAt(p); if (p >= HIT && !st.hit) { st.hit = 1; Sfx.play('fire'); Sfx.play('hit'); spark(S.x, S.y - 12 * u, 9, '#ffb52e'); } if (st.hit) { heat = .85; wob = Math.sin(p * 70) * 3.5; } if (st.k && p > HIT + .1 + st.hold) bombReveal(); } else { st.t = HIT * .5; ham = -1.7; if ((st.w = (st.w || 0) + dt) > 4) V.st = null; } }
  V.sl = Math.min(1, V.sl + dt * 2.6); const e = 1 - (1 - V.sl) ** 3, W = Math.min(VW, 620), h = V.hid, face = id => { const f = V.faces[id]; if (f && (f[1] -= dt) > 0) return f[0]; return st && id === h ? 'angry' : risk > .3 ? 'hit' : 'ok'; };
  if (V.sl < 1 && V.from) { c.save(); c.globalAlpha = 1 - e; station({ ...S, x: S.x - e * W }, info(V.from).ch, { ham: -.9, face: 'happy', i: 1 }); c.restore(); }
  const item = !V.boom && h ? { t: V.w, lv: V.lv } : null, x = S.x + (1 - e) * W * .9;
  if (h && B.ph !== 'end') station({ ...S, x }, info(h).ch, { cur: V.sl >= 1 ? item : null, ham, heat: Math.max(heat, risk * .35), wob: wob + (risk > .2 && !st ? Math.sin(T * 40) * risk * 5 : 0), face: face(h), mallet: malletOf(h) });
  if (V.sl < 1 && item) { const y = S.y - 22 * u - Math.sin(e * Math.PI) * 95 * u; c.save(); c.translate(S.x + (1 - e) * W * (V.from ? -.35 : 0), y); c.rotate(e * TAU); c.scale(u * 1.35, u * 1.35); c.translate(-43, 0); drawWeapon(c, V.w, tierOf(V.lv)); c.restore(); }
  if (item && V.sl >= 1 && B.ph !== 'end') {   // 引线：越危险烧得越旺
    const fx0 = S.x + 62 * u, fy = S.y - 42 * u; c.strokeStyle = INK; c.lineWidth = 6 * u; c.lineCap = 'round'; const ln = () => { c.beginPath(); c.moveTo(fx0 - 14 * u, fy + 12 * u); c.quadraticCurveTo(fx0 - 4 * u, fy - 20 * u, fx0 + 16 * u, fy - 12 * u); c.stroke(); }; ln(); c.strokeStyle = '#d9b98a'; c.lineWidth = 2.6 * u; ln(); c.save(); c.translate(fx0 + 16 * u, fy - 8 * u); flame(c, 0, 0, u * (.26 + risk * .75), T * 1.6); c.restore();
    if (B.ph === 'turn' && !st) { V.tick += dt; if (V.tick > 1 - Math.min(.75, risk * 1.6)) { V.tick = 0; Sfx.play('tick'); } }
    text(c, '+' + V.lv, S.x + 6 * u, S.top + 34 * u, 58 * u * (1 + risk * .12 * Math.sin(T * 12)), tierOf(V.lv) ? ELEMS[tierOf(V.lv)].c : '#fff'); text(c, `${bName(h)}${h === Net.me ? '来敲' : '在敲'}：${WNAME[V.w]}`, S.x + 6 * u, S.top + 34 * u + 40 * u, 19 * Math.max(.8, u), h === Net.me ? '#ffd23f' : '#fff'); if (B.kd) text(c, BKIND[B.kd].join('：'), S.x + 6 * u, S.top + 34 * u + 64 * u, 16 * Math.max(.8, u), '#ffb03a');
  }
  if (risk > .18 && B.ph === 'turn') { const g = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.max(VW, VH) * .72); g.addColorStop(0, 'rgba(232,30,20,0)'); g.addColorStop(1, `rgba(232,30,20,${Math.min(.5, risk) * (.7 + .3 * Math.sin(T * 7))})`); c.fillStyle = g; c.fillRect(0, 0, VW, VH); }
  if (!B.r) text(c, '准备传炸弹！', S.x, S.top + S.h * .3, 36, '#ffd23f');
  fx(dt); drawPops(dt, S.x + 88 * u, S.top + 104 * u, u); drawNews(dt, { ...S, h: S.h + 34 });
}
function bombDom() {
  const M = Net.M, B = bomb(), V = BV; if (screen !== 'bomb' || !B || !V) return; const me = Net.me, h = bHolder(B), my = h === me && B.ph === 'turn' && !V.st, inn = M.pl.includes(me), l = Math.max(0, Math.ceil(B.left));
  setText('bClock', B.ot.length ? '加时' : `${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`); $('bClock').className = l <= 15 || B.ot.length ? 'hot' : ''; setText('bRound', B.ph === 'end' ? '比赛结束' : B.ot.length ? `剩${B.ot.length - B.out.length}人` : B.r ? l ? `第${B.r}回合` : '最后一回合' : '准备');
  const ids = B.od.length ? [...B.od, ...M.pl.filter(x => !B.od.includes(x))] : M.pl, sig = M.id + ids.join(), box = $('bRow'); if (bSig !== sig) { bSig = sig; box.style.setProperty('--n', ids.length > 4 ? 3 : ids.length); box.style.setProperty('--m', ids.length); box.replaceChildren(...ids.map((id, i) => { const d = tag('div', null, 'bp'), k = document.createElement('canvas'), t = tag('div'); t.append(tag('span', bName(id)), tag('b'), tag('small')); d.append(k, t, tag('i', String(i + 1))); requestAnimationFrame(() => icon(k, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, id); })); return d; })); }
  const nx = B.od.length ? B.od[(B.i + 1) % B.od.length] : '', hide = !!V.st, lead = Math.max(...M.pl.map(p => B.pt[p]));
  ids.forEach((id, i) => { const d = box.children[i], q = d.children[1].children, off = gone(id), dead = B.out.includes(id) && !hide, em = Net.players.get(id)?.p.be, e = id === me ? V.be : Array.isArray(em) ? em : [0, 0]; if (e[0] !== (V.se[id]?.n || 0)) V.se[id] = { n: e[0], t: Date.now() }; const talk = e[0] && SAY[e[1]] && Date.now() - V.se[id].t < 2200;
    const cl = 'bp' + (id === h && B.ph !== 'end' ? ' on' : id === nx && B.ph === 'turn' ? ' nx' : '') + (off || dead || !B.od.includes(id) && B.od.length ? ' off' : '') + (id === me ? ' me' : '') + (lead && !hide && B.pt[id] === lead ? ' top' : hide && d.classList.contains('top') ? ' top' : ''), a = `${hide ? V.pt?.[id] ?? B.pt[id] : B.pt[id]}分`, rp = hide ? V.rp?.[id] ?? 0 : B.rp[id] || 0, ot = B.ot.length, x = bX(B, id), z = off ? '已离开' : talk ? SAY[e[1]] : dead ? '淘汰' : B.ph === 'show' && B.nx === 'after' && !hide ? ot ? '过关' : x[4] ? `进账+${x[4]}` : B.ev[1] === 'break' && B.ev[2] === id ? '炸了，0分' : '这回合0分' : rp ? `本回合+${rp}` : id === nx && B.ph === 'turn' ? '下一个' : `道具${B.pr[id].reduce((x, y) => x + y, 0)}`; if (d.className !== cl) d.className = cl; if (q[1].textContent !== a) q[1].textContent = a; if (q[2].textContent !== z) q[2].textContent = z; }); if (!hide) { V.pt = B.pt; V.rp = B.rp; }
  const up = bUp(B), br = Math.round((100 - up) * bBreak(B)), dn = 100 - up - br; $('bOdds').style.visibility = B.ph === 'turn' && !V.st ? '' : 'hidden'; [[up, '成功'], [dn, '退级'], [br, '碎']].forEach(([v, n], i) => { const e = $('bOdds').children[i], s = `${n}${v}%`; e.hidden = !v; e.style.flexGrow = Math.max(v, 16); e.style.flexBasis = '0'; if (e.textContent !== s) e.textContent = s; });
  [...$('bProps').children].forEach((b, k) => { const got = !!B.pr[me]?.[k], arm = my && ((k === 0 && B.lk) || (k === 1 && B.gd)); b.disabled = !my || !got || !!B.ot.length; b.className = arm ? 'arm' : got ? '' : 'used'; });
  $('bHit').disabled = !my; $('bHit').classList.toggle('go', my); setText('bHit', B.ph === 'end' ? '比赛结束' : my ? `敲！冲+${B.lv + 1}${B.ot.length ? '' : `，得${bGain(B, me).reduce((p, q) => p + q, 0)}分`}（${Math.ceil(B.tl)}）` : !inn ? '观战中' : V.st || B.ph !== 'turn' ? '……' : `等${bName(h)}敲（${Math.ceil(B.tl)}）`); $('bWork').hidden = !inn;
  bombSum(B, V);
  if (B.ph === 'end') { if (!V.end) V.end = Date.now(); if (Date.now() - V.end > 1200 && $('bEnd').hidden) bombEnd(B); if (!$('bEnd').hidden) { $('bAgain').disabled = !Net.host; setText('bAgain', Net.M.cup ? Net.host ? '看总分' : '等房主继续' : Net.host ? '再来一局' : '等房主再开'); } } else $('bEnd').hidden = true;
}
function bombSum(B, V) {   // 回合结算榜
  const on = B.ph === 'show' && B.nx === 'after' && !B.ot.length && !V.st && !!B.r, box = $('bSum'); if (!on) { V.sum = 0; box.hidden = true; return; } if (!V.sum) V.sum = Date.now(); if (Date.now() - V.sum < 1300 || !box.hidden) return;
  const pl = Net.M.pl, L = [...B.od].sort((a, b) => B.pt[b] - B.pt[a]); box.hidden = false; setText('bSumT', B.ev[1] === 'up' ? `${bName(B.ev[2])}独赢这回合` : `第${B.r}回合结算`); $('bSumD').hidden = B.db < 2;
  $('bSumL').replaceChildren(...L.map(id => { const x = bX(B, id), d = tag('div', null, 'bs' + (id === Net.me ? ' me' : '') + (x[4] ? '' : ' zero')), k = document.createElement('canvas'), t = tag('div'), why = x[4] ? [['敲锤', x[1]], ['连中', x[2]], ['冲关', x[3]], ['没碎', BSAFE], ['甩锅', B.ev[1] === 'break' && id === B.lp ? BPASS : 0]].filter(q => q[1]).map(q => q[0] + q[1]).join(' ') : B.ev[1] === 'break' && id === B.ev[2] ? '敲碎了，没有分' : '这回合没有分'; t.append(tag('span', bName(id)), tag('small', why)); d.append(k, t, tag('b', x[4] ? `+${x[4]}` : '0'), tag('i', `${B.pt[id]}分`)); requestAnimationFrame(() => icon(k, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, id, x[4] ? 'happy' : 'ko'); })); return d; }));
}
function bombEnd(B) {
  const M = Net.M, rk = id => id === B.win ? 1e9 : B.pt[id] * 10 + (B.out.includes(id) ? B.out.indexOf(id) / 10 : 0), L = [...M.pl].sort((a, b) => rk(b) - rk(a)); $('bEnd').hidden = false; $('bList').replaceChildren(...L.map((id, i) => { const d = tag('div', null, 'bl' + (i ? '' : ' win')), k = document.createElement('canvas'); const x = bX(B, id), t = tag('div'); t.append(tag('span', bName(id)), tag('small', `最高+${x[7]} 碎${x[5]}次 单回合${x[6]}分`)); d.append(tag('i', String(i + 1)), k, t, tag('b', `${B.pt[id]}分`)); requestAnimationFrame(() => icon(k, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, id, i ? 'ok' : 'happy'); })); return d; }));
  setText('bWin', B.win === Net.me ? '你赢了！' : `${info(B.win).nm}赢了！`); $('bOt').hidden = !B.ot.length; const w = B.win === Net.me ? 1 : 0; Sfx.play(w || !M.pl.includes(Net.me) ? 'win' : 'ko'); if (M.pl.includes(Net.me)) brag(Me.record({ games: 1, wins: w }, [0, 0, w], { md: 7, bots: M.pl.filter(isBot).length, r: L.map((id, i) => [info(id).nm, B.pt[id], i + 1, id === Net.me ? 1 : 0]) })); spark(VW / 2, VH * .3, 50, '#ffe04a');
}
/* ---------- 按钮 ---------- */
$('bHit').onclick = () => bDo(3);
$('bProps').replaceChildren(...BPROP.map((x, k) => { const b = btn(null, '', () => bDo(k)), n = document.createElement('canvas'); b.append(n, tag('span', x[0])); b.title = x[1]; b.setAttribute('aria-label', `${x[0]}：${x[1]}`); return b; }));
const bombIcons = () => [...$('bProps').children].forEach((b, k) => icon(b.firstChild, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 38, w / 38); if (k === 2) { q.fillStyle = '#3b8cff'; poly(q, '#3b8cff', 2.6, [[-14, -10], [0, 0], [-14, 10]]); poly(q, '#3b8cff', 2.6, [[0, -10], [14, 0], [0, 10]]); } else drawProp(q, BPROP[k][2]); }));
$('bSay').onclick = () => $('bSays').hidden = !$('bSays').hidden; $('bSays').replaceChildren(...SAY.map((s, i) => btn(s, '', () => { $('bSays').hidden = true; if (!BV || Date.now() - (BV.sayT || 0) < 1200) return; BV.sayT = Date.now(); BV.be = [BV.be[0] + 1, i]; push(); bombDom(); })));
$('bBye').onclick = leave; $('bAgain').onclick = () => { if (!Net.host) return; if (Net.M.cup) Net.M = cupStep(Net.M); Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', res: null, bm: null, pl: [] }; onM(Net.M); };
addEventListener('keydown', e => { if (screen !== 'bomb') return; const k = { Space: 3, Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (k == null) return; e.preventDefault(); if (!e.repeat) bDo(k); });
