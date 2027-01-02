// 合伙开店：界面和联机。房主持有店铺 SH，其他人把动作放进自己的状态里，房主处理后把结果广播回来。
let SH = null, C = null, aSeq = 1, coopSig = {}, logSeen = 0, floats = [];
const isCoop = () => Net.M?.ph === 'coop', shop = () => Net.host && SH ? SH : Net.M?.shop;
const crew = () => Math.max(1, people().slice(0, 4).filter(p => !gone(p.id)).length);
const who$ = id => { const k = npcOf(id); return k ? { nm: k.n, ch: k.ch } : info(id); }, staffOn = () => { const S = shop(); return S ? atWork(S, crew()) : []; };   // 店员没有真人资料，用自己的名字和形象
crewIds = () => [...people().map(p => p.id), ...staffOn().map(x => 'npc' + x.k)];
const myItem = () => shop()?.items.find(i => i.by === Net.me);
const savedShop = () => { try { const s = JSON.parse(Shop.v.s || 'null'); return s && s.day > 1 ? readShop(s) : null; } catch (e) { return null; } };
const setSaved = s => Shop.set({ at: Math.max(Date.now(), Shop.v.at + 1), s: s ? JSON.stringify(s) : '' });

function startCoop(cont) {
  const old = cont && savedShop(); SH = old || newShop(); SH.items = SH.items.filter(i => !i.ord); SH.items.forEach(i => i.by = ''); SH.staff.forEach(x => x.o = 0); Object.assign(SH, { foe: null, five: null, fev: 0, boost: null, cd: {}, res: {}, ack: {}, orders: [], role: {} }); helpT.fill(0); openDay(SH, crew());
  const gf = Math.min(5, Profile.v.giftIn - Profile.v.giftUse); if (gf > 0) { SH.ore += gf * 5; SH.gem += gf; Profile.set({ giftUse: Profile.v.giftUse + gf }); setTimeout(() => toast(`拆了${gf}个好友礼包：铁矿+${gf * 5}，魔晶+${gf}`), 2600); }
  Net.M = { ...Net.M, id: 1 + rnd(1e6), ph: 'coop', pl: [], res: null, left: 0, tw: 0, shop: packShop(SH) }; onM(Net.M);
}
function enterCoop() {   // onM 切到开店时调用
  C = { ntab: 0, a: [], strike: null, face: 'ok', faceT: 0, shake: 0, id: Net.M.id, day: 0, m: {}, say: {} }; F = null; coopSig = {}; logSeen = shop()?.log[0] || 0; parts.length = pops.length = floats.length = 0; shutSheets(); show('coop'); Sfx.play('go'); coopDom();
}
function act(kind, arg) {
  if (!C) return 0; const seq = ++aSeq;
  if (Net.host) { shopAct(SH, Net.me, seq, kind, arg, crew()); pubShop(); }
  else { C.a = [...C.a, [seq, kind, arg, C.id]].slice(-8); push(); }
  return seq;
}
/* 仓库翻乱了：货堆窗口，点对的东西大家一起算 */
const MS = { sd: 0, no: 0, mine: new Set(), sig: '', n: 0 };
function messUI(S) {
  const M = S.mess, on = !!M && !S.night && MS.no !== M.sd, box = $('messB'); if (box.hidden === on) box.hidden = !on; if (!on) { if (!M && MS.n) { const k = MS.n; MS.n = 0; brag(fdPay({ n: k, mx: 0 })); } return; } if (MS.sd !== M.sd) Object.assign(MS, { sd: M.sd, mine: new Set(), sig: '', n: 0 });
  const Q = messQ(M), cn = fdCnt(Q, k => M.f.includes(k)); setText('msT', Q.txt); setText('msN', `${cn.reduce((a, v) => a + v, 0)}/${fdNeed(Q)}件，还剩${Math.max(0, Math.ceil(M.left))}秒`); const sig = M.sd + M.f.join() + [...MS.mine].join(); if (sig === MS.sig) return; MS.sig = sig;
  requestAnimationFrame(() => icon($('msK'), (q, w, h) => { const s = Math.min(w / FDW, h / Q.h); q.translate((w - FDW * s) / 2, 0); Q.it.forEach((x, i) => { if (M.f.includes(i)) return; q.save(); q.translate(x.x * s, x.y * s); q.rotate(x.r); if (MS.mine.has(i)) q.globalAlpha = .3; goodOn(q, x.g, 0, 0, s * .9 * x.z, x.o); q.restore(); }); }));
}
$('msK').onpointerdown = e => {
  const S = shop(), M = S?.mess; if (!M || !C) return; const r = $('msK').getBoundingClientRect(), Q = messQ(M), s = Math.min(r.width / FDW, r.height / Q.h), x = (e.clientX - r.left - (r.width - FDW * s) / 2) / s, y = (e.clientY - r.top) / s; let b = -1, bd = 36; Q.it.forEach((q, i) => { const d = Math.hypot(q.x - x, q.y - y); if (!M.f.includes(i) && !MS.mine.has(i) && d < bd) { bd = d; b = i; } });
  if (b < 0) return; if (fdHit(Q, fdCnt(Q, k => M.f.includes(k)), b) < 0) { Sfx.play('miss'); return toast('不是这个'); } MS.mine.add(b); MS.n++; Sfx.play('good'); act('tidy', b); coopDom();
};
$('msX').onclick = () => { MS.no = MS.sd; $('messB').hidden = true; };
const saveNight = () => setSaved({ ...packShop(SH), day: SH.day + 1 });
function pubShop() { if (SH.night && !SH.over) saveNight(); Net.M = { ...Net.M, shop: packShop(SH) }; push(); coopDom(); }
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
    if (!SH) SH = readShop(Net.M.shop); const live = new Set([...people().map(p => p.id), ...staffOn().map(x => 'npc' + x.k)]);
    for (const i of SH.items) if (i.by && !live.has(i.by)) i.by = ''; for (const k of ['res', 'ack', 'role', 'td', 'box']) for (const id in SH[k]) if (!live.has(id)) delete SH[k][id];
    hostActs(); shopTick(SH, dt, crew()); if (SH.night && !shopNight) saveNight(); if (SH.over) setSaved(null); shopNight = SH.night; Net.M = { ...Net.M, shop: packShop(SH) };
  }
  coopDom();
}
/* ---------- 界面 ---------- */
const btn = (t, cls, fn) => { const b = document.createElement('button'); if (t != null) b.textContent = t; if (cls) b.className = cls; b.onclick = fn; return b; };
const tag = (t, s, cls) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (cls) e.className = cls; return e; };
const badge = (b, i) => { if (i.el) { const x = tag('s', ENCH[i.el][0]); x.style.background = ENCH[i.el][1]; b.append(x); } else if (i.ord) { const x = tag('s', '修'); x.style.background = '#157a49'; b.append(x); } };
const once = (k, v, fn) => { const s = JSON.stringify(v); if (coopSig[k] !== s) { coopSig[k] = s; fn(); } };
function coopDom() {
  const S = shop(); if (!S || screen !== 'coop' || !C) return; const m = myItem(), hold = C.strike;
  setText('cDay', `第${S.day}天`); setText('cGold', String(S.gold)); setText('cEv', S.night ? '打烊了' : S.foe ? '妖王攻店！一起打' : S.rv ? `${RIVALS[S.rv.who]} ${S.rv.sum}/${S.rv.goal}，我们 ${S.earn}` : today$(S).n + (S.con > 0 ? `，挑战${CONS[S.con - 1][0]}` : '') + (S.combo > 1 ? `，连单${S.combo}` : '')); const G = S.goal; C.goal = !G || S.night ? '' : `今日目标：${GOALS[G.k].replace('N', G.n)} ${G.got >= G.n ? '已达成' : `${G.got}/${G.n}，奖${G.pay}金币`}`; setText('cHeart', '♥'.repeat(S.heart) + '♡'.repeat(HEARTS - S.heart)); $('cHeart').setAttribute('aria-label', `口碑${S.heart}`);
  $('orders').style.gridTemplateColumns = `repeat(${tables(S)},minmax(0,1fr))`; $('orders').classList.toggle('four', tables(S) > 3);
  once('orders', [S.foe && S.foe.k, S.orders.map(o => [o.id, love(S, o.ch), o.cnt]), S.left > 0, tables(S)], () => S.foe ? foeCard(S) : $('orders').replaceChildren(...Array.from({ length: tables(S) }, (_, i) => i).map(i => {
    const o = S.orders[i]; if (!o) return tag('div', S.left > 0 ? '等客人' : '空位', 'od no'); const b = btn(null, 'od', () => give(o.id)), k = document.createElement('canvas'), pay = tag('span', String(o.pay), 'coin'), bar = tag('div', null, 'bar'); bar.append(tag('i')); b.append(k, tag('span', `${o.el ? ENCH[o.el][0] : ''}${WNAME[o.t]}${o.fix ? `+${o.from}→` : ''}+${o.lv}`), pay, bar); if (o.el) { const x = tag('s', ENCH[o.el][0]); x.style.background = ENCH[o.el][1]; b.append(x); } if (o.fix) b.append(tag('em', '修理', 'fx')); if (o.rush) b.append(tag('em', '加急', 'ru')); if (o.cnt > 1) b.append(tag('em', '要2件', 'bk')); const lo = love(S, o.ch); if (o.vip) b.append(tag('em', '贵客')); if (lo) b.append(tag('u', '♥' + lo)); b.setAttribute('aria-label', `客人要${o.fix ? '修理' : o.el ? ENCH[o.el][0] + '属性' : ''}${WNAME[o.t]}+${o.lv}，付${o.pay}金币`);
    requestAnimationFrame(() => icon(k, (q, w, h) => { q.save(); q.translate(w * .27, h * .62); q.scale(h / 100, h / 100); drawHead(q, o.ch, 'ok'); q.restore(); q.translate(w * .46, h * .08); weaponIcon(q, w * .56, h * .84, o.t, o.lv); })); return b;
  })));
  foeDom(S); $('mo').hidden = S.night; $('mo').firstChild.style.width = (S.fev ? S.fev / FEVER * 100 : S.mo) + '%'; $('mo').className = S.fev ? 'on' : ''; setText('moT', S.fev ? `全员狂热！还有${Math.ceil(S.fev)}秒` : `默契值 ${S.mo}/100`); $('fev').hidden = S.night || !!S.fev || S.mo < 100;
  S.orders.forEach((o, i) => { const e = $('orders').children[i]; if (!e?.classList.contains('od')) return; const f = o.pat / o.max, ok = !hold && fits(m, o), cl = 'od' + (ok ? ' ok' : f < .3 ? ' bad' : ''); if (e.className !== cl) e.className = cl; const b = e.querySelector('.bar i'); if (b) b.style.width = f * 100 + '%'; const w = staffOn().find(x => x.o === o.id), nm = w ? STAFF[w.k].n + '在做' : ''; let q = e.querySelector('q'); if (!q && nm) e.append(q = tag('q')); if (q) { if (q.textContent !== nm) q.textContent = nm; q.hidden = !nm; } });
  once('goods', [S.blank, S.ore, S.gem, S.gold >= cost$(S, Net.me, 0), S.gold >= cost$(S, Net.me, 1), S.gold >= cost$(S, Net.me, 2), today$(S).half, roleOf(S, Net.me), S.con, S.night], () => GOODS.forEach((g, i) => { const b = $('goods').children[i]; b.children[1].textContent = `${g.n} ${S[g.k]}`; b.children[2].textContent = `+${g.q}`; b.children[3].textContent = cost$(S, Net.me, i); b.disabled = S.gold < cost$(S, Net.me, i) || (con(S, 5) && !S.night); b.setAttribute('aria-label', `买${g.n}${g.q}个，花${cost$(S, Net.me, i)}金币，现有${S[g.k]}个`); }));
  $('rack').style.gridTemplateColumns = `repeat(${slots(S)},minmax(0,1fr))`;
  once('items', [S.items.map(i => [i.id, hold && i.id === hold.id ? hold.lv : i.lv, i.by, i.el]), slots(S)], () => $('rack').replaceChildren(...Array.from({ length: slots(S) }, (_, n) => {
    const i = S.items[n]; if (!i) return tag('div', null, 'slot'); const lv = hold && i.id === hold.id ? hold.lv : i.lv, mine = i.by === Net.me, b = btn(null, 'slot' + (mine ? ' on' : i.by ? ' lock' : ''), () => { if (i.by && !mine) return toast(`${who$(i.by).nm}正在敲这件`); if (!mine && !C.strike) { act('take', i.id); Sfx.play('tap'); } }), k = document.createElement('canvas'); b.append(k, tag('i', '+' + lv)); badge(b, i); b.setAttribute('aria-label', `${WNAME[i.t]}+${lv}`);
    requestAnimationFrame(() => icon(k, (q, w, h) => { q.save(); weaponIcon(q, w, h, i.t, lv); q.restore(); if (i.by && !mine) { q.translate(14, 15); q.scale(.3, .3); drawHead(q, who$(i.by).ch); } })); return b;
  })));
  once('shelf', [S.shelf, S.up[2], S.rel], () => {
    for (const [box, sell] of [['shSell', 1], ['shShow', 0]]) { const L = spot(S, sell); $(box).replaceChildren(...Array.from({ length: SHELF }, (_, n) => {
      const i = L[n]; if (!i) return btn(sell ? '挂上' : '摆上', 'sh no', () => hang(sell)); const b = btn(null, 'sh', () => shelfMenu(i.id)), k = document.createElement('canvas'), pay = sellFor(S, i.lv, i.el); b.append(k, tag('i', '+' + i.lv)); badge(b, i); if (sell) b.append(tag('span', String(pay), 'coin')); b.setAttribute('aria-label', `${sell ? '售卖货架' : '展示柜'}：${WNAME[i.t]}+${i.lv}${sell ? `，售价${pay}` : ''}`);
      requestAnimationFrame(() => icon(k, (q, w, h) => { if (!sell) rays(q, w / 2, h / 2, w, 10, 'rgba(255,255,255,.35)', .2); weaponIcon(q, w, h, i.t, i.lv); })); return b;
    })); }
    setText('showT', `展示柜 收入+${fame(S)}%`);
  });
  // 大委托或流浪商人
  const B = S.big, mr = S.mer; $('strip').hidden = !B && !mr;
  if (B || mr) once('strip', [B && [B.need, B.who], mr && [mr.k, mr.p, S.gold >= mr.p], payAdd(S, Net.me)], () => {
    if (B) { const all = B.need.every(x => x[2]), t = tag('div', null, 'stT'); t.append(tag('b', BOSS[B.who] + '的委托'), all ? tag('small', '已完成') : tag('small', String(Math.round(B.pay * (1 + payAdd(S, Net.me)))), 'coin')); $('strip').replaceChildren(t, ...B.need.map((x, i) => { const b = btn(null, 'need' + (x[2] ? ' ok' : ''), () => giveBig(i)), k = document.createElement('canvas'); b.append(k, tag('i', x[2] ? '✓' : '+' + x[1])); b.disabled = !!x[2]; b.setAttribute('aria-label', `委托要${WNAME[x[0]]}+${x[1]}${x[2] ? '，已交' : ''}`); requestAnimationFrame(() => icon(k, (q, w, h) => weaponIcon(q, w, h, x[0], x[1]))); return b; })); }
    else { const t = tag('div', null, 'stT'), W = WARES[mr.k], b = btn(null, 'y', () => { if (mr.k === 2 && shop().items.length >= slots(shop())) return toast('下面的位置满了'); act('deal', mr.k); }); t.append(tag('b', `流浪商人：${W[0]}`), tag('small', W[1])); b.append(tag('span', String(mr.p), 'coin')); b.disabled = S.gold < mr.p; $('strip').replaceChildren(t, b); }
  }); else coopSig.strip = '';
  messUI(S); $('catch').hidden = !S.th; if (S.th) setText('catch', `${S.th.k ? '泼水' : '抓！'}${S.th.hp}`);
  const buff = [S.guard && `护符${S.guard}`, S.luck && `幸运${S.luck}锤`].filter(Boolean).join(' '); setText('cBuff', buff);
  if (menuId === -1 ? !m || hold || S.night : !S.shelf.some(i => i.id === menuId)) { menuId = 0; $('shMenu').hidden = true; }
  const lv = hold ? hold.lv : m?.lv ?? 0, has = m || hold, full = lv >= 20, up = shopRate(S, lv, Net.me), br = Math.round((100 - up) * shopBreak(S, lv)), dn = 100 - up - br, cost = hitCost(lv), poor = has && S[cost] < 1 && !S.fev, foe = S.foe, gi = cost === 'ore' ? 1 : 2;
  $('codds').style.visibility = has && !full && !foe ? '' : 'hidden';
  if (has) [[up, '成功'], [dn, '退级'], [br, '碎']].forEach(([v, n], i) => { const e = $('codds').children[i]; e.hidden = !v; e.style.flexGrow = Math.max(v, 16); e.style.flexBasis = '0'; if (e.textContent !== `${n}${v}%`) e.textContent = `${n}${v}%`; });
  setText('cHit', foe ? `攻击 ${foeDmg(S, m)}` : !has ? '先拿一件' : full ? '满级！'   : S.duo && S.duo.by !== Net.me && !poor ? '合击！快敲' : poor ? `买${GOODS[gi].n}` : `强化到+${lv + 1}`); $('cHit').disabled = foe ? !!hold : !m || !!hold || full || S.night || (poor && (S.gold < cost$(S, Net.me, gi) || con(S, 5)));
  setText('cMake', foe ? foe.df[Net.me] ? '挡好了' : '防御' : S.items.length >= slots(S) ? '货架满了' : S.blank < 1 ? '缺胚子' : S.ore < 1 ? '缺铁矿' : '打造'); $('cMake').disabled = S.items.length >= slots(S) || S.blank < 1 || S.ore < 1 || !!hold || S.night; if (foe) { $('cMake').disabled = !foe.warn || !!foe.df[Net.me]; $('mk').hidden = true; } $('cMake').classList.toggle('alarm', !!foe && foe.warn > 0 && !foe.df[Net.me]);
  $('melt').hidden = !m || !!hold || S.night || !!m.ord; $('ench').disabled = $('melt').hidden; if ($('ench').disabled) $('els').hidden = true; const n = crew(); $('blow').hidden = n < 2 || S.night; $('cSay').hidden = S.night; if (S.night) $('cSays').hidden = true; once('team', [n > 1, roleOf(S, Net.me), !!S.cd['r' + Net.me]], () => { [...$('cSays').children].forEach((b, i) => { if (i < 4) { b.className = roleOf(S, Net.me) === i + 1 ? 'y' : ''; b.disabled = !!S.cd['r' + Net.me]; } else b.hidden = n < 2; }); const ro = roleOf(S, Net.me); setText('cSay', ro ? ROLES[ro - 1][0] : '分工'); }); $('blow').disabled = !!S.cd[Net.me]; const rk = roleOf(S, Net.me), sc = S.cd['s' + Net.me]; $('skill').disabled = S.night || !!sc || (rk === 2 && (!m || !!hold)); setText('skill', !rk ? phone.matches ? '技能' : '分工' : sc ? `${Math.ceil(sc)}秒` : '技能'); setText('blow', S.cd[Net.me] ? `${S.cd[Net.me] | 0}秒` : '鼓风');
  if (!S.night && !C.tip && mates().length && S.day < 6) { C.tip = 1; setTimeout(() => toast('点舞台上的队友，可以击掌、递装备、扔番茄'), 3500); } if ($('mateM').hidden === false && S.night) $('mateM').hidden = true;
  chipsDom(S);
  // 新的一天
  if (!S.night && C.day !== S.day) { C.day = S.day; C.dawn = T; C.ntab = 0; }
  // 打烊
  const panel = S.night || S.over; $('night').hidden = !panel;
  if (panel) once('night', [S.over, S.day, S.gold, S.up, S.pick, S.rel, S.hi, S.dig, S.cave, S.role, S.art, S.own, S.thm, S.deco, S.staff, S.owe, S.stock, S.con, S.offer, S.rv, S.bp, S.trips, S.rep, S.tre, S.pet, S.pets, S.fed, S.qs, S.items.length, S.shelf.length, S.box, S.bw, S.td, crew(), C.ntab, S.cd['r' + Net.me] > 0, Net.host], () => nightUI(S)); else coopSig.night = '';
  if (S.over && !C.over) { C.over = true; Sfx.play('ko'); brag(Me.record({}, [0, 0, 0], { shop: S.day })); } if (S.night && C.closed !== S.day) { C.closed = S.day; Sfx.play('win'); brag(Me.record({}, [0, 0, 0], { shop: S.day })); }
  if (S.log[0] !== logSeen) { logSeen = S.log[0]; logNews(S.log); }
}
let menuId = 0;
function hang(sell) { const m = myItem(); if (C.strike) return; if (!m) return toast(sell ? '先拿一件装备，再挂上货架' : '先拿一件装备，再摆进展示柜'); act(sell ? 'hang' : 'show', m.id); Sfx.play('tap'); toast(sell ? '挂上货架了，等散客来买' : `摆进展示柜，订单收入+${m.lv}%`); }
function shelfMenu(id) {
  const i = shop().shelf.find(x => x.id === id), M = $('shMenu'); if (!i) return; if (menuId === id) { menuId = 0; M.hidden = true; return; } $('shelf4').classList.remove('open'); menuId = id; M.hidden = false; const go = k => () => { act(k, id); menuId = 0; M.hidden = true; Sfx.play('tap'); };
  M.replaceChildren(tag('p', `${WNAME[i.t]}+${i.lv}：${i.sell ? '售卖中，等散客来买' : `展示中，订单收入+${i.lv}%`}`), btn(i.sell ? '移到展示柜' : '移到售卖货架', 'y', () => { if (spot(shop(), !i.sell).length >= SHELF) return toast('那边已经满了'); go('flip')(); }), btn('取下来', '', () => { if (shop().items.length >= slots(shop())) return toast('下面的位置满了'); go('down')(); }));
}
// 妖王占用订单那一排
function foeCard(S) { const d = tag('div', null, 'foe'), k = document.createElement('canvas'), t = tag('div'), bar = tag('div', null, 'bar'); bar.append(tag('i')); t.append(tag('b', FOES[S.foe.k][0]), bar, tag('small'), tag('strong')); d.append(k, t); $('orders').replaceChildren(d); requestAnimationFrame(() => icon(k, (q, w, h) => { q.translate(w / 2, h * .58); q.scale(h / 84, h / 84); drawFoe(q, S.foe.k); poly(q, '#ffcf3f', 3, [[-15, -26], [-17, -42], [-7, -33], [0, -45], [7, -33], [17, -42], [15, -26]]); })); }
function foeDom(S) {
  const f = S.foe, d = f && $('orders').querySelector('.foe'); if (!d) { C.fh = 0; return; } const [b, bar, sm, st] = d.lastChild.children, el = FOES[f.k][1], left = crew() - Object.keys(f.df).length; bar.firstChild.style.width = Math.max(0, f.hp / f.max * 100) + '%';
  const s = `血量${Math.max(0, f.hp)}，剩${Math.ceil(f.left)}秒。怕${ENCH[el][0]}，附${ENCH[el][0]}的装备伤害多一半`, w = f.warn > 0 ? f.df[Net.me] ? left > 0 ? `还差${left}人没防御！` : '都挡好了！' : '它要放大招！快点“防御”' : '拿最高级的装备，连点“攻击”'; if (sm.textContent !== s) sm.textContent = s; if (st.textContent !== w) st.textContent = w; d.classList.toggle('warn', f.warn > 0);
  if (C.fh && f.hp < C.fh) { d.firstChild.classList.remove('hurt'); void d.offsetWidth; d.firstChild.classList.add('hurt'); } C.fh = f.hp;
}
const TOSS = ['番茄', '花', '冰水'], tossQ = [];
// 点舞台上的队友：击掌、递装备、扔东西
function mateMenu(id) {
  const M = $('mateM'), h = hid(id), m = myItem(), close = () => { M.hidden = true; C.mm = ''; }; if (C.mm === id) return close(); C.mm = id; M.hidden = false; $('cSays').hidden = true; const S = shop(), wants = S.five && S.five.by === id && S.five.to === hid(Net.me);
  const five = btn(wants ? '回击掌！' : '击掌', 'y', () => { act('five', h); Sfx.play('tap'); close(); }); five.disabled = !!S.cd.five; const a = [tag('p', who$(id).nm), five]; if (!npcOf(id)) { const p = btn('递装备', '', () => { act('pass', h); Sfx.play('tap'); close(); }); p.disabled = !m || !!C.strike; a.push(p); }
  a.push(...TOSS.map((t, k) => btn((k === 1 ? '送' : k === 2 ? '泼' : '扔') + t, '', () => { if (T - (C.tt ?? -9) < 1.2) return; C.tt = T; act('toss', h * 10 + k); close(); }))); M.replaceChildren(...a);
}
$('cStage').addEventListener('click', e => { if (e.target !== $('cStage') || !C || shop()?.night) return; const s = seats().slice(1), ms = mates(); if (!s.length) return; let b = 0; s.forEach((p, i) => { if (Math.abs(p.x - 34 * p.u - e.clientX) < Math.abs(s[b].x - 34 * s[b].u - e.clientX)) b = i; }); if (e.clientX > s[0].x - 125 * s[0].u && ms[b]) mateMenu(ms[b].id); });
function drawToss(dt) {   // 飞过去，再糊在脸上
  const ms = mates(), sp = seats(), at = id => id === Net.me ? 0 : ms.findIndex(m => m.id === id) + 1 || -1, face = P => [P.x - 92 * P.u, P.y - 18 * P.u];
  for (let i = tossQ.length; i--;) { const q = tossQ[i], a = sp[at(q.from)], b = sp[at(q.to)]; q.t += dt; if (!a || !b || q.t > 3) { tossQ.splice(i, 1); continue; } const [x0, y0] = face(a), [x1, y1] = face(b), z = Math.min(1, q.t / .5), u = b.u, x = x0 + (x1 - x0) * z, y = y0 + (y1 - y0) * z - Math.sin(z * Math.PI) * 90;
    if (z < 1) { c.save(); c.translate(x, y); c.rotate(q.t * 12); if (q.k === 0) { ell(c, '#e8372c', 3, 0, 0, 13, 12); poly(c, '#3f9b4f', 2, [[-6, -11], [0, -17], [6, -11]]); } else if (q.k === 1) { for (let j = 0; j < 5; j++) ell(c, '#ff8fb8', 2.5, Math.cos(j * 1.257) * 8, Math.sin(j * 1.257) * 8, 6, 6); ell(c, '#ffe04a', 2.5, 0, 0, 5, 5); } else ell(c, '#7fd0ff', 3, 0, 0, 13, 11); c.restore(); continue; }
    if (!q.hit) { q.hit = 1; Sfx.play(q.k === 1 ? 'good' : 'hurt'); if (q.to === Net.me) { C.face = q.k === 1 ? 'happy' : 'hit'; C.faceT = 1.6; } } const g = Math.min(1, (3 - q.t) * 2); c.globalAlpha = g;
    if (q.k === 0) { for (const [dx, dy, w] of [[0, -4, 19], [-17, 8, 9], [16, 10, 8], [5, 18, 7]]) ell(c, '#e8372c', 3, x1 + dx * u, y1 + (dy + (q.t - .5) * 5) * u, w * u, w * .8 * u); ell(c, '#ff8d7a', 0, x1 - 6 * u, y1 - 8 * u, 5 * u, 3 * u); }
    else if (q.k === 1) for (let j = 0; j < 6; j++) { const v = (q.t * .7 + j / 6) % 1, X = x1 + Math.sin(j * 2.4 + q.t * 2) * 34 * u, Y = y1 - v * 62 * u, e = 6 * u; c.fillStyle = '#ff5c8a'; c.beginPath(); c.moveTo(X, Y + e); c.bezierCurveTo(X - e * 2, Y - e * .4, X - e * .8, Y - e * 1.6, X, Y - e * .5); c.bezierCurveTo(X + e * .8, Y - e * 1.6, X + e * 2, Y - e * .4, X, Y + e); c.fill(); }
    else for (let j = 0; j < 7; j++) ell(c, '#7fd0ff', 2, x1 + (j * 13 - 39) * u, y1 + ((q.t * 60 + j * 17) % 46 - 14) * u, 4 * u, 6 * u); c.globalAlpha = 1; }
}
// 每日之星：打烊时夸一夸每个人
function starLines(S) {
  const E = Object.entries(S.td).filter(([id]) => crewIds().includes(id)), top = i => E.slice().sort((a, b) => b[1][i] - a[1][i])[0], L = []; for (const [i, t, f] of [[0, '交货王', v => `交了${v}单，明天戴皇冠`], [1, '敲锤狂人', v => `敲了${v}锤`], [3, '最佳搭档', v => `合击和接力${v}次`], [4, '打妖英雄', v => `打了${v}点伤害`], [2, '碎碎冠军', v => `敲碎${v}件`]]) { const x = top(i); if (x && x[1][i]) L.push([t, x[0] === Net.me ? '你' : who$(x[0]).nm, f(x[1][i])]); } return L;
}
function boxUI(S) {
  const n = crew(), my = S.box[Net.me], g = tag('div', null, 'pick'), out = S.bw >= 0; g.append(...['红箱子', '蓝箱子', '绿箱子'].map((t, i) => { const who = out ? Object.entries(S.box).filter(x => x[1] === i).map(x => x[0] === Net.me ? '你' : who$(x[0]).nm).join('、') : my === i ? '你选的' : '', b = btn(null, my === i ? 'got' : '', () => { act('box', i); Sfx.play('tap'); }); b.style.background = ['#ffb3a6', '#a9d4ff', '#b9f3cd'][i]; b.disabled = my != null || out; b.append(tag('b', t), tag('small', who || '　')); return b; }));
  return [tag('p', out ? `默契宝箱打开了，得到${S.bw}金币${n > 1 ? new Set(Object.values(S.box)).size < 2 ? '，心有灵犀' : '，没选到一起' : ''}。` : my != null ? `等${n - Object.keys(S.box).length}位伙伴选箱子……` : n > 1 ? '默契宝箱：每人偷偷选一个，全选一样有大奖！先别说出来。' : '默契宝箱：选一个碰碰运气。'), g];
}
function logNews([, k, w, v]) {
  const n = w === Net.me ? '你' : typeof w === 'string' && w ? who$(w).nm : '';
  if (k === 'sold') { news = { s: `${n}交货，赚了${v}金币！`, t: 0 }; Sfx.play('eat'); floats.push({ s: `+${v}`, t: 0 }); if (w === Net.me) { C.face = 'happy'; C.faceT = 1.2; brag(Me.record({ orders: 1 })); } }
  else if (k === 'retail') { news = { s: `散客买走${WNAME[w] || '装备'}，+${v}金币`, t: 0 }; Sfx.play('eat'); floats.push({ s: `+${v}`, t: 0 }); }
  else if (k === 'angry') { news = { s: '客人等不及，生气走了！', t: 0, bad: 1 }; Sfx.play('hurt'); C.shake = .3; }
  else if (k === 'broke' && w !== Net.me) news = { s: `${n}的+${v}碎了！`, t: 0, bad: 1 }; else if (k === 'blow' && w !== Net.me) { news = { s: `${n}在鼓风，快敲！+15%`, t: 0 }; Sfx.play('fire'); }
  else if (k === 'say') { if (CSAY[v]) { C.say[w] = { s: CSAY[v], t: T }; if (!npcOf(w)) Sfx.play('tap'); } }
  else if (k === 'goal') { news = { s: `今日目标达成，+${v}金币！`, t: 0 }; Sfx.play('perfect'); floats.push({ s: `+${v}`, t: 0 }); }
  else if (k === 'fav') { news = { s: `${HEROES[w]?.n || '客人'}成了熟客，送${v}金币和2魔晶`, t: 0 }; Sfx.play('perfect'); }
  else if (k === 'big') { news = { s: `大委托完成，+${v}金币和3魔晶！`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); C.face = 'happy'; C.faceT = 2; brag(Me.record({ big: 1 })); }
  else if (k === 'part') { news = { s: `${n}交了一件委托装备`, t: 0 }; Sfx.play('eat'); }
  else if (k === 'ench') { news = { s: `${n}附上了${ENCH[v]?.[0] || ''}属性`, t: 0 }; Sfx.play('fire'); }
  else if (k === 'dig') Sfx.play(v === 5 ? 'crack' : v === 6 ? 'win' : 'hit');
  else if (k === 'role') { if (n) news = { s: `${n}当上了${ROLES[v]?.[0] || ''}`, t: 0 }; Sfx.play('good'); }
  else if (k === 'art') { news = { s: `${n}把装备炼进了镇店神器`, t: 0 }; Sfx.play('fire'); } else if (k === 'artup') { news = { s: `镇店神器升到${v}级！收入和成功率都涨了`, t: 0 }; Sfx.play('perfect'); }
  else if (k === 'skill') { news = { s: `${n}放了技能：${SKILLS[v]?.[0] || ''}！`, t: 0 }; Sfx.play('perfect'); }
  else if (k === 'conwin') { news = { s: `挑战成功，+${v}金币！`, t: 0 }; Sfx.play('win'); }
  else if (k === 'staff') { news = { s: `${STAFF[v]?.n || ''}来上班了`, t: 0 }; Sfx.play('win'); }
  else if (k === 'toss') tossQ.push({ from: w, to: idOf(Math.floor(v / 10)), k: v % 10, t: 0 });
  else if (k === 'pass') { const to = idOf(v); news = { s: to === Net.me ? `${n}递给你一件装备` : `${n}把装备递给了${to ? who$(to).nm : '队友'}`, t: 0 }; Sfx.play('good'); }
  else if (k === 'fiveask') { const to = idOf(v); news = { s: to === Net.me ? `${n}想和你击掌，点一下${n}` : `${n}举起手等击掌`, t: 0 }; Sfx.play('go'); } else if (k === 'five') { news = { s: '击掌成功！接下来2锤成功率+20%', t: 0 }; Sfx.play('perfect'); pops.push({ s: '啪！', t: 0, big: 1, fill: '#ffe04a' }); }
  else if (k === 'fever') { news = { s: `${n}点燃了全员狂热！不花材料，成功率+15%`, t: 0 }; Sfx.play('win'); pops.push({ s: '狂热！', t: 0, big: 1, fill: '#ffb52e', col: '#a01818' }); }
  else if (k === 'merge') { news = { s: `${n}把两件合体成+${v}！`, t: 0 }; Sfx.play('perfect'); if (w === Net.me) { const P = seats()[0]; spark(P.x, P.y, 34, '#ffe04a'); pops.push({ s: '合体！', t: 0, big: 1, fill: '#c9a6ff', col: '#4a1a80' }); } }
  else if (k === 'foe') { news = { s: `${FOES[w][0]}来攻店了！`, t: 0, bad: 1 }; Sfx.play('hurt'); C.shake = .4; } else if (k === 'foehit') { news = { s: `${w}人没挡住，被抢走${v}金币`, t: 0, bad: 1 }; Sfx.play('ko'); C.shake = .4; } else if (k === 'foeblock') { news = { s: '全员挡住，反弹了大招！', t: 0 }; Sfx.play('perfect'); }
  else if (k === 'foewin') { news = { s: `打退${FOES[w][0]}，+${v}金币，收入永久+2%`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); C.face = 'happy'; C.faceT = 2; } else if (k === 'foelose') { news = { s: `${FOES[w][0]}抢走${v}金币跑了`, t: 0, bad: 1 }; Sfx.play('ko'); }
  else if (k === 'boxwin') { news = { s: `默契宝箱大奖，+${v}金币！`, t: 0 }; Sfx.play('win'); } else if (k === 'box') Sfx.play('good');
  else if (k === 'bp') { news = { s: `学会做${WNAME[9 + v] || ''}了，明天就有客人来要`, t: 0 }; Sfx.play('perfect'); } else if (k === 'trip') { news = { s: `冒险队出发去${PLACES[v]?.[0] || ''}`, t: 0 }; Sfx.play('go'); }
  else if (k === 'pet') { news = { s: `${PETS[v]?.[0] || ''}住进店里了`, t: 0 }; Sfx.play('win'); } else if (k === 'quest') { news = { s: `店铺任务完成，+${v}金币！`, t: 0 }; Sfx.play('perfect'); }
  else if (k === 'deco') { news = { s: `店里摆上了${DECO[v]?.[0] || ''}`, t: 0 }; Sfx.play('win'); }
  else if (k === 'theme') { news = { s: `店铺换成了${THEMES[v]?.n || ''}`, t: 0 }; Sfx.play('win'); }
  else if (k === 'fire') { news = { s: '炉子着火了！连点泼水', t: 0, bad: 1 }; Sfx.play('hurt'); } else if (k === 'burnt') { news = { s: `火烧掉了${v}个铁矿！`, t: 0, bad: 1 }; Sfx.play('ko'); } else if (k === 'doused') { news = { s: `${w === 'pet' ? '小黑猫' : n}扑灭了火，奖${v}金币！`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); }
  else if (k === 'beat') { news = { s: `赢了${RIVALS[w] || '对手'}，+${v}金币！`, t: 0 }; Sfx.play('win'); brag(Me.record({ beat: 1 })); } else if (k === 'lose') { news = { s: `输给了${RIVALS[w] || '对手'}，口碑-1`, t: 0, bad: 1 }; Sfx.play('ko'); }
  else if (k === 'mess') { news = { s: '仓库翻乱了！一起找', t: 0, bad: 1 }; Sfx.play('hurt'); } else if (k === 'messno') { news = { s: '没找齐，这单没加钱', t: 0, bad: 1 }; Sfx.play('miss'); } else if (k === 'messok') { news = { s: `仓库收拾好了，+${v}金币！`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); }
  else if (k === 'thief') { news = { s: '小偷来了！连点抓住他', t: 0, bad: 1 }; Sfx.play('hurt'); }
  else if (k === 'caught') { news = { s: `${w === 'pet' ? '小黑猫' : n}抓住了小偷，赏金${v}！`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); brag(Me.record({ thief: 1 })); }
  else if (k === 'stole') { news = { s: `小偷偷走了${WNAME[w]}+${v}！`, t: 0, bad: 1 }; Sfx.play('ko'); } else if (k === 'purse') { news = { s: v ? `小偷摸走了${v}金币！` : '小偷空手跑了', t: 0, bad: 1 }; Sfx.play('ko'); }
  else if (k === 'mer') { news = { s: `流浪商人来了，卖${WARES[w]?.[0] || '好东西'}`, t: 0 }; Sfx.play('go'); } else if (k === 'deal') { news = { s: `${n}买了${WARES[v]?.[0] || ''}`, t: 0 }; Sfx.play('good'); }
  else if (k === 'hire') { news = { s: `${n}雇了${HELP[v]?.[0] || ''}`, t: 0 }; Sfx.play('good'); } else if (k === 'kid') Sfx.play('tap');
  else if (k === 'relic') news = { s: `${n}选了宝物：${RELICS[v]?.[0] || ''}`, t: 0 };
}
const CSAY = ['我来做这单！', '快鼓风！', '一起敲！', '帮忙买材料', '干得漂亮！', '救命啊！', '我去买胚子', '我去买铁矿', '我去买魔晶'];
function giveBig(i) {
  const S = shop(), x = S.big?.need[i], m = myItem(); if (!x || x[2] || C.strike) return; if (m && !m.ord && m.t === x[0] && m.lv >= x[1]) return act('gbig', i);
  const f = S.items.filter(q => !q.by && !q.ord && q.t === x[0]).sort((a, b) => b.lv - a.lv)[0]; if (!m || m.t !== x[0]) { if (f) { act('take', f.id); return toast(`拿起了${WNAME[x[0]]}+${f.lv}`); } return toast(`委托要${WNAME[x[0]]}+${x[1]}，先点“打造”`); } toast(`还差一点，要强化到+${x[1]}`);
}
function nightUI(S) {
  const p = $('nightP'), a = []; 
  if (S.over) { a.push(tag('h2', '关门大吉'), tag('p', `口碑掉光了。你们一起撑到第${S.day}天，交了${S.served}单，总共赚了${S.total}金币。`)); }
  else {
    a.push(tag('h2', S.day === 10 ? '十天挑战成功！' : `第${S.day}天打烊`), tag('p', `今天赚了${S.earn}金币${S.lost ? `，走了${S.lost}位客人` : '，没有客人生气'}。现有${S.gold}金币。`));
    if (S.staff.length && crew() < 2) a.push(tag('small', S.owe ? `工钱要${wages(S)}金币，钱不够，店员明天不来。` : S.paid ? `已付店员工钱${S.paid}金币。` : '新店员明天开始上班。')); if (S.con < 0) a.push(tag('p', `今天的挑战成功，拿到${conPrize(S)}金币奖金！`));
    if (S.rv) a.push(tag('p', S.rv.won ? `比拼赢了${RIVALS[S.rv.who]}：目标${S.rv.goal}，赚了${S.earn}，另得5魔晶。` : `比拼输给了${RIVALS[S.rv.who]}：目标${S.rv.goal}，只赚了${S.earn}，口碑-1。`));
    const tb = tag('div', null, 'ntabs'); tb.append(...['今晚', '升级', '装修', '团队', '冒险', '任务'].map((t, i) => btn(t + ((i === 0 && S.pick.length) || (i === 5 && JOBS.some((_, j) => questReady(S, j))) ? '！' : ''), C.ntab === i ? 'on' : '', () => { C.ntab = i; Sfx.play('tap'); coopDom(); $('nightP').scrollTop = 0; }))); a.push(tb); const st = stars(S);
    if (C.ntab === 0) { for (const x of S.rep) a.push(repLine(x)); const sl = starLines(S); if (sl.length && (crew() > 1 || S.staff.length)) { const g = tag('div', null, 'ups'); g.append(...sl.map(([t, n, d]) => { const e = tag('div', null, 'star'); e.append(tag('b', t), tag('span', n), tag('small', d)); return e; })); a.push(tag('p', '今天的明星：'), g); } if (S.day > 1 || crew() > 1) a.push(...boxUI(S)); if (S.pick.length) { const g = tag('div', null, 'pick'); g.append(...S.pick.map(i => { const b = btn(null, 'y', () => { act('relic', i); Sfx.play('perfect'); }); b.append(tag('b', RELICS[i][0]), tag('small', RELICS[i][1])); return b; })); a.push(tag('p', '免费选一件宝物：'), g); }
    const cv = tag('div', null, 'cave'); cv.append(...S.cave.map((k, i) => { const b = btn(k ? DIGS[k] : '', k ? 'c' + k : '', () => act('dig', i)); b.disabled = !!k || S.dig < 1; b.setAttribute('aria-label', k ? DIGS[k] : `第${i + 1}块石头`); return b; })); if (S.offer.length) { const g = tag('div', null, 'pick'); g.append(...S.offer.map(i => { const b = btn(null, con(S, i) ? 'got' : '', () => { act('con', con(shop(), i) ? 0 : i + 1); Sfx.play('tap'); }); b.append(tag('b', CONS[i][0]), tag('small', CONS[i][1].replace('奖金', `${conPrize({ day: S.day + 1 })}金币`))); return b; })); a.push(tag('p', '明天的挑战，可以不选：'), g); }
    a.push(tag('p', S.dig ? `夜间挖矿，还能挖${S.dig}下：` : '矿洞挖完了，明晚再来'), cv);
    }
    if (C.ntab === 1) { a.push(tag('p', `${STARS[st]} ${'★'.repeat(st)}${'☆'.repeat(5 - st)}　每颗星收入+4%`));
    for (const [t, ids] of UP_SETS) { const u = tag('div', null, 'ups'); u.append(...ids.map(i => { const x = UPS[i], f = S.up[i] >= x.m, b = btn(null, f ? 'got' : '', () => { act('up', i); Sfx.play('good'); }); b.disabled = f || S.gold < upCost(S, i); b.append(tag('b', `${x.n} ${S.up[i]}/${x.m}`), tag('small', x.d), f ? tag('small', '已满级') : tag('span', String(upCost(S, i)), 'coin')); return b; })); a.push(tag('p', t + '：'), u); }
    }
    if (C.ntab === 1) { const u = tag('div', null, 'ups'); u.append(...BPS.map((x, i) => { const own = bp(S, i), b = btn(null, own ? 'got' : '', () => act('bp', i)), k = document.createElement('canvas'); k.className = 'bpc'; b.disabled = !!own || S.gold < x[1]; b.append(k, tag('b', WNAME[9 + i]), tag('small', `${x[0]}，单价+${Math.round(x[2] * 100)}%`), own ? tag('small', '已学会') : tag('span', String(x[1]), 'coin')); requestAnimationFrame(() => icon(k, (q, w, h) => weaponIcon(q, w, h, 9 + i, 5))); return b; })); a.push(tag('p', '图纸，学会后有新客人来下单：'), u); }
    if (C.ntab === 4) a.push(...tripUI(S)); if (C.ntab === 5) a.push(...questUI(S));
    if (C.ntab === 2) { const v = tag('div', null, 'ups'); v.append(...THEMES.map((x, i) => { const own = S.own >> i & 1, now = S.thm === i, b = btn(null, now ? 'got' : '', () => act('theme', i)), sw = tag('span', null, 'sw'); sw.style.background = `linear-gradient(${x.w} 68%,${x.e} 68% 76%,${x.f} 76%)`; b.disabled = now || (!own && S.gold < x.p); b.append(sw, tag('b', x.n), tag('small', x.d), now ? tag('small', '正在用') : own ? tag('small', '点一下换上') : tag('span', String(x.p), 'coin')); return b; })); a.push(tag('p', '买下的装修可以每晚换，正在用的才有效果：'), v);
      const d = tag('div', null, 'ups'); d.append(...DECO.map((x, i) => { const own = deco(S, i), b = btn(null, own ? 'got' : '', () => act('deco', i)); b.disabled = !!own || S.gold < x[2]; b.append(tag('b', x[0]), tag('small', x[1]), own ? tag('small', '已摆上') : tag('span', String(x[2]), 'coin')); return b; })); a.push(tag('p', '家具，买了一直摆着，效果能叠加：'), d); }
    if (C.ntab === 3) {
      a.push(tag('p', `店员 ${S.staff.length}/${STAFF_MAX}，一个人开店时来帮忙：`)); if (S.staff.length) a.push(tag('small', `每晚付工钱${wages(S)}金币，付不起第二天就不来。有朋友在时他们休息，不用付钱。`)); if (S.staff.length) { const g = tag('div', null, 'pick'); g.append(...['不用补', '补一点', '多备货'].map((t, i) => { const b = btn(null, S.stock === i ? 'got' : '', () => { act('stock', i); Sfx.play('tap'); }); b.append(tag('b', t), tag('small', i ? `低于${STOCK[i][1][0]}胚子、${STOCK[i][1][1]}铁矿、${STOCK[i][1][2]}魔晶就买` : '材料你自己买')); return b; })); a.push(tag('p', '店员帮忙补材料，花店里的金币：'), g); } const sf = tag('div', null, 'staff');
      sf.append(...STAFF.map((x, k) => {
        const h = S.staff.find(y => y.k === k), e = tag('div', null, 'st' + (h ? ' got' : '')), cn = document.createElement('canvas'), t = tag('div'), bt = tag('div', null, 'bt'); requestAnimationFrame(() => icon(cn, (q, w, H) => { q.translate(w / 2, H * .6); q.scale(H / 105, H / 105); drawHead(q, x.ch, 'ok'); }));
        t.append(tag('b', x.n + (h ? ` ${h.lv}级${rankOf(h.lv)}` : '')), tag('small', x.d), tag('small', `最高做+${topOf(k, h ? h.lv : 1)}，${paceOf(k, h ? h.lv : 1).toFixed(1)}秒一锤，工钱${x.w}`)); if (h) t.append(tag('small', h.lv < 5 ? '下一级：更快，能做更高级' : `成功率+${Math.min(25, extra(h.lv))}%，交货收入+${2 * extra(h.lv)}%，下一级再涨`));
        if (h) { const full = h.lv >= TRAIN_MAX, b = btn(full ? '已满级' : null, 'y', () => { act('train', k); Sfx.play('good'); }); if (!full) b.append('培训 ', tag('span', String(trainCost(k, h.lv)), 'coin')); b.disabled = full || S.gold < trainCost(k, h.lv); bt.append(b); if (h.lv >= 5 && !full) { let sum = 0; for (let q = 0; q < 10; q++) sum += trainCost(k, h.lv + q); const b10 = btn('连升10级', '', () => { act('train10', k); Sfx.play('good'); }); b10.disabled = S.gold < sum; b10.setAttribute('aria-label', `连升10级，花${sum}金币`); bt.append(b10); } bt.append(btn(C.fire === k ? '确定' : '解雇', '', () => { if (C.fire !== k) { C.fire = k; nightUI(shop()); return; } C.fire = null; act('fire', k); })); }
        else { const b = btn(null, 'y', () => { act('staff', k); }); b.append('雇 ', tag('span', String(x.p), 'coin')); b.disabled = S.gold < x.p || S.staff.length >= STAFF_MAX; bt.append(b); }
        e.append(cn, t, bt); return e;
      })); a.push(sf);
    const pt = tag('div', null, 'staff'); pt.append(...PETS.map((x, k) => { const l = S.pets[k], on = S.pet === k + 1, e = tag('div', null, 'st' + (on ? ' got' : '')), cn = document.createElement('canvas'), t = tag('div'), bt = tag('div', null, 'bt'); requestAnimationFrame(() => icon(cn, (q, w, H) => { q.translate(w * .54, H * .94); q.scale(H / 72, H / 72); drawPet(q, k); }));
      t.append(tag('b', x[0] + (l ? ` ${l}级` : '')), tag('small', x[1](l || 1))); const b = btn(l ? on ? '休息' : '带上' : null, l && on ? '' : 'y', () => { act('pet', k); Sfx.play('good'); }); if (!l) { b.append('领养 ', tag('span', String(x[2]), 'coin')); b.disabled = S.gold < x[2]; } bt.append(b);
      if (l) { const f = btn(l >= PET_MAX ? '已满级' : S.fed ? '明晚再喂' : null, '', () => { act('feed', k); Sfx.play('eat'); }); if (l < PET_MAX && !S.fed) f.append('喂养 ', tag('span', String(feedCost(l)), 'coin')); f.disabled = l >= PET_MAX || !!S.fed || S.gold < feedCost(l); bt.append(f); } e.append(cn, t, bt); return e; })); a.push(tag('p', '宠物，带在身边的那只有效，每晚能喂一次：'), pt);
    const hs = tag('div', null, 'ups'); hs.append(...HELP.map((x, i) => { const b = btn(null, S.hi[i] ? 'got' : '', () => { act('hire', i); Sfx.play('good'); }); b.disabled = !!S.hi[i] || S.gold < x[2]; b.append(tag('b', x[0]), tag('small', x[1]), S.hi[i] ? tag('small', '已雇') : tag('span', String(x[2]), 'coin')); return b; })); a.push(tag('p', '雇帮手，一直有效：'), hs);
    const rs = tag('div', null, 'ups'), ro = roleOf(S, Net.me); rs.append(...ROLES.map((x, i) => { const who = people().filter(p => p.id !== Net.me && roleOf(S, p.id) === i + 1).map(p => who$(p.id).nm).join('、'), b = btn(null, ro === i + 1 ? 'got' : '', () => act('role', i)); b.disabled = ro === i + 1 || S.cd['r' + Net.me] > 0; b.append(tag('b', x[0]), tag('small', x[1]), tag('small', `技能：${SKILLS[i][1]}`), tag('small', [ro === i + 1 ? '你' : '', who].filter(Boolean).join('、') || '还没人选')); return b; })); a.push(tag('p', '你的分工：'), rs);
    a.push(tag('p', `镇店神器 ${S.art[0]}级${S.art[0] < ART_MAX ? `，经验${S.art[1]}/${artNeed(S.art[0])}` : '，已满级'}`), tag('small', `现在收入+${S.art[0] * 3}%，成功率+${S.art[0]}%。白天拿着装备点“处理”，选“炼进神器”就能升级，等级越高经验越多。`)); }
  }
  if (S.rel.length && (S.over || !C.ntab)) a.push(tag('small', '已有宝物：' + S.rel.map(i => RELICS[i][0]).join('、')));
  if (S.over) { const r = tag('div', null, 'row'); r.append(btn('回主页', '', leave), btn(Net.host ? '重新开张' : '等房主重开', 'r', () => { if (Net.host) { SH = null; Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', shop: null }; onM(Net.M); } })); a.push(r); }
  else { if (Net.host) a.push(tag('small', '进度已自动保存，下次可以接着开。')); a.push(btn(`开始第${S.day + 1}天`, 'r stick', () => { if (S.pick.length) { C.ntab = 0; coopDom(); return toast('先选一件宝物'); } act('next', S.day); })); }
  p.replaceChildren(...a);
}
const repLine = ([p, ok, g, b, z, t, lv, sold]) => tag('p', `冒险队从${PLACES[p][0]}回来了：` + (ok ? `打赢了${PLACES[p][1]}，带回${g}金币、${PLACES[p][5]}铁矿、${PLACES[p][6]}魔晶${b ? `，还捡到${WNAME[8 + b]}图纸` : ''}${z ? `，找到藏品${PLACES[p][7]}` : ''}。` : `没打过${PLACES[p][1]}，${WNAME[t]}掉到+${lv}。`) + (sold ? `位置满了，${WNAME[t]}卖了${sold}金币。` : ''), 'rep');
function tripUI(S) {
  const a = [tag('p', `冒险队 ${S.trips.length}/${TRIPS}：借一件闲着的装备给他们，明天打烊带战利品回来。`), tag('small', '打赢了装备原样还你，打输了装备掉2级。')], L = lendable(S), box$ = tag('div', null, 'staff');
  box$.append(...PLACES.map((x, p) => {
    const lock = S.day < x[3], go = S.trips.find(q => q.p === p), e = tag('div', null, 'st' + (go ? ' got' : '')), cn = document.createElement('canvas'), t = tag('div'), bt = tag('div', null, 'bt'); requestAnimationFrame(() => icon(cn, (q, w, H) => { q.translate(w / 2, H * .56); q.scale(H / 80, H / 80); if (lock) q.globalAlpha = .35; drawFoe(q, p); }));
    t.append(tag('b', x[0]), tag('small', lock ? `第${x[3]}天开放` : `${x[1]}，建议+${x[2]}以上`), tag('small', `约${x[4]}金币、${x[5]}铁矿、${x[6]}魔晶`), tag('small', `藏品${x[7]}：${x[8]}${tre(S, p) ? '（已找到）' : ''}`));
    const b = btn(go ? '出发了' : '选装备', 'y', () => { C.trip = C.trip === p ? -1 : p; nightUI(shop()); }); b.disabled = lock || !!go || S.trips.length >= TRIPS; bt.append(b); e.append(cn, t, bt);
    if (C.trip === p && !b.disabled) { const g = tag('div', null, 'lend'); if (!L.length) g.append(tag('small', '没有闲着的装备。白天多敲几件，留在下面或摆在货架上。')); g.append(...L.map(i => { const q = btn(null, '', () => { C.trip = -1; act('trip', i.id * 10 + p); }), k = document.createElement('canvas'); q.append(k, tag('span', '+' + i.lv), tag('small', `胜算${tripOdds(S, p, i.lv)}%`)); q.setAttribute('aria-label', `${WNAME[i.t]}+${i.lv}，胜算${tripOdds(S, p, i.lv)}%`); requestAnimationFrame(() => icon(k, (c2, w, h) => weaponIcon(c2, w, h, i.t, i.lv))); return q; })); e.append(g); }
    return e;
  })); a.push(box$); return a;
}
function questUI(S) {
  const g = tag('div', null, 'staff'), n = S.qs.reduce((x, y) => x + y, 0); g.append(...JOBS.map((x, i) => [x, i]).sort((p, q) => questReady(S, q[1]) - questReady(S, p[1])).map(([x, i]) => {
    const k = S.qs[i], full = k > 4, v = x[1](S), to = x[2][Math.min(4, k)], ok = questReady(S, i), e = tag('div', null, 'qt' + (full ? ' got' : '')), t = tag('div'), bar = tag('div', null, 'bar'), f = tag('i'); f.style.width = Math.min(1, v / to) * 100 + '%'; bar.append(f); t.append(tag('b', x[0]), tag('small', full ? '全部完成' : `第${k + 1}级，共5级　${i === 8 ? '+' : ''}${Math.min(v, to)}/${i === 8 ? '+' : ''}${to}`), bar); e.append(t);
    if (!full) { const [au, gm] = questPay(i, k), b = btn(null, ok ? 'y' : '', () => { act('quest', i); }); b.append(tag('span', String(au), 'coin'), tag('small', ok ? '领取' : `和${gm}魔晶`)); b.disabled = !ok; e.append(b); } return e;
  })); return [tag('p', `店铺任务，已完成${n}/${JOBS.length * 5}：`), g];
}
function give(id) {
  const S = shop(), o = S?.orders.find(x => x.id === id), m = myItem(); if (!o || C.strike) return;
  if (fits(m, o)) { act('give', id); return; }
  if (o.fix) { const q = S.items.find(i => i.ord === o.id); if (!q) { if (S.items.length >= slots(S)) return toast('下面的位置满了'); act('fix', id); return toast(`收下旧${WNAME[o.t]}，修到+${o.lv}还给他。敲碎要赔20金币`); } if (!q.by) { act('take', q.id); return; } return toast(q.by === Net.me ? `还差一点，要强化到+${o.lv}` : `${who$(q.by).nm}正在修这件`); }
  if (m && !m.ord && m.t === o.t && m.lv >= o.lv && o.el) return toast(`客人要${ENCH[o.el][0]}属性，点“附魔”`);
  const r = S.items.filter(i => !i.by && !i.ord && i.t === o.t).sort((a, b) => fits(b, o) - fits(a, o) || b.lv - a.lv)[0]; if (!m || m.ord || m.t !== o.t) { if (r) { act('take', r.id); return toast(`拿起了${WNAME[o.t]}+${r.lv}`); } return toast(`客人要${WNAME[o.t]}+${o.lv}，先点“打造”`); } toast(`还差一点，要强化到+${o.lv}`);
}
function coopHit() {
  const S = shop(), m = myItem(); if (S?.foe && C && !C.strike) { act('atk', 0); C.am = T; spark(seats()[0].x, seats()[0].y - 30, 4, '#ffb52e'); Sfx.play('hit'); return; } if (C && !C.strike && m && !S.night && !S.over && m.lv < 20 && !S.fev && S[hitCost(m.lv)] < 1) { act('buy', hitCost(m.lv) === 'ore' ? 1 : 2); Sfx.play('tap'); return; } if (!C || C.strike || !m || S.night || S.over || m.lv >= 20 || (S[hitCost(m.lv)] < 1 && !S.fev)) return;
  C.strike = { t: 0, id: m.id, ty: m.t, lv: m.lv, el: m.el, hold: m.lv >= 9 ? .5 : m.lv >= 6 ? .25 : 0, hit: false }; C.strike.seq = act('hit', m.id); coopDom();
}
function coopResolve(r) {
  const s = C.strike, P = seats()[0]; C.strike = null; C.faceT = .9; const up = r[1] === 'up' || r[1] === 'crit', lv = r[2];
  if (up) { const big = lv >= 7 || r[1] === 'crit'; C.face = 'happy'; Sfx.play(big ? 'perfect' : 'good'); hitFx(P.x, P.y, big, ELEMS[tierOf(lv)].c); pops.push({ s: r[1] === 'crit' ? '连升2级' : big ? '神锤！' : ['叮！', '当！', '铛！'][rnd(3)], t: 0, big, fill: big ? '#ffe04a' : '#fff' }); Gallery.set({ items: [{ id: `${C.id}-${s.id}`, t: s.ty, lv, at: Date.now() }] }); }
  else if (r[1] === 'down') { C.face = 'hit'; Sfx.play('miss'); pops.push({ s: '退级！', t: 0, fill: '#9fd3ff', col: '#1b4fb0' }); }
  else if (r[1] === 'save') { Sfx.play('good'); pops.push({ s: '护住了！', t: 0, big: 1, fill: '#a9f0c4', col: '#157a49' }); }
  if (r[3] && up) pops.push({ s: '合击！', t: 0, big: 1, fill: '#ffb0e0', col: '#8a1860' });
  else if (r[1] === 'break') { C.face = 'ko'; C.shake = .4; Sfx.play('crack'); shards(P.x, P.y, s.ty, s.lv); pops.push({ s: '碎了！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); }
  if (r[1] !== 'no') brag(Me.record({ hits: 1, broke: r[1] === 'break' ? 1 : 0 }, [1, up && lv >= 7 ? 1 : 0, 0], up ? { t: s.ty, lv } : {}));
  coopDom();
}
// 每个人一个铁砧：自己在左边最大，伙伴在右边排开
const mates = () => [...people().filter(p => p.id !== Net.me && !gone(p.id)), ...staffOn().map(x => ({ id: 'npc' + x.k }))].slice(0, 3);
function seats() {
  const P = stagePos('cStage'), n = mates().length; if (!n) return [P]; const W = Math.min($('cStage').getBoundingClientRect().width, 760), L = P.x - W / 2, base = P.y + 88 * P.u, f = [0, .5, .4, .34][n], o = [];
  for (let i = 0; i <= n; i++) { const w = W * (i ? (1 - f) / n : f), u = Math.min(P.u * (n > 1 && i ? .82 : .95), w / 212); o.push({ ...P, u, x: L + (i ? W * f + w * (i - 1) : 0) + w / 2 + 34 * u, y: base - 88 * u }); } return o;
}
function station(P, ch, o) {
  const u = P.u, y = P.y, cur = o.cur; c.save(); c.translate(P.x - 92 * u, y + 84 * u); c.fillStyle = 'rgba(20,8,24,.4)'; c.beginPath(); c.ellipse(0, 0, 48 * u, 12 * u, 0, 0, TAU); c.fill(); c.scale(u * 1.55, u * 1.55); drawHero(c, ch, { ht: o.crown ? 0 : lookOf(o.id)[2], t: T + (o.i || 0), ang: 0, face: o.face }); c.restore(); mate(o.id, P.x - 134 * u, y + 88 * u, u * .8); if (o.crown) { c.save(); c.translate(P.x - 92 * u, y - 62 * u); c.scale(u * 1.2, u * 1.2); poly(c, '#ffcf3f', 3.5, [[-16, 6], [-20, -13], [-9, -4], [0, -18], [9, -4], [20, -13], [16, 6]]); c.restore(); }
  c.save(); c.translate(P.x, y); c.scale(u, u); drawAnvil(c); c.restore();
  if (cur) { const tr = tierOf(cur.lv), E = ELEMS[tr]; c.save(); c.translate(P.x + 4 * u + (o.wob || 0), y - 22 * u); c.scale(u, u); if (E.glow) glow(0, 0, 92 + 8 * Math.sin(T * 5), E.glow + '99'); c.translate(-58, 0); c.scale(1.35, 1.35); drawWeapon(c, cur.t, tr, o.heat || 0); c.restore();
    if (cur.el) for (let k = 0; k < 7; k++) { const q = (T * .9 + k / 7) % 1, X = P.x + (k * 37 % 120 - 56) * u, Y = y - 20 * u; c.globalAlpha = 1 - q; ell(c, ENCH[cur.el][1], 0, X + (cur.el === 3 ? (k % 2 ? 9 : -9) * Math.sin(T * 30 + k) : Math.sin(T * 4 + k) * 4) * u, Y + (cur.el === 2 ? q * 40 - 10 : -q * 55) * u, (7 - 4 * q) * u, (7 - 4 * q) * u); c.globalAlpha = 1; } }
  c.save(); c.translate(P.x - 62 * u, y - 40 * u); c.rotate(o.ham); c.scale(u * 1.25, u * 1.25); drawMallet(c, o.mallet || 0); c.restore();
}
function bubble(P, id) { const b = C.say[id]; if (!b) return; if (T - b.t > 2.6) { delete C.say[id]; return; } const s = b.s, w = s.length * 15 + 18, x = clamp(P.x - 60 * P.u, w / 2 + 6, VW - w / 2 - 6), y = P.y - 104 * P.u; box(c, '#fff', 3.5, x - w / 2, y - 15, w, 30, 13); text(c, s, x, y + 1, 15, INK, { line: 0 }); }
function mateSeat(P, p, i, S) {
  const n = who$(p.id), it = S.items.find(q => q.by === p.id), res = S.res[p.id], m = C.m[p.id] ||= { seq: res?.[0] ?? 0, t: 9, cur: it, r: '' };
  if (res && res[0] !== m.seq) { m.seq = res[0]; if (res[1] !== 'no') { m.t = 0; m.r = res[1]; m.duo = res[3]; m.hit = false; } } const live = m.t < 1.1; if (live) { m.t += dt$; if (m.t >= HIT && !m.hit) { m.hit = true; spark(P.x, P.y - 12 * P.u, 6, '#ffb52e'); if (m.r === 'break' && m.cur) { const k = parts.length; shards(P.x, P.y, m.cur.t, m.cur.lv); for (const q of parts.slice(k)) { q.s *= .6 * P.u; q.x = P.x + (q.x - P.x) * .5; q.vx *= .55; q.vy *= .6; } } } }
  const pre = m.t < HIT, cur = pre ? m.cur : it; if (!pre) m.cur = it && { t: it.t, lv: it.lv, el: it.el }; const up = m.r === 'up' || m.r === 'crit';
  station(P, n.ch, { id: p.id, mallet: malletOf(p.id), i: i + 1, crown: S.mvp === p.id, cur, ham: live ? swingAt(m.t) : -.9, heat: live && !pre ? .7 * (1.1 - m.t) : 0, face: pre ? 'angry' : live ? up ? 'happy' : m.r === 'break' ? 'ko' : 'hit' : S.boost?.by === p.id ? 'happy' : 'ok' });
  const z = Math.max(13, 17 * P.u / .7), y = P.y - 98 * P.u; if (!C.say[p.id]) { text(c, n.nm + (mates().length < 2 && S.role[p.id] ? ' ' + ROLES[S.role[p.id] - 1][0] : ''), P.x - 40 * P.u, y, Math.min(16, z), '#fff'); if (cur) text(c, '+' + cur.lv, P.x - 40 * P.u, y - 21, 22, tierOf(cur.lv) ? ELEMS[tierOf(cur.lv)].c : '#ffd23f'); }
  if (live && !pre) burst(c, P.x + 26 * P.u, P.y - 74 * P.u, 30 * Math.min(1, (m.t - HIT) * 8, (1.1 - m.t) * 8) * Math.max(.75, P.u), m.duo && up ? '合击' : { up: '叮！', crit: '神锤', down: '退级', break: '碎了', save: '护住' }[m.r] || '叮！', up ? '#ffe04a' : '#ff8d7a', -.12); bubble(P, p.id);
}
let dt$ = 0;
// 装修的摆设和飘落物，画在人物后面
function scenery(k, G) {
  if (!k) return; const A = THEMES[k].a, W = Math.min(VW, 760), L = VW / 2 - W / 2, by = G.y + 78 * G.u, u = G.u; c.save();
  if (k === 1) for (const x of [L + W * .3, L + W * .8]) { box(c, '#7a4a30', 4, x - 5, by - 130 * u, 10, 130 * u, 3); for (const [a, b, q] of [[-26, -140, 26], [22, -150, 30], [0, -172, 26]]) ell(c, A, 4, x + a * u, by + b * u, q * u, q * .8 * u); }
  if (k === 2) { c.fillStyle = '#2d7fa6'; c.fillRect(0, by - 60 * u, VW, 58 * u); c.strokeStyle = A; c.lineWidth = 3; for (let j = 0; j < 2; j++) { c.beginPath(); for (let x = 0; x <= VW; x += 12) c.lineTo(x, by - (48 - j * 22) * u + Math.sin(x * .05 + T * 2 + j) * 4); c.stroke(); } poly(c, '#fff', 4, [[L + W * .34, by - 150 * u], [L + W * .34, by - 74 * u], [L + W * .34 + 46 * u, by - 78 * u]]); poly(c, '#a5673a', 4, [[L + W * .34 - 40 * u, by - 66 * u], [L + W * .34 + 56 * u, by - 66 * u], [L + W * .34 + 38 * u, by - 44 * u], [L + W * .34 - 26 * u, by - 44 * u]]); }
  if (k === 3) for (const x of [.28, .62, .92]) { const X = L + W * x; poly(c, '#2a1210', 4, [[X - 34 * u, by], [X - 8 * u, by - 90 * u], [X + 14 * u, by - 70 * u], [X + 36 * u, by]]); glow(X, by, 50 * u, 'rgba(255,110,30,.6)'); }
  if (k === 4) for (const [x, h] of [[.24, 130], [.58, 170], [.9, 120]]) { const X = L + W * x; poly(c, '#4d6a92', 4, [[X - 80 * u, by], [X, by - h * u], [X + 80 * u, by]]); poly(c, '#fff', 0, [[X - 24 * u, by - h * .7 * u], [X, by - h * u], [X + 24 * u, by - h * .7 * u], [X + 8 * u, by - h * .76 * u], [X - 8 * u, by - h * .68 * u]]); }
  if (k === 5) for (const x of [.04, .32, .68, .96]) { const X = L + W * x; box(c, '#f3dcc0', 4, X - 12 * u, by - 190 * u, 24 * u, 190 * u, 4); box(c, '#ffcf3f', 4, X - 18 * u, by - 196 * u, 36 * u, 14 * u, 4); box(c, '#ffcf3f', 4, X - 18 * u, by - 12 * u, 36 * u, 14 * u, 4); }
  if (k === 6) for (const x of [.03, .1, .3, .36, .66, .72, .9, .97]) { const X = L + W * x; box(c, '#4f8f3a', 3.5, X - 6 * u, by - 230 * u, 12 * u, 230 * u, 3); for (const y of [50, 105, 160]) box(c, '#3a6e2a', 0, X - 7 * u, by - y * u, 14 * u, 4, 2); ell(c, '#8ccf5a', 3, X + 18 * u, by - 176 * u, 20 * u, 7 * u, -.5); }
  if (k === 7) for (const [x, q] of [[.06, '#ff7a9c'], [.33, '#7ed9c4'], [.68, '#ffd23f'], [.94, '#c9a6ff']]) { const X = L + W * x, Y = by - 130 * u, R = 27 * u; box(c, '#fff', 3.5, X - 4 * u, Y, 8 * u, 130 * u, 3); ell(c, q, 4, X, Y, R, R); c.strokeStyle = '#fff'; c.lineWidth = 4 * u; c.beginPath(); for (let a = 0; a < 11; a += .4) c.lineTo(X + Math.cos(a) * a * 2.1 * u, Y + Math.sin(a) * a * 2.1 * u); c.stroke(); }
  if (k === 8) { ell(c, '#f3f0c8', 0, L + W * .3, by - 165 * u, 26 * u, 26 * u); for (const x of [.08, .62, .93]) { const X = L + W * x; poly(c, '#201d42', 4, [[X - 30 * u, by], [X - 30 * u, by - 120 * u], [X, by - 175 * u], [X + 30 * u, by - 120 * u], [X + 30 * u, by]]); box(c, '#ffd97a', 3, X - 8 * u, by - 105 * u, 16 * u, 26 * u, 8 * u); } const X = L + W * (.5 + .36 * Math.sin(T * .5)), Y = by - (150 + 10 * Math.sin(T * 2)) * u; c.globalAlpha = .8; shape(c, '#fff', 3, q => { q.moveTo(X - 15 * u, Y + 22 * u); q.bezierCurveTo(X - 18 * u, Y - 28 * u, X + 18 * u, Y - 28 * u, X + 15 * u, Y + 22 * u); q.lineTo(X + 5 * u, Y + 14 * u); q.lineTo(X - 5 * u, Y + 22 * u); q.closePath(); }); for (const e of [-5, 5]) ell(c, INK, 0, X + e * u, Y - 2 * u, 2.5 * u, 3.5 * u); c.globalAlpha = 1; }
  if (k === 9) { ell(c, '#fff2b8', 0, L + W * .88, by - 170 * u, 24 * u, 24 * u); ell(c, THEMES[9].w, 0, L + W * .88 + 11 * u, by - 176 * u, 21 * u, 21 * u); for (let i = 0; i < 26; i++) { c.globalAlpha = .4 + .5 * Math.sin(T * 2 + i * 2) ** 2; ell(c, '#fff', 0, L + (i * 61 % 100) / 100 * W, by - (30 + i * 37 % 190) * u, 1.8, 1.8); } c.globalAlpha = 1; for (let i = 0; i < 9; i++) box(c, '#4b4090', 3, L + W * i / 8 - 4 * u, by - 46 * u, 8 * u, 46 * u, 2); box(c, '#7f6bd0', 3, L - 6, by - 52 * u, W + 12, 10 * u, 3); }
  for (let i = 0; i < 16; i++) { const v = (T * (k === 3 ? .16 : .1) + i * .618) % 1, x = L + (i * 97 % 100) / 100 * W + Math.sin(T + i) * 14, y = k === 3 || k === 2 || k === 8 ? by - v * 210 * u : by - 220 * u + v * 220 * u; c.globalAlpha = Math.min(1, v * 5, (1 - v) * 5) * .85; ell(c, A, 0, x, y, (k === 1 ? 5 : 3.5), 3.5, k === 1 ? T + i : 0); }
  c.restore();
}
// 家具：吊灯和灯笼挂上面，兵器和奖杯在墙上，其余摆两边
function furniture(S, G) {
  if (!S.deco) return; const W = Math.min(VW, 760), L = VW / 2 - W / 2, u = G.u, by = G.y + 84 * u, top = G.top; c.save();
  if (deco(S, 1)) { shape(c, '#c22f45', 3.5, k => { k.moveTo(L + 26, by + 4); k.lineTo(L + W - 26, by + 4); k.lineTo(L + W - 6, by + 22 * u); k.lineTo(L + 6, by + 22 * u); k.closePath(); }); c.strokeStyle = '#ffcf3f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(L + 22, by + 17 * u); c.lineTo(L + W - 22, by + 17 * u); c.stroke(); }
  if (deco(S, 3)) for (const s of [-1, 1]) { c.save(); c.translate(L + W * .5 + s * 4, G.y - 128 * u); c.rotate(s * .75 - Math.PI / 2); c.scale(u * .62, u * .62); c.translate(-55, 0); drawWeapon(c, s < 0 ? 0 : 2, 3); c.restore(); }
  if (deco(S, 6)) { const X = L + W * .62, Y = G.y - 112 * u; box(c, '#7a4a30', 3.5, X - 34 * u, Y, 68 * u, 8 * u, 2); for (const [x, q] of [[-20, '#ffcf3f'], [2, '#dfe6ee'], [22, '#d98a4a']]) { shape(c, q, 3, k => { k.moveTo(X + (x - 8) * u, Y - 26 * u); k.lineTo(X + (x + 8) * u, Y - 26 * u); k.quadraticCurveTo(X + (x + 7) * u, Y - 10 * u, X + x * u, Y - 9 * u); k.quadraticCurveTo(X + (x - 7) * u, Y - 10 * u, X + (x - 8) * u, Y - 26 * u); }); box(c, q, 2.5, X + (x - 5) * u, Y - 7 * u, 10 * u, 7 * u, 1); } }
  if (deco(S, 0)) for (const x of [.2, .4, .6, .8]) { const X = L + W * x + Math.sin(T * 1.4 + x * 9) * 3, Y = top + 14 * u; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(L + W * x, top - 10); c.lineTo(X, Y); c.stroke(); ell(c, '#e8372c', 3, X, Y + 9 * u, 11 * u, 10 * u); box(c, '#ffcf3f', 2, X - 5 * u, Y + 18 * u, 10 * u, 4 * u, 1); }
  if (deco(S, 5)) { const X = L + W * .5, Y = top + 20 * u; glow(X, Y + 14 * u, 60 * u, 'rgba(255,240,170,.55)'); box(c, '#ffcf3f', 3, X - 34 * u, Y, 68 * u, 7 * u, 3); for (const x of [-28, -10, 10, 28]) poly(c, '#d9f6ff', 2.5, [[X + (x - 5) * u, Y + 8 * u], [X + (x + 5) * u, Y + 8 * u], [X + x * u, Y + 24 * u]]); }
  const side = VW > 560 ? 34 : 4;
  if (deco(S, 4)) { const X = L + 14 - side * .6, Y = by + 14 * u; ell(c, '#3f9b4f', 3.5, X, Y - 62 * u, 21 * u, 26 * u); for (const [a, b] of [[-8, -70], [7, -58], [0, -78]]) ell(c, '#ffcf3f', 2, X + a * u, Y + b * u, 5 * u, 5 * u); box(c, '#7a4a30', 3, X - 4 * u, Y - 40 * u, 8 * u, 16 * u, 2); poly(c, '#c9543a', 3.5, [[X - 16 * u, Y - 26 * u], [X + 16 * u, Y - 26 * u], [X + 11 * u, Y], [X - 11 * u, Y]]); }
  if (deco(S, 7)) { const X = L + W - 18 + side * .6, Y = by + 14 * u, b = 1 + .05 * Math.sin(T * 8); box(c, '#8a5a34', 3.5, X - 18 * u, Y - 24 * u, 36 * u, 24 * u, 4); poly(c, '#ffcf3f', 3.5, [[X + 4 * u, Y - 26 * u], [X - 26 * u * b, Y - 72 * u], [X + 10 * u * b, Y - 82 * u]]); }
  if (deco(S, 2)) { const X = L + W * .5, Y = by + 26 * u; ell(c, '#ffcf3f', 3.5, X, Y - 11 * u, 21 * u, 14 * u); for (const e of [-9, 9]) { ell(c, '#ffcf3f', 3, X + e * u, Y - 25 * u, 6 * u, 6 * u); ell(c, INK, 0, X + e * u, Y - 25 * u, 2.4 * u, 2.8 * u); } ell(c, '#e08a1e', 2.5, X, Y - 7 * u, 6 * u, 6 * u); }
  c.restore();
}
function drawCoop(dt) {
  dt$ = dt; const S = shop(); decor = S ? { ...THEMES[S.thm], draw: () => scenery(S.thm, stagePos('cStage')) } : null; workshop(); const all = seats(), G = stagePos('cStage'), P = all[0], ms = mates(), u = P.u, y = P.y; if (!S || !C) { decor = null; return; } if (C.shake > 0) { C.shake -= dt; c.translate((Math.random() - .5) * 14, (Math.random() - .5) * 14); }
  furnace(ms.length ? { ...G, x: G.x - 104 * G.u } : G, S.fev ? 1.6 : S.boost ? 1.35 : 1); if (S.fev) glow(G.x, G.y, 220 * G.u, `rgba(255,150,40,${.35 + .15 * Math.sin(T * 9)})`); furniture(S, G); decor = null; C.faceT -= dt; if (C.faceT <= 0) C.face = 'ok';
  const st = C.strike, m = myItem(); let ham = -.9, heat = 0, wob = 0;
  if (st) {
    st.t += dt; const p = st.t; ham = swingAt(p); if (p >= HIT && !st.hit) { st.hit = true; Sfx.play('fire'); Sfx.play('hit'); spark(P.x, y - 12 * u, 9, '#ffb52e'); }
    if (st.hit) { heat = .85; wob = st.hold ? Math.sin(p * 70) * 3.5 : 0; }
    if (p > HIT + .1 + st.hold) { const r = S.res[Net.me]; if (r && r[0] === st.seq) { coopResolve(r); } else if (p > 5) { C.strike = null; toast('网络有点慢，再敲一次'); } }
  }
  if (S.hi[0]) { const x = ms.length ? G.x + 62 * G.u : G.x + 42 * G.u, Y = G.y + 82 * G.u; if (!ms.length) { c.save(); c.translate(x, Y); c.scale(G.u * .72, G.u * .72); drawHero(c, 5, { t: T + 2, ang: 0, face: 'happy' }); c.restore(); } }
  ms.forEach((p, i) => mateSeat(all[i + 1], p, i, S));
  const petOn = S.pet ? () => { const W = Math.min(VW, 760), z = T * .35, x = G.x + W * (.08 + .3 * Math.sin(z)); c.save(); c.translate(x, G.y + 104 * G.u); const q = Math.max(.75, G.u) * .95; c.scale(Math.cos(z) < 0 ? -q : q, q); drawPet(c, S.pet - 1, T); c.restore(); } : null;
  const cur = C.strike ? { t: C.strike.ty, lv: C.strike.lv, el: C.strike.el } : m; if (T - (C.am ?? -9) < .16) ham = .5; station(P, hero, { id: Net.me, cur, crown: S.mvp === Net.me, ham, heat, wob, face: st ? 'angry' : C.face, mallet: hammer() }); petOn?.(); drawToss(dt);
  const lx = $('cStage').getBoundingClientRect().left, tx = ms.length ? Math.max(P.x - 24 * u, lx + (phone.matches ? 60 : 104)) : P.x - 62 * u, big = ms.length ? .8 : 1;
  if (cur) { const tr = tierOf(cur.lv); text(c, '+' + cur.lv, tx, P.top + 30 * G.u, 50 * G.u * big, tr ? ELEMS[tr].c : '#fff'); text(c, ELEMS[tr].n + WNAME[cur.t], tx, P.top + 62 * G.u, 18 * Math.max(.85, G.u)); if (m && relay(m)) text(c, `${m.sm.length}人接力 价+${Math.round(relay(m) * 100)}%`, tx, P.top + 62 * G.u + 20, 15, '#a9f0c4'); }
  else if (!S.night) text(c, '点“打造”开工', tx, P.top + 40 * G.u, 24 * Math.max(.85, G.u) * big, '#ffd23f');
  bubble(P, Net.me);
  if (S.th?.k) { const x = G.x + (ms.length ? 14 : 118) * G.u, Y = G.y + 78 * G.u; for (const [a, z] of [[-50, .9], [0, 1.3], [48, .95]]) { c.save(); c.translate(x + a * G.u, Y - 60 * G.u); c.scale(G.u, G.u); flame(c, 0, 0, z, T + a); c.restore(); } const b = $('catch'), q = $('cStage').getBoundingClientRect(); b.style.transform = `translate(${clamp(x - q.left - 42, 0, q.width - 84)}px,${Y - q.top - 112}px)`; }
  else if (S.th) { const W = Math.min(VW, 480) - 90, x = G.x + Math.sin(T * 2.1) * W / 2, Y = G.y + 80 * G.u; c.save(); c.translate(x, Y); c.scale(Math.cos(T * 2.1) < 0 ? -.95 : .95, .95); drawHero(c, 4, { t: T, ang: 0, mv: true, walk: T * 14, face: 'hit' }); box(c, INK, 0, -26, -68, 52, 12, 5); for (const e of [-11, 11]) ell(c, '#fff', 0, e, -62, 5, 4); ell(c, '#a5673a', 4, -34, -30, 17, 20); c.restore(); const b = $('catch'), q = $('cStage').getBoundingClientRect(); b.style.transform = `translate(${x - q.left - 42}px,${Y - q.top - 92}px)`; }
  fx(dt); drawPops(dt, P.x + (ms.length ? 40 : 84) * u, P.top + (ms.length ? 96 : 70) * G.u, u); if (news && (news.t += dt) > 2.6) news = null; const gl = $('cGoal'), gt = news ? news.s : C.goal, gc = news ? news.bad ? 'b' : 'n' : ''; if (gl.className !== gc) gl.className = gc; if (gl.textContent !== gt) gl.textContent = gt;
  for (let i = floats.length; i--;) { const f = floats[i]; f.t += dt; if (f.t > 1.3) { floats.splice(i, 1); continue; } text(c, f.s, G.x, G.top + 60 * G.u - f.t * 50, 38, '#ffd23f'); }
  if (C.dawn != null && T - C.dawn < 2.4) { const k = Math.min(1, (T - C.dawn) * 6, (2.4 - (T - C.dawn)) * 6), h = 92 * k, Y = P.top + P.h / 2; c.fillStyle = '#ff7a1a'; c.fillRect(0, Y - h / 2, VW, h); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(-9, Y - h / 2, VW + 18, h); if (k > .8) { text(c, `第${S.day}天 ${today$(S).n}`, VW / 2, Y - 14, 30, '#fff'); text(c, today$(S).d, VW / 2, Y + 22, 18, '#ffe9b8', { line: 4, max: VW - 24 }); } }
}
/* ---------- 手机版：菜单从底部弹出，点外面关闭 ---------- */
const phone = matchMedia('(max-width:600px)'), SHEETS = ['mk', 'cSays', 'mateM', 'shMenu', 'els'], opened = () => ['shelf4', 'strip'].some(k => $(k).classList.contains('open') && !$(k).hidden) || SHEETS.some(k => !$(k).hidden);
function shutSheets() { for (const k of SHEETS) $(k).hidden = true; for (const k of ['shelf4', 'strip']) $(k).classList.remove('open'); menuId = 0; if (C) C.mm = ''; scrim(); }
const scrim = () => $('scrim').classList.toggle('on', phone.matches && screen === 'coop' && opened());
function layPhone() { shutSheets(); if (phone.matches) $('chips').append($('cSay'), $('melt')); else $('cStage').append($('melt'), $('cSay')); }
function chipsDom(S) {
  if (!phone.matches) return; const B = S.big, m = S.mer, h = myItem(), n = B ? B.need.filter(x => x[2]).length : 0, go = B ? B.need.some(x => !x[2] && S.items.some(i => !i.ord && (!i.by || i === h) && i.t === x[0] && i.lv >= x[1])) : !!m && S.gold >= m.p;
  setText('chShelf', `货架 ${spot(S, 1).length}/${SHELF}`); setText('chDeal', B ? n === B.need.length ? '委托完成' : `委托 ${n}/${B.need.length}` : m ? '商人来了' : '没有委托'); $('chDeal').disabled = !B && !m; $('chDeal').classList.toggle('go', go); if (S.night || (!B && !m)) $('strip').classList.remove('open'); if (S.night && opened()) shutSheets(); scrim();
}
const openSheet = k => { const on = $(k).classList.contains('open'); shutSheets(); if (on) return; $(k).classList.add('open'); coopSig.shelf = coopSig.strip = ''; Sfx.play('tap'); coopDom(); };   // 藏着的画布没有尺寸，打开时重画
$('chShelf').onclick = () => openSheet('shelf4'); $('chDeal').onclick = () => openSheet('strip'); $('scrim').onclick = shutSheets;
$('coop').addEventListener('click', e => { if (phone.matches && C) { if (e.target.closest('#strip button')) shutSheets(); else scrim(); } }); phone.addEventListener('change', layPhone); layPhone();
/* ---------- 按钮 ---------- */
$('goods').replaceChildren(...GOODS.map((g, i) => { const b = btn(null, '', () => { act('buy', i); Sfx.play('tap'); }), k = document.createElement('canvas'); b.append(k, tag('span'), tag('small'), tag('span', '', 'coin')); return b; }));
$('mk').replaceChildren(...WNAME.map((n, i) => { const b = btn(null, '', () => { $('mk').hidden = true; act('make', i); Sfx.play('fire'); }); b.append(document.createElement('canvas'), tag('span', n)); return b; }));
$('fev').onclick = () => act('fever', 0);
$('cMake').onclick = () => { if (shop().foe) { act('def', 0); Sfx.play('tap'); return; } const M = $('mk'); M.hidden = !M.hidden; if (M.hidden) return; const want = new Set(shop().orders.map(o => o.t)); [...M.children].forEach((b, i) => { b.hidden = !canMake(shop(), i); b.className = want.has(i) ? 'y' : ''; icon(b.firstChild, (q, w, h) => weaponIcon(q, w, h, i, 1)); }); };
$('cHit').onclick = coopHit;
$('skill').onclick = () => { const k = roleOf(shop(), Net.me); if (!k) { $('cSays').hidden = false; return; } act('skill', 0); }; $('blow').onclick = () => { act('blow', 0); Sfx.play('fire'); };
$('cSays').replaceChildren(...ROLES.map((x, i) => { const b = btn(null, '', () => { act('role', i); $('cSays').hidden = true; }); b.append(tag('b', x[0]), tag('small', x[1]), tag('small', `技能：${SKILLS[i][1]}`)); return b; }), ...CSAY.slice(0, 6).map((s, i) => btn(s, '', () => { act('say', i); $('cSays').hidden = true; }))); $('cSay').onclick = () => $('cSays').hidden = !$('cSays').hidden;
$('catch').onpointerdown = e => { e.preventDefault(); act('slap', 0); Sfx.play('hit'); }; $('catch').onkeydown = e => { if (e.key === 'Enter') act('slap', 0); };
$('els').replaceChildren(...[1, 2, 3].map(i => { const b = btn(ENCH[i][0], '', () => { $('els').hidden = true; if (shop().gem < enchCost(shop(), Net.me)) return toast(`附魔要${enchCost(shop(), Net.me)}个魔晶`); act('ench', i); }); b.style.background = ENCH[i][1]; return b; })); $('ench').onclick = () => $('els').hidden = !$('els').hidden;
$('melt').onclick = () => {   // 熔成铁矿，或者献给镇店神器
  const m = myItem(), S = shop(), M = $('shMenu'); if (!m) return; if (menuId === -1) { menuId = 0; M.hidden = true; return; } menuId = -1; M.hidden = false; const go = k => () => { menuId = 0; M.hidden = true; act(k, m.id); }, x = m.lv ** 2 + (m.el ? 5 : 0), b = btn(`炼进神器（经验+${x}）`, 'y', go('art')); b.disabled = m.lv < 1 || S.art[0] >= ART_MAX;
  const bb = mateFor(S, m), mg = btn(bb ? `合体成+${mergeTo(m, bb)}（${MERGE}魔晶）` : '合体：缺另一件', 'y mg', go('merge')); mg.disabled = !bb || S.gem < MERGE || m.lv >= 20;
  M.replaceChildren(tag('p', `${WNAME[m.t]}+${m.lv}怎么处理？神器${S.art[0]}级，经验${S.art[1]}/${artNeed(S.art[0])}`), b, btn('换3铁矿', '', go('melt')), mg, tag('small', '合体：两件同种装备，等级差不超过1，必定升1级；两个人各做的升2级。'));
};
const goodsIcons = () => GOODS.forEach((g, i) => icon($('goods').children[i].firstChild, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 34, w / 34); if (i === 0) { box(q, '#b9b2ad', 2.6, -13, -6, 26, 12, 4); box(q, '#e6dfda', 0, -9, -3, 14, 3, 1); } else if (i === 1) { poly(q, '#7d8eab', 2.6, [[-13, 6], [-8, -7], [3, -11], [12, -2], [10, 9], [-6, 11]]); poly(q, '#c3cfdf', 0, [[-7, -3], [1, -8], [3, -2], [-4, 2]]); } else drawProp(q, 2); }));
addEventListener('keydown', e => { if (screen === 'coop' && e.code === 'Space') { e.preventDefault(); if (!e.repeat) coopHit(); } });
