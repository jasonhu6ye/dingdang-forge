// “翻个底朝天”的货堆和题目：同一个种子，每个人算出来的都一模一样，所以联机只传种子。只算数，不碰界面。
const fdRng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const FDW = 360, FDC = 60, FDR = 57;   // 货堆宽、每格宽高
const FDK = ['', '点名', '找一类', '看样子', '多样齐找', '找状态', '抓成精的', '找一对', '看影子', '猜谜', '按顺序', '反着来', '抓会跑的'];
// 看颜色出题时，身上还带着这些颜色的东西不放进来，免得说不清
const FDCOL = { fire: '黄橙', lamp: '棕', plant: '棕红', rose: '绿粉', cup: '棕', chest: '黄', p1: '红白', p2: '棕', p3: '红蓝', p4: '黄', f1: '白红', f3: '黄橙', sock: '红', slip: '红', plung: '棕', abac: '黄', horn: '棕', gong: '红', lock: '灰', kite: '红', mirr: '黄', mail: '红', scroll: '棕红蓝', snow: '蓝红', bell2: '棕', xmas: '红棕', gfish: '黄', star: '黄', egg: '黄', leg: '白', moon: '黄', corn: '绿', fish: '灰', melon: '绿', gourd: '黄红', jar: '红', candle: '黄', torch: '黄棕橙', broom: '棕', ring: '蓝', brush: '棕', noodle: '黄棕', drum: '白', crack: '黄', hongb: '黄', rocket: '红黄', candy: '红', coral: '红', fan: '红', carrot: '红黄绿', rice: '黑', glass: '蓝黄', wood: '黄', turtle: '黄', straw: '红棕', crown: '红', magic: '紫黄', bell: '棕', pot: '蓝黄', pick: '棕', chili: '绿', apple: '绿', ruby: '粉', sciss: '灰', magnet: '白', pig: '红', pop: '红棕', dice: '红', pump: '红黄', anvil: '蓝棕', mallet: '棕', ore: '橙红', key: '棕', ice: '紫', feath: '蓝', gear: '蓝', stool: '黄', board: '黄', book: '蓝', umb: '蓝' };
const FDSHAPE = { 圆圆的: ['coin', 'apple', 'clock', 'gear', 'bun', 'egg'], 长长的: ['w0', 'w2', 'w11', 'brush', 'broom', 'rod', 'feath', 'key', 'candle', 'torch', 'horn', 'wood', 'hawt', 'banana'], 方方的: ['chest', 'book', 'mail', 'dice', 'scroll', 'abac', 'board', 'lock', 'pillow'] };
const FDDARK = ['coin', 'moon', 'gong', 'apple', 'ruby', 'mail', 'book', 'scroll', 'board', 'abac', 'hongb', 'pillow', 'dice', 'coal', 'ore', 'jar', 'candle', 'glass', 'pail', 'keg', 'ink', 'bun'];   // 影子太像别人的，不出影子题
const FDNUM = ['bun', 'apple', 'pail', 'chest', 'drum', 'gear', 'clock', 'pillow', 'bell', 'lock', 'jar', 'book'], FDSIZE = ['bun', 'apple', 'melon', 'pot', 'pig', 'crab', 'gfish', 'leg', 'rice', 'turtle', 'bell', 'pail'];
const FDRUN = ['p0', 'p1', 'p2', 'p3', 'crab', 'turtle', 'f0', 'gfish'];
/* 出一道题。o：d 难度0到10，th 章节1到6，fe 当前节日编号，rows 几行，kinds 可以出哪些题型，need 指定要找几个，trap 放几个陷阱，gold 有没有金元宝，guess 你说我找
   返回 { k 题型, txt, sub, seq 要不要按顺序, dark 影子题, sl [{ n 要几个, ok 哪些东西算, g, o, lb }], it [{ g, o, x, y, r, z, sq, mv, tr }], h 高度 } */
