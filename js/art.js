// 美术：全部用画布矢量绘制，粗描边 + 网点 + 拟声字的Q版漫画风
const INK = '#2b1a2e';
const FONT = '"ZCOOL KuaiLe","PingFang SC","Microsoft YaHei",sans-serif';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

const HEROES = [
  { n: '炎炎', skin: '#ffdcbc', hair: '#ea4335', cloth: '#ffb52e', kind: 'girl', eye: '#c2410c' },
  { n: '铁墩', skin: '#ffc99b', hair: '#e07b2a', cloth: '#3f86cf', kind: 'dwarf', eye: '#3b5b2a' },
  { n: '喵喵', skin: '#ffa63d', hair: '#e07a18', cloth: '#22a699', kind: 'cat', eye: '#1d8a4e' },
  { n: '团团', skin: '#ffffff', hair: '#3a2f42', cloth: '#e0453c', kind: 'panda', eye: '#4a3a2a' },
  { n: '阿蓝', skin: '#ffdcbc', hair: '#2f74e8', cloth: '#6a55c9', kind: 'boy', eye: '#1b4fb0' },
  { n: '兔兔', skin: '#fff6f2', hair: '#ffb3c7', cloth: '#ff6f9c', kind: 'bunny', eye: '#c02650' }
];

// 品阶：等级越高，兵器越华丽
const ELEMS = [
  { n: '粗胚', c: '#b9b2ad', d: '#8c827d', glow: '' },
  { n: '良品', c: '#d5e0ec', d: '#93a5bd', glow: '' },
  { n: '精品', c: '#7fd8ff', d: '#2f97d8', glow: '#aeeaff' },
  { n: '史诗', c: '#c79bff', d: '#8246e0', glow: '#dfc4ff' },
  { n: '传说', c: '#ffd84a', d: '#e89a00', glow: '#fff0a0' },
  { n: '神器', c: '#ff6b4a', d: '#d11f3a', glow: '#ffb03a' },
  { n: '至尊', c: '#ff9df0', d: '#c02ab8', glow: '#ffd0fa' }
];
const tierOf = lv => lv < 1 ? 0 : Math.min(6, 1 + Math.floor((lv - 1) / 3));   // +16起是至尊
const WNAME = ['大剑', '巨锤', '长枪', '双刀', '神弩', '铁锅', '头盔', '铠甲', '战靴', '盾牌', '弯弓', '法杖', '战斧', '镰刀', '战旗'];   // 第7种起只在合伙开店里出现，盾牌起要先有图纸

