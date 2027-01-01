// 叮当翻牌子的规则：牌怎么摆、翻两张怎么算。画面在 fun.js。
// P：{ k: 1, sd 种子, m 几张一组, w0 h0 几列几行, like 长得像, up 正翻开的, ow 每张归谁（-1 还在桌上）, c 轮到谁, sc 分数, st 连对, wt 翻错等多久, sn 步数 }
const fpSize = P => P.cw * P.ch;
function fpDeck(P) {   // 由种子算出每个位置是什么，大家算出来都一样
  const key = [P.sd, P.cw, P.ch, P.m, P.like].join(); if (fpDeck.key === key) return fpDeck.v; const R = fdRng(P.sd), mix = a => { for (let i = a.length; i-- > 1;) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, n = fpSize(P) / P.m; let pool = mix(FDG.map((_, i) => i));
  if (P.like) { const by = {}; for (const id of pool) (by[FDG[id].k[0] || '杂'] ||= []).push(id); const big = mix(Object.values(by).filter(a => a.length >= n)); if (big.length) pool = big[0]; } const a = pool.slice(0, n), o = mix(a.flatMap(id => Array(P.m).fill(id))); fpDeck.key = key; fpDeck.v = { a: o, gold: a[0] }; return fpDeck.v;
}
const fpAt = (P, i) => fpDeck(P).a[P.pm ? P.pm[i] : i];
const fpNew = (sd, cw, ch, n, o = {}) => ({ k: 1, sd, cw, ch, m: o.m || 2, like: o.like || 0, pm: o.move ? Array.from({ length: cw * ch }, (_, i) => i) : null, up: [], ow: Array(cw * ch).fill(-1), c: 0, sc: Array(n).fill(0), st: 0, ms: 0, sn: 1, ph: 'ready', t: 2.4, w: 0, bad: 0, win: -1 });
const fpCan = (P, i) => P.ph === 'play' && P.w <= 0 && i >= 0 && i < fpSize(P) && P.ow[i] < 0 && !P.up.includes(i) && P.up.length < P.m;
function fpFlip(P, i) {   // 翻一张。返回 0 还没凑齐，1 对上了，2 翻错了
  if (!fpCan(P, i)) return -1; P.up.push(i); P.sn++; P.t = 10; const a = fpAt(P, P.up[0]); if (fpAt(P, i) !== a) { P.bad = 1; P.w = 1.15; P.st = 0; P.ms++; return 2; } if (P.up.length < P.m) return 0;
  P.st++; P.sc[P.c] += (a === fpDeck(P).gold ? 3 : 1) + (P.st > 2 ? 1 : 0); for (const v of P.up) P.ow[v] = P.c; P.up = []; P.w = .35; if (P.ow.every(v => v >= 0)) P.ph = 'end'; return 1;
}
function fpBack(P, n) { P.up = []; P.bad = 0; P.sn++; P.t = 10; P.st = 0; P.c = (P.c + 1) % n; }   // 盖回去，换下一个人
function fpSwap(P) { const a = P.ow.map((v, i) => i).filter(i => P.ow[i] < 0); if (a.length < 4) return null; const x = a.splice(Math.floor(Math.random() * a.length), 1)[0], y = a[Math.floor(Math.random() * a.length)]; [P.pm[x], P.pm[y]] = [P.pm[y], P.pm[x]]; return [x, y]; }   // 两张牌偷偷换位置
function fpBot(P, mem, p) {   // 电脑：见过的牌按记性想起来几张，凑得上就翻，凑不上翻没见过的
  const free = P.ow.map((v, i) => i).filter(i => P.ow[i] < 0 && !P.up.includes(i)), rk = [...mem].filter(i => free.includes(i) && Math.random() < p), need = P.up.length ? fpAt(P, P.up[0]) : null, any = a => a[Math.floor(Math.random() * a.length)], fresh = free.filter(i => !mem.has(i));
  if (need) { const h = rk.find(i => fpAt(P, i) === need); return h ?? any(fresh.length ? fresh : free); } for (const i of rk) if (rk.filter(j => fpAt(P, j) === fpAt(P, i)).length >= P.m) return i; return any(fresh.length ? fresh : free);
}
/* ---------- 闯关：30关，三章 ---------- */
const FPCH = [['认认脸', '#2f9e6a'], ['牌会搬家', '#3f7fd0'], ['三张一组', '#c65a2e']];
function fpLevel(l) {
  const ch = Math.floor((l - 1) / 10), k = (l - 1) % 10, two = [[2, 3], [3, 4], [4, 4], [4, 4], [4, 5], [4, 5], [4, 6], [4, 6], [5, 6], [6, 6]], mv = [[3, 4], [4, 4], [4, 4], [4, 5], [4, 5], [4, 6], [4, 6], [5, 6], [5, 6], [6, 6]], tr = [[3, 3], [3, 4], [3, 5], [3, 6], [4, 6], [4, 6], [5, 6], [5, 6], [6, 6], [6, 6]], [cw, h] = [two, mv, tr][ch][k], m = ch === 2 ? 3 : 2, n = cw * h / m, f = (ch === 2 ? 2.1 : 1) * (ch === 1 ? 1.15 : 1);
  return { l, ch, cw, h, m, like: k > 6 || ch === 2 && k > 4 ? 1 : 0, move: ch === 1 || ch === 2 && k > 7 ? 1 : 0, lim: Math.ceil(n * 1.35 * f) + 3, s3: Math.ceil(n * .7 * f), s2: Math.ceil(n * 1.1 * f) + 1, see: 1 + cw * h * .07 };
}
