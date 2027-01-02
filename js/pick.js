// 选模式：常用页（收藏、最近玩过、按人数推荐）、随机来一局、动画教学。页面在等候室里，规则窗口是 #rule。
const PKT = 7, PKMAX = 9;   // “常用”是第8个标签，收藏最多9个
const PKFIT = [[0, 8, 33, 40, 15, 41], [0, 34, 35, 37, 15, 23], [7, 34, 39, 15, 17, 25], [7, 42, 39, 12, 17, 26], [25, 26, 28]];   // 1人、2人、3到4人、5到6人、7到8人
const pkMin = i => i === 42 ? 4 : +(/^(\d)/.exec(MODES[i].who || '')?.[1] || 2);
const pkOk = (i, n) => { const m = MODES[i]; return !!m && !m.hide && (!m.fest || festOpen()) && capOf(i) >= n; };
const pkFit = n => PKFIT[n < 2 ? 0 : n < 3 ? 1 : n < 5 ? 2 : n < 7 ? 3 : 4].filter(i => pkOk(i, n));
const pkRead = () => { try { const a = JSON.parse(load('recent', '[]')); return Array.isArray(a) ? a.filter(i => MODES[i] && !MODES[i].hide) : []; } catch (e) { return []; } };
const pkRecent = () => [...new Set([...pkRead(), ...Profile.v.log.map(x => x[0]).filter(i => MODES[i] && !MODES[i].hide)])].slice(0, 6);
function pkSeen(M) { if (M.tw || M.rk || !MODES[M.md] || MODES[M.md].hide) return; save('recent', JSON.stringify([M.md, ...pkRead().filter(i => i !== M.md)].slice(0, 8))); }   // 一局开始时记一笔
const pkFav = i => Profile.v.fv.includes(i);
function pkStar(i) { const p = Profile.v, has = pkFav(i); if (!has && p.fv.length >= PKMAX) return toast(`最多收藏${PKMAX}个，先取消一个`); Profile.set({ ...p, fv: has ? p.fv.filter(x => x !== i) : [i, ...p.fv], fvAt: Date.now() }); Sfx.play('tap'); toast(has ? '已取消收藏' : `收藏了${MODES[i].n}，在“常用”里`); dom(); }
const pkHall = M => !!DEN.from && isDen(M.md) || !!FLY.from && isFly(M.md) || !!FUN.from && isFun(M.md) || !!HUB.from && isHh(M.md);   // 从各玩法自己的大厅开的房间，不换模式
function pkUI(M, tab) {
  const on = Net.host && tab === PKT && !$('modes').hidden, box = $('pkB'), n = people().length, run = M.cup && M.cup.r < CUP_N; if (on) $('modes').hidden = true; box.hidden = !on;
  $('pkR').hidden = false; $('pkF').textContent = pkFav(M.md) ? '★ 已收藏' : '☆ 收藏'; $('pkD').hidden = !DEMO[M.md]; $('pkG').hidden = !Net.host || run || pkHall(M); pkAuto(M);
  if (!on) return; const fv = Profile.v.fv.filter(i => pkOk(i, n)), rc = pkRecent().filter(i => pkOk(i, n) && !fv.includes(i)).slice(0, 6), ft = pkFit(n).filter(i => !fv.includes(i) && !rc.includes(i)), k = JSON.stringify([fv, rc, ft, M.md, n]); if (box.dataset.k === k) return; box.dataset.k = k;
  const row = (t, L) => { if (!L.length) return []; const g = tag('div', null, 'pkg'); for (const i of L) { const b = btn(MODES[i].n, i === M.md ? 'on' : '', () => { pkUI.keep = 1; $('modes').children[i].click(); }); b.setAttribute('aria-pressed', i === M.md); b.disabled = false; g.append(b); } return [tag('small', t), g]; };
  const top = box.scrollTop; box.replaceChildren(...row('收藏', fv), ...row('最近玩过', rc), ...row(n < 2 ? '一个人玩，推荐这些' : `${n}个人，推荐这些`, ft)); box.scrollTop = top;
}
/* ---------- 规则窗口，带动画演示 ---------- */
const PK = { md: -1, t: 0, rnd: 0, last: [], auto: 0, am: -1 };
function pkRule(i, go) {   // go：随机抽到的，多给两个按钮
  PK.md = i; PK.t = T; PK.rnd = go ? T : 0; setText('ruT', MODES[i].n); setText('ruP', MODES[i].h); $('ruK').hidden = !DEMO[i]; $('ruA').hidden = !go; $('ruOk').hidden = !!go; $('rule').hidden = false; $('rule').firstElementChild.scrollTop = 0; if (DEMO[i]) pkDid(i);
}
const pkDids = () => load('demo', '').split(',').filter(Boolean), pkDid = i => { const a = pkDids(); if (!a.includes(String(i))) save('demo', [...a, i].join()); };
function pkAuto(M) {   // 第一次选到新模式，自动放一遍演示
  if (PK.am !== M.md) { PK.am = M.md; PK.auto = Date.now(); } if (!PK.auto || Date.now() - PK.auto < (Net.host ? 350 : 1200) || !$('rule').hidden) return; PK.auto = 0;
  if (DEMO[M.md] && !pkDids().includes(String(M.md)) && ['pro', 'chat', 'invite', 'frd'].every(x => $(x).hidden)) pkRule(M.md);
}
function pkDice() {   // 随机来一局：抽一个人数合适、最近没玩的
  const M = Net.M; if (!Net.host || M?.ph !== 'wait') return; const n = people().length, all = MODES.map((_, i) => i).filter(i => pkOk(i, n) && !MODES[i].coop && !MODES[i].cup), old = [...PK.last.slice(0, 8), ...pkRead().slice(0, 3), M.md], L = all.filter(i => !old.includes(i)), P = L.length ? L : all, i = P[rnd(P.length)];
  PK.last.unshift(i); $('modes').children[i].click(); const need = Math.max(pkMin(i), n < 2 ? 3 : 2), m = Net.M; if (m.md !== i) return; Net.M = { ...m, bn: clamp(Math.max(m.bn, need - n), 0, capOf(i) - n) }; PK.am = i; PK.auto = 0; dom(); push(); Sfx.play('go'); pkRule(i, 1);
}
function pkDraw() {
  if ($('rule').hidden) return; if (PK.rnd) { const q = T - PK.rnd; if (q < .8) { const a = MODES.filter(m => !m.hide), s = a[Math.floor(q * 18) % a.length].n; setText('ruT', s); } else { PK.rnd = 0; setText('ruT', MODES[PK.md].n); Sfx.play('good'); } }
  const k = $('ruK'); if (!k.hidden && DEMO[PK.md]) icon(k, (q, w, h) => { q.lineJoin = 'round'; demoDraw(q, w, h, PK.md, T - PK.t); });
}
$('pkF').onclick = () => Net.M && pkStar(Net.M.md); $('pkD').onclick = () => Net.M && pkRule(Net.M.md); $('pkG').onclick = pkDice;
$('mdD').onclick = () => Net.M && pkRule(Net.M.md); $('ruA1').onclick = pkDice; $('ruA2').onclick = () => { $('rule').hidden = true; if (Net.host && Net.M?.ph === 'wait') startMatch(); }; $('ruA3').onclick = () => $('rule').hidden = true;
/* ---------- 动画教学 ---------- */
// 每步 [秒数, 一句话, 左边, 右边, 其他]。人：lv 等级，up 敲中，dn 退级，br 碎了，f 表情，k 王冠，it 一排小胚子，n 头上的小字；其他：go 1从右到左 2从左到右，env 炉子，bill 单子，vs 亮作品，goods 翻货画面
const DEMO = {
  33: [[1.5, '每人只有一个胚子', { lv: 4, up: 1 }, { lv: 3 }], [1.6, '碎了不会没，回到+0', { lv: 0, br: 1 }, { lv: 4, up: 1 }], [1.5, '接着敲，什么时候收手看你', { lv: 6, up: 1 }, { lv: 5 }], [1.8, '交的时候等级最高的赢', { lv: 6, k: 1, f: 'happy' }, { lv: 5, f: 'ko' }, { vs: 1 }]],
  34: [[1.6, '等级全场最高，就是擂主', { lv: 6, k: 1, f: 'happy', n: '8秒' }, { lv: 5, n: '3秒' }], [1.6, '占着擂，每秒得1分', { lv: 6, k: 1, n: '12秒' }, { lv: 6, up: 1, k: 1, n: '4秒' }], [1.6, '碎了就丢擂', { lv: 3, br: 1, n: '12秒' }, { lv: 6, k: 1, n: '8秒', f: 'happy' }], [1.8, '最后占得最久的赢', { lv: 7, k: 1, n: '31秒', f: 'happy' }, { lv: 6, n: '24秒', f: 'ko' }]],
  35: [[1, '连着敲中……', { lv: 4, up: 1, n: '连中1' }, { lv: 7 }], [1, '连着敲中……', { lv: 5, up: 1, n: '连中2' }, { lv: 7 }], [1.8, '满3锤，偷走对手1级', { lv: 7, up: 1, n: '连中3', f: 'happy' }, { lv: 6, f: 'hit' }, { go: 1 }], [1.8, '点对手头像，能盯着一个人偷', { lv: 7, k: 1, f: 'happy' }, { lv: 6, f: 'hit' }]],
  36: [[1.6, '比所有胚子加起来的等级', { lv: 3, it: [3, 2, 2, 1], n: '共+8' }, { lv: 7, it: [7, 0, 0, 0], n: '共+7' }], [1.6, '平均往上抬更稳', { lv: 4, up: 1, it: [4, 4, 3, 3], n: '共+14' }, { lv: 7, it: [7, 2, 1, 0], n: '共+10' }], [1.6, '碎一个就少一份', { lv: 4, it: [4, 4, 4, 3], n: '共+15' }, { lv: 2, br: 1, it: [-1, 2, 2, 1], n: '共+5' }], [1.6, '总数高的赢', { lv: 4, k: 1, f: 'happy', it: [4, 4, 4, 4], n: '共+16' }, { lv: 2, f: 'ko', it: [-1, 3, 2, 2], n: '共+7' }]],
  37: [[1.6, '单子要正好+4的', { lv: 3, up: 1 }, null, { bill: 4 }], [1.6, '正好就交货，得4分', { lv: 4, f: 'happy', n: '+4分' }, null, { bill: 4, ok: 1 }], [1.6, '敲高了就不能交', { lv: 6, f: 'hit' }, null, { bill: 5, no: 1 }], [1.6, '+7以上的单子多给3分', { lv: 7, f: 'happy', n: '+10分' }, null, { bill: 7, ok: 1 }]],
  38: [[1.6, '等级都盖着，自己记', { lv: '?', up: 1, n: '敲中2次' }, { lv: '?' }], [1.6, '只告诉你敲中还是退级', { lv: '?', dn: 1, n: '那是+1？' }, { lv: '?', up: 1 }], [1.6, '挑一件你觉得最高的交', { lv: '?', f: 'happy' }, { lv: '?' }], [1.8, '亮出来才知道', { lv: 6, k: 1, f: 'happy' }, { lv: 3, f: 'ko' }, { vs: 1 }]],
  39: [[1.6, '各敲各的', { lv: 7, up: 1, n: '还有5秒' }, { lv: 2 }], [1.8, '每25秒，最好的一件传给下家', { lv: 2, f: 'ko' }, { lv: 7, f: 'happy' }, { go: 3 }], [1.6, '快换的时候别敲太高', { lv: 2, n: '先等等' }, { lv: 7 }], [1.8, '最后一次换完，敲到的才是自己的', { lv: 8, k: 1, up: 1, f: 'happy' }, { lv: 5 }]],
  40: [[1.5, '旺火：成功率高，快敲', { lv: 5, up: 1 }, null, { env: 0 }], [1.5, '护炉：不会碎，放心冲', { lv: 8, up: 1, f: 'happy' }, null, { env: 1 }], [1.5, '冷炉：成功率低，先等等', { lv: 8, n: '等一等' }, null, { env: 3 }], [1.5, '脆炉：一失败就碎', { lv: 2, br: 1 }, null, { env: 4 }]],
  41: [[1.6, '每人只有30锤', { lv: 3, up: 1, n: '剩21锤' }, { lv: 4, n: '剩20锤' }], [1.6, '时间够用，想好再敲', { lv: 3, n: '敲哪件？', it: [3, 2, 5, 1] }, { lv: 4, n: '剩12锤' }], [1.6, '锤子用完，自动交最高的', { lv: 8, up: 1, n: '剩0锤' }, { lv: 7, n: '剩0锤' }], [1.6, '等级最高的赢', { lv: 8, k: 1, f: 'happy' }, { lv: 7, f: 'ko' }, { vs: 1 }]],
  42: [[1.6, '分成红蓝两队', { lv: 5, tm: 0 }, { lv: 6, tm: 1 }, { pair: [4, 2] }], [1.6, '每人交一件，全队加起来', { lv: 7, up: 1, tm: 0 }, { lv: 6, tm: 1 }, { pair: [4, 3] }], [1.8, '队伍总数高的赢', { lv: 7, k: 1, tm: 0, f: 'happy', n: '共+11' }, { lv: 6, tm: 1, f: 'ko', n: '共+9' }, { pair: [4, 3] }]],
  29: [[1.5, '上面喊一样东西', {}, {}, { ask: 2 }], [1.5, '谁先点到谁得10分', { f: 'happy', n: '+10' }, {}, { ask: 2, tap: 2, by: 0 }], [1.5, '马上喊下一样', {}, {}, { ask: 5 }], [1.5, '点错了要歇一秒', { f: 'hit', n: '歇一秒' }, { f: 'happy', n: '+10' }, { ask: 5, tap: 5, by: 1, bad: 1 }]],
  30: [[1.5, '炸药在你手上，快找！', { f: 'angry' }, {}, { ask: 4, bomb: 0 }], [1.5, '找到了，自动传给下一个', { f: 'happy' }, { f: 'angry' }, { ask: 1, tap: 4, by: 0, bomb: 1 }], [1.5, '什么时候炸，谁也不知道', {}, { f: 'angry' }, { ask: 1, bomb: 1, hot: 1 }], [1.6, '炸在谁手上，谁丢一条命', { f: 'happy' }, { f: 'ko', n: '剩1条命' }, { ask: 1, bomb: 1, boom: 1 }]],
  31: [[1.6, '先挑一样东西躲到后面', { n: '躲好了' }, {}, { hide: 6 }], [1.6, '只露出半个脑袋', {}, { n: '在哪呢' }, { hide: 6, tap: 3, by: 1, bad: 1 }], [1.6, '抓到一个人得10分', { f: 'ko' }, { f: 'happy', n: '+10' }, { hide: 6, tap: 6, by: 1 }], [1.6, '没被找到的人也得分', { f: 'happy', n: '+10' }, { f: 'hit' }, { hide: 1 }]],
  32: [[1.5, '三分钟，大家清同一张单子', {}, {}, { list: [0, 3, 5] }], [1.5, '分头找，谁找到都算', { n: '找到了' }, {}, { list: [0, 3, 5], got: 1, tap: 0, by: 0 }], [1.5, '清完一单，马上来下一单', {}, { n: '找到了' }, { list: [0, 3, 5], got: 3, tap: 5, by: 1 }], [1.6, '5单过关，11单三颗星', { f: 'happy' }, { f: 'happy' }, { list: [7, 2, 1], stars: 1 }]]
};
const DGOOD = ['mallet', 'fish', 'sock', 'boba', 'umb', 'apple', 'cap', 'key'];
function demoDraw(k, w, h, md, t) {
  const S = DEMO[md], all = S.reduce((a, x) => a + x[0], 0); let u = t % all, i = 0; while (i < S.length - 1 && u >= S[i][0]) u -= S[i++][0]; const [, cap, A, B, O = {}] = S[i], fi = S === DEMO[29] || md >= 29 && md < 33, s = h / 210, top = 32 * s, gy = h - 14 * s, ease = clamp(u * 3, 0, 1);
  k.fillStyle = fi ? '#17404a' : '#54305a'; k.fillRect(0, 0, w, h); if (!fi) rays(k, w / 2, gy, w, 14, 'rgba(255,255,255,.05)', .2); k.fillStyle = fi ? '#d9a066' : '#8a5a4a'; k.fillRect(0, gy - 8 * s, w, h); k.fillStyle = INK; k.fillRect(0, gy - 10 * s, w, 3 * s);
  if (O.env != null) { const e = STORM[O.env]; box(k, ['#ff7a1a', '#2fb56a', '#e8372c', '#4a8fd0', '#8a5cff', '#e8372c'][O.env], 3, w / 2 - 92 * s, top + 4 * s, 184 * s, 27 * s, 13 * s); text(k, `${e.n}，${e.d}`, w / 2, top + 18 * s, 15 * s, '#fff', { line: 0, max: 172 * s }); k.save(); k.translate(w * .82, gy - 6 * s); k.scale(s * .8, s * .8); flame(k, 0, 0, O.env === 3 ? .4 : 1.1, t); k.restore(); }
  if (fi) demoGoods(k, w, h, s, top, u, O, A, B);
  const one = !B, L = one ? [[w * .42, A, 0]] : [[w * (fi ? .1 : O.pair ? .33 : .27), A, 0], [w * (fi ? .9 : O.pair ? .67 : .73), B, 1]];
  for (const [x, q, j] of L) {
    const z = s * (fi ? .72 : 1), d = j ? -1 : 1, hit = (q.up || q.dn || q.br) && u < .4, after = u > .35, ch = j ? (hero + 2) % 6 : hero, face = hit ? 'angry' : q.br && after ? 'ko' : q.up && u < 1 ? 'happy' : q.f || 'ok', hx = fi ? x : x - d * 46 * s;
    if (q.tm != null) { const m = O.pair[j]; k.save(); k.translate(hx - d * 30 * s, gy); k.scale(s * .72, s * .72); drawHero(k, j ? 4 : 5, { t, ang: j ? Math.PI : 0 }); k.restore(); text(k, '+' + m, hx - d * 34 * s, gy - 92 * s, 17 * s, TEAMC[j]); }
    k.save(); k.translate(hx, gy); k.scale(z * .95, z * .95); drawHero(k, ch, { t, ang: j ? Math.PI : 0, face, ht: j ? 0 : Profile.v.lk[2] }); k.restore(); if (q.k) { k.save(); k.translate(hx, gy - (116 + Math.sin(t * 4) * 3) * z); k.scale(s * .62, s * .62); crown(k, 0, 0, 1); k.restore(); }
    if (q.n) { const nw = (q.n.length * 13 + 16) * s, X = fi ? clamp(x, nw / 2 + 4, w - nw / 2 - 4) : hx, Y = fi ? gy - 100 * s : gy - (q.k ? 142 : 124) * s; box(k, '#fff', 2.5, X - nw / 2, Y - 10 * s, nw, 20 * s, 9 * s); text(k, q.n, X, Y, 13 * s, INK, { line: 0 }); }
    if (fi) continue; const ax = x + d * 30 * s, col = q.tm != null ? TEAMC[j] : 0, lv = q.up && !after ? typeof q.lv === 'number' ? q.lv - 1 : q.lv : q.lv, n = typeof lv === 'number' ? lv : 0;
    k.save(); k.translate(ax, gy - 46 * s); k.scale(s * .52, s * .52); drawAnvil(k); k.scale(1.15, 1.15); k.translate(-38, -18); if (!(q.br && u > .35 && u < .8)) drawWeapon(k, j ? 1 : 0, tierOf(n), hit && u > .2 ? .8 : 0); k.restore();
    if (q.up || q.dn || q.br) { k.save(); k.translate(ax - d * 42 * s, gy - 74 * s); k.scale(d, 1); k.rotate(u < .4 ? swingAt(u) : -.9); k.scale(s * .8, s * .8); drawMallet(k, j ? 0 : hammer()); k.restore(); } if (q.br && after && u < 1.1) for (let c2 = 0; c2 < 7; c2++) { const e = u - .35, a = -c2 / 6 * Math.PI; k.save(); k.translate(ax + Math.cos(a) * e * 110 * s, gy - 60 * s + (Math.sin(a) * e * 130 + e * e * 190) * s); k.rotate(c2 + e * 8); k.scale(s * .8, s * .8); poly(k, '#c9d4e2', 3, SHARDS[c2 % 4]); k.restore(); }
    text(k, lv === '?' ? '?' : '+' + n, ax, gy - 116 * s, 30 * s * (q.up && after && u < .6 ? 1.25 : 1), col || (n ? ELEMS[tierOf(n)].c : '#fff')); if (after && u < 1.05 && (q.up || q.dn || q.br)) burst(k, ax + d * 34 * s, gy - 84 * s, 22 * s * Math.min(1, (u - .35) * 9), q.up ? '叮！' : q.dn ? '退级' : '碎了', q.up ? '#ffe04a' : '#9fd3ff');
    if (q.it) q.it.forEach((v, c2) => { const X = ax + (c2 - 1.5) * 24 * s, Y = top + 16 * s; box(k, v < 0 ? '#6d6470' : '#fff6e6', 2.5, X - 11 * s, Y - 11 * s, 22 * s, 22 * s, 5); text(k, v < 0 ? '碎' : '+' + v, X, Y, 12 * s, v < 0 ? '#fff' : INK, { line: 0 }); });
  }
  if (O.bill) { const X = w * .78, Y = gy - 100 * s; k.save(); k.translate(X, Y); k.rotate(.05); box(k, '#fffaf0', 3.5, -36 * s, -34 * s, 72 * s, 84 * s, 5); text(k, '订单', 0, -18 * s, 15 * s, INK, { line: 0 }); text(k, '+' + O.bill, 0, 12 * s, 32 * s, '#e8372c', { line: 0 }); if ((O.ok || O.no) && u > .3) { k.rotate(-.3); const c2 = O.ok ? '#157a49' : '#b3200f'; k.strokeStyle = c2; k.lineWidth = 3; k.strokeRect(-29 * s, 24 * s, 58 * s, 22 * s); text(k, O.ok ? '交货' : '太高了', 0, 35 * s, 15 * s, c2, { line: 0 }); } k.restore(); }
  if (O.go) { const e = clamp((u - .3) * 1.6, 0, 1), P = (f, to, c2, y) => { const X = w * (f + (to - f) * e), Y = gy - (128 + Math.sin(e * Math.PI) * 30 + y) * s; if (e > 0 && e < 1) { if (O.go === 3) { k.save(); k.translate(X - 20 * s, Y + 10 * s); k.rotate(-.5); k.scale(s * .55, s * .55); drawWeapon(k, c2, c2 ? 1 : 3); k.restore(); } else burst(k, X, Y, 17 * s, '+1', '#d9b8ff', 0, '#5a2f9e'); } }; if (O.go === 1) P(.65, .35, 0, 0); if (O.go === 3) { P(.3, .7, 0, 14); P(.7, .3, 1, -14); } }
  if (O.vs && u < 1) burst(k, w / 2, gy - 120 * s, 24 * s * Math.min(1, u * 6), 'PK！');
  box(k, 'rgba(43,26,46,.86)', 0, 0, 0, w, 27 * s, 0); text(k, cap, w / 2, 14 * s, 16 * s, '#ffe9a8', { line: 0, max: w - 46 * s }); S.forEach((_, j) => ell(k, j === i ? '#ffd23f' : 'rgba(255,255,255,.35)', 0, w / 2 + (j - (S.length - 1) / 2) * 11 * s, h - 4.5 * s, 3 * s, 3 * s)); k.globalAlpha = 1 - ease; if (ease < 1 && i) { k.globalAlpha = (1 - ease) * .25; k.fillStyle = '#fff'; k.fillRect(0, 27 * s, w, h); } k.globalAlpha = 1;
}
function demoGoods(k, w, h, s, top, u, O, A, B) {   // 翻货类演示：八样东西，手指去点
  const at = i => [w / 2 + (i % 4 - 1.5) * 50 * s, top + (66 + Math.floor(i / 4) * 50) * s]; box(k, '#8a5a34', 3.5, w / 2 - 106 * s, top + 36 * s, 212 * s, 112 * s, 8); box(k, '#b98250', 0, w / 2 - 100 * s, top + 42 * s, 200 * s, 100 * s, 5);
  DGOOD.forEach((id, i) => { const [x, y] = at(i), got = O.tap === i && !(O.bad && O.by === 1 && O.hide != null) && u > .75 && O.hide == null; if (O.hide === i) { const up = clamp(u * 2, 0, 1), fd = O.tap === i && u > .75; k.save(); k.beginPath(); k.rect(x - 30 * s, y - 44 * s, 60 * s, fd ? 70 * s : 42 * s); k.clip(); k.translate(x + 7 * s, y - (fd ? 16 : 12 * up) * s); k.scale(s * .42, s * .42); drawHead(k, hero, fd ? 'ko' : 'ok'); k.restore(); } if (!got) goodOn(k, GK[id] ?? i, x, y, s * .72); if (got) burst(k, x, y, 16 * s, '', O.by ? '#7ddcff' : '#ffe04a'); });
  const ask = (ids, got) => { const W = (ids.length * 34 + 52) * s, x = w / 2 - W / 2; box(k, '#fffaf0', 3, x, top + 2 * s, W, 31 * s, 8); text(k, '找', x + 22 * s, top + 18 * s, 17 * s, INK, { line: 0 }); ids.forEach((g, i) => { const X = x + (56 + i * 34) * s, Y = top + 18 * s; goodOn(k, GK[DGOOD[g]] ?? g, X, Y, s * .48); if (got && (got > 2 || i === 0) && u > (i === 2 || got < 2 ? .75 : 0)) { k.strokeStyle = '#157a49'; k.lineWidth = 4 * s; k.beginPath(); k.moveTo(X - 9 * s, Y); k.lineTo(X - 2 * s, Y + 7 * s); k.lineTo(X + 10 * s, Y - 8 * s); k.stroke(); } }); };
  if (O.ask != null) ask([O.ask]); if (O.list) ask(O.list, O.got || 0); if (O.stars) for (let i = 0; i < 3; i++) { const e = clamp((u - .2 - i * .2) * 5, 0, 1); if (e) burst(k, w / 2 + (i - 1) * 46 * s, top + 92 * s, 22 * s * e, '', '#ffd23f'); }
  if (O.bomb != null) { const x = w * (O.bomb ? .9 : .1) + (O.bomb ? -34 : 34) * s, y = h - 44 * s, r = (15 + (O.hot ? Math.sin(u * 20) * 2 : 0)) * s; if (O.boom && u > .5) burst(k, x, y, 34 * s * Math.min(1, (u - .5) * 6), '嘭！', '#ff8d5a'); else { ell(k, O.hot ? '#a3271d' : '#4a3d52', 3.5, x, y, r, r); ell(k, '#ffb52e', 2, x + 9 * s, y - 18 * s, 4 * s + Math.sin(u * 30) * s, 4 * s); } }
  const tap = (i, j, bad) => { const [x, y] = at(i), e = clamp(u * 1.6, 0, 1), fx = w * (j ? .86 : .14), fy = h - 60 * s, X = fx + (x - fx) * e, Y = fy + (y - fy) * e; if (u > 1.5) return; k.save(); k.translate(X + 4 * s, Y + 6 * s); k.scale(s, s); k.rotate(-.35); box(k, j ? '#8fd0fa' : '#ffd9b0', 3, -5, 0, 11, 25, 5); k.restore(); if (bad && u > .7 && u < 1.3) text(k, '×', x, y, 38 * s, '#ff5c4a'); };
  if (O.tap != null) { if (O.hide != null) tap(O.tap, O.by, O.bad); else { tap(O.tap, O.by); if (O.bad) tap(O.tap === 5 ? 6 : 1, 1 - O.by, 1); } }
}