function shape(c, fill, lw, path) {
  c.beginPath(); path(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
const ell = (c, f, lw, x, y, rx, ry, r = 0) => shape(c, f, lw, k => k.ellipse(x, y, rx, ry, r, 0, TAU));
const box = (c, f, lw, x, y, w, h, r) => shape(c, f, lw, k => k.roundRect(x, y, w, h, r));
const poly = (c, f, lw, pts) => shape(c, f, lw, k => { pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); });

function text(c, s, x, y, size, fill = '#fff', o = {}) {
  c.save();
  c.translate(x, y); if (o.rot) c.rotate(o.rot);
  c.font = `${size}px ${FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (o.line !== 0) { c.lineWidth = o.line || size * .24; c.strokeStyle = o.ink || INK; c.strokeText(s, 0, 0, o.max); }
  c.fillStyle = fill; c.fillText(s, 0, 0, o.max);
  c.restore();
}

function burst(c, x, y, r, s, fill = '#ffe04a', rot = 0, col = '#e8372c') {
  c.save(); c.translate(x, y); c.rotate(rot);
  const p = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, k = i % 2 ? r * .68 : r * (1 + .16 * Math.sin(i * 5)); p.push([Math.cos(a) * k * 1.2, Math.sin(a) * k]); }
  poly(c, fill, Math.max(3, r * .09), p);
  if (s) text(c, s, 0, 0, r * (s.length > 2 ? .62 : .85), col, { ink: '#fff', line: r * .16 });
  c.restore();
}

let dotTile = {};
function dots(c, x, y, w, h, color, size = 10) {
  const k = color + size;
  if (!dotTile[k]) {
    const t = document.createElement('canvas'); t.width = t.height = size;
    const d = t.getContext('2d'); d.fillStyle = color;
    d.beginPath(); d.arc(size / 4, size / 4, size * .17, 0, TAU); d.arc(size * .75, size * .75, size * .17, 0, TAU); d.fill();
    dotTile[k] = t;
  }
  c.fillStyle = c.createPattern(dotTile[k], 'repeat'); c.fillRect(x, y, w, h);
}

function rays(c, x, y, r, n, color, rot = 0) {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + Math.PI / n) * r, y + Math.sin(a + Math.PI / n) * r); }
  c.fill();
}

function flame(c, x, y, s, t) {
  const w = Math.sin(t * 9) * 4, v = Math.sin(t * 13 + 1) * 3;
  const f = (k, col, lw) => shape(c, col, lw, p => {
    p.moveTo(x - 24 * s * k, y);
    p.bezierCurveTo(x - 34 * s * k, y - 26 * s * k, x - (12 - w) * s * k, y - 34 * s * k, x - (10 + v) * s * k, y - 58 * s * k);
    p.bezierCurveTo(x + 2 * s * k, y - 46 * s * k, x + 4 * s * k, y - 50 * s * k, x + (6 + w) * s * k, y - 74 * s * k);
    p.bezierCurveTo(x + 20 * s * k, y - 48 * s * k, x + 38 * s * k, y - 28 * s * k, x + 24 * s * k, y); p.closePath();
  });
  f(1, '#ff5a2a', 4 * s); f(.68, '#ffa62b'); f(.38, '#fff0a0');
}

/* ---------- 武器：握柄在原点，朝 +x ---------- */
function drawArmor(c, i, el, heat = 0) {
  const E = ELEMS[el] || ELEMS[0], col = heat ? `color-mix(in srgb, #ff7a2c ${Math.round(heat * 100)}%, ${E.c})` : E.c;
  if (i === 0) {
    poly(c, '#e8372c', 4, [[-6, -26], [0, -46], [8, -26]]); shape(c, col, 5, k => { k.moveTo(-34, 16); k.bezierCurveTo(-38, -42, 38, -42, 34, 16); k.closePath(); }); box(c, INK, 0, -20, -4, 40, 9, 4); box(c, E.d, 4, -38, 8, 76, 14, 7);
  } else if (i === 1) {
    shape(c, col, 5, k => { k.moveTo(-34, -28); k.quadraticCurveTo(0, -10, 34, -28); k.lineTo(28, 26); k.quadraticCurveTo(0, 40, -28, 26); k.closePath(); }); ell(c, '#ffcf3f', 4, 0, 2, 11, 11); for (const s of [-1, 1]) ell(c, E.d, 4, s * 34, -24, 13, 11);
  } else for (const x of [-38, 4]) {
    shape(c, col, 5, k => { k.moveTo(x, -26); k.lineTo(x + 20, -26); k.lineTo(x + 21, 4); k.quadraticCurveTo(x + 38, 8, x + 35, 24); k.lineTo(x, 24); k.closePath(); }); box(c, '#ffcf3f', 3.5, x - 2, -30, 24, 10, 4);
  }
}
// 图纸装备：盾牌、弯弓、法杖、战斧、镰刀、战旗
function drawExtra(c, i, el, heat = 0) {
  const E = ELEMS[el] || ELEMS[0], col = heat ? `color-mix(in srgb, #ff7a2c ${Math.round(heat * 100)}%, ${E.c})` : E.c, wood = '#a5673a', pole = (x, w) => box(c, wood, 4.5, x, -4.5, w, 9, 4);
  if (i === 0) { shape(c, col, 5, k => { k.moveTo(6, -30); k.quadraticCurveTo(42, -44, 78, -30); k.quadraticCurveTo(82, 18, 42, 42); k.quadraticCurveTo(2, 18, 6, -30); k.closePath(); }); shape(c, E.d, 3, k => { k.moveTo(17, -21); k.quadraticCurveTo(42, -31, 67, -21); k.quadraticCurveTo(68, 12, 42, 29); k.quadraticCurveTo(16, 12, 17, -21); k.closePath(); }); burst(c, 42, -2, 15, '', '#ffcf3f'); }
  else if (i === 1) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, -40); c.lineTo(18, 40); c.stroke(); shape(c, col, 5, k => { k.moveTo(12, -42); k.bezierCurveTo(66, -40, 66, 40, 12, 42); k.lineTo(20, 32); k.bezierCurveTo(48, 28, 48, -28, 20, -32); k.closePath(); }); box(c, wood, 4, 44, -11, 13, 22, 5); box(c, wood, 3, 4, -2.5, 74, 5, 2); poly(c, E.d, 4, [[76, -10], [96, 0], [76, 10]]); }
  else if (i === 2) { pole(-14, 84); for (const v of [-1, 1]) shape(c, '#ffcf3f', 4, k => { k.moveTo(60, v * 4); k.quadraticCurveTo(66, v * 27, 92, v * 22); k.quadraticCurveTo(76, v * 16, 74, v * 3); k.closePath(); }); ell(c, col, 5, 82, 0, 15, 15); ell(c, '#fff', 0, 77, -5, 4.5, 3.5); }
  else if (i === 3) { pole(-12, 96); for (const v of [-1, 1]) shape(c, col, 5, k => { k.moveTo(58, v * 5); k.lineTo(48, v * 34); k.quadraticCurveTo(68, v * 44, 90, v * 34); k.lineTo(78, v * 5); k.closePath(); }); box(c, '#ffcf3f', 4, 58, -8, 20, 16, 4); }
  else if (i === 4) { pole(-14, 96); shape(c, col, 5, k => { k.moveTo(70, -8); k.lineTo(88, -6); k.bezierCurveTo(92, 22, 66, 46, 22, 44); k.bezierCurveTo(50, 36, 66, 20, 70, -8); k.closePath(); }); ell(c, '#ffcf3f', 4, 80, -2, 8, 8); }
  else { pole(-14, 108); shape(c, col, 5, k => { k.moveTo(34, 5); k.lineTo(88, 5); k.lineTo(88, 46); k.lineTo(61, 34); k.lineTo(34, 46); k.closePath(); }); burst(c, 61, 19, 8, '', '#ffcf3f'); ell(c, '#ffcf3f', 4, 96, 0, 7, 7); }
}
// 店里的宠物：k 种类，脚底在原点
function drawPet(c, k, t = 0) {
  const [body, belly, ear] = [['#4a4258', '#8b80a0', '#ff9db5'], ['#ff7a2c', '#fff0d8', '#5a2a18'], ['#e8b06a', '#fff4e0', '#ff9db5'], ['#2fb56a', '#ffe04a', '#e8372c'], ['#5b8cff', '#d9ecff', '#ffcf3f']][k], w = Math.sin(t * 6) * 3, hop = Math.abs(Math.sin(t * 5)) * 3;
  c.save(); c.translate(0, -hop);
  if (k === 0) { c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = 'round'; const p = () => { c.beginPath(); c.moveTo(-14, -10); c.quadraticCurveTo(-34, -14, -28 + w, -36); c.stroke(); }; p(); c.strokeStyle = body; c.lineWidth = 5; p(); }
  if (k === 1) { shape(c, body, 3.5, q => { q.moveTo(-12, -8); q.bezierCurveTo(-46, -6, -44, -44 + w, -26, -46 + w); q.bezierCurveTo(-28, -30, -16, -24, -12, -8); q.closePath(); }); ell(c, belly, 0, -29, -39 + w, 5, 6); }
  if (k === 3) poly(c, '#3b5bdb', 3.5, [[-10, -14], [-36, -6 + w], [-32, -20 + w], [-12, -24]]);
  if (k === 4) { for (const s of [-1, 1]) poly(c, ear, 3.5, [[s * 10, -24], [s * 36, -44 + w * 2], [s * 32, -24 + w], [s * 14, -14]]); shape(c, body, 3.5, q => { q.moveTo(-10, -10); q.quadraticCurveTo(-30, -2, -36, -16); q.quadraticCurveTo(-24, -14, -12, -22); q.closePath(); }); }
  ell(c, body, 3.5, 0, -13, 17, 14); ell(c, belly, 0, 1, -10, 10, 9); for (const x of [-9, 9]) ell(c, body, 3, x, -1.5, 6, 4);
  if (k < 2) for (const s of [-1, 1]) { poly(c, body, 3.5, [[s * 5, -48], [s * 19, -60], [s * 20, -40]]); poly(c, ear, 0, [[s * 10, -48], [s * 17, -55], [s * 17, -44]]); }
  if (k === 2) for (const s of [-1, 1]) { ell(c, body, 3.5, s * 14, -50, 7, 7); ell(c, ear, 0, s * 14, -50, 3.5, 3.5); }
  if (k === 3) for (const x of [-5, 0, 5]) ell(c, ear, 2.5, x, -56, 3.5, 7, x * .06);
  if (k === 4) for (const s of [-1, 1]) poly(c, ear, 3, [[s * 5, -50], [s * 14, -64], [s * 15, -46]]);
  ell(c, body, 3.5, 0, -36, 21, 17); if (k === 1 || k === 2) ell(c, belly, 0, 0, -29, 14, 8);
  for (const s of [-1, 1]) { ell(c, INK, 0, s * 8, -37, 3.2, 4.4); ell(c, '#fff', 0, s * 8 - 1, -39, 1.3, 1.6); ell(c, '#ff9db5', 0, s * 14, -30, 3.4, 2.2); }
  if (k === 3) poly(c, '#ffb52e', 2.5, [[-5, -33], [5, -33], [0, -24]]); else { ell(c, INK, 0, 0, -31, 2.4, 1.8); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(-3, -29, 3, 0, Math.PI); c.arc(3, -29, 3, Math.PI, 0, true); c.stroke(); } if (k === 2) box(c, '#fff', 1.8, -3, -27, 6, 6, 1);
  c.restore();
}
// 探险地点的怪：中心在原点，半径约30
function drawFoe(c, k) {
  if (k === 0) { shape(c, '#7ed95c', 4, q => { q.moveTo(-28, 22); q.bezierCurveTo(-34, -30, 34, -30, 28, 22); q.closePath(); }); ell(c, '#d8ffbf', 0, -11, -9, 6, 4, -.5); }
  if (k === 1) { box(c, '#f3dcc0', 4, -13, -4, 26, 28, 10); shape(c, '#c56bd9', 4, q => { q.moveTo(-31, 2); q.bezierCurveTo(-30, -38, 30, -38, 31, 2); q.closePath(); }); for (const [x, y] of [[-14, -11], [5, -20], [17, -7]]) ell(c, '#fff', 0, x, y, 5, 4); }
  if (k === 2) { for (const x of [-23, -9, 9, 23]) ell(c, '#ff6a5a', 3.5, x, 19, 7, 9); ell(c, '#ff6a5a', 4, 0, -3, 25, 23); poly(c, '#2b1a2e', 3, [[-25, -13], [0, -35], [25, -13]]); ell(c, '#fff', 0, 0, -20, 4.5, 4); }
  if (k === 3) { for (const s of [-1, 1]) poly(c, '#ffcf3f', 3.5, [[s * 8, -16], [s * 25, -33], [s * 23, -7]]); ell(c, '#e8372c', 4, 0, 0, 26, 23); ell(c, '#ffb08a', 3, 0, 12, 15, 9); for (const s of [-1, 1]) ell(c, INK, 0, s * 5, 10, 2, 2.6); }
  if (k === 4) { box(c, '#8fa3c8', 4, -26, -25, 52, 48, 9); box(c, '#5fe0d0', 3, -9, -21, 18, 7, 3); for (const s of [-1, 1]) box(c, '#6d80a6', 3.5, s * 29 - 6, -5, 12, 20, 4); }
  const y = k === 1 ? 7 : k === 3 ? -7 : -1; for (const s of [-1, 1]) { ell(c, '#fff', 2.5, s * 8, y, 5.5, 6.5); ell(c, INK, 0, s * 7, y + 1, 2.6, 3.4); }
}
function drawWeapon(c, type, el = 0, heat = 0) {
  if (type > 8) return drawExtra(c, type - 9, el, heat);
  if (type > 5) { c.save(); c.translate(42, 0); c.scale(.95, .95); drawArmor(c, type - 6, el, heat); c.restore(); return; }
  const E = ELEMS[el] || ELEMS[0], L = 4.5;
  const hot = heat > 0 ? `color-mix(in srgb, ${heat > .7 ? '#ffe27a' : '#ff6a2c'} ${Math.round(heat * 100)}%, ${E.c})` : E.c;
  const wood = '#a5673a';
  const shine = pts => { c.globalAlpha = .75; poly(c, '#fff', 0, pts); c.globalAlpha = 1; };
  if (type === 0) {
    box(c, wood, L, -12, -5, 24, 10, 4); ell(c, '#ffcf3f', L, -14, 0, 6, 6);
    poly(c, hot, L, [[14, -12], [68, -14], [88, 0], [68, 14], [14, 12]]);
    poly(c, E.d, 0, [[16, 2], [84, 2], [67, 12], [16, 10]]); shine([[22, -8], [58, -9], [50, -5], [22, -4]]);
    box(c, '#ffcf3f', L, 8, -18, 10, 36, 5);
  } else if (type === 1) {
    box(c, wood, L, -18, -5, 74, 10, 4);
    box(c, hot, L, 44, -32, 38, 64, 8); box(c, E.d, 0, 66, -28, 13, 56, 5); shine([[50, -26], [60, -26], [56, -6], [50, -6]]);
    box(c, '#ffcf3f', L, 40, -13, 46, 26, 5); ell(c, '#fff', 3, 63, 0, 6, 6);
  } else if (type === 2) {
    box(c, wood, L, -34, -4, 112, 8, 4);
    shape(c, '#e8372c', L, k => { k.moveTo(74, 3); k.quadraticCurveTo(62, 16, 52, 14); k.quadraticCurveTo(62, 8, 62, 2); });
    poly(c, hot, L, [[74, -13], [116, 0], [74, 13], [82, 0]]); shine([[82, -7], [102, -1], [86, -2]]);
  } else if (type === 3) {
    for (const [y, r] of [[-9, -.16], [10, .16]]) {
      c.save(); c.translate(0, y); c.rotate(r); box(c, '#5b4bb5', L, -9, -4, 20, 8, 4);
      shape(c, hot, L, k => { k.moveTo(11, -8); k.quadraticCurveTo(38, -14, 54, 2); k.quadraticCurveTo(34, 10, 11, 7); k.closePath(); });
      shine([[16, -4], [34, -6], [30, -3], [16, -1]]); box(c, '#ffcf3f', 3.5, 8, -10, 6, 19, 3); c.restore();
    }
  } else if (type === 4) {
    box(c, wood, L, -16, -6, 62, 12, 5);
    shape(c, null, 13, k => { k.moveTo(26, -36); k.quadraticCurveTo(54, 0, 26, 36); });
    c.lineWidth = 6; c.strokeStyle = hot; c.beginPath(); c.moveTo(26, -36); c.quadraticCurveTo(54, 0, 26, 36); c.stroke();
    c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(26, -34); c.lineTo(4, 0); c.lineTo(26, 34); c.stroke();
    poly(c, hot, 3.5, [[42, -7], [62, 0], [42, 7]]);
  } else {
    box(c, wood, L, -16, -5, 38, 10, 5);
    ell(c, E.d, L, 50, 0, 32, 29); ell(c, hot, 3, 50, -2, 23, 20); c.globalAlpha = .75; ell(c, '#fff', 0, 42, -10, 7, 4, -.6); c.globalAlpha = 1;
  }
}
/* ---------- 头：中心在原点，半径约36 ---------- */
function drawHead(c, i, face = 'ok', helm = 0, blink = false) {
  const h = HEROES[i] || HEROES[0], L = 4.5, k = h.kind;
  if (k === 'girl') { for (const s of [-1, 1]) { ell(c, h.hair, L, s * 30, -28, 15, 14); ell(c, '#ffd23f', 3, s * 23, -19, 5, 5); } ell(c, h.hair, L, 0, -4, 40, 37); }
  if (k === 'boy') poly(c, h.hair, L, [[-38, 14], [-52, 2], [-40, -8], [-50, -28], [-28, -28], [-26, -52], [-6, -38], [10, -56], [18, -36], [42, -42], [36, -20], [52, -10], [38, 2], [42, 16]]);
  if (k === 'cat') for (const s of [-1, 1]) { poly(c, h.skin, L, [[s * 36, -10], [s * 35, -48], [s * 8, -32]]); poly(c, '#ffd0c0', 0, [[s * 30, -22], [s * 30, -39], [s * 17, -31]]); }
  if (k === 'panda') for (const s of [-1, 1]) ell(c, h.hair, L, s * 28, -28, 13, 13);
  if (k === 'bunny') for (const s of [-1, 1]) { ell(c, h.skin, L, s * 16, -54, 10, 27, s * .16); ell(c, h.hair, 0, s * 16, -52, 5, 18, s * .16); }
  if (k === 'dwarf') for (const s of [-1, 1]) ell(c, h.skin, L, s * 37, 2, 8, 10);
  ell(c, h.skin, L, 0, 0, 38, 33);
  if (k === 'cat') { ell(c, '#fff', 0, 0, 16, 18, 12); c.lineWidth = 4; c.strokeStyle = h.hair; for (const x of [-9, 0, 9]) { c.beginPath(); c.moveTo(x, -29); c.lineTo(x * .8, -19); c.stroke(); } }
  if (k === 'panda') for (const s of [-1, 1]) ell(c, h.hair, 0, s * 16, 4, 12, 14, s * .35);
  // 头发
  if (k === 'girl') shape(c, h.hair, L, q => { q.moveTo(-38, 2); q.bezierCurveTo(-42, -46, 42, -46, 38, 2); q.quadraticCurveTo(28, -8, 24, -16); q.quadraticCurveTo(10, -6, -2, -18); q.quadraticCurveTo(-16, -4, -28, -10); q.closePath(); });
  if (k === 'boy') { poly(c, h.hair, L, [[-38, -4], [-32, -30], [0, -38], [32, -30], [38, -4], [26, -12], [18, -2], [8, -14], [-4, -2], [-14, -14], [-26, -2]]); if (!helm) { shape(c, '#e8372c', 4, q => { q.moveTo(-37, -16); q.quadraticCurveTo(0, -30, 37, -16); q.lineTo(38, -8); q.quadraticCurveTo(0, -21, -38, -8); q.closePath(); }); } }
  if (k === 'girl' && !helm) { box(c, '#6b4a3a', 3, -36, -28, 72, 7, 3); for (const s of [-1, 1]) { ell(c, '#ffd23f', 4, s * 13, -26, 11, 10); ell(c, '#8fe3ff', 0, s * 13, -26, 6.5, 5.5); ell(c, '#fff', 0, s * 13 - 3, -28, 2.4, 2); } }
  if (k === 'bunny' && !helm) { poly(c, '#e8372c', 3.5, [[20, -28], [38, -38], [36, -18]]); poly(c, '#e8372c', 3.5, [[20, -28], [6, -40], [4, -22]]); ell(c, '#ffd23f', 3, 20, -28, 5, 5); }
  if (k === 'panda' && !helm) { shape(c, '#ffd23f', 4, q => { q.moveTo(-34, -14); q.quadraticCurveTo(0, -32, 34, -14); q.lineTo(32, -23); q.quadraticCurveTo(0, -42, -32, -23); q.closePath(); }); }
  // 五官
  const y = 5;
  c.lineWidth = 4; c.strokeStyle = INK; c.lineCap = 'round';
  if (face === 'ko') for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 16 - 6, y - 6); c.lineTo(s * 16 + 6, y + 6); c.moveTo(s * 16 + 6, y - 6); c.lineTo(s * 16 - 6, y + 6); c.strokeStyle = k === 'panda' ? '#fff' : INK; c.stroke(); }
  else if (face === 'hit') for (const s of [-1, 1]) { c.strokeStyle = k === 'panda' ? '#fff' : INK; c.beginPath(); c.moveTo(s * 22, y - 7); c.lineTo(s * 10, y); c.lineTo(s * 22, y + 7); c.stroke(); }
  else if (face === 'happy' || blink) for (const s of [-1, 1]) { c.strokeStyle = k === 'panda' ? '#fff' : INK; c.beginPath(); c.arc(s * 16, y + 4, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  else for (const s of [-1, 1]) {
    ell(c, '#fff', 0, s * 16, y, 9.5, 12); ell(c, INK, 0, s * 15, y + .5, 8, 11); ell(c, h.eye, 0, s * 15, y + 5, 5.5, 5);
    ell(c, '#fff', 0, s * 15 - 2.5, y - 4.5, 3.4, 4); ell(c, '#fff', 0, s * 15 + 3, y + 5, 1.7, 1.9);
  }
  if (face === 'angry') { c.strokeStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 26, y - 17); c.lineTo(s * 9, y - 11); c.stroke(); } }
  c.globalAlpha = .55; for (const s of [-1, 1]) ell(c, '#ff7d7d', 0, s * 26, 16, 6, 3.8); c.globalAlpha = 1;
  if (k === 'dwarf') {
    shape(c, h.hair, L, q => { q.moveTo(-37, 6); q.quadraticCurveTo(-24, 20, 0, 15); q.quadraticCurveTo(24, 20, 37, 6); q.quadraticCurveTo(40, 34, 18, 42); q.lineTo(9, 36); q.lineTo(0, 48); q.lineTo(-9, 36); q.lineTo(-18, 42); q.quadraticCurveTo(-40, 34, -37, 6); q.closePath(); });
    ell(c, '#ff9d76', 3.5, 0, 13, 8, 6); for (const s of [-1, 1]) ell(c, h.hair, 3, s * 16, -13, 10, 4.5, s * .2);
    if (!helm) { shape(c, '#7c8ba3', L, q => { q.moveTo(-34, -15); q.bezierCurveTo(-32, -50, 32, -50, 34, -15); q.quadraticCurveTo(0, -26, -34, -15); }); for (const s of [-1, 1]) shape(c, '#fff3d6', 4, q => { q.moveTo(s * 28, -30); q.quadraticCurveTo(s * 50, -30, s * 50, -54); q.quadraticCurveTo(s * 32, -48, s * 20, -38); q.closePath(); }); }
  }
  c.strokeStyle = INK; c.lineWidth = 3.5;
  const my = k === 'dwarf' ? 26 : 19;
  if (k === 'cat' || k === 'panda' || k === 'bunny') { ell(c, k === 'panda' ? INK : '#ff6f7f', 0, 0, 13, 4, 3); }
  if (face === 'hit' || face === 'ko') ell(c, '#8c2030', 3, 0, my + 2, 6, 5);
  else if (face === 'happy' || face === 'angry') { shape(c, '#8c2030', 3.5, q => { q.moveTo(-9, my - 2); q.quadraticCurveTo(0, my + 1, 9, my - 2); q.quadraticCurveTo(6, my + 10, 0, my + 10); q.quadraticCurveTo(-6, my + 10, -9, my - 2); }); }
  else { c.beginPath(); c.moveTo(-6, my - 1); c.quadraticCurveTo(-3, my + 4, 0, my); c.quadraticCurveTo(3, my + 4, 6, my - 1); c.stroke(); }
  if (k === 'cat') { c.lineWidth = 2.5; for (const s of [-1, 1]) for (const d of [-2, 5]) { c.beginPath(); c.moveTo(s * 28, 13 + d); c.lineTo(s * 45, 11 + d * 1.8); c.stroke(); } }
}

