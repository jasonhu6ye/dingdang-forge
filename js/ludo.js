// 口袋飞行棋的规则、道具和电脑对手。只有房主运行，画面在 fly.js。
// 位置：-1 停机坪，0 起飞点，往后是外圈（相对自己的起飞点），再往后是回家跑道，99 终点。地图大小在 FYMAP
const FYMAP = [['小地图', 36, 4, { 15: 8 }, [5]], ['大地图', 52, 6, { 11: 8, 27: 16 }, [5, 9]], ['超大地图', 68, 8, { 11: 8, 27: 16, 51: 8 }, [4, 9, 14]]];   // 名字、外圈几格、跑道几格、星星在哪飞几格、口袋格
const FYEND = 99, fyM = P => FYMAP[P.m || 0], fyRing = P => fyM(P)[1], fyQ = P => fyM(P)[1] / 4, fyLast$ = P => fyM(P)[1] + fyM(P)[2], fyBags = P => [0, 1, 2, 3].flatMap(c => fyM(P)[4].map(v => c * fyQ(P) + v)), FYTURN = 15, FYTOP = 6, FYMORE = 6, FYHITS = 5, fyUpAt = P => 4;   // 最高+6，每件最多敲5下
const FYUP = [100, 90, 80, 67, 54, 42], FYCR = [0, 0, .3, .395, .48, .552];   // 从+n再敲一锤的成功率；失败后碎掉的概率，其余退1级
const FYITEM = [['定级锤', '直接变成+1到+6里你想要的，不能再敲', 8], ['免碎符', '这件怎么敲都不会碎，只会退级', 12], ['加油桶', '走完再多走3格', 12], ['护盾', '一架飞机挡住下一次撞击', 11], ['起飞券', '马上起飞一架', 8], ['弹弓', '把对手一架飞机打退4格', 11], ['换位', '和外圈上对手一架飞机交换位置', 7], ['路障', '放在一格上，谁走到都得停下', 9], ['逆风', '外圈上的对手飞机全部退2格', 8], ['小偷', '从一个对手口袋里拿走1件', 9]];
const FYEV = [['台风', '外圈的飞机全部退2格'], ['顺风', '外圈的飞机全部往前2格'], ['空投', '三个格子上掉下了道具']];
const FYDUR = { 1: .42, 3: .5, 4: .5, 5: .55, 6: .95, 7: .4, 8: 1.7, 9: 1.1, 10: .5 };   // 每种动画多少秒，走路另算
const fyAbs = (P, i, p) => (P.co[i] * fyQ(P) + p) % fyRing(P), fyTint = a => (a + 1) % 4, fySeat = (P, q) => Math.floor(q / P.k), fyOwn = (P, i) => Array.from({ length: P.k }, (_, j) => i * P.k + j);
// 组队局：第1、3位一队，第2、4位一队。队友之间不撞，叠在一起也算两架；自己全到家后接着帮队友走
const fyMate = (P, i, j) => i === j || !!P.tm && (i + j) % 2 === 0, fySide = (P, i) => P.tm ? i % 2 : i, fyHome = (P, i) => fyOwn(P, i).every(q => P.pl[q] === FYEND), fyFleet = (P, i) => P.tm && fyHome(P, i) ? fyOwn(P, (i + 2) % 4) : fyOwn(P, i), fyWon = (P, i) => fyHome(P, i) && (!P.tm || fyHome(P, (i + 2) % 4));
const fyLog = (P, ...e) => { P.lg.push([++P.en, ...e]); if (P.lg.length > 24) P.lg.shift(); };
const fyLen = e => e[1] === 1 && e[3] === 2 ? .95 : e[1] === 2 ? e[3] === 0 || e[3] === 3 ? .1 + Math.abs(e[5] - e[4]) * .15 : e[3] === 2 ? .8 : .38 : FYDUR[e[1]] || 0;
const fyKey = (P, i) => { const a = fyOwn(P, i).map(q => P.pl[q]); return a.filter(p => p === FYEND).length * 1000 + a.reduce((s, p) => s + Math.max(0, p + 1), 0); };   // 排名：先比到家的架数，再比走了多远
const fyLast = (P, i) => P.co.every((_, j) => j === i || fyKey(P, j) >= fyKey(P, i));
function fyNew(g, n, lv = 1, m = 0, tm = 0) {
  const k = n === 2 || g && !m ? 3 : 2, co = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3], z = () => Array(n).fill(0), c = rnd(n);
  return { g, k, co, lv, m, tm, r: 1, f: c, c, sn: 1, ph: 'roll', t: FYTURN, w: 1.6, n: 1, hc: 0, wt: rnd(6), xt: 0, fx: 0, sf: 0, nx: z(), iu: 0, ad: 0, pl: Array.from({ length: n * k }, (_, q) => q % k ? -1 : 0), sh: Array(n * k).fill(0), pk: co.map(() => g ? [] : [fyDraw(null, 0)]), im: z(), ps: z(), af: z(), bp: z(), ht: z(), bk: [], dr: [], en: 0, lg: [], win: -1 };
}
function fyDraw(P, i) {   // 抽一件道具，落后的人更容易抽到定级锤和换位
  const last = P && fyLast(P, i), w = FYITEM.map((x, k) => x[2] * (last && (k === 0 || k === 6) ? 2.5 : 1)); if (!P) w[6] = w[8] = w[9] = 0; let v = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while ((v -= w[k]) > 0 && k < 9) k++; return k;
}
function fyGive(P, i, k) { if (P.g || P.pz) return; if (P.pk[i].length > 2) return; k ??= fyDraw(P, i); P.pk[i].push(k); fyLog(P, 5, i, k); }
const fyAt = (P, a, i) => P.pl.map((p, q) => q).filter(q => !fyMate(P, i, fySeat(P, q)) && P.pl[q] >= 0 && P.pl[q] < fyRing(P) && fyAbs(P, fySeat(P, q), P.pl[q]) === a);   // 某格上别人的飞机
const fyWall = (P, a, i) => { const o = fyAt(P, a, i).map(q => fySide(P, fySeat(P, q))); return o.some((s, k) => o.indexOf(s) !== k); };   // 别人叠起来的两架，撞不动
function fyBump(P, q, a) {
  const i = fySeat(P, q), o = fyAt(P, a, i); let n = 0; for (const v of o) { const s = fySeat(P, v); if (o.filter(x => fySide(P, fySeat(P, x)) === fySide(P, s)).length > 1) continue; if (P.sh[v]) { P.sh[v] = 0; fyLog(P, 4, v); continue; } P.pl[v] = -1; P.bp[i]++; P.ht[s]++; n++; fyLog(P, 3, v, q); fyGive(P, s); } return n;
}
function fyLand(P, q) {   // 停下来：撞机、捡道具
  const p = P.pl[q], i = fySeat(P, q); if (p >= fyRing(P)) return 0; const a = fyAbs(P, i, p), n = fyBump(P, q, a); if (!P.g) { const d = P.dr.indexOf(a); if (d >= 0) { P.dr.splice(d, 1); fyGive(P, i); } else if (fyBags(P).includes(a)) fyGive(P, i); } return n;
}
function fyMove(P, q, n) {   // 走 n 格，返回撞回去几架
  const i = fySeat(P, q), s = P.pl[q]; const E = fyLast$(P), G = fyRing(P); let hit = 0, p = s, dir = 1, stop = 0; if (s === FYEND) return 0;
  if (s < 0) { P.pl[q] = 0; fyLog(P, 2, q, 4, -1, 0); return fyLand(P, q); }
  for (let k = 0; k < n; k++) { p += dir; if (p === E) dir = -1; if (p < G) { const b = P.bk.indexOf(fyAbs(P, i, p)); if (b >= 0) { P.bk.splice(b, 1); stop = 1; break; } } }
  const back = dir < 0 && p < E; if (back) { fyLog(P, 2, q, 0, s, E); fyLog(P, 2, q, 3, E, p); } else { while (p < G && p > s && fyWall(P, fyAbs(P, i, p), i)) p--; if (p !== s) fyLog(P, 2, q, 0, s, p); }
  if (p === E) p = FYEND; P.pl[q] = p; if (p === FYEND) { P.sh[q] = 0; fyLog(P, 10, q); return 0; } hit += fyLand(P, q); if (back || stop) return hit;
  for (let j = 0; j < 2 && p % 4 === 3 && p < G - 4; j++) {   // 同色往前跳；飞越点直接飞8格
    const f = fyM(P)[3][p] || 0, to = p + (f || 4); if (j && !f || fyWall(P, fyAbs(P, i, to), i)) break; fyLog(P, 2, q, f ? 2 : 1, p, to); if (f) for (let x = p + 1; x < to; x++) hit += fyBump(P, q, fyAbs(P, i, x)); P.pl[q] = p = to; hit += fyLand(P, q); if (f) break;
  }
  return hit;
}
function fyCan(P, i, d) {   // 这个等级能动哪几架；停机坪里的、叠在一起的只算一架
  const seen = new Set(); return fyFleet(P, i).filter(q => { const p = P.pl[q]; if (p === FYEND || p < 0 && d < fyUpAt(P) || d < 1 || seen.has(p)) return false; seen.add(p); return true; });
}
const fyOut = (P, v, i) => v >= 0 && v < P.pl.length && !fyMate(P, i, fySeat(P, v)) && P.pl[v] >= 0 && P.pl[v] < fyRing(P);
function fyTargets(P, i, k) {   // 道具能用在哪：返回 [x, y] 的列表，空的就是现在用不了
  const own = fyFleet(P, i), foe = P.pl.map((_, q) => q).filter(q => fyOut(P, q, i) && !P.im[fySeat(P, q)]);
  if (k === 0) return [1, 2, 3, 4, 5, 6].filter(d => fyCan(P, i, d).length).map(d => [d, 0]); if (k === 1) return P.fx || P.n > 9 ? [] : [[0, 0]]; if (k === 2) return [[0, 0]]; if (k === 3) return own.filter(q => P.pl[q] >= 0 && P.pl[q] < fyRing(P) && !P.sh[q]).map(q => [q, 0]); if (k === 4) return own.filter(q => P.pl[q] < 0).slice(0, 1).map(q => [q, 0]);
  if (k === 5) return foe.filter(q => P.pl[q] > 0).map(q => [q, 0]); if (k === 6) return fyOwn(P, i).filter(q => P.pl[q] >= 0 && P.pl[q] < fyRing(P)).flatMap(q => foe.map(v => [q, v]));
  if (k === 7) return P.bk.length > 3 ? [] : [...Array(fyRing(P)).keys()].filter(a => !P.bk.includes(a) && !P.pl.some((p, q) => p >= 0 && p < fyRing(P) && fyAbs(P, fySeat(P, q), p) === a)).map(a => [a, 0]);
  if (k === 8) return P.pl.some((p, q) => fyOut(P, q, i) && p > 0) ? [[0, 0]] : []; return P.pk.map((a, j) => j).filter(j => !fyMate(P, i, j) && P.pk[j].length).map(j => [j, 0]);
}
function fyUse(P, i, slot, x, y) {   // 用道具，成功返回 true
  const k = P.pk[i]?.[slot]; if (k == null || P.iu || P.ph !== 'roll' || !fyTargets(P, i, k).some(t => t[0] === x && t[1] === y)) return false; P.pk[i].splice(slot, 1); P.iu = 1; fyLog(P, 6, i, k, k === 6 ? y : x); const set = (q, p) => { P.pl[q] = p; fyLog(P, 7, q, p); };
  if (k === 0) { P.n = x; P.fx = 1; } if (k === 1) P.sf = 1; if (k === 2) P.ad = 3; if (k === 3) P.sh[x] = 1; if (k === 4) { if (fyMove(P, x, 0)) P.bx = 1; }
  if (k === 5) { P.im[fySeat(P, x)] = 2; set(x, Math.max(0, P.pl[x] - 4)); } if (k === 6) { const s = fySeat(P, y), a = fyAbs(P, i, P.pl[x]), b = fyAbs(P, s, P.pl[y]), rel = (j, v) => (v - P.co[j] * fyQ(P) + fyRing(P)) % fyRing(P); P.im[s] = 2; set(x, rel(i, b)); set(y, rel(s, a)); }
  if (k === 7) P.bk.push(x); if (k === 8) P.pl.forEach((p, q) => { if (fyOut(P, q, i) && p > 0) set(q, Math.max(0, p - 2)); }); if (k === 9) { const a = P.pk[x], g = a.splice(rnd(a.length), 1)[0]; P.pk[i].push(g); }
  P.sn++; P.t = Math.max(P.t, 9); return true;
}
function fyPiece(P) {   // 换一件新的胚子来敲：上回碎了从+2开始，两回合没起飞就从能起飞的等级开始
  const i = P.c, own = fyFleet(P, i), low = fyUpAt(P), sure = P.ps[i] > 1 && !own.some(q => P.pl[q] >= 0 && P.pl[q] < FYEND); P.n = sure ? low : 1 + P.nx[i]; P.nx[i] = P.hc = P.fx = P.sf = P.ad = 0; P.wt = (P.wt + 1 + rnd(5)) % 6; P.sn++; P.t = FYTURN;
}
function fyNext(P) {
  const n = P.co.length, i = P.c; if (P.im[i]) P.im[i]--; P.iu = P.xt = P.bx = 0; P.c = (i + 1) % n; if (P.c === P.f) { P.r++; if (!P.g && P.r % 6 === 0) fyEvent(P); } fyPiece(P);
}
function fyEvent(P) {
  const e = rnd(3); fyLog(P, 8, e); if (e === 2) { P.dr = []; while (P.dr.length < 3) { const a = rnd(fyRing(P)); if (!P.dr.includes(a) && !fyBags(P).includes(a)) P.dr.push(a); } return; }
  P.pl.forEach((p, q) => { if (p < 0 || p >= fyRing(P)) return; const t = clamp(p + (e ? 2 : -2), 0, fyRing(P) - 1); if (t !== p) { P.pl[q] = t; fyLog(P, 7, q, t); } });
}
function fyStrike(P) {   // 敲一锤
  const i = P.c, n = P.n; if (P.fx || n >= FYTOP || P.hc >= FYHITS) return false; P.hc++; P.sn++; P.t = Math.max(P.t, 6); const ok = Math.random() * 100 < FYUP[n], bad = !ok && !P.sf && Math.random() < FYCR[n]; P.n = ok ? n + 1 : bad ? 0 : Math.max(1, n - 1); fyLog(P, 1, i, ok ? 1 : bad ? 2 : 0, P.n);
  if (bad || P.hc >= FYHITS && !fyCan(P, i, P.n).length) { P.nx[i] = bad ? 1 : 0; if (!fyFleet(P, i).some(q => P.pl[q] >= 0 && P.pl[q] < FYEND)) P.ps[i]++; if (P.bx) { P.bx = 0; fyPiece(P); } else fyNext(P); } return true;
}
function fyPick(P, q) {   // 出发
  const i = P.c, n = P.n; if (n < 1 || !fyCan(P, i, n).includes(q)) return false; P.ps[i] = 0; let hit = fyMove(P, q, n); if (P.ad) { if (P.pl[q] < FYEND) hit += fyMove(P, q, P.ad); P.ad = 0; }
  if (fyWon(P, i)) { P.win = i; P.ph = 'end'; P.sn++; return true; } const big = n >= FYMORE && !P.xt; if (big) P.xt = 1; const more = big || hit || P.bx; P.bx = 0; more ? fyPiece(P) : fyNext(P); return true;
}
/* ---------- 电脑对手：0 简单，1 普通，2 厉害 ---------- */
const fyCopy = P => ({ ...P, nx: [...P.nx], pl: [...P.pl], sh: [...P.sh], pk: P.pk.map(a => [...a]), im: [...P.im], ps: [...P.ps], bp: [...P.bp], ht: [...P.ht], bk: [...P.bk], dr: [...P.dr], lg: [], en: 0 });
function fyWorth(P, i, sharp) {   // 局面对某人有多好
  const G = fyRing(P), E = fyLast$(P), one = j => { let s = P.pk[j].length * 2.5; for (const q of fyOwn(P, j)) { const p = P.pl[q]; if (p < 0) { s -= 7; continue; } s += p === FYEND ? E + 9 : p + (p >= G ? 5 : 0); if (p >= G) continue; const a = fyAbs(P, j, p); if (p < G - 4 && p % 4 === 3) s += .5; if (P.sh[q]) { s += 3; continue; } if (!sharp || fyOwn(P, j).some(v => v !== q && P.pl[v] === p)) continue; let r = 0; P.pl.forEach((e, v) => { const o = fySeat(P, v); if (o === j || e >= G) return; const g = (a - fyAbs(P, o, Math.max(0, e)) + G) % G; if (e < 0) { if (!g) r += .33; } else if (g > 0 && g < 7 && e + g < G) r += .17; else if (g > 4 && g < 11 && (e + g) % 4 === 3 && e + g < G) r += .14; }); s -= Math.min(.8, r) * (p + 8) * .7; } return s; };
  let v = one(i) * 1.15; if (P.tm) v += one((i + 2) % 4) * .95; P.co.forEach((_, j) => { if (!fyMate(P, i, j)) v -= one(j) / (P.tm ? 2 : P.co.length - 1); }); return v;
}
function fyTry(P, i, q, d, sharp) { const C = fyCopy(P), hit = fyMove(C, q, d); if (P.ad && C.pl[q] < FYEND) fyMove(C, q, P.ad); return fyWorth(C, i, sharp) + (hit ? 4 : 0) + (fyWon(C, i) ? 500 : 0); }
function fyBest(P, lv, n) {   // 现在出发的话走哪架最好
  const i = P.c, a = fyCan(P, i, n).map(q => [q, fyTry(P, i, q, n, lv > 1) + (lv === 1 ? Math.random() * 3 : 0) + (n >= FYMORE && !P.xt ? 6 : 0)]); return a.sort((x, y) => y[1] - x[1])[0] || null;
}
function fyPlan(P, lv, base) {   // 每个等级停手和继续敲各值多少，算出继续敲值不值
  const go = Array.from({ length: FYTOP + 1 }, (_, n) => n ? fyBest(P, lv, n) : null), V = go.map((g, n) => n ? g ? g[1] : base : base - 1); for (let t = 0; t < 12; t++) for (let n = FYTOP - 1; n > 0; n--) { const p = FYUP[n] / 100, b = P.sf ? 0 : FYCR[n], k = p * V[n + 1] + (1 - p) * (b * (base - 1) + (1 - b) * V[Math.max(1, n - 1)]) - .15; V[n] = Math.max(go[n] ? go[n][1] : base - 2, k); } return { go, V, hit: n => n < FYTOP && !P.fx && P.hc < FYHITS && (!go[n] || V[n] > go[n][1] + .01) };
}
function fyThink(P, lv) {   // 返回 [动作, 参数…]：1敲一锤，2用道具，3哪架出发
  if (!lv && Math.random() < .5) { const a = fyThink(P, 1); if (a[0] !== 2) return a; } const i = P.c, sharp = lv > 1, can = fyCan(P, i, P.n), stop = P.fx || P.hc >= FYHITS || P.n >= FYTOP; if (!lv) { if (!P.iu && !P.g && P.pk[i].length && P.hc < 1 && Math.random() < .25) { const s = rnd(P.pk[i].length), t = fyTargets(P, i, P.pk[i][s]); if (t.length) return [2, s, ...t[rnd(t.length)]]; } return can.length && (stop || Math.random() < [0, .1, .25, .4, .5, .6, .7, .8, .9, .9, 1][P.n]) ? [3, can[rnd(can.length)]] : [1]; }
  const base = fyWorth(P, i, sharp), L = fyPlan(P, lv, base), now = L.V[P.n];
  if (!P.iu && !P.g && P.pk[i].length) { let top = [P.pk[i].length > 2 ? .5 : P.co.length > 2 ? 2 : 3, null];
    P.pk[i].forEach((k, s) => { for (const [x, y] of fyTargets(P, i, k)) { let v = 0; if (k === 0) v = (L.go[x] ? L.go[x][1] : base) - now - 1.5; else if (k === 1) v = P.n > 2 && L.hit(P.n) ? 4 : 0; else if (k === 2) v = fyOwn(P, i).some(q => P.pl[q] >= 0 && P.pl[q] < fyRing(P) - 3) ? 3.4 : 0; else if (k === 9) v = 5; else if (k === 7) { if (!sharp && Math.random() < .8) continue; v = .6; P.pl.forEach((p, q) => { if (p < 0 || p >= fyRing(P)) return; const o = fySeat(P, q), G = fyRing(P), g = (x - fyAbs(P, o, p) + G) % G; if (g > 0 && g < 5 && p + g < G) v += o === i ? -2 : 1.8 / (P.co.length - 1); }); } else { const C = fyCopy(P); fyUse(C, i, s, x, y); v = fyWorth(C, i, sharp) - base + 2; } if (v > top[0]) top = [v, [2, s, x, y]]; } }); if (top[1]) return top[1]; }
  return L.hit(P.n) ? [1] : L.go[P.n] ? [3, L.go[P.n][0]] : [1];
}
function fyDo(P, a) {   // 执行一步，返回合不合法
  if (P.ph !== 'roll') return false; return a[0] === 1 ? fyStrike(P) : a[0] === 2 ? fyUse(P, P.c, a[1], a[2], a[3]) : a[0] === 3 ? fyPick(P, a[1]) : false;
}
