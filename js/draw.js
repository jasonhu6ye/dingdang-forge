// 你画我猜的规则：轮到谁、发什么词、算分、电脑画和猜、传话。画面在 paint.js。
// 对局状态 Net.M.hh，每个人自己的画和猜的词放在各自广播的 ha 里。词由对局种子算出来，不直接传。
const HHK = ['经典抢猜', '捣乱画室', '组队对画', '传话画画'], isHh = md => md >= 25 && md <= 28, HHT = 75, HHWRITE = 28, HHLINE = 60;
const HHRULE = [['只能用直线', '拉一条就是一条直线'], ['一笔画完', '线只能画一笔，还可以涂色'], ['画是倒过来的', '猜的人看到的画上下颠倒'], ['颜色自己会换', '每10秒随机换一种颜色'], ['只有粗笔', '细的中的都收走了'], ['墨水见底', '墨水只有平时的三分之一'], ['闭着眼睛画', '画过的线自己看不见'], ['照镜子', '左边画什么，右边也出现什么'], ['手一直抖', '线条会自己乱晃'], ['只能点点点', '不能画线，只能点点'], ['只剩一种颜色', '从头到尾就这一支笔'], ['小小纸片', '只能画在中间的小框里']];
const hhNow = () => Net.M?.hh, hhMe = () => Net.M.pl.indexOf(Net.me), hhAct = i => { const id = Net.M.pl[i]; return isBot(id) ? 'bot' : id === Net.me ? 'me' : Net.players.has(id) && !gone(id) ? 'on' : ''; };
const hhMix = (sd, n) => { const a = Array.from({ length: n }, (_, i) => i), R = fdRng(sd); for (let i = n; i-- > 1;) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, hhDeck = {};
function hhCards(sd) { if (hhDeck.sd === sd) return hhDeck; hhDeck.sd = sd; hhDeck.l = HWLV.map((L, i) => hhMix(sd + i * 77, L.length).map(j => L[j])); hhDeck.g = hhMix(sd + 991, FDG.length).filter(g => FDG[g].n && FDG[g].n.length < 7 && !FDG[g].x); return hhDeck; }
const hhItemWord = g => ({ w: FDG[g].n, a: [FDG[g].n], c: -1, l: 0, g }), hhWordN = [1, 2, 0];
const hhOrder = P => hhMix(P.sd + 5, P.pl), hhTeam = (P, t) => P.tm.map((v, i) => v === t ? i : -1).filter(i => i >= 0);
function hhDrawers(P, r = P.r) { if (P.k === 2) return [0, 1].map(t => { const a = hhTeam(P, t); return a[r % a.length]; }); return [hhOrder(P)[r % P.pl]]; }
const hhBotTurn = (P, M, r = P.r) => hhDrawers(P, r).some(i => isBot(M.pl[i]));
function hhOpts(P, M, r = P.r) {   // 这一轮的三个词：简单、普通、难
  const C = hhCards(P.sd); if (hhBotTurn(P, M, r)) return [0, 1, 2].map(j => hhItemWord(C.g[(r * 3 + j) % C.g.length])); const o = [0, 1, 2].map(l => HWALL[C.l[l][r % C.l[l].length]]); const cw = M.cw || []; if (cw.length) { const q = hhMix(P.sd + 31, cw.length); if (r < cw.length) o[r % 3] = { w: cw[q[r]], a: [cw[q[r]]], c: -2, l: 1 }; } return o;
}
const hhWord = (P, M, r = P.r, pk = P.pk) => hhOpts(P, M, r)[clamp(pk, 0, 2)], hhRule = P => P.k === 1 ? hhMix(P.sd + 9, HHRULE.length)[P.r % HHRULE.length] : -1, hhCat = w => w.c === -2 ? '房主加的词' : w.c < 0 ? '游戏里的东西' : HWCAT[w.c];
const hhSeed0 = (P, M, b) => { const C = hhCards(P.sd); return isBot(M.pl[b]) ? hhItemWord(C.g[b + 40]) : HWALL[C.l[b % 2][b + 50]]; };   // 传话画画里每本画册的头一个词
const hhPage = (P, i, s = P.r) => ((i - s) % P.pl + P.pl) % P.pl;   // 第 s 步，第 i 个人手里是哪一本
/* ---------- 读别人的状态 ---------- */
const hhStr = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 12);
function hhRead(o) {   // 别人广播的 ha
  if (!o || typeof o !== 'object') return null; const N = (v, m) => clamp(Math.floor(Number(v) || 0), 0, m);
  return { m: N(o.m, 1e7), r: N(o.r, 99), d: hbSafe(o.d), p: N(o.p, 4), pk: o.pk == null ? -1 : N(o.pk, 2), ok: N(o.ok, 1), gs: (Array.isArray(o.gs) ? o.gs : []).slice(-3).map(g => [N(g?.[0], 999), hhStr(g?.[1])]), v: clamp(Math.round(Number(o.v) || 0), -1, 1), sk: N(o.sk, 1), fin: N(o.fin, 1), x: hhStr(o.x), lk: (Array.isArray(o.lk) ? o.lk : []).slice(0, 48).map(v => N(v, 63)) };
}
const hhOld = new Map(); function hhOf(i) { const id = Net.M.pl[i]; if (id === Net.me) return HV?.ha || null; const o = Net.players.get(id)?.p.ha; if (!o) return null; let q = hhOld.get(id); if (q?.[0] !== o) { q = [o, hhRead(o)]; hhOld.set(id, q); } return q[1]?.m === Net.M.id ? q[1] : null; }
const hhTurn = i => { const q = hhOf(i); return q && q.r === hhNow().r ? q : null; };
function hhReadP(o, pl) {   // 房主广播的 hh
  if (!o || typeof o !== 'object') return null; const n = pl.length, N = (v, a, b) => clamp(Math.floor(Number(v) || 0), a, b), A = m => v => pl.map((_, i) => N(v?.[i], 0, m)); if (n < 1 || n > 8) return null; const k = N(o.k, 0, 3);
  const P = { k, pl: n, sd: N(o.sd, 1, 1e6), ph: ['ready', 'pick', 'draw', 'show', 'do', 'pass', 'tell', 'end'].includes(o.ph) ? o.ph : 'ready', t: N(o.t, 0, 99), e: N(o.e, 0, 999), r: N(o.r, 0, 20), n: N(o.n, 1, 20), sc: A(9999)(o.sc), g: A(99)(o.g), ok: (Array.isArray(o.ok) ? o.ok : []).slice(0, 8).map(v => N(v, 0, n - 1)), pk: N(o.pk, 0, 2), co: N(o.co, 0, 1), hit: N(o.hit, 0, 99), sk: N(o.sk, 0, 3), lk: (Array.isArray(o.lk) ? o.lk : []).slice(0, 20).map(v => [N(v?.[0], 0, 8), N(v?.[1], 0, 8)]), top: N(o.top, -1, 20), bs: {}, bo: {}, tm: pl.map((_, i) => N(o.tm?.[i], 0, 1)), ts: [N(o.ts?.[0], 0, 999), N(o.ts?.[1], 0, 999)], b: N(o.b, 0, 8), s: N(o.s, 0, 8), same: N(o.same, 0, 255) };
  for (const i of pl.keys()) { const a = o.bs?.[i], b = o.bo?.[i]; if (Array.isArray(a)) P.bs[i] = [N(a[0], 0, 999), hhStr(a[1])]; if (Array.isArray(b)) P.bo[i] = (b).slice(0, 8).map(x => x == null ? null : typeof x === 'number' ? N(x, 0, FDG.length - 1) : hhStr(x)); } if (k === 2 && (!hhTeam(P, 0).length || !hhTeam(P, 1).length)) return null; return P;
}
const hhPack = P => ({ ...P, t: Math.ceil(P.t), e: Math.floor(P.e) });
/* ---------- 开局 ---------- */
let hhB = {};   // 房主手里：电脑这一轮的打算、掉线计时
function hhStart() {
  const M0 = Net.M, k = M0.md - 25, hum = Math.min(people().length, 8), co = k < 2 && hum === 2 && !M0.bn, min = k > 1 ? 4 : co ? 2 : 3; if (k > 2 && hum + Math.max(M0.bn || 0, min - hum) > 8) return; const bn = Math.min(8 - hum, Math.max(M0.bn || 0, min - hum)), pl = roster({ ...M0, bn }), n = pl.length, used = new Set(pl.filter(i => !isBot(i)).map(i => info(i).ch)), free = [0, 1, 2, 3, 4, 5].filter(i => !used.has(i)).sort(() => Math.random() - .5), sd = 1 + rnd(1e6);
  const o = hhMix(sd + 3, n).sort((a, b) => isBot(pl[a]) - isBot(pl[b])), tm = Array(n).fill(0); o.forEach((i, j) => tm[i] = j % 2); const P = { k, pl: n, sd, ph: 'ready', t: 3, e: 0, r: 0, n: k === 3 ? n > 5 ? 6 : 4 : k === 2 ? clamp(Math.ceil(n / 2) * 2, 4, 6) : co ? 6 : n > 5 ? n : n * 2, sc: Array(n).fill(0), g: Array(n).fill(0), ok: [], pk: 0, co: co ? 1 : 0, hit: 0, sk: 0, lk: [], top: -1, bs: {}, bo: {}, tm, ts: [0, 0], b: 0, s: 0, same: 0 };
  hhB = {}; Net.M = { ...M0, id: 1 + rnd(1e6), ph: 'easel', pl, bn, bc: [...free, 0, 1, 2, 3, 4].slice(0, 5), left: 0, tw: 0, res: null, bm: null, py: null, fd: null, lu: null, ty: null, hh: P, kk: [] }; bots = {}; onM(Net.M);
}
function hhNext(P) {   // 换下一轮
  P.ok = []; P.g = P.g.map(() => 0); P.sk = 0; P.e = 0; hhB = {}; while (P.r < P.n && P.k < 2 && !hhAct(hhDrawers(P)[0])) { P.lk[P.r] = [0, 0]; P.r++; } if (P.r >= P.n) return hhOver(P);
  const M = Net.M; if (P.k === 2 || hhBotTurn(P, M)) { P.pk = P.k === 2 ? fdRng(P.sd + P.r)() < .5 ? 0 : 1 : rnd(3); P.ph = 'draw'; P.t = HHT; } else { P.ph = 'pick'; P.t = 12; P.pk = 0; }
}
function hhShow(P, why) { P.ph = 'show'; P.t = 8; P.sk = why || 0; if (!P.ok.length) P.g = P.g.map(() => 0); P.sc = P.sc.map((v, i) => v + P.g[i]); P.lk[P.r] = [0, 0]; }
function hhOver(P) {
  if (P.k < 2 && !P.co) { let top = -1, bv = 0; P.lk.forEach((v, r) => { const q = v ? v[0] - v[1] * .5 : 0; if (q > bv) bv = q, top = r; }); P.top = top; if (top >= 0) P.sc[hhDrawers(P, top)[0]] += 5; } P.ph = 'end'; P.t = 0;
}
function hhGot(P, i) {   // 第 i 个人猜中了
  const M = Net.M, W = hhWord(P, M), D = hhDrawers(P), hard = W.l === 2 ? 2 : 0; if (P.ok.includes(i) || D.includes(i)) return; const k = P.ok.length; P.ok = [...P.ok, i]; if (!k) P.hit++;
  if (P.co) { const g = (P.e < 25 ? 10 : P.e < 50 ? 7 : 5) + hard; P.g = P.g.map(() => g); return hhShow(P); }
  if (P.k === 2) { const t = P.tm[i]; if (!k) { P.g = P.g.map((v, j) => P.tm[j] === t ? 10 + hard + (j === i ? 2 : 0) : 0); P.ts[t] += 10 + hard; P.t = Math.min(P.t, 1.2); } return; }
  P.g[i] = ([10, 8, 6][k] ?? 5) + hard; const d = D[0]; P.g[d] = Math.min(12, P.ok.length * 3) + hard; P.t = Math.min(P.t, 30);
}
/* ---------- 电脑 ---------- */
function hhPlan(P) {   // 这一轮每个电脑打算几秒后猜中、中间乱猜什么
  const M = Net.M, W = hhWord(P, M), lv = M.bl ?? 1; hhB.r = P.r; hhB.ph = P.ph; hhB.a = {}; M.pl.forEach((id, i) => { if (!isBot(id) || hhDrawers(P).includes(i)) return; const p = [.55, .75, .9][lv] - W.l * .12; hhB.a[i] = { at: Math.random() < p ? [38, 28, 20][lv] * (.6 + Math.random() * .9) + W.l * 6 : 999, nx: 6 + Math.random() * 9, sn: 0 }; });
}
function hhFoe(P, dt) {
  const M = Net.M; if (hhB.r !== P.r || hhB.ph !== P.ph) hhPlan(P); let did = false; const W = hhWord(P, M), C = hhCards(P.sd);
  for (const [k, b] of Object.entries(hhB.a)) { const i = +k; if (P.ok.includes(i)) continue; const d = P.k === 2 ? hhDrawers(P)[P.tm[i]] : hhDrawers(P)[0], seen = isBot(M.pl[d]) || hbSplit(hhTurn(d)?.d).length > 2; if (!seen) continue; b.go = (b.go || 0) + dt; if (b.go >= b.at) { hhGot(P, i); did = true; if (P.ph !== 'draw') return true; continue; } if (b.go > b.nx) { b.nx = b.go + 9 + Math.random() * 12; b.sn++; const L = W.c >= 0 ? HWALL.filter(x => x.c === W.c && x.w !== W.w && x.l < 2) : C.g.slice(0, 90).map(hhItemWord).filter(x => x.w !== W.w); P.bs = { ...P.bs, [i]: [(P.bs[i]?.[0] || 0) + 1, L[rnd(L.length)].w] }; did = true; } } return did;
}
function hhItemLike(s) { const f = hwFlat(s), ok = hhCards(hhNow().sd).g; let best = -1, bv = 0; for (const g of ok) { const n = FDG[g].n, v = hwHit(s, hhItemWord(g)) ? 99 : [...new Set(n)].filter(c => f.includes(c)).length / n.length; if (v > bv) bv = v, best = g; } return bv > .3 ? best : ok[rnd(ok.length)]; }   // 电脑照着字找一个像的东西来画
function hhBotPage(P, i) {   // 传话：电脑这一步交什么。画就交物品编号，写就交字
  const M = Net.M, b = hhPage(P, i), s = P.r, prev = s ? HV.bk[b]?.[s - 1] : null; if (s % 2 === 0) return hhItemLike(s ? prev?.x || hhSeed0(P, M, b).w : hhSeed0(P, M, b).w); if (prev?.g != null) return Math.random() < [.5, .7, .85][M.bl ?? 1] ? FDG[prev.g].n : FDG[hhCards(P.sd).g[rnd(90)]].n; const src = s > 1 ? HV.bk[b]?.[s - 2]?.x : hhSeed0(P, M, b).w; return Math.random() < [.35, .5, .65][M.bl ?? 1] && src ? src : HWALL[HWLV[0][rnd(HWLV[0].length)]].w;
}
/* ---------- 房主每0.2秒 ---------- */
function hhHost(P, dt) {
  const M = Net.M; if (P.ph === 'end') return false; P.t -= dt; const D = P.k < 3 ? hhDrawers(P) : [], t0 = Math.ceil(P.t + dt) !== Math.ceil(P.t);
  if (P.ph === 'ready') { if (P.t <= 0) { if (P.k === 3) { P.ph = 'do'; P.r = 0; P.t = HHLINE; P.e = 0; } else hhNext(P); return true; } return t0; }
  if (P.k === 3) return hhLine(P, dt) || t0;
  if (P.ph === 'pick') { const q = hhTurn(D[0]); if (!hhAct(D[0])) { P.r++; hhNext(P); return true; } const pk = q?.pk ?? -1; if (pk >= 0 || P.t <= 0) { P.pk = pk >= 0 ? pk : 1; P.ph = 'draw'; P.t = HHT; P.e = 0; return true; } return t0; }
  if (P.ph === 'draw') {
    P.e += dt; let did = false; const M2 = M.pl.map((_, i) => i).filter(i => !D.includes(i) && hhAct(i)); for (const i of M2) if (!P.ok.includes(i) && hhTurn(i)?.ok) { hhGot(P, i); did = true; if (P.ph !== 'draw') return true; } if (hhFoe(P, dt)) did = true; if (P.ph !== 'draw') return true;
    hhB.off = D.some(i => !hhAct(i)) ? (hhB.off || 0) + dt : 0; if (hhB.off > 8) { hhShow(P, 2); return true; } const hm = M2.filter(i => !isBot(M.pl[i])), up = hm.filter(i => hhTurn(i)?.sk).length; if (up && up * 2 > hm.length) { hhShow(P, 1); return true; }
    if (P.k === 2 && P.ok.length && P.t <= 0 || M2.length && M2.every(i => P.ok.includes(i)) || P.t <= 0) { hhShow(P); return true; } return did || t0;
  }
  if (P.ph === 'show') { const u = [0, 0]; M.pl.forEach((id, i) => { const v = isBot(id) ? (P.sd + P.r * 7 + i * 3) % 5 < 2 && P.ok.includes(i) ? 1 : 0 : hhTurn(i)?.v || 0; if (D.includes(i)) return; if (v > 0) u[0]++; if (v < 0) u[1]++; }); const ch = String(u) !== String(P.lk[P.r]); P.lk[P.r] = u; if (P.t <= 0) { P.r++; hhNext(P); return true; } return ch || t0; } return false;
}
function hhLine(P, dt) {   // 传话画画
  const M = Net.M; if (P.ph === 'do') { P.e += dt; let did = false; if (hhB.s !== P.r) { hhB.s = P.r; hhB.w = {}; M.pl.forEach((id, i) => { if (isBot(id)) hhB.w[i] = 2 + Math.random() * 6; }); } for (const k in hhB.w) if ((hhB.w[k] -= dt) < 0) { const a = (P.bo[k] || []).slice(); a[P.r] = hhBotPage(P, +k); P.bo = { ...P.bo, [k]: a }; delete hhB.w[k]; did = true; } const all = M.pl.every((id, i) => isBot(id) ? P.bo[i]?.[P.r] != null : !hhAct(i) || hhTurn(i)?.fin); if (all) P.t = Math.min(P.t, .8); if (P.t <= 0) { P.ph = 'pass'; P.t = 2; return true; } return did; }
  if (P.ph === 'pass') { if (P.t > 0) return false; P.r++; P.e = 0; if (P.r >= P.n) { P.ph = 'tell'; P.b = P.s = 0; P.t = 3; P.r = P.n; return true; } P.ph = 'do'; P.t = P.r % 2 ? HHWRITE : HHLINE; return true; }
  if (P.ph === 'tell') { if (P.t > 0) return false; if (P.s < P.n) { P.s++; P.t = P.s === P.n ? 5 : P.s % 2 ? 4.2 : 2.8; if (P.s === P.n) { const z = HV.bk[P.b]?.[P.n - 1]?.x; if (z && hwHit(z, hhSeed0(P, M, P.b))) { P.same |= 1 << P.b; for (let s = 0; s < P.n; s++) P.sc[(P.b + s) % P.pl] += 3; } } } else { P.b++; P.s = 0; P.t = 2.4; if (P.b >= P.pl) { M.pl.forEach((id, i) => { const q = hhOf(i); if (!isBot(id) && q) for (const v of new Set(q.lk)) { const b = v >> 3, s = v & 7, w = (b + s) % P.pl; if (b < P.pl && s < P.n && w !== i) P.sc[w] += 2; } }); P.ph = 'end'; P.t = 0; } } return true; } return false;
}
