// 叮当消消乐的棋盘规则：只算数，不碰界面。画面在 fun.js。
// 格子 { k: 0到5 普通，9 石头；s: 0 普通 1 横炮 2 竖炮 3 炸弹 4 彩球；hp 石头几下碎；lk 锁链；id }，冰在另一层 B.ic
const MXW = 7, MXH = 8, MXN = MXW * MXH, MXK = ['berry', 'starr', 'clovr', 'dropl', 'grape', 'bun'], MXNM = ['草莓', '星星', '四叶草', '水滴', '葡萄', '包子'];
const mxAdj = (a, b) => { const d = Math.abs(a - b); return d === MXW || d === 1 && Math.floor(a / MXW) === Math.floor(b / MXW); };
function mxNew(seed, o = {}) {   // o：nk 几种颜色，stone 石头，hp，ice 冰，lock 锁链
  const B = { R: fdRng(seed), nk: o.nk || 6, g: [], ic: Array(MXN).fill(0), id: 0, got: [0, 0, 0, 0, 0, 0], ice: 0, st: 0, sc: 0 }, ri = n => Math.floor(B.R() * n); let z = 0;
  do { B.g = []; for (let i = 0; i < MXN; i++) { let k; do k = ri(B.nk); while (i % MXW > 1 && B.g[i - 1].k === k && B.g[i - 2].k === k || i >= MXW * 2 && B.g[i - MXW].k === k && B.g[i - MXW * 2].k === k); B.g.push({ k, s: 0, id: ++B.id }); } } while (!mxMove(B) && z++ < 50);
  const mix = Array.from({ length: MXN }, (_, i) => i); for (let i = MXN; i-- > 1;) { const j = ri(i + 1); [mix[i], mix[j]] = [mix[j], mix[i]]; } const low = mix.filter(i => i >= MXW * 2); let p = 0;
  for (let i = 0; i < (o.stone || 0); i++) B.g[low[p++]] = { k: 9, s: 0, hp: o.hp || 1, id: ++B.id }; for (let i = 0; i < (o.lock || 0); i++) B.g[low[p++]].lk = 1; mix.slice(0, o.ice || 0).forEach((i, j) => { B.ic[i] = o.thick && j % 2 ? 2 : 1; }); if (!mxMove(B)) mxMix(B); return B;
}
function mxRuns(B) {   // 找出所有连成三个以上的
  const o = [], go = (at, n) => { for (let i = 0; i < n;) { const k = B.g[at(i)]?.k; let j = i + 1; while (j < n && B.g[at(j)]?.k === k && k < 9) j++; if (j - i > 2 && k < 9) o.push(Array.from({ length: j - i }, (_, q) => at(i + q))); i = j; } };
  for (let y = 0; y < MXH; y++) go(x => y * MXW + x, MXW); const h = o.length; for (let x = 0; x < MXW; x++) go(y => y * MXW + x, MXH); return o.map((c, i) => ({ c, h: i < h }));
}
function mxGroups(B) {   // 交叉的合成一组
  const o = []; for (const r of mxRuns(B)) { const hit = o.filter(q => q.c.some(i => r.c.includes(i)) && B.g[q.c[0]].k === B.g[r.c[0]].k), n = { c: [...r.c], h: r.h ? r.c.length : 0, v: r.h ? 0 : r.c.length }; for (const q of hit) { q.c.forEach(i => n.c.includes(i) || n.c.push(i)); n.h = Math.max(n.h, q.h); n.v = Math.max(n.v, q.v); o.splice(o.indexOf(q), 1); } o.push(n); } return o;
}
const mxFree = (B, i) => B.g[i] && B.g[i].k < 9 && !B.g[i].lk;
function mxTry(B, a, b) { if (!mxFree(B, a) || !mxFree(B, b)) return false; const x = B.g[a], y = B.g[b]; if (x.s === 4 || y.s === 4 || x.s && y.s) return true; B.g[a] = y; B.g[b] = x; const ok = mxRuns(B).some(r => r.c.includes(a) || r.c.includes(b)); B.g[a] = x; B.g[b] = y; return ok; }
function mxMove(B, all) { const o = []; for (let i = 0; i < MXN; i++) for (const j of [i + 1, i + MXW]) if (j < MXN && mxAdj(i, j) && mxTry(B, i, j)) { if (!all) return [i, j]; o.push([i, j]); } return all ? o : null; }
function mxMix(B) { let z = 0; do { const at = B.g.map((_, i) => i).filter(i => mxFree(B, i)), v = at.map(i => B.g[i]); for (let i = v.length; i-- > 1;) { const j = Math.floor(B.R() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } at.forEach((i, j) => { B.g[i] = v[j]; }); } while ((mxRuns(B).length || !mxMove(B)) && z++ < 200); }
const mxRow = i => Array.from({ length: MXW }, (_, x) => Math.floor(i / MXW) * MXW + x), mxCol = i => Array.from({ length: MXH }, (_, y) => y * MXW + i % MXW), mxBox = (i, r) => { const o = [], X = i % MXW, Y = Math.floor(i / MXW); for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) if (x >= 0 && y >= 0 && x < MXW && y < MXH) o.push(y * MXW + x); return o; };
function mxSwap(B, a, b) { const t = B.g[a]; B.g[a] = B.g[b]; B.g[b] = t; }
function mxStep(B, combo, a, b) {   // 消一轮。a、b 是刚交换的两格。没有可消的返回 null，否则返回 { die, made, fx }
  const kill = new Set(), match = new Set(), made = [], fx = [], q = [], put = i => { if (B.g[i] && !kill.has(i)) { kill.add(i); q.push(i); } }; let pair = 0;
  if (a != null) {   // 两个特殊的换到一起
    const x = B.g[a], y = B.g[b]; if (x.s === 4 || y.s === 4) { pair = 1; const o = x.s === 4 ? y : x, r = x.s === 4 ? a : b; x.s === 4 && (x.s = 0, x.k = 8); y.s === 4 && (y.s = 0, y.k = 8); fx.push({ t: 4, i: r }); kill.add(a); kill.add(b); if (o.k === 8) B.g.forEach((_, i) => put(i)); else B.g.forEach((g, i) => { if (g && g.k === o.k) { if (o.s && !g.s) g.s = o.s; put(i); } }); if (o.s) q.push(o === x ? a : b); }
    else if (x.s && y.s) { pair = 1; const s = [x.s, y.s], big = s.filter(v => v === 3).length; x.s = y.s = 0; kill.add(a); kill.add(b); if (big === 2) { fx.push({ t: 5, i: b }); mxBox(b, 2).forEach(put); } else if (big) { [-1, 0, 1].forEach(d => { const X = b % MXW + d, Y = Math.floor(b / MXW) + d; if (Y >= 0 && Y < MXH) { fx.push({ t: 1, i: Y * MXW + b % MXW }); mxRow(Y * MXW).forEach(put); } if (X >= 0 && X < MXW) { fx.push({ t: 2, i: Math.floor(b / MXW) * MXW + X }); mxCol(X).forEach(put); } }); } else { fx.push({ t: 1, i: b }, { t: 2, i: b }); mxRow(b).forEach(put); mxCol(b).forEach(put); } }
  }
  if (!pair) for (const g of mxGroups(B)) { const s = g.h > 4 || g.v > 4 ? 4 : g.h > 2 && g.v > 2 ? 3 : g.h > 3 ? 1 : g.v > 3 ? 2 : 0, at = s ? [b, a].find(i => g.c.includes(i) && !B.g[i].lk) ?? g.c.find(i => !B.g[i].lk) : null; g.c.forEach(i => { match.add(i); put(i); }); if (s && at != null) made.push({ i: at, s, k: B.g[at].k }); }
  if (!kill.size) return null;
  while (q.length) { const i = q.shift(), g = B.g[i]; if (!g || !g.s || g.boom || g.lk) continue; g.boom = 1; fx.push({ t: g.s, i }); (g.s === 1 ? mxRow(i) : g.s === 2 ? mxCol(i) : g.s === 3 ? mxBox(i, 1) : B.g.map((v, j) => v && v.k === g.k ? j : -1).filter(j => j >= 0)).forEach(put); }
  const near = new Set(); for (const i of pair ? [] : match) for (const j of [i - 1, i + 1, i - MXW, i + MXW]) if (j >= 0 && j < MXN && mxAdj(i, j) && B.g[j]?.k === 9) near.add(j); for (const j of near) kill.add(j);
  const die = []; for (const i of kill) { const g = B.g[i]; if (!g) continue; if (g.lk) { g.lk = 0; continue; } if (g.k === 9) { if (--g.hp > 0) continue; B.st++; } else if (g.k < 6) B.got[g.k]++; if (B.ic[i]) { B.ic[i]--; B.ice++; } die.push({ i, g }); B.g[i] = null; }
  for (const m of made) if (!B.g[m.i]) B.g[m.i] = { k: m.k, s: m.s, id: ++B.id }; const add = die.length * 10 * Math.min(6, combo) + made.length * 30 + fx.length * 30; B.sc += add; return { die, made, fx, add };
}
function mxDrop(B) {   // 往下掉，上面补新的；返回每个新格子从几格高的地方掉下来
  const from = new Map(); for (let x = 0; x < MXW; x++) { let y = MXH - 1; for (let v = MXH - 1; v >= 0; v--) { const g = B.g[v * MXW + x]; if (!g) continue; if (v !== y) { B.g[y * MXW + x] = g; B.g[v * MXW + x] = null; from.set(g.id, v); } y--; } for (let n = 1; y >= 0; y--, n++) { const g = { k: Math.floor(B.R() * B.nk), s: 0, id: ++B.id }; B.g[y * MXW + x] = g; from.set(g.id, -n); } } return from;
}
function mxPlay(B, a, b) { mxSwap(B, a, b); let c = 0, r; while ((r = mxStep(B, ++c, c === 1 ? a : null, b)) && c < 60) mxDrop(B); if (!mxMove(B)) mxMix(B); return c - 1; }   // 一口气算完，给电脑和测试用
function mxGain(B, a, b, L) {   // 只看第一轮能消什么，给电脑挑走法
  const C = { ...B, g: B.g.map(g => ({ ...g })), ic: [...B.ic], got: [0, 0, 0, 0, 0, 0], ice: 0, st: 0, sc: 0, R: () => .5 }; mxSwap(C, a, b); const r = mxStep(C, 1, a, b); if (!r) return -1; let v = r.die.length + r.made.length * 5; if (L) { L.goal.forEach(([t, n]) => { v += (t < 6 ? C.got[t] : t === 6 ? C.ice : t === 7 ? C.st : 0) * 3; }); } return v;
}
/* ---------- 闯关：50关，每10关换一种新麻烦 ---------- goal：[什么, 几个]，0到5 是六种图案，6 冰，7 石头，8 分数 */
const MXMV = [10,10,11,17,19,16,15,17,17,19,18,19,23,21,32,20,19,38,25,29,12,15,20,16,19,17,22,23,28,42,24,14,27,10,35,14,30,16,26,22,31,31,33,34,36,32,34,39,35,42];   // 每关给几步，电脑试玩算出来的
function mxLevel(l) {
  const R = fdRng(l * 331 + 17), ri = n => Math.floor(R() * n), ch = Math.floor((l - 1) / 10), k = (l - 1) % 10, nk = l < 4 ? 4 : l > 20 && k === 9 ? 6 : 5, o = { nk, seed: l * 7907 + 3 }, goal = [], pick = n => { const a = [...Array(nk).keys()]; while (a.length > n) a.splice(ri(a.length), 1); return a; };
  if (ch === 1 || ch > 2 && l % 2) { o.ice = ch > 2 ? 9 + Math.floor(k / 2) + ch : 8 + k; o.thick = ch > 3 || ch === 1 && k > 6 ? 1 : 0; } if (ch === 2 || ch > 2 && l % 2 === 0) { o.stone = ch > 2 ? 6 + Math.floor(k / 3) + (ch > 3 ? 1 : 0) : k > 6 ? k - 1 : 8 + Math.floor(k * .7); o.hp = ch > 3 || ch === 2 && k > 6 ? 2 : 1; } if (ch > 2) o.lock = 3 + Math.floor(k / 3) + ch - 3;
  if (o.ice) goal.push([6, o.ice + (o.thick ? Math.floor(o.ice / 2) : 0)]); if (o.stone) goal.push([7, o.stone]); if (!goal.length) { if (k % 3 === 2) goal.push([8, 1200 + l * 120]); else pick(k < 3 ? 1 : 2).forEach(q => goal.push([q, 14 + Math.floor(l * .8)])); } else if (k % 3 === 1) pick(1 + (ch > 3 ? 1 : 0)).forEach(q => goal.push([q, 14 + ch * 2])); return { l, ch, o, goal, mv: MXMV[l - 1] || 25 };
}
const mxLeft = (B, L) => L.goal.map(([t, n]) => Math.max(0, n - (t < 6 ? B.got[t] : t === 6 ? B.ice : t === 7 ? B.st : B.sc)));
function mxLock(B, n) {   // 被对手捣乱：锁住几格，消掉一次就开
  const a = B.g.map((g, i) => i).filter(i => mxFree(B, i) && !B.g[i].s), o = []; while (n-- > 0 && a.length) { const i = a.splice(Math.floor(Math.random() * a.length), 1)[0]; B.g[i].lk = 1; o.push(i); } if (!mxMove(B)) mxMix(B); return o;
}
function mxSmash(B, i) {   // 小锤子：敲掉一格
  const g = B.g[i]; if (!g) return null; if (g.lk) { g.lk = 0; return { die: [], made: [], fx: [], add: 0 }; } if (g.s === 4) g.s = 3; if (g.k === 9) B.st++; else if (g.k < 6) B.got[g.k]++; if (B.ic[i]) { B.ic[i]--; B.ice++; } B.g[i] = null; const die = [{ i, g }], fx = g.s ? [{ t: g.s, i }] : [];
  for (const j of g.s === 1 ? mxRow(i) : g.s === 2 ? mxCol(i) : g.s === 3 ? mxBox(i, 1) : []) { const v = B.g[j]; if (!v || j === i) continue; if (v.lk) { v.lk = 0; continue; } if (v.k === 9) { if (--v.hp > 0) continue; B.st++; } else B.got[v.k]++; if (B.ic[j]) { B.ic[j]--; B.ice++; } die.push({ i: j, g: v }); B.g[j] = null; } B.sc += die.length * 10; return { die, made: [], fx, add: die.length * 10 };
}
