// 主页装扮：背景、配色、头像框、头饰、宠物、摆件、特效。条目 [名字, 装扮币, 解锁条件, 判断]，只能往末尾加，存档按下标存。
const HOMES = [['炉火作坊', '一开始就有', () => 1], ['海边码头', '一开始就有', () => 1], ['竹林', '铁匠升到3级', p => lvOf(p) >= 3], ['樱花', '有1个好友', p => p.pals >= 1], ['雪山', '百炼塔过4层', p => p.tower >= 4], ['星空', '敲出+10', p => p.best >= 10], ['熔岩', '赢下10局', p => p.wins >= 10], ['黄金殿', '铁匠升到12级', p => lvOf(p) >= 12]];
const DRESS = [
  ['背景', HOMES.map(x => [x[0], 0, x[1], x[2]]).concat([['糖果屋', 300], ['海底龙宫', 400], ['霓虹夜市', 500], ['云上天宫', 800]])],
  ['配色', [['奶油', 0], ['薄荷', 0], ['海盐蓝', 0], ['樱花粉', 150], ['葡萄紫', 150], ['火焰橙', 200], ['竹青', 250], ['鎏金', 500]]],
  ['头像框', [['不戴', 0], ['齿轮', 0], ['花环', 0, '有2个好友', p => p.pals >= 2], ['冰晶', 150], ['火焰', 250], ['龙角', 350], ['彩虹', 300], ['皇冠', 600]]],
  ['头饰', [['不戴', 0], ['厨师帽', 0], ['草帽', 100], ['圣诞帽', 150], ['生日帽', 120], ['魔法帽', 250], ['天使光环', 300], ['王冠', 600]]],
  ['宠物', [['不带', 0], ['小黑猫', 0, '开店5天', p => p.shop >= 5], ['小火狐', 200], ['胖仓鼠', 100], ['小鹦鹉', 250], ['小飞龙', 600]]],
  ['摆件', [['不放', 0], ['篝火', 0], ['灯笼', 100], ['盆栽', 100], ['雪人', 200], ['宝箱', 250], ['奖杯', 0, '赢下20局', p => p.wins >= 20], ['水晶', 400]]],
  ['特效', [['关掉', 0], ['花瓣', 0], ['飘雪', 100], ['萤火虫', 150], ['爱心', 150], ['彩带', 200], ['泡泡', 120], ['金币雨', 400]]]
];
const SUITS = [['山野露营', [2, 6, 1, 2, 3, 1, 3]], ['冬日工坊', [0, 5, 3, 3, 1, 4, 2]], ['糖果派对', [8, 3, 6, 4, 3, 5, 5]], ['深海寻宝', [9, 2, 3, 2, 4, 7, 6]], ['霓虹今夜', [10, 4, 4, 5, 2, 2, 4]], ['云上天神', [11, 7, 7, 6, 5, 7, 7]]];
const MYPIC = 12, SKIN = [['#fff6e6', '#fffaf0', '#ffd23f'], ['#e2f7ea', '#f6fffa', '#8fe3b8'], ['#e0f1fd', '#f6fbff', '#8fd0fa'], ['#ffe9f1', '#fff8fb', '#ffaccb'], ['#eee6ff', '#faf7ff', '#cbb0ff'], ['#ffeadb', '#fff9f3', '#ffb27a'], ['#e9f2d8', '#fbfff2', '#bcd97c'], ['#fff0bf', '#fffbe8', '#ffc52e']];
const okPic = s => typeof s === 'string' && s.length < 9000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s) ? s : '';
const tidyLook = a => [1, 2, 3, 4, 5, 6].map((c, i) => clamp(Math.floor(Number(a?.[i]) || 0), 0, DRESS[c][1].length - 1));
// 装扮币不单独存：攒到的由战绩算出来，花掉的由兑换过的算出来，换设备也不会丢
const coinGot = p => p.games * 15 + p.wins * 25 + p.quests * 20 + Math.floor(p.hits / 10) + p.tower * 20 + p.shop * 6 + p.orders * 2 + p.likes * 5 + MEDALS.filter((_, i) => hasBit(maskOf(p), i)).length * 30;
const coins = p => Math.max(0, coinGot(p) - DRESS.reduce((s, [, L], c) => s + L.reduce((a, x, i) => a + (p.own[c] >> i & 1 ? x[1] : 0), 0), 0));
const owns = (p, c, i) => c === 0 && i === MYPIC ? !!p.pic : DRESS[c][1][i][3] ? !!DRESS[c][1][i][3](p) : !DRESS[c][1][i][1] || !!(p.own[c] >> i & 1);
function buyDress(list) {   // list: [[类别, 编号]]
  const p = Profile.v, need = list.filter(([c, i]) => !owns(p, c, i)); if (need.some(([c, i]) => DRESS[c][1][i][3])) return false;
  if (need.reduce((s, [c, i]) => s + DRESS[c][1][i][1], 0) > coins(p)) return false; const own = p.own.slice(); for (const [c, i] of need) own[c] |= 1 << i; setLook({ own }); return true;
}
const picImgs = new Map(); function picOf(src) { if (!okPic(src)) return null; let im = picImgs.get(src); if (!im) { if (picImgs.size > 20) picImgs.clear(); im = new Image(); im.src = src; picImgs.set(src, im); } return im.naturalWidth ? im : null; }
async function takePic(file) {   // 裁成横图、缩小再存，不会上传原图
  const url = URL.createObjectURL(file); try {
    const im = new Image(); im.src = url; await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, k = document.createElement('canvas'), q = Math.max(1 / W, .5 / H); let out = '';
    for (const [n, z] of [[400, .6], [360, .5], [320, .45], [280, .4], [220, .35]]) { k.width = n; k.height = n / 2; const c2 = k.getContext('2d'), s = n * q; c2.fillStyle = '#fff'; c2.fillRect(0, 0, n, n); c2.imageSmoothingQuality = 'high'; c2.drawImage(im, (n - W * s) / 2, (n / 2 - H * s) / 2, W * s, H * s); out = k.toDataURL('image/jpeg', z); if (out.length < 8600) break; }
    return okPic(out);
  } catch (e) { return ''; } finally { URL.revokeObjectURL(url); }
}
const crown = (k, x, y, s) => { k.save(); k.translate(x, y); k.scale(s, s); poly(k, '#ffcf3f', 4, [[-24, 0], [-28, -26], [-12, -13], [0, -32], [12, -13], [28, -26], [24, 0]]); for (const [a, b, c] of [[-13, -5, '#e8372c'], [0, -8, '#3b9bff'], [13, -5, '#2fb56a']]) ell(k, c, 2, a, b, 3.6, 3.6); k.restore(); };
function drawHat(k, i, t = 0) {   // 原点在头顶正中
  if (i === 1) { for (const [x, y, r] of [[-17, -24, 14], [17, -24, 14], [0, -31, 17]]) ell(k, '#fff', 4, x, y, r, r); k.fillStyle = '#fff'; k.fillRect(-19, -28, 38, 16); box(k, '#fff', 4, -22, -14, 44, 17, 4); }
  if (i === 2) { ell(k, '#f2c265', 4, 0, 0, 46, 11); shape(k, '#f7d488', 4, q => { q.moveTo(-24, -2); q.quadraticCurveTo(-24, -32, 0, -32); q.quadraticCurveTo(24, -32, 24, -2); q.quadraticCurveTo(0, 5, -24, -2); q.closePath(); }); box(k, '#e8372c', 3, -24, -10, 48, 8, 3); }
  if (i === 3) { shape(k, '#e8372c', 4, q => { q.moveTo(-27, -2); q.quadraticCurveTo(-14, -42, 20, -38); q.quadraticCurveTo(40, -32, 40, -12); q.quadraticCurveTo(28, -24, 20, -20); q.lineTo(27, -2); q.closePath(); }); ell(k, '#fff', 4, 40, -9, 8, 8); box(k, '#fff', 4, -31, -7, 62, 13, 6); }
  if (i === 4) { poly(k, '#8a5cff', 4, [[-21, 2], [0, -46], [21, 2]]); for (const [x, y, c] of [[-7, -7, '#ffd23f'], [7, -13, '#ff9cc4'], [-1, -25, '#8ff0ff']]) ell(k, c, 0, x, y, 4, 4); ell(k, '#ffd23f', 4, 0, -47, 8, 8); }
  if (i === 5) { ell(k, '#3b2f8a', 4, 0, 0, 44, 10); shape(k, '#4d3fb0', 4, q => { q.moveTo(-23, -2); q.quadraticCurveTo(-8, -26, 8, -54); q.quadraticCurveTo(24, -46, 14, -34); q.quadraticCurveTo(18, -16, 23, -2); q.quadraticCurveTo(0, 6, -23, -2); q.closePath(); }); burst(k, 0, -14, 8, '', '#ffd23f'); }
  if (i === 6) { const y = -24 + Math.sin(t * 2) * 3; for (const [c, w] of [[INK, 13], ['#ffe45e', 6]]) { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); k.ellipse(0, y, 25, 8, 0, 0, TAU); k.stroke(); } }
  if (i === 7) crown(k, 0, 2, 1.05);
}
function drawDeco(k, i, t = 0) {   // 脚底在原点，大约 50 宽 60 高
  if (i === 1) { for (const r of [-.28, .28]) { k.save(); k.translate(0, -5); k.rotate(r); box(k, '#8a5230', 3.5, -24, -5, 48, 10, 4); k.restore(); } flame(k, 0, -8, .62, t); }
  if (i === 2) { box(k, '#7a3b2e', 3.5, -3, -62, 6, 62, 2); const w = Math.sin(t * 1.6) * 2; box(k, '#7a3b2e', 3.5, -3, -64, 26, 6, 2); glowOn(k, 20, -40, 34, 'rgba(255,150,60,.6)'); ell(k, '#e8372c', 3.5, 20 + w, -40, 14, 15); box(k, '#ffcf3f', 3, 13 + w, -58, 14, 6, 2); box(k, '#ffcf3f', 3, 13 + w, -28, 14, 5, 2); }
  if (i === 3) { for (const [x, y, r] of [[-12, -38, .5], [12, -38, -.5], [0, -48, 0]]) ell(k, '#4fae5a', 3.5, x, y, 9, 18, -r); ell(k, '#ff9cc4', 3, 0, -58, 7, 7); poly(k, '#d9774a', 3.5, [[-19, -26], [19, -26], [14, 0], [-14, 0]]); box(k, '#e88d5e', 3.5, -22, -30, 44, 9, 3); }
  if (i === 4) { ell(k, '#fff', 4, 0, -17, 21, 18); ell(k, '#fff', 4, 0, -44, 15, 14); for (const s of [-1, 1]) ell(k, INK, 0, s * 5, -47, 2.2, 2.8); poly(k, '#ff8a2b', 2.5, [[0, -44], [14, -41], [0, -39]]); box(k, '#e8372c', 3, -15, -34, 30, 7, 3); box(k, '#3b5bdb', 3, -10, -66, 20, 11, 2); }
  if (i === 5) { ell(k, '#ffcf3f', 3, -8, -30, 8, 8); ell(k, '#ffe27a', 3, 8, -32, 8, 8); ell(k, '#ffcf3f', 3, 0, -36, 8, 8); shape(k, '#a5562e', 4, q => { q.moveTo(-26, -40); q.quadraticCurveTo(-22, -62, 0, -62); q.quadraticCurveTo(22, -62, 26, -40); q.closePath(); }); box(k, '#c4703a', 4, -26, -28, 52, 28, 4); box(k, '#ffcf3f', 3, -6, -28, 12, 13, 3); }
  if (i === 6) { for (const s of [-1, 1]) { k.strokeStyle = INK; k.lineWidth = 9; k.beginPath(); k.arc(s * 17, -47, 8, 0, TAU); k.stroke(); k.strokeStyle = '#ffcf3f'; k.lineWidth = 3.5; k.stroke(); } shape(k, '#ffcf3f', 4, q => { q.moveTo(-19, -62); q.lineTo(19, -62); q.quadraticCurveTo(19, -28, 0, -26); q.quadraticCurveTo(-19, -28, -19, -62); q.closePath(); }); box(k, '#ffcf3f', 3.5, -4, -28, 8, 14, 1); box(k, '#8a3b2e', 4, -17, -14, 34, 14, 4); burst(k, 0, -46, 9, '', '#fff'); }
  if (i === 7) { glowOn(k, 0, -30, 46, `rgba(150,220,255,${.5 + Math.sin(t * 2) * .2})`); for (const [x, h, r, c] of [[-14, 34, -.3, '#8fd0fa'], [14, 38, .3, '#cbb0ff'], [0, 60, 0, '#b8f0ff']]) { k.save(); k.translate(x, 0); k.rotate(r); poly(k, c, 3.5, [[-9, 0], [-10, -h * .7], [0, -h], [10, -h * .7], [9, 0]]); poly(k, 'rgba(255,255,255,.6)', 0, [[-5, -6], [-6, -h * .66], [-1, -h * .84], [-1, -6]]); k.restore(); } }
}
function drawFx(k, i, w, h, t) {
  if (!i) return; const n = [0, 14, 24, 14, 12, 20, 12, 12][i]; for (let j = 0; j < n; j++) {
    const up = i === 3 || i === 4 || i === 6, p = (t * (.07 + j % 4 * .02) + j * .137) % 1, x = (j * .618 % 1 * w + Math.sin(t + j) * 14 + w) % w, y = (up ? 1 - p : p) * (h + 20) - 10; k.save(); k.translate(x, y);
    if (i === 1) { k.rotate(t + j); ell(k, '#ff8fbc', 1.5, 0, 0, 7, 3.5); } if (i === 2) ell(k, '#fff', 0, 0, 0, 2 + j % 3, 2 + j % 3); if (i === 3) { k.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + j)); glowOn(k, 0, 0, 10, 'rgba(230,255,110,.9)'); ell(k, '#faffb0', 0, 0, 0, 2.4, 2.4); }
    if (i === 4) { const s = .5 + j % 3 * .2; k.scale(s, s); shape(k, '#ff5c8a', 3, q => { q.moveTo(0, 10); q.bezierCurveTo(-20, -4, -10, -16, 0, -6); q.bezierCurveTo(10, -16, 20, -4, 0, 10); q.closePath(); }); } if (i === 5) { k.rotate(t * 2 + j); k.scale(1, Math.cos(t * 4 + j)); k.fillStyle = ['#e8372c', '#ffd23f', '#1fa99a', '#8a5cff', '#ff9cc4'][j % 5]; k.fillRect(-5, -3, 10, 6); }
    if (i === 6) { const r = 5 + j % 4 * 2; k.strokeStyle = 'rgba(255,255,255,.9)'; k.fillStyle = 'rgba(190,235,255,.3)'; k.lineWidth = 1.8; k.beginPath(); k.arc(0, 0, r, 0, TAU); k.fill(); k.stroke(); ell(k, '#fff', 0, -r * .35, -r * .35, 1.8, 1.8); } if (i === 7) { k.scale(Math.abs(Math.cos(t * 3 + j)) * .9 + .1, 1); ell(k, '#ffcf3f', 2.5, 0, 0, 7, 7); }
    k.restore();
  }
}
function drawRing(k, i, x, y, r) {   // 头像框，画在头像外面
  if (!i) return; const at = (n, f, o = 0) => { for (let j = 0; j < n; j++) { const a = j / n * TAU + o; k.save(); k.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); k.rotate(a + Math.PI / 2); f(j); k.restore(); } }, ring = (c, w) => { for (const [q, l] of [[INK, w + 5], [c, w]]) { k.strokeStyle = q; k.lineWidth = l; k.beginPath(); k.arc(x, y, r, 0, TAU); k.stroke(); } };
  if (i === 1) { at(10, () => box(k, '#a9b8c9', 2.5, -5, -8, 10, 9, 2)); ring('#a9b8c9', 4); } if (i === 2) { ring('#5fae52', 3); at(10, j => { for (let q = 0; q < 5; q++) ell(k, ['#ff9cc4', '#ffd23f', '#fff'][j % 3], 1, Math.cos(q * TAU / 5) * 4, Math.sin(q * TAU / 5) * 4, 3.4, 3.4); ell(k, '#ff8a2b', 0, 0, 0, 2.4, 2.4); }); }
  if (i === 3) { ring('#b8eaff', 4); at(12, j => poly(k, '#dff7ff', 2, [[-4, 2], [0, j % 2 ? -7 : -12], [4, 2]])); } if (i === 4) { at(14, j => poly(k, j % 2 ? '#ff7a2c' : '#ffc52e', 2, [[-6, 3], [-3, -5], [1, j % 2 ? -13 : -9], [6, 3]])); ring('#e8372c', 4); }
  if (i === 5) { for (const s of [-1, 1]) { k.save(); k.translate(x + s * r * .66, y - r * .74); k.scale(s, 1); shape(k, '#ffe27a', 2.5, q => { q.moveTo(-6, 4); q.quadraticCurveTo(0, -10, 10, -9); q.quadraticCurveTo(4, -2, 7, 6); q.closePath(); }); k.restore(); } ring('#2fb56a', 5); at(6, () => poly(k, '#ffe27a', 1.5, [[-3, 2], [0, -4], [3, 2]]), .5); }
  if (i === 6) ['#e8372c', '#ffd23f', '#1fa99a', '#5b8cff', '#8a5cff'].forEach((c, j) => { k.strokeStyle = c; k.lineWidth = 7; k.beginPath(); k.arc(x, y, r, j / 5 * TAU, (j + 1) / 5 * TAU); k.stroke(); }); if (i === 7) { ring('#ffcf3f', 5); crown(k, x, y - r + 3, .52); }
}
function moreScene(k, w, h, bg, t, pic, sky, floor, hills) {   // 兑换来的背景和自己的图片
  const gy = h * .8;
  if (bg === MYPIC) { const im = picOf(pic); if (!im) { sky('#cfd6e4', '#f2f4fa'); return floor('#8d97ad', '#c5cde0'); } const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * s, b = im.naturalHeight * s; k.drawImage(im, (w - a) / 2, (h - b) / 2, a, b); }
  else if (bg === 8) { sky('#ffc4e1', '#fff3d6'); hills(h * .6, 14, '#ffdf9e', .02); for (const [x, s, c] of [[.07, 1, '#ff6fa5'], [.5, .8, '#7ddcff'], [.95, 1.1, '#a98bff']]) { const X = w * x, y = gy - 78 * s, r = 25 * s; box(k, '#fff', 3.5, X - 4, y, 8, gy - y, 3); ell(k, c, 4, X, y, r, r); k.strokeStyle = '#fff'; k.lineWidth = 4 * s; k.beginPath(); for (let a = 0; a < 11; a += .3) k.lineTo(X + Math.cos(a + t) * a * r * .075, y + Math.sin(a + t) * a * r * .075); k.stroke(); } floor('#c98056', '#fff'); }
  else if (bg === 9) { sky('#1c7fc4', '#0c3f7d'); for (let i = 0; i < 4; i++) { k.fillStyle = 'rgba(200,240,255,.12)'; const x = w * (.1 + i * .27) + Math.sin(t * .5 + i) * 10; k.beginPath(); k.moveTo(x, 0); k.lineTo(x + 26, 0); k.lineTo(x + 70, gy); k.lineTo(x + 10, gy); k.fill(); } for (const x of [.36, .64]) box(k, '#ff8f6b', 4, w * x - 8, gy - 66, 16, 66, 3); poly(k, '#ffcf3f', 4, [[w * .28, gy - 62], [w * .33, gy - 80], [w * .5, gy - 102], [w * .67, gy - 80], [w * .72, gy - 62]]); for (let i = 0; i < 7; i++) { const x = w * (i + .3) / 7; k.strokeStyle = i % 2 ? '#2fb58a' : '#ff7a9a'; k.lineWidth = 6; k.lineCap = 'round'; k.beginPath(); k.moveTo(x, gy); k.quadraticCurveTo(x + Math.sin(t + i) * 12, gy - 18, x + Math.sin(t + i) * 7, gy - 34 - i % 3 * 9); k.stroke(); } for (let i = 0; i < 3; i++) { const x = (t * (14 + i * 6) + i * 140) % (w + 60) - 30, y = h * (.2 + i * .16); poly(k, '#ffb52e', 3, [[x - 10, y], [x - 21, y - 8], [x - 21, y + 8]]); ell(k, ['#ffb52e', '#ff7a9a', '#ffe45e'][i], 3, x, y, 13, 8); ell(k, INK, 0, x + 6, y - 2, 2, 2); } floor('#d9b06a', '#f5d998'); }
  else if (bg === 10) { sky('#1a1038', '#5b1f6e'); for (let i = 0; i < 7; i++) { const x = w * i / 7, H = 60 + i * 37 % 52; box(k, i % 2 ? '#2d1c57' : '#381f66', 3, x, gy - H, w / 7 + 2, H, 2); for (let a = 0; a < 6; a++) { k.fillStyle = Math.sin(i * 7 + a * 3 + Math.floor(t * .7)) > 0 ? '#ffe27a' : '#5a4390'; k.fillRect(x + 9 + a % 2 * 17, gy - H + 10 + Math.floor(a / 2) * 17, 9, 9); } } [['铁', '#ff4f9a', .36], ['锤', '#3df0ff', .5], ['铺', '#ffe45e', .64]].forEach(([s, c, x], i) => { const y = h * .42 + i % 2 * 8; glowOn(k, w * x, y, 36, c + '77'); box(k, '#160c30', 3.5, w * x - 15, y - 16, 30, 32, 6); text(k, s, w * x, y, 21, Math.sin(t * 5 + i * 2) > -.92 ? c : '#6b5a8a', { line: 0 }); }); floor('#241445', '#ff4f9a'); }
  else { sky('#7fc4ff', '#fff0d0'); rays(k, w / 2, h * .42, w, 14, 'rgba(255,255,255,.25)', t * .1); const X = w / 2; for (const s of [-1, 1]) { box(k, '#fff', 4, X + s * 42 - 7, gy - 74, 14, 74, 3); box(k, '#ffcf3f', 3, X + s * 42 - 11, gy - 16, 22, 9, 3); } poly(k, '#ffcf3f', 4, [[X - 70, gy - 72], [X - 48, gy - 92], [X, gy - 112], [X + 48, gy - 92], [X + 70, gy - 72]]); for (let i = 0; i < 6; i++) { const x = (i * w / 5 + t * (4 + i % 3 * 2)) % (w + 120) - 60, y = i % 2 ? h * .25 : gy - 4; for (const [a, b, r] of [[-20, 4, 15], [20, 4, 15], [0, -3, 20]]) ell(k, i % 2 ? 'rgba(255,255,255,.85)' : '#fff', 0, x + a, y + b, r, r * .75); } floor('#e8f2ff', '#ffcf3f'); }
}
const FXBG = ['#54305a', '#6bbf8a', '#3f6fb0', '#1f3a4a', '#ffe0ec', '#5a3f9e', '#2f8fd0', '#7a3a2e'];
function dressTile(q, W, H, c, i, d) {   // 装扮格子里的小样
  if (c === 0) { q.save(); q.scale(.42, .42); homeScene(q, W / .42, H / .42, i, 2, d.pic); q.restore(); return; }
  if (c === 1) { const S = SKIN[i]; q.fillStyle = S[0]; q.fillRect(0, 0, W, H); box(q, S[1], 3, 8, 8, W - 16, H * .4, 7); box(q, S[2], 3, 8, H * .62, (W - 22) / 2, H * .25, 6); box(q, '#fff', 3, W / 2 + 3, H * .62, (W - 22) / 2, H * .25, 6); return; }
  q.fillStyle = c === 6 ? FXBG[i] : '#ffffff'; q.fillRect(0, 0, W, H); if (!i) { q.strokeStyle = '#b8a8a0'; q.lineWidth = 5; q.beginPath(); q.arc(W / 2, H / 2, 15, 0, TAU); q.moveTo(W / 2 - 10, H / 2 + 10); q.lineTo(W / 2 + 10, H / 2 - 10); q.stroke(); return; }
  if (c === 6) return drawFx(q, i, W, H, 3.3); if (c === 2) { ell(q, '#f0e6d6', 0, W / 2, H / 2 + 2, 22, 22); return drawRing(q, i, W / 2, H / 2 + 2, 23); }
  q.translate(W / 2, H - 7); const z = (H - 12) / 72; if (c === 3) { q.translate(0, -8); q.scale(z * 1.1, z * 1.1); drawHat(q, i, 1); } else { q.scale(z, z); c === 4 ? drawPet(q, i - 1, 1) : drawDeco(q, i, 1); }
}