function fdTask(seed, o = {}) {
  const R = fdRng(seed), ri = n => Math.floor(R() * n), one = a => a[ri(a.length)], mix = a => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const d = clamp(o.d ?? 4, 0, 10), rows = o.rows || 7, cells = rows * 6, fe = o.fe ?? -1, pool = [];
  FDG.forEach((g, i) => { if (g.x || g.fe >= 0 && g.fe !== fe) return; for (let k = o.th && g.th === o.th || g.fe >= 0 ? 3 : 1; k--;) pool.push(i); });
  const base = FDG.map((g, i) => i).filter(i => pool.includes(i)), G = i => FDG[i], N = Math.min(cells - 2, Math.round((16 + d * 2.3) * rows / 7)), it = [], sl = [], add = (g, v = {}, more = {}) => { it.push({ g, o: v, z: 1, ...more }); return it.length - 1; };
  let k = o.guess ? 0 : one(o.kinds?.length ? o.kinds : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), txt = '', sub = '', seq = false, dark = false, no = () => false, fill = null, need = o.need || 0; const n0 = (a, b) => need || a + ri(b - a + 1);
  const live = base.filter(i => G(i).pet >= 0 || G(i).foe >= 0), name = i => G(i).n;
  if (!k) {   // 你说我找：每样都不同，一个接一个找
    const a = mix(base.filter(i => G(i).head < 0)).slice(0, Math.min(26, cells)); a.forEach(g => add(g)); mix(a.map((_, i) => i)).slice(0, 14).forEach(i => sl.push({ n: 1, ok: [i], g: it[i].g, o: {}, lb: name(it[i].g) })); seq = true; fill = []; txt = '听描述，找东西';
  } else if (k === 1) { const g = one(pool), n = n0(3, 4); for (let i = 0; i < n + (need ? 1 : ri(2)); i++) add(g); no = i => i === g; sl.push({ n, m: x => x.g === g, g, lb: name(g) }); txt = `${n}${G(g).u}${name(g)}`; }
  else if (k === 2) { const t = one(Object.keys(GCLS)), a = base.filter(i => G(i).k.includes(t) && !G(i).a.includes(t)), n = n0(3, 5), b = mix(a); for (let i = 0; i < n + (need ? 2 : ri(2)); i++) add(b[i % b.length]); no = i => G(i).k.includes(t) || G(i).a.includes(t); sl.push({ n, m: x => G(x.g).k.includes(t), lb: GCLS[t][1] }); txt = `${n}样${GCLS[t][0]}`; }
  else if (k === 3) {
    const n = n0(3, 5); if (!need && R() < .3) { const s = one(Object.keys(FDSHAPE)), a = FDSHAPE[s].map(q => GK[q]), b = mix(a); fill = Object.keys(FDSHAPE).filter(q => q !== s).flatMap(q => FDSHAPE[q].map(z => GK[z])); for (let i = 0; i < n + ri(2); i++) add(b[i % b.length]); sl.push({ n, m: x => a.includes(x.g), lb: s }); txt = `${n}样${s}东西`; }
    else { const col = one(['红', '黄', '绿', '蓝', '粉', '白', '棕']), a = base.filter(i => G(i).c === col && G(i).head < 0), b = mix(a); no = i => G(i).c === col || G(i).head >= 0 || (FDCOL[G(i).id] || '').includes(col) || col === '粉' && '红紫'.includes(G(i).c) || col === '棕' && '橙黄'.includes(G(i).c) || col === '黄' && G(i).c === '橙' || col === '红' && '橙粉'.includes(G(i).c); for (let i = 0; i < n + (need ? 2 : ri(2)); i++) add(b[i % b.length]); sl.push({ n, m: x => a.includes(x.g), lb: col + '色' }); txt = `${n}样${col}色的东西`; sub = '看它身上最多的颜色'; }
  } else if (k === 4) { const m = need ? Math.min(6, need) : d > 5 ? 4 : 3, a = mix([...new Set(mix(pool))]).slice(0, m); a.forEach((g, j) => { const n = need > 6 && j < need - 6 ? 2 : 1; for (let i = 0; i < n; i++) add(g); sl.push({ n, m: x => x.g === g, g, lb: name(g) }); }); no = i => a.includes(i); txt = '凑齐这几样'; sub = a.map(name).join('、'); }
  else if (k === 5) {
    const n = n0(2, 3); if (R() < .45) { const e = 1 + ri(3), arm = base.filter(i => G(i).w >= 0 && G(i).w !== 3 && G(i).w !== 4); for (let i = 0; i < n; i++) add(one(arm), { e }); for (let i = 0; i < 4 + d / 2; i++) add(one(arm), { e: [1, 2, 3, 0].filter(q => q !== e)[ri(3)] }); sl.push({ n, m: x => x.o.e === e, lb: GEL[e] }); txt = `${n}件${GEL[e]}兵器装备`; }
    else { const s = 1 + ri(4), any = R() < .5, g = one(live), a = any ? live : [g]; for (let i = 0; i < n; i++) add(any ? one(live) : g, { st: s }); for (let i = 0; i < 4 + d / 2; i++) add(any ? one(live) : R() < .7 ? g : one(live), { st: [0, 1, 2, 3, 4].filter(q => q !== s)[ri(4)] }); no = i => live.includes(i); sl.push({ n, m: x => x.o.st === s && (any || x.g === g), lb: GST[s] }); txt = any ? `${n}个${GST[s]}小家伙` : `${n}${G(g).u}${GST[s]}${name(g)}`; }
  } else if (k === 6) { const n = n0(2, 3), bad = ['beard', 'pillow', 'star', 'scroll', 'crab', 'turtle', 'gfish', 'pump', 'fish', 'pig', 'dice', 'kite', 'rod', 'feath', 'coral', 'crack'], a = base.filter(i => !G(i).k.includes('live') && G(i).head < 0 && G(i).w < 0 && !bad.includes(G(i).id)), few = mix(a).slice(0, 5 + ri(4)); fill = few; for (let i = 0; i < n; i++) add(one(few), { od: 1 + ri(3) }); sl.push({ n, m: x => x.o.od > 0, lb: '成精的' }); txt = `${n}个成精的东西`; sub = '长眼睛、贴膏药、留胡子的都算'; }
  else if (k === 7) { const n = need ? Math.ceil(need / 2) : d > 5 ? 2 : 1, a = mix(base.filter(i => G(i).head < 0)); fill = a.slice(n); for (let j = 0; j < n; j++) { add(a[j]); add(a[j]); sl.push({ n: 2, m: x => x.g === a[j], lb: n > 1 ? `第${j + 1}对` : '一对' }); } txt = n > 1 ? `${n}对一模一样的` : '唯一的一对'; sub = '其他东西都只有一个'; }
  else if (k === 8) { const n = need ? Math.min(6, need) : d > 5 ? 3 : 2, a = mix(base.filter(i => G(i).head < 0 && !FDDARK.includes(G(i).id))).slice(0, n); a.forEach(g => { add(g); sl.push({ n: 1, m: x => x.g === g, g, lb: '' }); }); no = i => a.includes(i); dark = true; txt = '看影子找东西'; }
  else if (k === 9) { const m = need ? Math.min(3, need) : d > 5 ? 2 : 1, a = mix(base.filter(i => G(i).rd)).slice(0, m); a.forEach(g => { add(g); sl.push({ n: 1, m: x => x.g === g, lb: m > 1 ? `谜${sl.length + 1}` : '谜底' }); }); no = i => a.includes(i); txt = a.map((g, i) => (m > 1 ? `${i + 1}. ` : '') + G(g).rd).join('\n'); sub = m > 1 ? '猜谜，每条找一样' : '猜谜，找出它'; }
  else if (k === 10) { const n = need || (d > 5 ? 6 : 4 + ri(2)), byN = R() < .5; seq = true; if (byN) { const g = GK[one(FDNUM)]; for (let i = 1; i <= n; i++) { add(g, { nb: i }, { sq: i }); sl.push({ n: 1, m: x => x.sq === i, lb: String(i) }); } no = i => i === g; txt = `从1点到${n}`; sub = `找带号码的${name(g)}`; } else { const g = GK[one(FDSIZE)], m = Math.min(5, n); for (let i = 1; i <= m; i++) { add(g, {}, { sq: i, z: [0, .52, .74, .97, 1.2, 1.46][i + (m < 5 ? 1 : 0)] }); sl.push({ n: 1, m: x => x.sq === i, lb: ['', '最小', '第2', '第3', '第4', '第5'][i] }); } no = i => i === g; txt = `从小到大点${m}${G(g).u}${name(g)}`; } }
  else if (k === 11) { const g = one(pool), n = n0(5, 7); for (let i = 0; i < N * .5; i++) add(g); no = i => i === g; sl.push({ n, m: x => x.g !== g, lb: '别的' }); txt = `除了${name(g)}，别的都行`; sub = `随便拿${n}样`; }
  else { const g = GK[one(FDRUN)], n = need ? Math.min(6, need) : 2 + ri(2); for (let i = 0; i < n; i++) add(g, {}, { mv: 1 }); no = i => i === g; sl.push({ n, m: x => !!x.mv, g, lb: name(g) }); txt = `抓住${n}${G(g).u}乱跑的${name(g)}`; }
  // 补满别的东西，再放陷阱和金元宝
  const used = new Set(it.map(x => x.g)); let guard = 0; const src = fill || pool; if (k) while (it.length < N && src.length && guard++ < 900) { const g = k === 7 ? src[it.length - sl.length * 2] : one(src); if (g == null) break; if (no(g)) continue; add(g, d > 4 && k !== 7 && k !== 6 && live.includes(g) && R() < .3 ? { st: 1 + ri(4) } : {}); }
  for (let i = 0; i < (o.trap || 0) && it.length < cells; i++) add(GK[one(['keg', 'ink', 'chick'])], {}, { tr: 1 }); if (o.gold && it.length < cells && R() < .22) add(GK.ingot, {}, { tr: 2 });
  sl.forEach(s => { if (!s.ok) { s.ok = it.map((x, i) => !x.tr && s.m(x) ? i : -1).filter(i => i >= 0); delete s.m; } });
  // 摆开：每格一样，随机挪一点、歪一点，保证都看得见
  const cell = mix(Array.from({ length: cells }, (_, i) => i)); it.forEach((x, i) => { const q = cell[i]; x.x = (q % 6 + .5) * FDC + (R() - .5) * 15; x.y = (Math.floor(q / 6) + .5) * FDR + (R() - .5) * 13; x.r = (R() - .5) * (k === 8 || x.o.nb || x.o.od ? .3 : .7); if (x.mv) x.mv = [30 + ri(40), 18 + ri(30), .5 + R() * .5, .4 + R() * .5, R() * 6]; if (x.z > 1.2) { x.x = clamp(x.x, 44, FDW - 44); x.y = clamp(x.y, 44, rows * FDR - 44); } });
  return { k, txt, sub, seq, dark, sl, it, h: rows * FDR };
}
// 第几件东西现在在哪（会跑的随时间动）
const fdAt = (x, t) => x.mv ? [clamp(x.x + Math.sin(t * x.mv[2] + x.mv[4]) * x.mv[0], 26, FDW - 26), clamp(x.y + Math.sin(t * x.mv[3] * 1.7 + x.mv[4] * 2) * x.mv[1], 26, 2000)] : [x.x, x.y];
// 点了第 i 件：返回属于第几格；-1 点错；-2 这格已经满了
function fdHit(Q, cnt, i) {
  if (Q.seq) { const c0 = Q.sl.findIndex((s, k) => cnt[k] < s.n); return c0 >= 0 && Q.sl[c0].ok.includes(i) ? c0 : -1; }
  let full = false; for (let k = 0; k < Q.sl.length; k++) if (Q.sl[k].ok.includes(i)) { if (cnt[k] < Q.sl[k].n) return k; full = true; } return full ? -2 : -1;
}
const fdNeed = Q => Q.sl.reduce((a, s) => a + s.n, 0);
/* ---------- 闯关：6章60关 ---------- */
const FDCH = [['铁匠铺仓库', '#b9814e', '#8a5a34'], ['夜市小摊', '#7a5aa8', '#543a80'], ['后厨房', '#d9a066', '#a96a3a'], ['深矿洞', '#6b7690', '#474f68'], ['龙宫库房', '#4aa3b8', '#2a7088'], ['妖王老巢', '#a8506a', '#742f4c']];
const FDNEW = { 1: 1, 2: 2, 3: 4, 4: 3, 6: 11, 8: 9, 11: 5, 13: 6, 16: 7, 18: 8, 21: 10, 24: 12 };   // 第几关教哪种题
function fdLevel(l) {
  const ch = Math.floor((l - 1) / 10), k = (l - 1) % 10 + 1, boss = k === 10, open = Object.entries(FDNEW).filter(q => +q[0] <= l).map(q => q[1]), nw = FDNEW[l], d = clamp(ch * 1.35 + k * .22, .5, 10), n = boss ? 5 : k > 5 || ch > 1 ? 4 : 3, qs = [], R = fdRng(l * 7919 + 13); let last = 0, sec = 0;
  for (let i = 0; i < n; i++) { let kd = nw && !i ? nw : 0, z = 0; while (!kd || kd === last && z++ < 9) kd = open[Math.floor(R() * open.length)]; last = kd; const c = { seed: l * 1009 + i * 97 + 5, d, th: ch + 1, kinds: [kd], rows: ch > 2 && !boss && k % 3 === 0 ? 10 : 7, trap: ch < 2 ? 0 : ch < 4 ? 1 : 2, gold: 1 }; qs.push(c); const Q = fdTask(c.seed, c); sec += 5 + fdNeed(Q) * (2.1 + Q.it.length * .025) + (kd === 9 || kd === 7 || kd === 8 ? 5 : 0); }
  return { l, ch, boss, nw, qs, sec: Math.round(sec * (1.1 - ch * .04)) };
}
const fdDaily = day => { const R = fdRng(day * 31 + 7), a = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; return [0, 1, 2, 3, 4].map(i => { const kd = a.splice(Math.floor(R() * a.length), 1); return { seed: day * 1009 + i * 97, d: 4 + i, kinds: kd, th: 1 + day % 6, rows: 7 }; }); };
