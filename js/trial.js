// 口袋飞行棋的飞行残局：不靠运气的小题目。棋子摆好，给几件敲好的装备（一件走一架），看能不能在用完之前达成目标。
// 每关 { m 地图, n 几家, p 每架飞机的位置, c 装备等级, i 道具, h 要到家几架, b 要撞回几架, k 最少用几件 }，都由程序解过，k 是最优解
const FZLV = [
  { m: 0, n: 2, p: [21, 28, 99, -1, 8, 10], c: [3, 5], i: [], h: 0, b: 1, k: 1 },
  { m: 0, n: 2, p: [20, 32, 99, 21, -1, -1], c: [2, 4, 6], i: [], h: 2, b: 0, k: 2 },
  { m: 0, n: 2, p: [38, 15, 99, 5, 28, 32], c: [1, 2, 4], i: [], h: 2, b: 1, k: 2 },
  { m: 0, n: 2, p: [13, -1, 99, 1, 6, 13], c: [2, 4, 5], i: [], h: 0, b: 2, k: 2 },
  { m: 0, n: 2, p: [36, 32, 23, 24, 5, 31], c: [2, 4, 6], i: [], h: 2, b: 0, k: 3 },
  { m: 0, n: 2, p: [34, 38, 99, 4, 22, 3], c: [3, 5, 5, 6], i: [], h: 3, b: 0, k: 3 },
  { m: 0, n: 3, p: [18, 28, -1, 22, 17, 29], c: [1, 2, 2, 5], i: [], h: 1, b: 2, k: 3 },
  { m: 0, n: 2, p: [28, 34, 37, 21, 17, 28], c: [3, 4, 5, 6], i: [], h: 2, b: 1, k: 3 },
  { m: 0, n: 2, p: [26, 32, 99, 34, 16, 8], c: [1, 2, 3, 5], i: [], h: 2, b: 1, k: 3 },
  { m: 0, n: 2, p: [34, -1, -1, 32, 18, 33], c: [3, 3, 4, 5], i: [], h: 0, b: 2, k: 3 },
  { m: 0, n: 2, p: [31, 36, 99, 17, 22, -1], c: [2, 3, 6], i: [0], h: 2, b: 1, k: 2 },
  { m: 0, n: 2, p: [17, 19, 99, 6, 33, 17], c: [3, 3, 4], i: [0], h: 0, b: 2, k: 2 },
  { m: 0, n: 2, p: [38, 36, 21, 0, 3, 24], c: [2, 3, 4, 5], i: [6], h: 2, b: 1, k: 3 },
  { m: 0, n: 3, p: [22, 15, 3, 9, 26, 1], c: [1, 2, 4, 6], i: [0], h: 1, b: 1, k: 3 },
  { m: 0, n: 3, p: [-1, 23, 23, 12, 21, 27], c: [2, 5, 5, 6], i: [0], h: 0, b: 3, k: 3 },
  { m: 1, n: 4, p: [18, 38, 11, 8, 19, 47, 5, 36], c: [1, 1, 4, 5], i: [], h: 0, b: 3, k: 3 },
  { m: 0, n: 4, p: [34, 23, 29, 22, 9, 34, -1, 34], c: [2, 3, 5, 6], i: [], h: 1, b: 2, k: 3 },
  { m: 1, n: 4, p: [24, 55, 40, 39, -1, 46, 49, 27], c: [3, 3, 4, 5], i: [5], h: 1, b: 2, k: 3 },
  { m: 1, n: 4, p: [22, 45, 3, 9, 4, 12, 19, -1], c: [1, 2, 2, 6], i: [6], h: 0, b: 4, k: 3 },
  { m: 0, n: 3, p: [13, 12, 33, 8, 16, 32], c: [1, 3, 3, 4, 6], i: [], h: 1, b: 2, k: 4 },
  { m: 0, n: 3, p: [15, 34, 9, 18, 13, -1], c: [1, 2, 3, 4, 5], i: [5], h: 1, b: 3, k: 4 },
  { m: 1, n: 4, p: [18, 49, 0, 12, -1, 8, 5, 0], c: [2, 4, 4, 5, 6], i: [0], h: 1, b: 3, k: 4 },
  { m: 0, n: 4, p: [37, 22, 16, 11, 35, 23, 6, 3], c: [1, 3, 4, 5, 6], i: [8], h: 2, b: 2, k: 4 },
  { m: 0, n: 2, p: [36, 26, 20, 16, 11, 14], c: [3, 5, 6, 6], i: [0], h: 2, b: 2, k: 3 },
  { m: 1, n: 4, p: [-1, 25, 2, 21, 4, 27, 51, 36], c: [1, 2, 3, 4, 4], i: [8], h: 1, b: 4, k: 4 },
  { m: 0, n: 4, p: [33, -1, 30, 14, 6, 29, 13, 27], c: [1, 2, 2, 3, 4], i: [2, 4], h: 1, b: 4, k: 4 },
  { m: 0, n: 4, p: [29, 16, -1, 9, 26, 19, 27, -1], c: [1, 1, 1, 5, 5], i: [6, 8], h: 1, b: 4, k: 4 },
  { m: 1, n: 4, p: [49, 47, -1, 22, 46, 14, 46, 10], c: [1, 2, 4, 5, 5], i: [6], h: 1, b: 3, k: 4 },
  { m: 2, n: 4, p: [33, 58, 52, -1, 31, 22, 9, 14], c: [2, 2, 4, 5, 6], i: [2, 8], h: 1, b: 4, k: 4 },
  { m: 2, n: 4, p: [-1, 70, 36, 66, 21, 59, 53, 55], c: [2, 3, 6, 6, 6], i: [0, 4], h: 1, b: 4, k: 4 }
];
const FZMAX = FZLV.length, FZCH = ['起步', '借力', '口袋', '四方', '连环', '大师'];
function fzNew(l, L = FZLV[l - 1]) { const P = fyNew(0, L.n, 1, L.m); return Object.assign(P, { pz: l, L, pl: [...L.p], pk: P.co.map((_, j) => j ? [] : [...L.i]), cd: [...L.c], cs: -1, us: 0, n: 0, c: 0, f: 0, w: 0, t: 99, hc: 0 }); }
const fzCopy = P => ({ ...fyCopy(P), cd: [...P.cd] });
const fzGot = P => [fyOwn(P, 0).filter(q => P.pl[q] === FYEND).length, P.bp[0]], fzDone = P => { const [h, b] = fzGot(P); return h >= P.L.h && b >= P.L.b; };
function fzAct(P, a) {   // 1选一件装备，2用道具，3哪架出发
  if (P.ph !== 'roll') return false; let ok = false;
  if (a[0] === 1) { if (P.n > 0 && P.cs < 0) return false; if (P.cs === a[1]) { P.cs = -1; P.n = P.fx = 0; } else { if (P.cd[a[1]] == null) return false; P.cs = a[1]; P.n = P.cd[a[1]]; P.fx = 1; } P.sn++; return true; }   // 定级锤敲好的那件要先用掉
  if (a[0] === 2) { const k = P.pk[0][a[1]]; if (k === 0 && P.n > 0 && P.cs < 0 || k === 2 && P.ad) return false; P.iu = 0; ok = fyUse(P, 0, a[1], a[2], a[3]); P.iu = P.bx = 0; P.im.fill(0); if (ok && k === 0) P.cs = -1; }
  if (a[0] === 3) { if (P.n < 1 || !fyCan(P, 0, P.n).includes(a[1])) return false; fyMove(P, a[1], P.n); if (P.ad && P.pl[a[1]] < FYEND) fyMove(P, a[1], P.ad); P.ad = 0; if (P.cs >= 0) { P.cd.splice(P.cs, 1); P.us++; } P.n = P.fx = 0; P.cs = -1; P.sn++; ok = true; }
  if (ok && fzDone(P)) { P.ph = 'end'; P.win = 0; } return ok;
}
const fzStuck = P => P.ph === 'roll' && !P.cd.length && !P.pk[0].length && P.n < 1;   // 全用完了还没达成
const fzStar = P => P.us <= P.L.k ? 3 : P.us === P.L.k + 1 ? 2 : 1;
/* ---------- 画面：大厅里的入口、选关、操作。棋盘和动画用 fly.js 的 ---------- */
const fzSum = p => p.yl.reduce((a, v) => a + v, 0), fzOpen = (p, l) => l === 1 || p.yl[l - 2] > 0, fzAt = p => { for (let l = 1; l <= FZMAX; l++) if (!p.yl[l - 1]) return l; return FZMAX; }; let fzPast = [];
function fzLobby(p) {
  const l = fzAt(p), r = tag('div', null, 'row'), all = p.yl.every(v => v); r.append(btn(all ? '再玩第30关' : `玩第${l}关`, 'r', () => { Sfx.play('go'); fzRun(l); }), btn('选关', 't', () => { Sfx.play('tap'); fzMap(); }));
  return [tag('p', '棋子已经摆好，给你几件敲好的装备，一件走一架飞机。想清楚先用哪件，在用完之前达成目标。没有运气，走错了可以撤销。'), r, tag('small', `过了${p.yl.filter(v => v).length}关，${fzSum(p)}颗星，满60颗送“火凤凰”飞机`, 'yst')];
}
function fzMap(ch) {   // 和其他闯关共用一个弹窗，一章5关
  const p = Profile.v, l0 = fzAt(p); fzMap.ch = ch ?? Math.floor((l0 - 1) / 5); const c0 = fzMap.ch, st = p.yl.slice(c0 * 5, c0 * 5 + 5).reduce((a, v) => a + v, 0); $('fMap').hidden = false; setText('fmT', FZCH[c0]); setText('fmS', `${st}/15星`); $('fMap').firstElementChild.style.setProperty('--c', ['#1f9e5a', '#2f74d8', '#e9a213', '#8a56c2', '#e5483a', '#4a3247'][c0]);
  $('fmC').replaceChildren(...FZCH.map((n, i) => { const ok = fzOpen(p, i * 5 + 1), b = btn(String(i + 1), i === c0 ? 'on' : ok ? '' : 'no', () => { Sfx.play('tap'); fzMap(i); }); b.setAttribute('aria-label', n + (ok ? '' : '，还没打开')); return b; }));
  $('fmG').replaceChildren(...Array.from({ length: 5 }, (_, i) => { const l = c0 * 5 + i + 1, ok = fzOpen(p, l), v = p.yl[l - 1], b = btn(null, ok ? l === l0 ? 'now' : '' : 'no', () => ok ? fzRun(l) : toast(`先过第${l - 1}关`)); b.append(tag('b', String(l)), tag('small', v ? '★'.repeat(v) + '☆'.repeat(3 - v) : ok ? '去玩' : '锁着')); b.setAttribute('aria-label', `第${l}关，${ok ? `${v}颗星` : '锁着'}`); return b; }));
  setText('fmN', ['到家要步数刚好，先算好再走', '同色格子往前跳4格，星星能飞过去撞人', '多了一件道具，用在对的时候', '四家都在棋盘上，一件装备能撞好几架', '装备变多了，顺序很要紧', '两件道具一起用，最少几件能过？'][c0]);
}
function fzRun(l) {
  const L = FZLV[l - 1]; if (!L) return; $('fMap').hidden = true; FLY.from = 1; FLY.full = 1; solo = true; Net.solo(); key = ''; fzPast = []; bots = {}; const ch = [0, 1, 2, 3, 4, 5].filter(i => i !== hero), M = { ...newM(1), md: 21, bn: L.n - 1, bc: [...ch.slice(0, 5)], id: 1 + rnd(1e6), ph: 'ludo' }; M.pl = roster(M).slice(0, L.n); Net.M = { ...M, lu: fzNew(l) }; fySig = ''; enterFly();
  if (l < 4) toast(l === 1 ? '先点一件装备，再点一架飞机' : l === 2 ? '到家要步数刚好，多了会往回退' : '两个目标都要做到');
}
function fzDo(P, a) {
  const s = a[0] > 1 ? fzCopy(P) : null; if (!fzAct(P, a)) { if (a[0] === 1) toast('先把定级锤敲好的这件用掉'); return; } if (s) fzPast.push(s); if (a[0] === 1) Sfx.play('tap'); LV.use = null; flyDom();
}
function fzBack(all) {   // 撤销一步，或者从头来
  const P = luNow(), V = LV; if (!P || P.ph === 'end' || V.e || V.q.length) return; if (!fzPast.length) { if (P.cs >= 0) fzAct(P, [1, P.cs]); return flyDom(); } const s = all ? fzNew(P.pz) : fzPast.pop(); if (all) fzPast = []; const sn = P.sn + 1, en = P.en; Object.assign(P, fzCopy(s), { sn, en, lg: [], ph: 'roll', win: -1 }); V.pos = [...P.pl]; V.sh = [...P.sh]; V.n = P.n; V.use = null; V.bang = []; Sfx.play('tap'); flyDom();
}
function fzDom(P, V, mine) {
  const box = $('ludo'), pk = fyPicks(P), U = V.use, [h, b] = fzGot(P), L = P.L, busy = !!V.e || V.q.length > 0; box.classList.add('pz'); setText('lRound', '');
  const gs = [L.h && `到家 ${Math.min(h, L.h)}/${L.h}架`, L.b && `撞回 ${Math.min(b, L.b)}/${L.b}架`].filter(Boolean), sg = P.pz + gs.join(); if (fySig !== sg) { fySig = sg; $('lRow').style.setProperty('--n', 1); const d = tag('div', null, 'fzG'); d.append(tag('b', `第${P.pz}关`), ...gs.map((t, i) => tag('span', t, (i ? b >= L.b : L.h ? h >= L.h : b >= L.b) ? 'ok' : ''))); $('lRow').replaceChildren(d); }
  const ck = JSON.stringify([P.pz, P.cd, P.cs, mine, P.n > 0 && P.cs < 0 ? P.n : 0]), C = $('lCard'); if (C.dataset.k !== ck) { C.dataset.k = ck; const hm = P.n > 0 && P.cs < 0; C.style.setProperty('--n', Math.max(4, P.cd.length + (hm ? 1 : 0))); const mk = (v, on, fn, w) => { const e = btn(null, on ? 'on' : '', fn), k = document.createElement('canvas'); e.append(k, tag('b', '+' + v)); e.setAttribute('aria-pressed', on); e.setAttribute('aria-label', `一件+${v}的装备`); requestAnimationFrame(() => k.isConnected && icon(k, (q, a, H) => { q.translate(a / 2, H * .56); q.scale(H / 74, H / 74); q.translate(-40, 0); drawWeapon(q, w, tierOf(Math.round(v * 1.7)), 0); })); return e; }; C.replaceChildren(...(hm ? [mk(P.n, 1, () => toast('点一架飞机出发'), 5)] : []), ...P.cd.map((v, i) => mk(v, i === P.cs, () => { if (!fyMine(luNow())) return; fySend(1, i); }, v % 6)), ...(P.cd.length || hm ? [] : [tag('p', '装备用完了')])); }
  const dk = $('lBag'), my = P.pk[0], num = U?.k === 0, bk = JSON.stringify(['z', P.pz, num && P.sn, my, mine && P.sn, U?.s]); dk.hidden = !L.i.length; if (dk.dataset.k !== bk) { dk.dataset.k = bk; dk.className = num ? 'num' : ''; dk.replaceChildren(...(num ? [...fyTargets(P, 0, 0).map(([d]) => btn('+' + d, 'y', () => fySend(2, V.use.s, d, 0))), btn('不用', '', () => { V.use = null; flyDom(); })] : L.i.map((_, s) => { const k = my[s], e = btn(null, k == null ? 'no' : U?.s === s ? 'on' : '', () => fzTap(s)); if (k == null) { e.disabled = true; e.textContent = '用掉了'; return e; } const n = document.createElement('canvas'); e.append(n, tag('span', FYITEM[k][0])); e.classList.toggle('dim', !fyTargets(P, 0, k).length); e.setAttribute('aria-label', FYITEM[k].slice(0, 2).join('，')); requestAnimationFrame(() => n.isConnected && icon(n, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(h / 50, h / 50); fyIcon(q, k); })); return e; }))); }
  const any = fzPast.length > 0; $('lGo').hidden = false; $('lGo').disabled = busy || P.ph === 'end' || !any && P.cs < 0; setText('lGoT', '撤销'); setText('lGoS', ''); $('lHit').disabled = busy || P.ph === 'end' || !any; $('lHit').classList.remove('soft'); setText('lHitT', '重来'); setText('lHitS', `用${L.k}件以内得3颗星，已用${P.us}件`);
  const mv = mine && !U ? pk.pl.length : 0, tip = P.ph === 'end' || busy ? '' : U ? { 0: '想变成几级', 5: '点对手的一架飞机，打退4格', 6: U.x == null ? '先点自己的一架飞机' : '再点对手的一架，换位置' }[U.k] || '' : fzStuck(P) ? '用完了还没达成，撤销或重来' : P.n > 0 ? mv ? `点一架飞机，走${P.n + P.ad}格` : '这件现在走不了，换一件' : P.cd.length ? P.ad ? '下一次多走3格，点一件装备' : '点一件装备' : '还有道具没用'; setText('lTip', tip); $('lTip').hidden = !tip;
  if (P.ph === 'end' && !busy) { if (!V.end) V.end = Date.now(); if (Date.now() - V.end > 700 && $('lEnd').hidden) fzEnd(P); }
}
function fzTap(s) {
  const P = luNow(), V = LV, k = P.pk[0]?.[s]; if (k == null) return; if (V.use?.s === s) { V.use = null; Sfx.play('tap'); return flyDom(); } if (!fyMine(P)) return; if (k === 0 && P.n > 0 && P.cs < 0) return toast('先把这件用掉'); if (k === 2 && P.ad) return toast('油已经加满了'); const t = fyTargets(P, 0, k); if (!t.length) return toast(`${FYITEM[k][0]}现在用不了`); Sfx.play('tap');
  if (k === 2 || k === 4 || k === 8) return fySend(2, s, ...t[0]); V.use = { s, k, x: null }; if (k === 6) { const a = [...new Set(t.map(q => q[0]))]; if (a.length < 2) V.use.x = a[0]; } flyDom();
}
function fzEnd(P) {
  const l = P.pz, st = fzStar(P), p = Profile.v, old = p.yl[l - 1], up = Math.max(0, st - old); $('lEnd').hidden = false; setText('lWin', `第${l}关过了！`); const d = tag('div', null, 'fzS'); d.append(tag('b', '★'.repeat(st) + '☆'.repeat(3 - st)), tag('span', st > 2 ? `用了${P.us}件，已经是最少的了` : `用了${P.us}件，最少${P.L.k}件就能过`)); $('lList').replaceChildren(d); Sfx.play('win'); spark(VW / 2, VH * .3, 50, '#ffe04a');
  if (up) Profile.set({ ...p, yl: p.yl.map((v, i) => i === l - 1 ? st : v), bonus: p.bonus + up * 5 }); setText('lPay', up ? `+${up * 5}装扮币` : ''); $('lAgain').disabled = false; setText('lAgain', l < FZMAX ? '下一关' : '再玩一次'); const s = fzSum(Profile.v); if (up && s >= 60 && s - up < 60) toast('拿到60颗星，“火凤凰”飞机可以用了');
}
