// 画板引擎：一幅画就是一串字符，能传给朋友、能存进画册，也能把游戏里的物品描成画。
// 坐标 0到359。一笔 = ~ 工具 颜色 起点4字符，后面每个点2字符（相对位移 -40到40），隔得远用 ! 加4字符。工具 0到2笔，3到5橡皮，6涂色。
const HBN = 360, HBS = 720, HBMAX = 2400, HBA = (() => { let s = ''; for (let i = 35; i < 126; i++) { const k = String.fromCharCode(i); if (!'\\<>&`'.includes(k)) s += k; } return s; })();   // 86个字符，没有引号、反斜杠、! 和 ~
const HBC = ['#2b1a2e', '#8d7a92', '#ffffff', '#e8372c', '#ff8a2b', '#ffd23f', '#3fae5c', '#8ee07a', '#2f74e8', '#7cc9ee', '#8a5cff', '#ff8fb8', '#a5673a', '#ffd9b0'], HBCN = ['黑', '灰', '白', '红', '橙', '黄', '绿', '浅绿', '蓝', '浅蓝', '紫', '粉', '棕', '肉色'], HBPICK = [0, 1, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13], HBW = [5, 11, 24, 16, 34, 64], HBPAPER = '#fffdf6';
const hbE = v => HBA[Math.floor(v / 80)] + HBA[v % 80], hbD = (s, i) => HBA.indexOf(s[i]) * 80 + HBA.indexOf(s[i + 1]), hbIn = v => clamp(Math.round(v), 0, HBN - 1);
function hbPut(pts, tool, col) {   // 点 → 一笔
  let s = '~' + HBA[tool] + HBA[col] + hbE(pts[0][0]) + hbE(pts[0][1]), [x, y] = pts[0];
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i], dx = a - x, dy = b - y; s += Math.abs(dx) > 40 || Math.abs(dy) > 40 ? '!' + hbE(a) + hbE(b) : HBA[dx + 40] + HBA[dy + 40]; x = a; y = b; } return s;
}
function hbGet(s) {   // 一笔 → 点；坏数据返回空
  const t = HBA.indexOf(s[0]), c = HBA.indexOf(s[1]), ok = v => v >= 0 && v < HBN; if (t < 0 || t > 6 || !HBC[c]) return null; let x = hbD(s, 2), y = hbD(s, 4); if (!ok(x) || !ok(y)) return null; const p = [[x, y]];
  for (let i = 6; i + 1 < s.length;) { if (s[i] === '!') { x = hbD(s, i + 1); y = hbD(s, i + 3); i += 5; } else { x += HBA.indexOf(s[i]) - 40; y += HBA.indexOf(s[i + 1]) - 40; i += 2; } if (!ok(x) || !ok(y)) break; p.push([x, y]); } return { t, c, p };
}
const hbSafe = s => typeof s === 'string' && s.length <= HBMAX + 200 ? s : '', hbSplit = s => hbSafe(s).split('~').slice(1, 400);
/* ---------- 五种笔迹 ---------- */
const HBPEN = [['圆头笔', 0, '干净利落'], ['蜡笔', 0, '一开始就有'], ['彩铅', 150], ['毛笔', 300], ['荧光笔', 300]], hbTex = new Map();
function hbTexture(col, kind) {   // 有颗粒的颜色
  const k = col + kind; let p = hbTex.get(k); if (p) return p; const a = document.createElement('canvas'); a.width = a.height = 96; const q = a.getContext('2d'), R = fdRng(kind * 99 + 7); q.fillStyle = col; q.fillRect(0, 0, 96, 96); q.globalCompositeOperation = 'destination-out';
  if (kind === 1) for (let i = 0; i < 900; i++) { q.globalAlpha = .25 + R() * .6; q.fillRect(R() * 96, R() * 96, 1 + R() * 2.6, 1 + R() * 1.6); } else { q.globalAlpha = .5; q.lineWidth = 1.2; for (let i = -96; i < 96; i += 3.5) { q.beginPath(); q.moveTo(i + R() * 2, 0); q.lineTo(i + 96 + R() * 2, 96); q.stroke(); } }
  p = q.createPattern(a, 'repeat'); if (hbTex.size > 60) hbTex.clear(); hbTex.set(k, p); return p;
}
function hbTrace(q, p, k) { q.beginPath(); q.moveTo(p[0][0] * k, p[0][1] * k); if (p.length < 2) q.lineTo(p[0][0] * k + .1, p[0][1] * k); for (let i = 1; i < p.length - 1; i++) q.quadraticCurveTo(p[i][0] * k, p[i][1] * k, (p[i][0] + p[i + 1][0]) / 2 * k, (p[i][1] + p[i + 1][1]) / 2 * k); if (p.length > 1) q.lineTo(p.at(-1)[0] * k, p.at(-1)[1] * k); }
function hbLine(q, S, pen = 0, k = HBS / HBN, flat) {   // 画一笔。flat 是算涂色边界用的实心版本
  const er = S.t > 2, col = er ? HBPAPER : HBC[S.c], w = HBW[S.t] * k; q.save(); q.lineCap = q.lineJoin = 'round'; q.lineWidth = w; q.strokeStyle = col; if (er || !pen || flat && pen !== 3) { if (flat && !er) { q.lineWidth = w * [1, 1, .86, 1, 1.25][pen]; if (pen === 4) q.lineCap = S.p.length < 2 ? 'square' : 'butt'; } hbTrace(q, S.p, k); q.stroke(); }
  else if (pen === 1) { q.strokeStyle = hbTexture(col, 1); hbTrace(q, S.p, k); q.stroke(); q.globalAlpha = .55; q.lineWidth = w * .55; q.translate(w * .1, -w * .08); hbTrace(q, S.p, k); q.stroke(); }
  else if (pen === 2) { q.strokeStyle = hbTexture(col, 2); q.globalAlpha = .9; q.lineWidth = w * .86; hbTrace(q, S.p, k); q.stroke(); q.globalAlpha = .6; q.strokeStyle = col; q.lineWidth = Math.max(1.5, w * .2); for (const d of [-.26, .22]) { q.save(); q.translate(w * d, -w * d); hbTrace(q, S.p, k); q.stroke(); q.restore(); } }
  else if (pen === 3) { q.fillStyle = col; const p = S.p, L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const all = L.at(-1), zone = Math.min(34, all * .35); if (all < 2) { q.beginPath(); q.ellipse(p[0][0] * k, p[0][1] * k, w * .5, w * .62, .6, 0, TAU); q.fill(); } else for (let i = 1; i < p.length; i++) { const d = L[i] - L[i - 1], n = Math.max(1, Math.ceil(d / 1.4)), an = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]); for (let j = 0; j <= n; j++) { const u = j / n, at = L[i - 1] + d * u, r = w * .5 * (.28 + .72 * Math.min(1, at / zone, (all - at) / zone + .12)) * (.86 + .26 * Math.abs(Math.sin(an + .8))); q.beginPath(); q.arc((p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u) * k, (p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u) * k, r, 0, TAU); q.fill(); } } }
  else { q.globalCompositeOperation = 'multiply'; q.globalAlpha = S.c ? .62 : .8; q.lineCap = 'butt'; q.lineWidth = w * 1.25; if (S.p.length < 2) q.lineCap = 'square'; hbTrace(q, S.p, k); q.stroke(); } q.restore();
}
/* ---------- 一块画布：a 看得见的，b 只用来算涂色边界 ---------- */
class HBoard {
  constructor(pen = 0) { this.pen = pen; this.a = document.createElement('canvas'); this.b = document.createElement('canvas'); for (const k of [this.a, this.b]) k.width = k.height = HBS; this.qa = this.a.getContext('2d'); this.qb = this.b.getContext('2d', { willReadFrequently: true }); this.wipe(); }
  wipe() { for (const q of [this.qa, this.qb]) { q.globalCompositeOperation = 'source-over'; q.fillStyle = HBPAPER; q.fillRect(0, 0, HBS, HBS); } this.done = []; this.live = null; this.str = ''; this.rev = 0; this.n = 0; this.len = 0; }
  bake(s) { const S = hbGet(s); this.done.push(s); if (!S) return; if (S.t === 6) return this.pour(S); hbLine(this.qa, S, this.pen); hbLine(this.qb, S, this.pen, HBS / HBN, 1); }
  pour(S) {   // 从一点往外涂，碰到线就停
    const n = HBS, im = this.qb.getImageData(0, 0, n, n), d = new Uint32Array(im.data.buffer), x0 = S.p[0][0] * 2, y0 = S.p[0][1] * 2, k0 = d[y0 * n + x0], r0 = k0 & 255, g0 = k0 >> 8 & 255, b0 = k0 >> 16 & 255, seen = new Uint8Array(n * n), st = [x0, y0], m = this.m ||= document.createElement('canvas'); m.width = m.height = n;
    const ok = i => { if (seen[i]) return false; const v = d[i]; return Math.abs((v & 255) - r0) + Math.abs((v >> 8 & 255) - g0) + Math.abs((v >> 16 & 255) - b0) < 70; }; while (st.length) { const y = st.pop(); let x = st.pop(); if (!ok(y * n + x)) continue; while (x > 0 && ok(y * n + x - 1)) x--; let up = 0, dn = 0; for (; x < n && ok(y * n + x); x++) { const i = y * n + x; seen[i] = 1; if (y > 0) { const o = ok(i - n); if (o && !up) st.push(x, y - 1); up = o; } if (y < n - 1) { const o = ok(i + n); if (o && !dn) st.push(x, y + 1); dn = o; } } }
    const q = m.getContext('2d'), out = q.createImageData(n, n), o = new Uint32Array(out.data.buffer), h = HBC[S.c], v = (255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0; for (let i = 0; i < seen.length; i++) if (seen[i]) o[i] = v; q.putImageData(out, 0, 0);
    for (const z of [this.qa, this.qb]) { z.save(); for (const [dx, dy] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) z.drawImage(m, dx, dy); z.restore(); } if (this.pen === 1 || this.pen === 2) this.grain(q, m);
  }
  grain(q, m) { const t = this.g ||= document.createElement('canvas'); t.width = t.height = HBS; const z = t.getContext('2d'); z.drawImage(m, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = 'rgba(255,255,255,.22)'; z.fillRect(0, 0, HBS, HBS); z.globalCompositeOperation = 'destination-out'; z.fillStyle = hbTexture('#000000', 1); z.fillRect(0, 0, HBS, HBS); this.qa.drawImage(t, 0, 0); }
  sync(s, all) {   // 跟上最新的一串。最后一笔可能还没画完，先浮在上面
    s = hbSafe(s); if (s === this.str && !all) return; this.str = s; const L = hbSplit(s), last = L.at(-1), keep = all || last && HBA.indexOf(last[0]) === 6 ? L.length : Math.max(0, L.length - 1); let same = this.done.length <= keep; for (let i = 0; same && i < this.done.length; i++) if (this.done[i] !== L[i]) same = false;
    if (!same) { const r = this.rev; this.wipe(); this.str = s; this.rev = r; this.n = -1; } while (this.done.length < keep) this.bake(L[this.done.length]); if (L.length !== this.n) { if (this.n >= 0) this.rev = 0; this.n = L.length; } this.live = keep < L.length ? hbGet(last) : null; this.len = L.length;
  }
  paint(q, x, y, s, dt = 9) {   // 画到屏幕上，没画完的那一笔慢慢长出来
    q.drawImage(this.a, x, y, s, s); const S = this.live; if (!S) return; const n = S.p.length; this.rev = Math.min(n, this.rev + dt * Math.max(14, (n - this.rev) * 5)); const m = Math.max(1, Math.ceil(this.rev)); q.save(); q.translate(x, y); q.beginPath(); q.rect(0, 0, s, s); q.clip(); hbLine(q, { ...S, p: S.p.slice(0, m) }, this.pen, s / HBN); q.restore();
  }
}
const hbShots = new Map(); function hbShot(s, pen = 0, size = 240) { const k = pen + '|' + size + '|' + s; let o = hbShots.get(k); if (o) return o; const b = hbShot.b ||= new HBoard(); b.pen = pen; b.wipe(); b.sync(s, 1); o = document.createElement('canvas'); o.width = o.height = size; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(b.a, 0, 0, size, size); b.wipe(); if (hbShots.size > 60) hbShots.clear(); hbShots.set(k, o); return o; }   // 一整幅画的小图
/* ---------- 手里的笔：边画边压缩 ---------- */
class HPen {
  constructor() { this.L = []; this.cur = null; }
  get str() { return this.L.join('') + (this.cur ? hbPut(this.cur.p, this.cur.t, this.cur.c) : ''); }
  get used() { return this.str.length; }
  down(x, y, t, c) { this.up(); this.cur = { t, c, p: [[hbIn(x), hbIn(y)]], q: [] }; }
  move(x, y, straight) {   // 走得直就只留两头
    const C = this.cur; if (!C) return; x = hbIn(x); y = hbIn(y); if (straight) { C.p = [C.p[0], [x, y]]; return; } const P = C.p, a = P[C.k ?? 0], e = P.at(-1); if (Math.hypot(x - e[0], y - e[1]) < 2.5) return; if (P.length === 1) { P.push([x, y]); C.q = []; C.k = 0; return; }
    const d = Math.hypot(x - a[0], y - a[1]) || 1, far = [...C.q, e].some(([u, v]) => Math.abs((x - a[0]) * (v - a[1]) - (y - a[1]) * (u - a[0])) / d > 1.5) || d < Math.hypot(e[0] - a[0], e[1] - a[1]); if (far || d > 56) { C.k = P.length - 1; C.q = []; P.push([x, y]); } else { C.q.push(e); P[P.length - 1] = [x, y]; }
  }
  up() { if (this.cur) { this.L.push(hbPut(this.cur.p, this.cur.t, this.cur.c)); this.cur = null; } }
  fill(x, y, c) { this.up(); this.L.push('~' + HBA[6] + HBA[c] + hbE(hbIn(x)) + hbE(hbIn(y))); }
  undo() { this.up(); return this.L.pop(); }
}
/* ---------- 把物品描成一幅画：先勾线，再上色 ---------- */
const HTR = new Map();
function hbItem(g) {   // 返回 [{ c 颜色, p 一圈点, a 大小 }]，从大到小
  const old = HTR.get(g); if (old) return old; const n = 180, k = document.createElement('canvas'); k.width = k.height = n; const q = k.getContext('2d', { willReadFrequently: true }); q.lineJoin = 'round'; q.translate(n / 2, n / 2); q.scale(2.35, 2.35); drawGood(q, g, {}); const d = q.getImageData(0, 0, n, n).data, id = new Int16Array(n * n).fill(-1), pal = [];
  for (let i = 0; i < n * n; i++) { if (d[i * 4 + 3] < 130) continue; const r = d[i * 4], e = d[i * 4 + 1], b = d[i * 4 + 2]; let j = pal.findIndex(c => Math.abs(c[0] - r) + Math.abs(c[1] - e) + Math.abs(c[2] - b) < 54); if (j < 0) { if (pal.length > 90) continue; j = pal.length; pal.push([r, e, b]); } id[i] = j; }
  const lab = new Int32Array(n * n), R = []; for (let i = 0; i < n * n; i++) { if (id[i] < 0 || lab[i]) continue; const c = id[i], L = R.length + 1, st = [i]; lab[i] = L; let m = 0; while (st.length) { const v = st.pop(), x = v % n, y = v / n | 0; m++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, w = Y * n + X; if (X >= 0 && Y >= 0 && X < n && Y < n && !lab[w] && id[w] === c) { lab[w] = L; st.push(w); } } } R.push({ c: pal[c], i, m, L }); }
  const out = []; for (const z of R) { if (z.m < 26) continue; const p = hbEdge(lab, n, z.L, z.i), s = hbSlim(p, .75); if (s.length < 3) continue; let a = 0; s.forEach(([x, y], i) => { const [u, v] = s[(i + 1) % s.length]; a += x * v - u * y; }); a = Math.abs(a) / 2; if (a < 14 || z.m / a < .12 && a < 60) continue; out.push({ c: `rgb(${z.c})`, d: z.c[0] + z.c[1] + z.c[2] < 190, p: s.map(([x, y]) => [x * 2, y * 2]), a }); }
  out.sort((x, y) => y.a - x.a); if (HTR.size > 40) HTR.clear(); HTR.set(g, out); return out;
}
function hbEdge(lab, n, L, i0) {   // 沿着外边走一圈
  const at = (x, y) => x >= 0 && y >= 0 && x < n && y < n && lab[y * n + x] === L, D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], sx = i0 % n, sy = i0 / n | 0, p = [[sx, sy]]; let x = sx, y = sy, d = 0; for (let k = 0; k < 4000; k++) { let f = -1; for (let j = 0; j < 8; j++) { const e = (d + 6 + j) % 8; if (at(x + D[e][0], y + D[e][1])) { f = e; break; } } if (f < 0) break; x += D[f][0]; y += D[f][1]; d = f; if (x === sx && y === sy) break; p.push([x, y]); } return p;
}
function hbSlim(p, e) { if (p.length < 4) return p; const go = (a, b) => { let m = 0, k = -1; const [x, y] = p[a], [u, v] = p[b], d = Math.hypot(u - x, v - y) || 1; for (let i = a + 1; i < b; i++) { const q = d < 1.5 ? Math.hypot(p[i][0] - x, p[i][1] - y) : Math.abs((u - x) * (p[i][1] - y) - (v - y) * (p[i][0] - x)) / d; if (q > m) m = q, k = i; } return m > e ? [...go(a, k), ...go(k, b).slice(1)] : [p[a], p[b]]; }; return go(0, p.length - 1); }
function hbItemAt(q, g, x, y, s, u, pen = 1) {   // u 从0到1：前六成勾线，后四成上色
  const R = hbItem(g), k = s / HBN; q.save(); q.translate(x, y); q.scale(k, k); q.lineJoin = q.lineCap = 'round'; const path = (p, m) => { q.beginPath(); q.moveTo(p[0][0], p[0][1]); const n = Math.max(1, Math.ceil(p.length * m)); for (let i = 1; i <= n; i++) q.lineTo(p[i % p.length][0], p[i % p.length][1]); }, tot = R.reduce((a, r) => a + Math.sqrt(r.a) + 8, 0), lim = Math.min(1, u / .6) * tot; let at = 0; const fill = Math.max(0, (u - .6) / .4) * R.length, O = R.map((_, i) => i).sort((a, b) => (R[b].a < 900) - (R[a].a < 900) || a - b);
  if (fill > 0) R.forEach((r, i) => { if (i >= fill) return; path(r.p, 1); q.closePath(); q.fillStyle = r.c; q.fill(); if (pen) { q.globalAlpha = .16; q.fillStyle = hbTexture('#ffffff', 1); q.fill(); q.globalAlpha = 1; } }); if (u < 1) { q.strokeStyle = HBC[0]; q.lineWidth = 4; for (const i of O) { const r = R[i], w = Math.sqrt(r.a) + 8, m = (lim - at) / w; at += w; if (m <= 0) break; if (i < fill && u > .6) continue; path(r.p, Math.min(1, m)); q.stroke(); } } q.restore();
}
function hbItemShot(g, size = 240) { const k = 'g' + g + '|' + size; let o = hbShots.get(k); if (o) return o; o = document.createElement('canvas'); o.width = o.height = size; const q = o.getContext('2d'); q.fillStyle = HBPAPER; q.fillRect(0, 0, size, size); hbItemAt(q, g, 0, 0, size, 1); hbShots.set(k, o); return o; }