/* ---------- 全身：脚底在原点 ---------- */
// o: ang 朝向, walk 步伐相位, mv 是否移动, swing 0..1 或 -1, w [类型,元素], face, t
function drawHero(c, i, o = {}) {
  const h = HEROES[i] || HEROES[0], L = 4.5, t = o.t || 0;
  const ang = o.ang ?? 0, dir = Math.cos(ang) < -.01 ? -1 : 1, a = dir < 0 ? Math.PI - ang : ang;
  const bob = o.mv ? -Math.abs(Math.sin(o.walk || 0)) * 7 : Math.sin(t * 3 + i) * 1.6;
  c.save(); c.scale(dir, 1); if (o.mv) c.rotate(.06);
  // 腿
  const st = o.mv ? Math.sin(o.walk || 0) * 10 : 0, shoe = '#6b4a3a';
  ell(c, shoe, L, -10 + st, -6 - Math.max(0, st) * .5, 11, 8); ell(c, shoe, L, 11 - st, -6 - Math.max(0, -st) * .5, 11, 8);
  c.translate(0, bob);
  const weapon = () => {
    if (!o.w) return;
    let r = a, px = 0, p = o.swing ?? -1;
    if (p >= 0) {
      const e = 1 - (1 - p) ** 3, T = o.w[0];
      if (T === 2) px = Math.sin(p * Math.PI) * 38; else if (T === 4) px = -Math.sin(p * Math.PI) * 10;
      else r += T === 1 ? (p < .4 ? -1.9 * (p / .4) : -1.9 + 2.5 * Math.min(1, (p - .4) / .2)) : -1.5 + 3 * e;
    } else if (o.w[0] !== 4) r -= .55;
    c.save(); c.translate(17, -28); c.rotate(r); c.translate(8 + px, 0); const s = o.ws || .8; c.scale(s, s); drawWeapon(c, o.w[0], o.w[1]); c.restore();
    c.save(); c.translate(17 + Math.cos(r) * (8 + px), -28 + Math.sin(r) * (8 + px)); ell(c, h.kind === 'panda' ? h.hair : h.skin, 4, 0, 0, 7.5, 7.5); c.restore();
  };
  const back = Math.sin(a) < -.45; if (back) weapon();
  if (h.kind === 'cat') { c.lineCap = 'round'; for (const [w, s] of [[13, INK], [6, h.skin]]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(-16, -16); c.quadraticCurveTo(-42, -14, -38, -38 + Math.sin(t * 4) * 5); c.stroke(); } }
  if (h.kind === 'bunny') ell(c, '#fff', L, -22, -16, 8, 8);
  if (h.kind === 'boy') shape(c, '#e8372c', 3.5, q => { q.moveTo(-14, -36); q.quadraticCurveTo(-34, -36, -46, -26 + Math.sin(t * 8) * 5); q.lineTo(-40, -18 + Math.sin(t * 8) * 5); q.quadraticCurveTo(-28, -26, -12, -28); q.closePath(); });
  // 身体 + 围裙
  shape(c, h.cloth, L, q => { q.moveTo(-16, -40); q.lineTo(16, -40); q.quadraticCurveTo(26, -22, 22, -10); q.quadraticCurveTo(0, -3, -22, -10); q.quadraticCurveTo(-26, -22, -16, -40); });
  { shape(c, '#8a5a3c', 3.5, q => { q.moveTo(-10, -34); q.lineTo(12, -34); q.lineTo(17, -9); q.quadraticCurveTo(2, -5, -13, -9); q.closePath(); }); box(c, '#c98d5a', 3, -4, -22, 13, 9, 3); }
  ell(c, h.kind === 'panda' ? h.hair : h.skin, 4, -21, -24, 7.5, 7.5);
  c.save(); c.translate(0, -68); drawHead(c, i, o.face || 'ok', 0, (t * .7 + i * .37) % 2.6 < .1); if (o.ht) hatOn(c, i, o.ht, t); c.restore();
  if (!back) weapon();
  c.restore();
}


