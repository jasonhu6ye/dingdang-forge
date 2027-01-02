// 装扮币商店新加的五类：锤子皮肤、敲击特效、胜利动作、房间背景、飞机。条目和价钱在 dress.js 的 DRESS 里，这里只管画。
const LKH = 6, LKF = 7, LKW = 8, LKR = 9, LKP = 10;   // 它们在 lk 里的位置
const ROOMBG = [-1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];   // 房间背景对应主页的哪个场景
const MSKIN = 100;   // drawMallet 的编号从100起是皮肤
function skinMallet(c, i, t = T) {   // 柄从 -14 到 48，锤头中心大约在 (51, 0)
  const L = 4.5, pole = (f = '#a5673a') => box(c, f, L, -14, -5, 62, 10, 4);
  if (i === 1) { box(c, '#fff', L, -14, -5, 62, 10, 4); c.fillStyle = '#ff5c8a'; for (let x = -10; x < 44; x += 14) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x + 6, -4); c.lineTo(x + 2, 4); c.lineTo(x - 4, 4); c.fill(); } ell(c, '#ff9cc4', L, 52, 0, 25, 25); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); for (let a = 0; a < 11; a += .3) c.lineTo(52 + Math.cos(a) * a * 1.8, Math.sin(a) * a * 1.8); c.stroke(); }
  if (i === 2) { pole('#6b9e3f'); box(c, '#2fa04e', L, 32, -26, 38, 52, 17); c.strokeStyle = '#175f2c'; c.lineWidth = 4; for (const x of [41, 51, 61]) { c.beginPath(); for (let y = -20; y <= 20; y += 5) c.lineTo(x + (y / 5 % 2 ? 2 : -2), y); c.stroke(); } }
  if (i === 3) { pole('#8fb3cf'); poly(c, '#eef6fb', L, [[30, -6], [60, -15], [76, 0], [60, 15], [30, 6]]); for (const x of [6, 16, 26]) { c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(x, -14); c.lineTo(x + 4, 14); c.stroke(); c.strokeStyle = '#eef6fb'; c.lineWidth = 3; c.stroke(); } ell(c, INK, 0, 63, -4, 3.5, 3.5); }
  if (i === 4) { box(c, '#e9c58a', L, -14, -5, 50, 10, 4); box(c, '#ff8fbc', L, 30, -19, 46, 38, 13); box(c, '#8a5cff', 0, 30, -16, 17, 32, 8); box(c, 'rgba(255,255,255,.6)', 0, 52, -13, 16, 6, 3); }
  if (i === 5) { pole('#6d7785'); box(c, '#9fb0c0', L, 34, -24, 34, 48, 5); box(c, '#ffb52e', 3, 40, -32, 22, 10, 3); c.save(); c.translate(51, 2); c.rotate(t * 4); for (let a = 0; a < 6; a++) { c.rotate(TAU / 6); box(c, '#3d4a58', 0, -3, -14, 6, 9, 1); } ell(c, '#3d4a58', 0, 0, 0, 10, 10); ell(c, '#7df0ff', 0, 0, 0, 5, 5); c.restore(); }
  if (i === 6) { box(c, '#f7f0ff', L, -14, -4, 60, 8, 4); c.save(); c.translate(54, 0); glowOn(c, 0, 0, 38, 'rgba(255,230,120,.75)'); c.rotate(Math.sin(t * 2) * .3); const p = []; for (let a = 0; a < 10; a++) { const r = a % 2 ? 12 : 27, g = a / 10 * TAU; p.push([Math.cos(g) * r, Math.sin(g) * r]); } poly(c, '#ffd23f', L, p); ell(c, '#fff', 0, -5, -6, 4, 4); c.restore(); }
  if (i === 7) { const fl = Math.sin(t * 23) > .2; glowOn(c, 52, 0, 44, 'rgba(110,190,255,.7)'); pole('#5a4a7a'); box(c, '#56627a', L, 32, -28, 40, 56, 6); box(c, '#aebdd6', 0, 37, -23, 8, 46, 3); poly(c, '#ffe45e', 3, [[62, -17], [49, 3], [57, 3], [51, 18], [67, -4], [58, -4]]); if (fl) { c.strokeStyle = '#bfe8ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(72, -26); c.lineTo(82, -18); c.lineTo(76, -8); c.lineTo(88, 2); c.stroke(); } }
  if (i === 8) { box(c, '#c9972f', L, -14, -5, 60, 10, 4); for (const s of [-1, 1]) poly(c, '#fff3d0', 3, [[44, s * 20], [36, s * 38], [56, s * 22]]); shape(c, '#2fa47c', L, q => { q.moveTo(34, -22); q.lineTo(60, -22); q.quadraticCurveTo(80, -16, 82, 0); q.quadraticCurveTo(80, 16, 60, 22); q.lineTo(34, 22); q.closePath(); }); ell(c, '#fff', 3, 57, -10, 6, 7); ell(c, INK, 0, 59, -10, 2.6, 4); ell(c, INK, 0, 75, -4, 2, 2); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(80, 7); c.lineTo(58, 9); c.stroke(); for (const s of [0, 1, 2]) poly(c, '#ffb52e', 2, [[34, -18 + s * 13], [24, -12 + s * 13], [34, -6 + s * 13]]); if (t % 2.4 < .8) for (let k = 0; k < 3; k++) ell(c, ['#ffe04a', '#ff8a2b', '#e8372c'][k], 0, 90 + k * 8, 2 + Math.sin(t * 20 + k) * 3, 7 - k, 6 - k); }
  if (i === 9) { c.save(); glowOn(c, 52, 0, 48, `hsla(${t * 90 % 360},95%,65%,.7)`); c.restore(); box(c, '#fff3c0', L, -14, -5, 62, 10, 4); box(c, `hsl(${t * 90 % 360} 90% 62%)`, L, 33, -27, 38, 54, 8); box(c, '#ffcf3f', 3, 30, -27, 44, 9, 3); box(c, '#ffcf3f', 3, 30, 18, 44, 9, 3); poly(c, '#fff', 2.5, [[52, -12], [61, 0], [52, 12], [43, 0]]); }
}
/* ---------- 敲击特效：自己敲中时冒出来的东西 ---------- */
const HFN = [0, 9, 10, 10, 9, 5, 11, 12, 14, 6];   // 每种一次冒几个
function hitFx(x, y, big, col) {   // 代替原来的火花
  const i = Profile.v.lk[LKF]; spark(x, y, i ? big ? 14 : 6 : big ? 40 : 16, col); if (!i) return; const n = (HFN[i] || 8) * (big ? 1.7 : 1) * (ECO ? .5 : 1);
  for (let j = 0; j < n; j++) { const a = -Math.PI * (.12 + .76 * Math.random()), v = (i === 5 ? 90 : 170) + Math.random() * (big ? 330 : 230); parts.push({ x: x + (Math.random() - .5) * 30, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: .8 + Math.random() * .5, hf: i, j: rnd(99), s: (.8 + Math.random() * .5) * (big ? 1.15 : .95) }); }
}
function hfDraw(k, p, q) {   // 一颗特效粒子，q 从1到0
  k.save(); k.translate(p.x, p.y); k.scale(p.s, p.s); k.globalAlpha = Math.min(1, q * 3); const i = p.hf, r = p.j + p.t * (p.j % 2 ? 5 : -5);
  if (i === 1) { k.rotate(Math.sin(p.t * 6 + p.j) * .3); shape(k, p.j % 3 ? '#ff5c8a' : '#ff9cc4', 2.5, g => { g.moveTo(0, 10); g.bezierCurveTo(-20, -4, -10, -16, 0, -6); g.bezierCurveTo(10, -16, 20, -4, 0, 10); g.closePath(); }); }
  if (i === 2) { k.rotate(r); ell(k, p.j % 3 ? '#ffaccb' : '#ff7aa8', 2, 0, 0, 10, 5); }
  if (i === 3) { k.rotate(r * .5); for (const [w, c2] of [[5, '#3f7fb8'], [2.4, '#f2fbff']]) { k.strokeStyle = c2; k.lineWidth = w; k.beginPath(); for (let a = 0; a < 3; a++) { const u = a * Math.PI / 3; k.moveTo(-Math.cos(u) * 10, -Math.sin(u) * 10); k.lineTo(Math.cos(u) * 10, Math.sin(u) * 10); } k.stroke(); } }
  if (i === 4) { const c2 = ['#8a5cff', '#e8372c', '#1fa99a', '#ffb52e'][p.j % 4]; k.rotate(Math.sin(p.t * 7 + p.j) * .25); ell(k, c2, 2.5, -3, 7, 6, 4.5, -.3); for (const [w, c3] of [[5, INK], [2.5, c2]]) { k.strokeStyle = c3; k.lineWidth = w; k.beginPath(); k.moveTo(2, 6); k.lineTo(2, -12); k.quadraticCurveTo(10, -9, 9, -2); k.stroke(); } }
  if (i === 5) { const h = 34 + p.j % 20; k.rotate((p.j % 7 - 3) * .2); k.globalAlpha *= Math.sin(p.t * 40 + p.j) > -.4 ? 1 : .3; poly(k, '#ffe45e', 3, [[4, -h], [-9, 2], [0, 2], [-5, h * .7], [11, -6], [1, -6]]); }
  if (i === 6) { k.scale(Math.abs(Math.cos(p.t * 9 + p.j)) * .85 + .15, 1); ell(k, '#ffcf3f', 2.8, 0, 0, 10, 10); ell(k, '#fff0a0', 0, 0, 0, 5, 5); }
  if (i === 7) { k.rotate(r); const g = []; for (let a = 0; a < 10; a++) { const d = a % 2 ? 4.5 : 11; g.push([Math.cos(a / 10 * TAU) * d, Math.sin(a / 10 * TAU) * d]); } poly(k, `hsl(${(p.j * 37 + p.t * 200) % 360} 92% 64%)`, 2.5, g); }
  if (i === 8) { const c2 = ['#e8372c', '#ffd23f', '#2fb56a', '#3b9bff', '#8a5cff'][p.j % 5], z = 5 + p.j % 3 * 3; k.fillStyle = INK; k.fillRect(-z - 2, -z - 2, z * 2 + 4, z * 2 + 4); k.fillStyle = c2; k.fillRect(-z, -z, z * 2, z * 2); }
  if (i === 9) { if (p.vx < 0) k.scale(-1, 1); k.rotate(Math.sin(p.t * 12 + p.j) * .3); ell(k, '#ffd83d', 2.8, 0, 3, 12, 9); ell(k, '#ffd83d', 2.8, 7, -8, 8, 7.5); poly(k, '#ff8a2b', 2, [[14, -9], [22, -6], [14, -4]]); ell(k, INK, 0, 9, -10, 1.8, 2.2); ell(k, '#ffb52e', 2, -2, 3, 6, 4, -.3); }
  k.restore();
}
/* ---------- 胜利动作 ---------- */
function winPose(k, i, t) {   // 在画角色前调用，原点在脚底；返回给 drawHero 的朝向
  if (!i) return 0; const u = t % 2.4;
  if (i === 1) k.translate(0, -Math.abs(Math.sin(t * 6)) * 24);
  if (i === 2) { k.scale(Math.cos(t * 7) || .01, 1); return 1; }
  if (i === 3) { const s = 1 + .32 * Math.abs(Math.sin(t * 3)); k.scale(s, s); }
  if (i === 4) { const e = clamp(u / .9, 0, 1); k.translate(0, -Math.sin(e * Math.PI) * 62 - 42); k.rotate(-e * TAU); k.translate(0, 42); }
  if (i === 5) { const y = Math.abs(Math.sin(t * 4)) * 6; k.save(); k.translate(0, -104 - y); k.rotate(-Math.PI / 2 + Math.sin(t * 8) * .5); k.scale(.62, .62); k.translate(0, 0); drawMallet(k, 3); k.restore(); k.translate(0, -y); }
  if (i === 6) for (let j = 0; j < 8; j++) { const p = (t * .9 + j / 8) % 1, d = j % 2 ? 1 : -1; k.save(); k.globalAlpha = 1 - p; k.translate(d * p * (28 + j * 6), -78 - Math.sin(p * 3.1) * 54 + p * p * 70); k.scale(Math.abs(Math.cos(t * 8 + j)) * .8 + .2, 1); ell(k, '#ffcf3f', 2.5, 0, 0, 8, 8); k.restore(); }
  if (i === 7) { const y = 16 + Math.sin(t * 2.4) * 6; k.translate(Math.sin(t * 1.3) * 7, -y); for (const [x, r] of [[-26, 13], [24, 14], [0, 18], [-12, 15], [13, 15]]) ell(k, '#fff', 3.5, x, 5, r, r * .72); k.fillStyle = '#fff'; k.fillRect(-26, 0, 50, 8); }
  if (i === 8) { for (let j = 0; j < 3; j++) { const q = t * .8 + j / 3, p = q % 1, n = Math.floor(q), x = ((n * 37 + j * 41) % 100 - 50) * 1.1, y = -128 - (n * 23 + j * 17) % 30; if (p > .25) for (let g = 0; g < 10; g++) { const a = g / 10 * TAU, R = (p - .25) * 46; k.globalAlpha = 1 - p; ell(k, ['#ff5c8a', '#ffd23f', '#5fe3d0'][j], 0, x + Math.cos(a) * R, y + Math.sin(a) * R, 3.6, 3.6); } else { k.globalAlpha = 1; ell(k, '#fff3b0', 0, x, y * p * 4, 3, 6); } } k.globalAlpha = 1; k.translate(0, -Math.abs(Math.sin(t * 5)) * 12); }
  if (i === 9) { rays(k, 0, -46, 78, 12, 'rgba(255,240,140,.75)', t * .8); k.translate(0, -8 - Math.sin(t * 2) * 4); k.save(); k.translate(0, -124); k.scale(.9, .9); crown(k, 0, Math.sin(t * 3) * 3, 1); k.restore(); }
  return 0;
}
/* ---------- 房间背景 ---------- */
const roomBg = id => { const v = ROOMBG[lookOf(id)[LKR]] ?? -1; return v; };
function roomDraw(id) { const b = roomBg(id); if (b < 0) return 0; c.save(); homeScene(c, VW, VH, b, T); c.restore(); return 1; }
/* ---------- 飞机 ---------- */
function planeBody(q, i, col, o) {   // 画在机翼的位置，驾驶员脑袋由 fyPlane 画；返回1表示头要画在机身后面
  const lw = 3, sp = o.spin || 0, t = T;
  if (i === 1) { poly(q, '#fffdf5', lw, [[-28, -2], [0, 18], [28, -2], [0, 6]]); poly(q, col, 2, [[-28, -2], [0, 6], [0, 18]]); }
  if (i === 2) { for (const s of [-1, 1]) poly(q, '#8fa3b8', lw, [[s * 9, 2], [s * 25, 16], [s * 9, 15]]); box(q, col, lw, -12, -6, 24, 24, 9); ell(q, '#dff6ff', 2.5, 0, 6, 5, 5); poly(q, '#ffb52e', 0, [[-6, 19], [6, 19], [Math.sin(sp) * 2, 29 + Math.sin(sp * 2) * 3]]); }
  if (i === 3) { ell(q, '#c9d4e2', lw, 0, 8, 28, 9); for (let j = -2; j < 3; j++) ell(q, (Math.floor(t * 6) + j) % 2 ? '#ffe45e' : col, 1.5, j * 10, 9 + (2 - Math.abs(j)) * .8, 2.8, 2.8); }
  if (i === 4) { const f = Math.sin(sp * 2) * .4; for (const s of [-1, 1]) ell(q, 'rgba(225,245,255,.9)', 2.5, s * 20, -4, 13, 7, s * (-.4 + f)); ell(q, '#ffd23f', lw, 0, 8, 15, 11); q.fillStyle = INK; for (const x of [-7, 0, 7]) q.fillRect(x - 1.8, -1, 3.6, 18); poly(q, INK, 0, [[-3, 18], [3, 18], [0, 25]]); ell(q, col, 1.5, 0, 9, 3.5, 3.5); }
  if (i === 5) { shape(q, '#5b9ce8', lw, k => { k.moveTo(-26, 4); k.quadraticCurveTo(-20, 22, 2, 20); k.quadraticCurveTo(26, 18, 27, 2); k.quadraticCurveTo(10, 8, -26, 4); k.closePath(); }); poly(q, '#5b9ce8', 2.5, [[24, 4], [34, -8], [22, -4]]); ell(q, '#fff', 0, -4, 15, 13, 4); ell(q, col, 1.5, -18, 9, 2.6, 2.6); }
  if (i === 6) { for (const s of [-1, 1]) { ell(q, '#fff', lw, s * 17, 8, 11, 9); } ell(q, '#fff', lw, 0, 11, 16, 11); ell(q, '#fff', 0, 0, 8, 22, 7); box(q, col, 1.5, -8, 11, 16, 4, 2); }
  if (i === 7) { const f = Math.sin(t * 7) * 5; for (const s of [-1, 1]) shape(q, '#3f9e6a', lw, k => { k.moveTo(s * 8, 4); k.quadraticCurveTo(s * 22, -18 + f, s * 34, -6 + f); k.lineTo(s * 26, 2 + f / 2); k.lineTo(s * 24, 10); k.lineTo(s * 15, 7); k.closePath(); }); ell(q, '#4fbf80', lw, 0, 9, 13, 11); ell(q, '#fff0b8', 0, 0, 12, 7, 7); ell(q, col, 1.5, 0, 12, 3, 3); }
  if (i === 8) { const f = Math.sin(t * 6) * 6; glowOn(q, 0, 4, 40, 'rgba(255,150,40,.75)'); for (const s of [-1, 1]) for (let j = 2; j >= 0; j--) shape(q, ['#ffd23f', '#ff8a2b', '#e8372c'][j], 2.4, k => { k.moveTo(s * 7, 6); k.quadraticCurveTo(s * (20 + j * 2), -22 + f + j * 8, s * (36 - j * 3), -12 + f + j * 8); k.quadraticCurveTo(s * 24, 6 + j * 3, s * 7, 12); k.closePath(); }); ell(q, '#ff8a2b', lw, 0, 9, 12, 11); poly(q, '#ffd23f', 0, [[-5, 19], [5, 19], [0, 31 + Math.sin(t * 9) * 2]]); ell(q, col, 1.5, 0, 10, 4, 4); }
}
/* ---------- 装扮格子里的小样 ---------- */
function skinTile(q, W, H, c2, i, d) {
  if (c2 === 7) { q.translate(W / 2, H / 2); q.rotate(-.75); const z = H / 105; q.scale(z, z); q.translate(-34, 0); drawMallet(q, i ? MSKIN + i : hamLv()); return; }
  if (c2 === 10) { if (!i) { q.fillStyle = '#54305a'; q.fillRect(0, 0, W, H); q.strokeStyle = '#432449'; q.lineWidth = 3; for (let y = 0, r = 0; y < H; y += 14, r++) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); for (let x = r % 2 * 16; x < W + 32; x += 32) { q.moveTo(x, y); q.lineTo(x, y + 14); } q.stroke(); } return; } q.save(); q.scale(.42, .42); homeScene(q, W / .42, H / .42, ROOMBG[i], 2); q.restore(); return; }
  if (c2 === 11) { q.fillStyle = '#9fdcff'; q.fillRect(0, 0, W, H); fyPlane(q, W / 2, H / 2 + 4, H * .66, '#e5483a', d.ch ?? hero, { spin: 1, sk: i }); return; }
  q.fillStyle = c2 === 8 ? '#54305a' : '#ffe9a8'; q.fillRect(0, 0, W, H);
  if (c2 === 8) { const r = s => (Math.sin(s * 91.7) + 1) / 2; if (!i) { for (let j = 0; j < 12; j++) { const a = -Math.PI * (j + .5) / 12, g = 15 + j % 3 * 9; for (const [w, k2] of [[7, INK], [3.5, j % 2 ? '#ffb52e' : '#fff6c0']]) { q.strokeStyle = k2; q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); q.moveTo(W / 2 + Math.cos(a) * g, H * .78 + Math.sin(a) * g); q.lineTo(W / 2 + Math.cos(a) * (g + 9), H * .78 + Math.sin(a) * (g + 9)); q.stroke(); } } return; } for (let j = 0; j < 7; j++) hfDraw(q, { x: W * (.14 + .12 * j), y: H * (.25 + .5 * r(j + i)), vx: j - 3, t: .2 + j * .1, hf: i, j: j * 7 + 3, s: H / 95 }, 1); return; }
  q.save(); q.translate(W / 2, H - 6); const z = H / 165; q.scale(z, z); winPose(q, i, i === 4 ? .38 : i === 2 ? .1 : .75); drawHero(q, d.ch ?? hero, { t: 0, ang: 0, face: 'happy' }); q.restore();
}
/* ---------- 装扮页的活动预览 ---------- */
const SKP = { l: [], t: 0, n: -1 };
function skinLive() {
  const k0 = $('skPv'); if (!k0?.isConnected || $('pro').hidden) return; const L = HT.on ? HT.on.slice(1) : Profile.v.lk, c2 = HT.sub - 1, t = T, dt = Math.min(.05, T - SKP.t); SKP.t = T;
  icon(k0, (q, w, h) => {
    q.lineJoin = 'round'; const s = h / 190, gy = h * .88, b = ROOMBG[L[LKR]];
    if (c2 === 11) { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fd0ff'); g.addColorStop(1, '#e5f8ff'); q.fillStyle = g; q.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = w - (t * (30 + i * 12) + i * 137) % (w + 120) + 50; for (const [a, r] of [[-18, 11], [0, 16], [18, 11]]) ell(q, '#fff', 0, x + a * s, h * (.2 + i * .2), r * s, r * .7 * s); } fyPlane(q, w / 2 + Math.sin(t) * w * .16, h / 2 + Math.sin(t * 2.3) * 12 * s, 105 * s, '#e5483a', hero, { spin: t * 15, sk: L[LKP], ht: L[2], face: 'happy', rot: Math.sin(t) * .12 }); return; }
    if (b >= 0) homeScene(q, w, h, b, t); else { q.fillStyle = '#54305a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#432449'; q.lineWidth = 3; for (let y = 0, r = 0; y < h; y += 30, r++) { q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); for (let x = r % 2 * 36; x < w + 72; x += 72) { q.moveTo(x, y); q.lineTo(x, y + 30); } q.stroke(); } q.fillStyle = '#2f1836'; q.fillRect(0, gy - 8, w, h); }
    if (c2 === 9) { q.save(); q.translate(w / 2, gy); q.scale(s, s); winPose(q, L[LKW], t); drawHero(q, hero, { t, ang: 0, face: 'happy', ht: L[2] }); q.restore(); return; }
    const u = t % 1.3, n = Math.floor(t / 1.3), ax = w / 2 + 34 * s; if (u > HIT && SKP.n !== n) { SKP.n = n; const i = L[LKF], m = i ? HFN[i] * (n % 3 ? 1 : 1.7) : 0; for (let j = 0; j < m; j++) { const a = -Math.PI * (.12 + .76 * Math.random()), v = (i === 5 ? 60 : 110) + Math.random() * 170; SKP.l.push({ x: ax, y: gy - 66 * s, vx: Math.cos(a) * v * s, vy: Math.sin(a) * v * s * 1.2, t: 0, l: .7 + Math.random() * .4, hf: i, j: rnd(99), s: .85 * s }); } if (!i) for (let j = 0; j < 12; j++) { const a = -Math.random() * Math.PI, v = 80 + Math.random() * 200; SKP.l.push({ x: ax, y: gy - 66 * s, vx: Math.cos(a) * v * s, vy: Math.sin(a) * v * s, t: 0, l: .5, hf: 0, j }); } }
    q.save(); q.translate(w / 2 - 52 * s, gy); q.scale(s * 1.15, s * 1.15); drawHero(q, hero, { t, ang: 0, face: u < .4 ? 'angry' : 'happy', ht: L[2] }); q.restore(); q.save(); q.translate(ax, gy - 46 * s); q.scale(s * .68, s * .68); drawAnvil(q); q.translate(-46, -20); drawWeapon(q, 0, 3, u > HIT && u < .6 ? .8 : 0); q.restore();
    q.save(); q.translate(ax - 44 * s, gy - 74 * s); q.rotate(u < .5 ? swingAt(u) : -.9); q.scale(s * .9, s * .9); drawMallet(q, L[LKH] ? MSKIN + L[LKH] : hamLv()); q.restore();
    for (let i = SKP.l.length; i--;) { const p = SKP.l[i]; p.t += dt; if (p.t > p.l) { SKP.l.splice(i, 1); continue; } p.vy += 420 * s * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.hf) hfDraw(q, p, 1 - p.t / p.l); else ell(q, p.j % 2 ? '#ffb52e' : '#fff6c0', 1.5, p.x, p.y, 3.5 * s, 3.5 * s); }
  });
}
