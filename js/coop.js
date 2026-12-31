// 合伙开店：界面和联机。房主持有店铺 SH，其他人把动作放进自己的状态里，房主处理后把结果广播回来。
let SH = null, C = null, aSeq = 1, coopSig = {}, logSeen = 0, floats = [];
const isCoop = () => Net.M?.ph === 'coop', shop = () => Net.host && SH ? SH : Net.M?.shop;
const crew = () => Math.max(1, people().slice(0, 4).filter(p => !gone(p.id)).length);
const myItem = () => shop()?.items.find(i => i.by === Net.me);
const savedShop = () => { try { const s = JSON.parse(localStorage.getItem('dd_shop') || 'null'); return s && s.day > 1 ? readShop(s) : null; } catch (e) { return null; } };
const setSaved = s => { try { s ? localStorage.setItem('dd_shop', JSON.stringify(s)) : localStorage.removeItem('dd_shop'); } catch (e) {} };

function startCoop(cont) {
  const old = cont && savedShop(); SH = old || newShop(); SH.items.forEach(i => i.by = ''); Object.assign(SH, { boost: null, cd: {}, res: {}, ack: {}, orders: [] }); openDay(SH, crew());
  Net.M = { ...Net.M, id: 1 + rnd(1e6), ph: 'coop', pl: [], res: null, left: 0, tw: 0, shop: packShop(SH) }; onM(Net.M);
}
function enterCoop() {   // onM 切到开店时调用
  C = { a: [], strike: null, face: 'ok', faceT: 0, shake: 0, id: Net.M.id, day: 0 }; F = null; coopSig = {}; logSeen = shop()?.log[0] || 0; parts.length = pops.length = floats.length = 0; $('mk').hidden = true; show('coop'); Sfx.play('go'); coopDom();
}
function act(kind, arg) {
  if (!C) return 0; const seq = ++aSeq;
  if (Net.host) { shopAct(SH, Net.me, seq, kind, arg, crew()); pubShop(); }
  else { C.a = [...C.a, [seq, kind, arg, C.id]].slice(-8); push(); }
  return seq;
}
function pubShop() { Net.M = { ...Net.M, shop: packShop(SH) }; push(); coopDom(); }
function hostActs() {   // 房主处理大家发来的动作
  if (!Net.host || !isCoop()) return; if (!SH) SH = readShop(Net.M.shop); let any = false;
  for (const p of people()) {
    if (p.id === Net.me || !Array.isArray(p.p.a)) continue;
    for (const x of p.p.a.slice(-8)) { if (!Array.isArray(x) || x[3] !== Net.M.id || !(x[0] > (SH.ack[p.id] || 0))) continue; SH.ack[p.id] = Number(x[0]); shopAct(SH, p.id, x[0], String(x[1]), Number(x[2]), crew()); any = true; }
  }
  if (any) pubShop();
}
let shopNight = false;
function coopTick(dt) {   // 每0.2秒
  if (Net.host) {
    if (!SH) SH = readShop(Net.M.shop); const live = new Set(people().map(p => p.id));
    for (const i of SH.items) if (i.by && !live.has(i.by)) i.by = ''; for (const k of ['res', 'ack']) for (const id in SH[k]) if (!live.has(id)) delete SH[k][id];
    hostActs(); shopTick(SH, dt, crew()); if (SH.night && !shopNight) setSaved({ ...packShop(SH), day: SH.day + 1 }); if (SH.over) setSaved(null); shopNight = SH.night; Net.M = { ...Net.M, shop: packShop(SH) };
  }
  coopDom();
}
/* ---------- 界面 ---------- */
const btn = (t, cls, fn) => { const b = document.createElement('button'); if (t != null) b.textContent = t; if (cls) b.className = cls; b.onclick = fn; return b; };
const tag = (t, s, cls) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (cls) e.className = cls; return e; };
const once = (k, v, fn) => { const s = JSON.stringify(v); if (coopSig[k] !== s) { coopSig[k] = s; fn(); } };
function coopDom() {
  const S = shop(); if (!S || screen !== 'coop' || !C) return; const m = myItem(), hold = C.strike;
  setText('cDay', `第${S.day}天`); setText('cGold', String(S.gold)); setText('cEv', S.night ? '打烊了' : today$(S).n + (S.combo > 1 ? `，连单${S.combo}` : '')); setText('cHeart', '♥'.repeat(S.heart) + '♡'.repeat(HEARTS - S.heart)); $('cHeart').setAttribute('aria-label', `口碑${S.heart}`);
  once('orders', [S.orders.map(o => [o.id]), S.left > 0], () => $('orders').replaceChildren(...[0, 1, 2].map(i => {
    const o = S.orders[i]; if (!o) return tag('div', S.left > 0 ? '等客人' : '空位', 'od no'); const b = btn(null, 'od', () => give(o.id)), k = document.createElement('canvas'), pay = tag('span', String(o.pay), 'coin'), bar = tag('div', null, 'bar'); bar.append(tag('i')); b.append(k, tag('span', `${WNAME[o.t]}+${o.lv}`), pay, bar); if (o.vip) b.append(tag('em', '贵客')); b.setAttribute('aria-label', `客人要${WNAME[o.t]}+${o.lv}，付${o.pay}金币`);
    requestAnimationFrame(() => icon(k, (q, w, h) => { q.save(); q.translate(w * .27, h * .62); q.scale(h / 100, h / 100); drawHead(q, o.ch, 'ok'); q.restore(); q.translate(w * .46, h * .08); weaponIcon(q, w * .56, h * .84, o.t, o.lv); })); return b;
  })));
  S.orders.forEach((o, i) => { const e = $('orders').children[i]; if (!e?.classList.contains('od')) return; const f = o.pat / o.max, ok = !hold && m && m.t === o.t && m.lv >= o.lv, cl = 'od' + (ok ? ' ok' : f < .3 ? ' bad' : ''); if (e.className !== cl) e.className = cl; const b = e.querySelector('.bar i'); if (b) b.style.width = f * 100 + '%'; });
  once('goods', [S.blank, S.ore, S.gem, S.gold >= price(S, 0), S.gold >= price(S, 1), S.gold >= price(S, 2), today$(S).half], () => GOODS.forEach((g, i) => { const b = $('goods').children[i]; b.children[1].textContent = `${g.n} ${S[g.k]}`; b.children[2].textContent = `+${g.q}`; b.children[3].textContent = price(S, i); b.disabled = S.gold < price(S, i); b.setAttribute('aria-label', `买${g.n}${g.q}个，花${price(S, i)}金币，现有${S[g.k]}个`); }));
  once('items', [S.items.map(i => [i.id, hold && i.id === hold.id ? hold.lv : i.lv, i.by])], () => $('rack').replaceChildren(...Array.from({ length: SLOTS }, (_, n) => {
    const i = S.items[n]; if (!i) return tag('div', null, 'slot'); const lv = hold && i.id === hold.id ? hold.lv : i.lv, mine = i.by === Net.me, b = btn(null, 'slot' + (mine ? ' on' : i.by ? ' lock' : ''), () => { if (i.by && !mine) return toast(`${info(i.by).nm}正在敲这件`); if (!mine && !C.strike) { act('take', i.id); Sfx.play('tap'); } }), k = document.createElement('canvas'); b.append(k, tag('i', '+' + lv)); b.setAttribute('aria-label', `${WNAME[i.t]}+${lv}`);
    requestAnimationFrame(() => icon(k, (q, w, h) => { q.save(); weaponIcon(q, w, h, i.t, lv); q.restore(); if (i.by && !mine) { q.translate(14, 15); q.scale(.3, .3); drawHead(q, info(i.by).ch); } })); return b;
  })));
  once('shelf', [S.shelf, S.up[2]], () => {
    for (const [box, sell] of [['shSell', 1], ['shShow', 0]]) { const L = spot(S, sell); $(box).replaceChildren(...Array.from({ length: SHELF }, (_, n) => {
      const i = L[n]; if (!i) return btn(sell ? '挂上' : '摆上', 'sh no', () => hang(sell)); const b = btn(null, 'sh', () => shelfMenu(i.id)), k = document.createElement('canvas'), pay = Math.round(retail(i.lv) * (1 + .1 * S.up[2])); b.append(k, tag('i', '+' + i.lv)); if (sell) b.append(tag('span', String(pay), 'coin')); b.setAttribute('aria-label', `${sell ? '售卖货架' : '展示柜'}：${WNAME[i.t]}+${i.lv}${sell ? `，售价${pay}` : ''}`);
      requestAnimationFrame(() => icon(k, (q, w, h) => { if (!sell) rays(q, w / 2, h / 2, w, 10, 'rgba(255,255,255,.35)', .2); weaponIcon(q, w, h, i.t, i.lv); })); return b;
    })); }
    setText('showT', `展示柜 收入+${fame(S)}%`);
  });
  if (!S.shelf.some(i => i.id === menuId)) { menuId = 0; $('shMenu').hidden = true; }
  const lv = hold ? hold.lv : m?.lv ?? 0, has = m || hold, full = lv >= 15, up = shopRate(S, lv, Net.me), br = Math.round((100 - up) * shopBreak(S, lv)), dn = 100 - up - br, cost = hitCost(lv), poor = has && S[cost] < 1;
  $('codds').style.visibility = has && !full ? '' : 'hidden';
  if (has) [[up, '成功'], [dn, '退级'], [br, '碎']].forEach(([v, n], i) => { const e = $('codds').children[i]; e.hidden = !v; e.style.flexGrow = Math.max(v, 16); e.style.flexBasis = '0'; if (e.textContent !== `${n}${v}%`) e.textContent = `${n}${v}%`; });
  setText('cHit', !has ? '先打造或拿一件' : full ? '满级！' : poor ? `缺${cost === 'ore' ? '铁矿' : '魔晶'}` : `强化到+${lv + 1}`); $('cHit').disabled = !m || !!hold || full || poor || S.night;
  setText('cMake', S.items.length >= SLOTS ? '货架满了' : S.blank < 1 ? '缺胚子' : S.ore < 1 ? '缺铁矿' : '打造'); $('cMake').disabled = S.items.length >= SLOTS || S.blank < 1 || S.ore < 1 || !!hold || S.night;
  $('melt').hidden = !m || !!hold || S.night; const n = crew(); $('blow').hidden = n < 2 || S.night; $('blow').disabled = !!S.cd[Net.me]; setText('blow', S.cd[Net.me] ? `鼓风 ${S.cd[Net.me] | 0}` : '帮忙鼓风');
  // 新的一天
  if (!S.night && C.day !== S.day) { C.day = S.day; C.dawn = T; }
  // 打烊
  const panel = S.night || S.over; $('night').hidden = !panel;
  if (panel) once('night', [S.over, S.day, S.gold, S.up, S.pick, S.rel, Net.host], () => nightUI(S)); else coopSig.night = '';
  if (S.over && !C.over) { C.over = true; Sfx.play('ko'); brag(Me.record({}, [0, 0, 0], { shop: S.day })); } if (S.night && C.closed !== S.day) { C.closed = S.day; Sfx.play('win'); brag(Me.record({}, [0, 0, 0], { shop: S.day })); }
  if (S.log[0] !== logSeen) { logSeen = S.log[0]; logNews(S.log); }
}
let menuId = 0;
function hang(sell) { const m = myItem(); if (C.strike) return; if (!m) return toast(sell ? '先拿一件装备，再挂上货架' : '先拿一件装备，再摆进展示柜'); act(sell ? 'hang' : 'show', m.id); Sfx.play('tap'); toast(sell ? '挂上货架了，等散客来买' : `摆进展示柜，订单收入+${m.lv}%`); }
function shelfMenu(id) {
  const i = shop().shelf.find(x => x.id === id), M = $('shMenu'); if (!i) return; if (menuId === id) { menuId = 0; M.hidden = true; return; } menuId = id; M.hidden = false; const go = k => () => { act(k, id); menuId = 0; M.hidden = true; Sfx.play('tap'); };
  M.replaceChildren(tag('p', `${WNAME[i.t]}+${i.lv}：${i.sell ? '售卖中，等散客来买' : `展示中，订单收入+${i.lv}%`}`), btn(i.sell ? '移到展示柜' : '移到售卖货架', 'y', () => { if (spot(shop(), !i.sell).length >= SHELF) return toast('那边已经满了'); go('flip')(); }), btn('取下来', '', () => { if (shop().items.length >= SLOTS) return toast('下面的位置满了'); go('down')(); }));
}
function logNews([, k, w, v]) {
  const n = w === Net.me ? '你' : typeof w === 'string' && w ? info(w).nm : '';
  if (k === 'sold') { news = { s: `${n}交货，赚了${v}金币！`, t: 0 }; Sfx.play('eat'); floats.push({ s: `+${v}`, t: 0 }); if (w === Net.me) { C.face = 'happy'; C.faceT = 1.2; brag(Me.record({ orders: 1 })); } }
  else if (k === 'retail') { news = { s: `散客买走${WNAME[w] || '装备'}，+${v}金币`, t: 0 }; Sfx.play('eat'); floats.push({ s: `+${v}`, t: 0 }); }
  else if (k === 'angry') { news = { s: '客人等不及，生气走了！', t: 0, bad: 1 }; Sfx.play('hurt'); C.shake = .3; }
  else if (k === 'broke' && w !== Net.me) news = { s: `${n}的+${v}碎了！`, t: 0, bad: 1 }; else if (k === 'blow' && w !== Net.me) { news = { s: `${n}在鼓风，快敲！+15%`, t: 0 }; Sfx.play('fire'); }
  else if (k === 'relic') news = { s: `${n}选了宝物：${RELICS[v]?.[0] || ''}`, t: 0 };
}
function nightUI(S) {
  const p = $('nightP'), a = []; 
  if (S.over) { a.push(tag('h2', '关门大吉'), tag('p', `口碑掉光了。你们一起撑到第${S.day}天，交了${S.served}单，总共赚了${S.total}金币。`)); }
  else {
    a.push(tag('h2', S.day === 10 ? '十天挑战成功！' : `第${S.day}天打烊`), tag('p', `今天赚了${S.earn}金币${S.lost ? `，走了${S.lost}位客人` : '，没有客人生气'}。现有${S.gold}金币。`));
    if (S.pick.length) { const g = tag('div', null, 'pick'); g.append(...S.pick.map(i => { const b = btn(null, 'y', () => { act('relic', i); Sfx.play('perfect'); }); b.append(tag('b', RELICS[i][0]), tag('small', RELICS[i][1])); return b; })); a.push(tag('p', '免费选一件宝物：'), g); }
    const u = tag('div', null, 'ups'); u.append(...UPS.map((x, i) => { const f = S.up[i] >= UP_MAX, b = btn(null, '', () => { act('up', i); Sfx.play('good'); }); b.disabled = f || S.gold < upCost(S, i); b.append(tag('b', `${x.n} ${S.up[i]}/${UP_MAX}`), tag('small', x.d), f ? tag('small', '已满级') : tag('span', String(upCost(S, i)), 'coin')); return b; })); a.push(tag('p', '升级店铺：'), u);
  }
  if (S.rel.length) a.push(tag('small', '已有宝物：' + S.rel.map(i => RELICS[i][0]).join('、')));
  if (S.over) { const r = tag('div', null, 'row'); r.append(btn('回主页', '', leave), btn(Net.host ? '重新开张' : '等房主重开', 'r', () => { if (Net.host) { SH = null; Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', shop: null }; onM(Net.M); } })); a.push(r); }
  else { if (Net.host) a.push(tag('small', '进度已存在你这台设备上，下次可以接着开。')); a.push(btn(`开始第${S.day + 1}天`, 'r', () => { if (S.pick.length) return toast('先选一件宝物'); act('next', S.day); })); }
  p.replaceChildren(...a);
}
function give(id) {
  const S = shop(), o = S?.orders.find(x => x.id === id), m = myItem(); if (!o || C.strike) return;
  if (m && m.t === o.t && m.lv >= o.lv) { act('give', id); return; }
  const r = S.items.find(i => !i.by && i.t === o.t); if (!m || m.t !== o.t) { if (r) { act('take', r.id); return toast(`拿起了${WNAME[o.t]}+${r.lv}`); } return toast(`客人要${WNAME[o.t]}+${o.lv}，先点“打造”`); } toast(`还差一点，要强化到+${o.lv}`);
}
function coopHit() {
  const S = shop(), m = myItem(); if (!C || C.strike || !m || S.night || S.over || m.lv >= 15 || S[hitCost(m.lv)] < 1) return;
  C.strike = { t: 0, id: m.id, ty: m.t, lv: m.lv, hold: m.lv >= 9 ? .5 : m.lv >= 6 ? .25 : 0, hit: false }; C.strike.seq = act('hit', m.id); coopDom();
}
function coopResolve(r) {
  const s = C.strike, P = stagePos('cStage'); C.strike = null; C.faceT = .9; const up = r[1] === 'up' || r[1] === 'crit', lv = r[2];
  if (up) { const big = lv >= 7 || r[1] === 'crit'; C.face = 'happy'; Sfx.play(big ? 'perfect' : 'good'); spark(P.x, P.y, big ? 34 : 14, ELEMS[tierOf(lv)].c); pops.push({ s: r[1] === 'crit' ? '连升2级' : big ? '神锤！' : ['叮！', '当！', '铛！'][rnd(3)], t: 0, big, fill: big ? '#ffe04a' : '#fff' }); Gallery.set({ items: [{ id: `${C.id}-${s.id}`, t: s.ty, lv, at: Date.now() }] }); }
  else if (r[1] === 'down') { C.face = 'hit'; Sfx.play('miss'); pops.push({ s: '退级！', t: 0, fill: '#9fd3ff', col: '#1b4fb0' }); }
  else if (r[1] === 'break') { C.face = 'ko'; C.shake = .4; Sfx.play('crack'); shards(P.x, P.y, s.ty, s.lv); pops.push({ s: '碎了！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); }
  if (r[1] !== 'no') brag(Me.record({ hits: 1, broke: r[1] === 'break' ? 1 : 0 }, [1, up && lv >= 7 ? 1 : 0, 0], up ? { t: s.ty, lv } : {}));
  coopDom();
}
function drawCoop(dt) {
  workshop(); const S = shop(), P = stagePos('cStage'), u = P.u, y = P.y; if (!S || !C) return; if (C.shake > 0) { C.shake -= dt; c.translate((Math.random() - .5) * 14, (Math.random() - .5) * 14); }
  furnace(P, S.boost ? 1.35 : 1); C.faceT -= dt; if (C.faceT <= 0) C.face = 'ok';
  const st = C.strike, m = myItem(); let ham = -.9, heat = 0, wob = 0;
  if (st) {
    st.t += dt; const p = st.t; ham = swingAt(p); if (p >= HIT && !st.hit) { st.hit = true; Sfx.play('fire'); Sfx.play('hit'); spark(P.x, y - 12 * u, 9, '#ffb52e'); }
    if (st.hit) { heat = .85; wob = st.hold ? Math.sin(p * 70) * 3.5 : 0; }
    if (p > HIT + .1 + st.hold) { const r = S.res[Net.me]; if (r && r[0] === st.seq) { coopResolve(r); } else if (p > 5) { C.strike = null; toast('网络有点慢，再敲一次'); } }
  }
  // 伙伴
  const mates = people().filter(p => p.id !== Net.me).slice(0, 3); mates.forEach((p, i) => { const n = info(p.id), it = S.items.find(q => q.by === p.id), x = P.x + (28 + i * 46) * u, Y = y + 6 * u; c.save(); c.translate(x, Y); c.scale(u * .62, u * .62); drawHero(c, n.ch, { t: T + i, ang: 0, face: 'ok' }); c.restore(); text(c, n.nm + (it ? ` +${it.lv}` : ''), x, Y - 82 * u, 14, '#fff'); });
  c.save(); c.translate(P.x - 92 * u, y + 84 * u); c.fillStyle = 'rgba(20,8,24,.4)'; c.beginPath(); c.ellipse(0, 0, 48 * u, 12 * u, 0, 0, TAU); c.fill(); c.scale(u * 1.55, u * 1.55); drawHero(c, hero, { t: T, ang: 0, face: st ? 'angry' : C.face }); c.restore();
  c.save(); c.translate(P.x, y); c.scale(u, u); drawAnvil(c); c.restore();
  const cur = C.strike ? { t: C.strike.ty, lv: C.strike.lv } : m;
  if (cur) { const tr = tierOf(cur.lv), E = ELEMS[tr]; c.save(); c.translate(P.x + 4 * u + wob, y - 22 * u); c.scale(u, u); if (E.glow) glow(0, 0, 92 + 8 * Math.sin(T * 5), E.glow + '99'); c.translate(-58, 0); c.scale(1.35, 1.35); drawWeapon(c, cur.t, tr, heat); c.restore(); }
  c.save(); c.translate(P.x - 62 * u, y - 40 * u); c.rotate(ham); c.scale(u * 1.25, u * 1.25); drawMallet(c, hammer()); c.restore();
  if (cur) { const tr = tierOf(cur.lv); text(c, '+' + cur.lv, P.x - 62 * u, P.top + 30 * u, 50 * u, tr ? ELEMS[tr].c : '#fff'); text(c, ELEMS[tr].n + WNAME[cur.t], P.x - 62 * u, P.top + 64 * u, 18 * Math.max(.85, u)); }
  else if (!S.night) text(c, '点“打造”开工', P.x, P.top + 34 * u, 24 * Math.max(.85, u), '#ffd23f');
  fx(dt); drawPops(dt, P.x + 84 * u, P.top + 70 * u, u); drawNews(dt, P);
  for (let i = floats.length; i--;) { const f = floats[i]; f.t += dt; if (f.t > 1.3) { floats.splice(i, 1); continue; } text(c, f.s, P.x, P.top + 60 * u - f.t * 50, 38, '#ffd23f'); }
  if (C.dawn != null && T - C.dawn < 2.4) { const k = Math.min(1, (T - C.dawn) * 6, (2.4 - (T - C.dawn)) * 6), h = 92 * k, Y = P.top + P.h / 2; c.fillStyle = '#ff7a1a'; c.fillRect(0, Y - h / 2, VW, h); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(-9, Y - h / 2, VW + 18, h); if (k > .8) { text(c, `第${S.day}天 ${today$(S).n}`, VW / 2, Y - 14, 30, '#fff'); text(c, today$(S).d, VW / 2, Y + 22, 18, '#ffe9b8', { line: 4, max: VW - 24 }); } }
}
/* ---------- 按钮 ---------- */
$('goods').replaceChildren(...GOODS.map((g, i) => { const b = btn(null, '', () => { act('buy', i); Sfx.play('tap'); }), k = document.createElement('canvas'); b.append(k, tag('span'), tag('small'), tag('span', '', 'coin')); return b; }));
$('mk').replaceChildren(...WNAME.map((n, i) => { const b = btn(null, '', () => { $('mk').hidden = true; act('make', i); Sfx.play('fire'); }); b.append(document.createElement('canvas'), tag('span', n)); return b; }));
$('cMake').onclick = () => { const M = $('mk'); M.hidden = !M.hidden; if (M.hidden) return; const want = new Set(shop().orders.map(o => o.t)); [...M.children].forEach((b, i) => { b.className = want.has(i) ? 'y' : ''; icon(b.firstChild, (q, w, h) => weaponIcon(q, w, h, i, 1)); }); };
$('cHit').onclick = coopHit; $('blow').onclick = () => { act('blow', 0); Sfx.play('fire'); };
let meltT = 0; $('melt').onclick = () => { const m = myItem(); if (!m) return; if (Date.now() - meltT > 2500) { meltT = Date.now(); return toast('再点一次熔掉，换3个铁矿'); } meltT = 0; act('melt', m.id); };
const goodsIcons = () => GOODS.forEach((g, i) => icon($('goods').children[i].firstChild, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 34, w / 34); if (i === 0) { box(q, '#b9b2ad', 2.6, -13, -6, 26, 12, 4); box(q, '#e6dfda', 0, -9, -3, 14, 3, 1); } else if (i === 1) { poly(q, '#7d8eab', 2.6, [[-13, 6], [-8, -7], [3, -11], [12, -2], [10, 9], [-6, 11]]); poly(q, '#c3cfdf', 0, [[-7, -3], [1, -8], [3, -2], [-4, 2]]); } else drawProp(q, 2); }));
addEventListener('keydown', e => { if (screen === 'coop' && e.code === 'Space') { e.preventDefault(); if (!e.repeat) coopHit(); } });