/* 小锤子、铁砧、碎片 */
// 锤子外观：[解锁等级, 名字, 锤头色, 亮面, 光]，只换外观不加成功率
const HAMMERS = [[1, '铁锤', '#5d6b82', '#93a5bd', ''], [3, '铜锤', '#c4703a', '#f0b07a', ''], [5, '冰晶锤', '#4fb4e8', '#c8f2ff', '#aeeaff'], [8, '黄金锤', '#f0b000', '#fff0a0', '#ffe27a'], [12, '神焰锤', '#d8302a', '#ffb03a', '#ff8a3a']];
function drawMallet(c, i = 0) {
  if (i >= 100) return skinMallet(c, i - 100);   const h = HAMMERS[i]; if (h[4]) { c.globalAlpha *= .45; ell(c, h[4], 0, 51, 0, 32, 38); c.globalAlpha /= .45; }
  box(c, '#a5673a', 4.5, -14, -5, 62, 10, 4); box(c, h[2], 4.5, 36, -23, 30, 46, 7); box(c, h[3], 0, 40, -18, 7, 36, 3);
}
function drawProp(c, k) {   // 34x34 的道具图标
  const L = 2.6;
  if (k === 0) { box(c, '#e8372c', L, -9, -9, 18, 22, 4); box(c, '#ffd23f', 0, -5, -3, 10, 11, 2); shape(c, null, L, q => { q.moveTo(-4, -9); q.quadraticCurveTo(0, -19, 4, -9); }); }
  else if (k === 1) { shape(c, '#ffd23f', L, q => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, d = i % 2 ? 5 : 14; q.lineTo(Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); }); ell(c, '#fff', 0, 0, 0, 3, 3); }
  else if (k === 2) { poly(c, '#9a6bff', L, [[-13, -4], [-7, -12], [7, -12], [13, -4], [0, 13]]); poly(c, '#d9c4ff', 0, [[-5, -4], [-3, -9], [4, -9], [6, -4], [0, 8]]); }
  else if (k === 3) { ell(c, '#4a3d52', L, -1, 3, 11, 10); shape(c, null, L, q => { q.moveTo(6, -5); q.quadraticCurveTo(8, -12, 13, -10); }); ell(c, '#ff8a2b', 0, 13, -11, 3.4, 3.4); ell(c, '#fff', 0, -5, -1, 2.6, 2.6); }
  else { box(c, '#fff', L, -8, -5, 16, 19, 4); poly(c, '#1fa99a', L, [[-4, -5], [-2, -14], [2, -14], [4, -5]]); box(c, '#1fa99a', 0, -6, 2, 12, 6, 1); }
}
function drawAnvil(c) {
  c.fillStyle = 'rgba(20,8,24,.4)'; c.beginPath(); c.ellipse(0, 86, 100, 16, 0, 0, TAU); c.fill();
  box(c, '#7a4a30', 5, -62, 48, 124, 36, 8); c.fillStyle = '#5c3524'; c.fillRect(-58, 66, 116, 4);
  shape(c, '#4b5670', 5, k => { k.moveTo(-34, 18); k.lineTo(34, 18); k.quadraticCurveTo(30, 34, 52, 50); k.lineTo(-52, 50); k.quadraticCurveTo(-30, 34, -34, 18); });
  shape(c, '#7d8eab', 5, k => { k.moveTo(-122, -12); k.lineTo(88, -14); k.lineTo(88, 16); k.quadraticCurveTo(40, 26, -40, 22); k.quadraticCurveTo(-98, 14, -122, -12); });
  box(c, '#bccbe0', 0, -84, -9, 166, 7, 3);
}
const SHARDS = [[[-20, -8], [-2, -18], [6, 6]], [[-10, -12], [16, -6], [2, 14]], [[-14, 4], [4, -12], [12, 10]], [[-8, -10], [12, -12], [6, 12], [-10, 8]]];
