// 合伙开店：界面和联机。房主持有店铺 SH，其他人把动作放进自己的状态里，房主处理后把结果广播回来。
let SH = null, C = null, aSeq = 1, coopSig = {}, logSeen = 0, floats = [];
const isCoop = () => Net.M?.ph === 'coop', shop = () => Net.host && SH ? SH : Net.M?.shop;
const crew = () => Math.max(1, people().slice(0, 4).filter(p => !gone(p.id)).length);
const myItem = () => shop()?.items.find(i => i.by === Net.me);
const savedShop = () => { try { const s = JSON.parse(Shop.v.s || 'null'); return s && s.day > 1 ? readShop(s) : null; } catch (e) { return null; } };
const setSaved = s => Shop.set({ at: Math.max(Date.now(), Shop.v.at + 1), s: s ? JSON.stringify(s) : '' });

function startCoop(cont) {
  const old = cont && savedShop(); SH = old || newShop(); SH.items = SH.items.filter(i => !i.ord); SH.items.forEach(i => i.by = ''); Object.assign(SH, { boost: null, cd: {}, res: {}, ack: {}, orders: [] }); helpT.fill(0); openDay(SH, crew());
  const gf = Math.min(5, Profile.v.giftIn - Profile.v.giftUse); if (gf > 0) { SH.ore += gf * 5; SH.gem += gf; Profile.set({ giftUse: Profile.v.giftUse + gf }); setTimeout(() => toast(`拆了${gf}个好友礼包：铁矿+${gf * 5}，魔晶+${gf}`), 2600); }
  Net.M = { ...Net.M, id: 1 + rnd(1e6), ph: 'coop', pl: [], res: null, left: 0, tw: 0, shop: packShop(SH) }; onM(Net.M);
}
function enterCoop() {   // onM 切到开店时调用
  C = { a: [], strike: null, face: 'ok', faceT: 0, shake: 0, id: Net.M.id, day: 0, m: {}, say: {} }; F = null; coopSig = {}; logSeen = shop()?.log[0] || 0; parts.length = pops.length = floats.length = 0; $('mk').hidden = $('cSays').hidden = true; show('coop'); Sfx.play('go'); coopDom();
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
const badge = (b, i) => { if (i.el) { const x = tag('s', ENCH[i.el][0]); x.style.background = ENCH[i.el][1]; b.append(x); } else if (i.ord) { const x = tag('s', '修'); x.style.background = '#157a49'; b.append(x); } };
const once = (k, v, fn) => { const s = JSON.stringify(v); if (coopSig[k] !== s) { coopSig[k] = s; fn(); } };
function coopDom() {
  const S = shop(); if (!S || screen !== 'coop' || !C) return; const m = myItem(), hold = C.strike;
  setText('cDay', `第${S.day}天`); setText('cGold', String(S.gold)); setText('cEv', S.night ? '打烊了' : today$(S).n + (S.combo > 1 ? `，连单${S.combo}` : '')); const G = S.goal; C.goal = !G || S.night ? '' : `今日目标：${GOALS[G.k].replace('N', G.n)} ${G.got >= G.n ? '已达成' : `${G.got}/${G.n}，奖${G.pay}金币`}`; setText('cHeart', '♥'.repeat(S.heart) + '♡'.repeat(HEARTS - S.heart)); $('cHeart').setAttribute('aria-label', `口碑${S.heart}`);
  once('orders', [S.orders.map(o => [o.id, love(S, o.ch)]), S.left > 0], () => $('orders').replaceChildren(...[0, 1, 2].map(i => {
    const o = S.orders[i]; if (!o) return tag('div', S.left > 0 ? '等客人' : '空位', 'od no'); const b = btn(null, 'od', () => give(o.id)), k = document.createElement('canvas'), pay = tag('span', String(o.pay), 'coin'), bar = tag('div', null, 'bar'); bar.append(tag('i')); b.append(k, tag('span', `${o.el ? ENCH[o.el][0] : ''}${WNAME[o.t]}${o.fix ? `+${o.from}→` : ''}+${o.lv}`), pay, bar); if (o.el) { const x = tag('s', ENCH[o.el][0]); x.style.background = ENCH[o.el][1]; b.append(x); } if (o.fix) b.append(tag('em', '修理', 'fx')); const lo = love(S, o.ch); if (o.vip) b.append(tag('em', '贵客')); if (lo) b.append(tag('u', '♥' + lo)); b.setAttribute('aria-label', `客人要${o.fix ? '修理' : o.el ? ENCH[o.el][0] + '属性' : ''}${WNAME[o.t]}+${o.lv}，付${o.pay}金币`);
    requestAnimationFrame(() => icon(k, (q, w, h) => { q.save(); q.translate(w * .27, h * .62); q.scale(h / 100, h / 100); drawHead(q, o.ch, 'ok'); q.restore(); q.translate(w * .46, h * .08); weaponIcon(q, w * .56, h * .84, o.t, o.lv); })); return b;
  })));
  S.orders.forEach((o, i) => { const e = $('orders').children[i]; if (!e?.classList.contains('od')) return; const f = o.pat / o.max, ok = !hold && fits(m, o), cl = 'od' + (ok ? ' ok' : f < .3 ? ' bad' : ''); if (e.className !== cl) e.className = cl; const b = e.querySelector('.bar i'); if (b) b.style.width = f * 100 + '%'; });
  once('goods', [S.blank, S.ore, S.gem, S.gold >= price(S, 0), S.gold >= price(S, 1), S.gold >= price(S, 2), today$(S).half], () => GOODS.forEach((g, i) => { const b = $('goods').children[i]; b.children[1].textContent = `${g.n} ${S[g.k]}`; b.children[2].textContent = `+${g.q}`; b.children[3].textContent = price(S, i); b.disabled = S.gold < price(S, i); b.setAttribute('aria-label', `买${g.n}${g.q}个，花${price(S, i)}金币，现有${S[g.k]}个`); }));
  once('items', [S.items.map(i => [i.id, hold && i.id === hold.id ? hold.lv : i.lv, i.by, i.el])], () => $('rack').replaceChildren(...Array.from({ length: SLOTS }, (_, n) => {
    const i = S.items[n]; if (!i) return tag('div', null, 'slot'); const lv = hold && i.id === hold.id ? hold.lv : i.lv, mine = i.by === Net.me, b = btn(null, 'slot' + (mine ? ' on' : i.by ? ' lock' : ''), () => { if (i.by && !mine) return toast(`${info(i.by).nm}正在敲这件`); if (!mine && !C.strike) { act('take', i.id); Sfx.play('tap'); } }), k = document.createElement('canvas'); b.append(k, tag('i', '+' + lv)); badge(b, i); b.setAttribute('aria-label', `${WNAME[i.t]}+${lv}`);
    requestAnimationFrame(() => icon(k, (q, w, h) => { q.save(); weaponIcon(q, w, h, i.t, lv); q.restore(); if (i.by && !mine) { q.translate(14, 15); q.scale(.3, .3); drawHead(q, info(i.by).ch); } })); return b;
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
  if (B || mr) once('strip', [B && [B.need, B.who], mr && [mr.k, mr.p, S.gold >= mr.p]], () => {
    if (B) { const all = B.need.every(x => x[2]), t = tag('div', null, 'stT'); t.append(tag('b', BOSS[B.who] + '的委托'), all ? tag('small', '已完成') : tag('small', String(Math.round(B.pay * (1 + .1 * S.up[2]))), 'coin')); $('strip').replaceChildren(t, ...B.need.map((x, i) => { const b = btn(null, 'need' + (x[2] ? ' ok' : ''), () => giveBig(i)), k = document.createElement('canvas'); b.append(k, tag('i', x[2] ? '✓' : '+' + x[1])); b.disabled = !!x[2]; b.setAttribute('aria-label', `委托要${WNAME[x[0]]}+${x[1]}${x[2] ? '，已交' : ''}`); requestAnimationFrame(() => icon(k, (q, w, h) => weaponIcon(q, w, h, x[0], x[1]))); return b; })); }
    else { const t = tag('div', null, 'stT'), W = WARES[mr.k], b = btn(null, 'y', () => { if (mr.k === 2 && shop().items.length >= SLOTS) return toast('下面的位置满了'); act('deal', mr.k); }); t.append(tag('b', `流浪商人：${W[0]}`), tag('small', W[1])); b.append(tag('span', String(mr.p), 'coin')); b.disabled = S.gold < mr.p; $('strip').replaceChildren(t, b); }
  }); else coopSig.strip = '';
  $('catch').hidden = !S.th; if (S.th) setText('catch', `抓！${S.th.hp}`);
  const buff = [S.guard && `护符${S.guard}`, S.luck && `幸运${S.luck}锤`].filter(Boolean).join(' '); setText('cBuff', buff);
  if (!S.shelf.some(i => i.id === menuId)) { menuId = 0; $('shMenu').hidden = true; }
  const lv = hold ? hold.lv : m?.lv ?? 0, has = m || hold, full = lv >= 15, up = shopRate(S, lv, Net.me), br = Math.round((100 - up) * shopBreak(S, lv)), dn = 100 - up - br, cost = hitCost(lv), poor = has && S[cost] < 1;
  $('codds').style.visibility = has && !full ? '' : 'hidden';
  if (has) [[up, '成功'], [dn, '退级'], [br, '碎']].forEach(([v, n], i) => { const e = $('codds').children[i]; e.hidden = !v; e.style.flexGrow = Math.max(v, 16); e.style.flexBasis = '0'; if (e.textContent !== `${n}${v}%`) e.textContent = `${n}${v}%`; });
  setText('cHit', !has ? '先拿一件' : full ? '满级！'   : S.duo && S.duo.by !== Net.me && !poor ? '合击！快敲' : poor ? `缺${cost === 'ore' ? '铁矿' : '魔晶'}` : `强化到+${lv + 1}`); $('cHit').disabled = !m || !!hold || full || poor || S.night;
  setText('cMake', S.items.length >= SLOTS ? '货架满了' : S.blank < 1 ? '缺胚子' : S.ore < 1 ? '缺铁矿' : '打造'); $('cMake').disabled = S.items.length >= SLOTS || S.blank < 1 || S.ore < 1 || !!hold || S.night;
  $('melt').hidden = !m || !!hold || S.night || !!m.ord; $('ench').disabled = $('melt').hidden; if ($('ench').disabled) $('els').hidden = true; const n = crew(); $('blow').hidden = $('cSay').hidden = n < 2 || S.night; if (n < 2 || S.night) $('cSays').hidden = true; $('blow').disabled = !!S.cd[Net.me]; setText('blow', S.cd[Net.me] ? `${S.cd[Net.me] | 0}秒` : '鼓风');
  // 新的一天
  if (!S.night && C.day !== S.day) { C.day = S.day; C.dawn = T; }
  // 打烊
  const panel = S.night || S.over; $('night').hidden = !panel;
  if (panel) once('night', [S.over, S.day, S.gold, S.up, S.pick, S.rel, S.hi, S.dig, S.cave, Net.host], () => nightUI(S)); else coopSig.night = '';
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
  else if (k === 'say') { if (CSAY[v]) { C.say[w] = { s: CSAY[v], t: T }; Sfx.play('tap'); } }
  else if (k === 'goal') { news = { s: `今日目标达成，+${v}金币！`, t: 0 }; Sfx.play('perfect'); floats.push({ s: `+${v}`, t: 0 }); }
  else if (k === 'fav') { news = { s: `${HEROES[w]?.n || '客人'}成了熟客，送${v}金币和2魔晶`, t: 0 }; Sfx.play('perfect'); }
  else if (k === 'big') { news = { s: `大委托完成，+${v}金币和3魔晶！`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); C.face = 'happy'; C.faceT = 2; brag(Me.record({ big: 1 })); }
  else if (k === 'part') { news = { s: `${n}交了一件委托装备`, t: 0 }; Sfx.play('eat'); }
  else if (k === 'ench') { news = { s: `${n}附上了${ENCH[v]?.[0] || ''}属性`, t: 0 }; Sfx.play('fire'); }
  else if (k === 'dig') Sfx.play(v === 5 ? 'crack' : v === 6 ? 'win' : 'hit');
  else if (k === 'thief') { news = { s: '小偷来了！连点抓住他', t: 0, bad: 1 }; Sfx.play('hurt'); }
  else if (k === 'caught') { news = { s: `${n}抓住了小偷，赏金${v}！`, t: 0 }; Sfx.play('win'); floats.push({ s: `+${v}`, t: 0 }); brag(Me.record({ thief: 1 })); }
  else if (k === 'stole') { news = { s: `小偷偷走了${WNAME[w]}+${v}！`, t: 0, bad: 1 }; Sfx.play('ko'); } else if (k === 'purse') { news = { s: v ? `小偷摸走了${v}金币！` : '小偷空手跑了', t: 0, bad: 1 }; Sfx.play('ko'); }
  else if (k === 'mer') { news = { s: `流浪商人来了，卖${WARES[w]?.[0] || '好东西'}`, t: 0 }; Sfx.play('go'); } else if (k === 'deal') { news = { s: `${n}买了${WARES[v]?.[0] || ''}`, t: 0 }; Sfx.play('good'); }
  else if (k === 'hire') { news = { s: `${n}雇了${HELP[v]?.[0] || ''}`, t: 0 }; Sfx.play('good'); } else if (k === 'kid') Sfx.play('tap');
  else if (k === 'relic') news = { s: `${n}选了宝物：${RELICS[v]?.[0] || ''}`, t: 0 };
}
const CSAY = ['我来做这单！', '快鼓风！', '一起敲！', '帮忙买材料', '干得漂亮！', '救命啊！'];
function giveBig(i) {
  const S = shop(), x = S.big?.need[i], m = myItem(); if (!x || x[2] || C.strike) return; if (m && !m.ord && m.t === x[0] && m.lv >= x[1]) return act('gbig', i);
  const f = S.items.filter(q => !q.by && !q.ord && q.t === x[0]).sort((a, b) => b.lv - a.lv)[0]; if (!m || m.t !== x[0]) { if (f) { act('take', f.id); return toast(`拿起了${WNAME[x[0]]}+${f.lv}`); } return toast(`委托要${WNAME[x[0]]}+${x[1]}，先点“打造”`); } toast(`还差一点，要强化到+${x[1]}`);
}
function nightUI(S) {
  const p = $('nightP'), a = []; 
  if (S.over) { a.push(tag('h2', '关门大吉'), tag('p', `口碑掉光了。你们一起撑到第${S.day}天，交了${S.served}单，总共赚了${S.total}金币。`)); }
  else {
    a.push(tag('h2', S.day === 10 ? '十天挑战成功！' : `第${S.day}天打烊`), tag('p', `今天赚了${S.earn}金币${S.lost ? `，走了${S.lost}位客人` : '，没有客人生气'}。现有${S.gold}金币。`));
    if (S.pick.length) { const g = tag('div', null, 'pick'); g.append(...S.pick.map(i => { const b = btn(null, 'y', () => { act('relic', i); Sfx.play('perfect'); }); b.append(tag('b', RELICS[i][0]), tag('small', RELICS[i][1])); return b; })); a.push(tag('p', '免费选一件宝物：'), g); }
    const cv = tag('div', null, 'cave'); cv.append(...S.cave.map((k, i) => { const b = btn(k ? DIGS[k] : '', k ? 'c' + k : '', () => act('dig', i)); b.disabled = !!k || S.dig < 1; b.setAttribute('aria-label', k ? DIGS[k] : `第${i + 1}块石头`); return b; })); a.push(tag('p', S.dig ? `夜间挖矿，还能挖${S.dig}下：` : '矿洞挖完了，明晚再来'), cv);
    const u = tag('div', null, 'ups'); u.append(...UPS.map((x, i) => { const f = S.up[i] >= UP_MAX, b = btn(null, '', () => { act('up', i); Sfx.play('good'); }); b.disabled = f || S.gold < upCost(S, i); b.append(tag('b', `${x.n} ${S.up[i]}/${UP_MAX}`), tag('small', x.d), f ? tag('small', '已满级') : tag('span', String(upCost(S, i)), 'coin')); return b; })); a.push(tag('p', '升级店铺：'), u);
    const hs = tag('div', null, 'ups'); hs.append(...HELP.map((x, i) => { const b = btn(null, S.hi[i] ? 'got' : '', () => { act('hire', i); Sfx.play('good'); }); b.disabled = !!S.hi[i] || S.gold < x[2]; b.append(tag('b', x[0]), tag('small', x[1]), S.hi[i] ? tag('small', '已雇') : tag('span', String(x[2]), 'coin')); return b; })); a.push(tag('p', '雇帮手，一直有效：'), hs);
  }
  if (S.rel.length) a.push(tag('small', '已有宝物：' + S.rel.map(i => RELICS[i][0]).join('、')));
  if (S.over) { const r = tag('div', null, 'row'); r.append(btn('回主页', '', leave), btn(Net.host ? '重新开张' : '等房主重开', 'r', () => { if (Net.host) { SH = null; Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', shop: null }; onM(Net.M); } })); a.push(r); }
  else { if (Net.host) a.push(tag('small', '进度已自动保存，下次可以接着开。')); a.push(btn(`开始第${S.day + 1}天`, 'r stick', () => { if (S.pick.length) return toast('先选一件宝物'); act('next', S.day); })); }
  p.replaceChildren(...a);
}
function give(id) {
  const S = shop(), o = S?.orders.find(x => x.id === id), m = myItem(); if (!o || C.strike) return;
  if (fits(m, o)) { act('give', id); return; }
  if (o.fix) { const q = S.items.find(i => i.ord === o.id); if (!q) { if (S.items.length >= SLOTS) return toast('下面的位置满了'); act('fix', id); return toast(`收下旧${WNAME[o.t]}，修到+${o.lv}还给他。敲碎要赔20金币`); } if (!q.by) { act('take', q.id); return; } return toast(q.by === Net.me ? `还差一点，要强化到+${o.lv}` : `${info(q.by).nm}正在修这件`); }
  if (m && !m.ord && m.t === o.t && m.lv >= o.lv && o.el) return toast(`客人要${ENCH[o.el][0]}属性，点“附魔”`);
  const r = S.items.filter(i => !i.by && !i.ord && i.t === o.t).sort((a, b) => fits(b, o) - fits(a, o) || b.lv - a.lv)[0]; if (!m || m.ord || m.t !== o.t) { if (r) { act('take', r.id); return toast(`拿起了${WNAME[o.t]}+${r.lv}`); } return toast(`客人要${WNAME[o.t]}+${o.lv}，先点“打造”`); } toast(`还差一点，要强化到+${o.lv}`);
}
function coopHit() {
  const S = shop(), m = myItem(); if (!C || C.strike || !m || S.night || S.over || m.lv >= 15 || S[hitCost(m.lv)] < 1) return;
  C.strike = { t: 0, id: m.id, ty: m.t, lv: m.lv, el: m.el, hold: m.lv >= 9 ? .5 : m.lv >= 6 ? .25 : 0, hit: false }; C.strike.seq = act('hit', m.id); coopDom();
}
function coopResolve(r) {
  const s = C.strike, P = seats()[0]; C.strike = null; C.faceT = .9; const up = r[1] === 'up' || r[1] === 'crit', lv = r[2];
  if (up) { const big = lv >= 7 || r[1] === 'crit'; C.face = 'happy'; Sfx.play(big ? 'perfect' : 'good'); spark(P.x, P.y, big ? 34 : 14, ELEMS[tierOf(lv)].c); pops.push({ s: r[1] === 'crit' ? '连升2级' : big ? '神锤！' : ['叮！', '当！', '铛！'][rnd(3)], t: 0, big, fill: big ? '#ffe04a' : '#fff' }); Gallery.set({ items: [{ id: `${C.id}-${s.id}`, t: s.ty, lv, at: Date.now() }] }); }
  else if (r[1] === 'down') { C.face = 'hit'; Sfx.play('miss'); pops.push({ s: '退级！', t: 0, fill: '#9fd3ff', col: '#1b4fb0' }); }
  else if (r[1] === 'save') { Sfx.play('good'); pops.push({ s: '护住了！', t: 0, big: 1, fill: '#a9f0c4', col: '#157a49' }); }
  if (r[3] && up) pops.push({ s: '合击！', t: 0, big: 1, fill: '#ffb0e0', col: '#8a1860' });
  else if (r[1] === 'break') { C.face = 'ko'; C.shake = .4; Sfx.play('crack'); shards(P.x, P.y, s.ty, s.lv); pops.push({ s: '碎了！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); }
  if (r[1] !== 'no') brag(Me.record({ hits: 1, broke: r[1] === 'break' ? 1 : 0 }, [1, up && lv >= 7 ? 1 : 0, 0], up ? { t: s.ty, lv } : {}));
  coopDom();
}
// 每个人一个铁砧：自己在左边最大，伙伴在右边排开
const mates = () => people().filter(p => p.id !== Net.me && !gone(p.id)).slice(0, 3);
function seats() {
  const P = stagePos('cStage'), n = mates().length; if (!n) return [P]; const W = Math.min($('cStage').getBoundingClientRect().width, 760), L = P.x - W / 2, base = P.y + 88 * P.u, f = [0, .5, .4, .34][n], o = [];
  for (let i = 0; i <= n; i++) { const w = W * (i ? (1 - f) / n : f), u = Math.min(P.u * (n > 1 && i ? .82 : .95), w / 212); o.push({ ...P, u, x: L + (i ? W * f + w * (i - 1) : 0) + w / 2 + 34 * u, y: base - 88 * u }); } return o;
}
function station(P, ch, o) {
  const u = P.u, y = P.y, cur = o.cur; c.save(); c.translate(P.x - 92 * u, y + 84 * u); c.fillStyle = 'rgba(20,8,24,.4)'; c.beginPath(); c.ellipse(0, 0, 48 * u, 12 * u, 0, 0, TAU); c.fill(); c.scale(u * 1.55, u * 1.55); drawHero(c, ch, { t: T + (o.i || 0), ang: 0, face: o.face }); c.restore();
  c.save(); c.translate(P.x, y); c.scale(u, u); drawAnvil(c); c.restore();
  if (cur) { const tr = tierOf(cur.lv), E = ELEMS[tr]; c.save(); c.translate(P.x + 4 * u + (o.wob || 0), y - 22 * u); c.scale(u, u); if (E.glow) glow(0, 0, 92 + 8 * Math.sin(T * 5), E.glow + '99'); c.translate(-58, 0); c.scale(1.35, 1.35); drawWeapon(c, cur.t, tr, o.heat || 0); c.restore();
    if (cur.el) for (let k = 0; k < 7; k++) { const q = (T * .9 + k / 7) % 1, X = P.x + (k * 37 % 120 - 56) * u, Y = y - 20 * u; c.globalAlpha = 1 - q; ell(c, ENCH[cur.el][1], 0, X + (cur.el === 3 ? (k % 2 ? 9 : -9) * Math.sin(T * 30 + k) : Math.sin(T * 4 + k) * 4) * u, Y + (cur.el === 2 ? q * 40 - 10 : -q * 55) * u, (7 - 4 * q) * u, (7 - 4 * q) * u); c.globalAlpha = 1; } }
  c.save(); c.translate(P.x - 62 * u, y - 40 * u); c.rotate(o.ham); c.scale(u * 1.25, u * 1.25); drawMallet(c, o.mallet || 0); c.restore();
}
function bubble(P, id) { const b = C.say[id]; if (!b) return; if (T - b.t > 2.6) { delete C.say[id]; return; } const s = b.s, w = s.length * 15 + 18, x = clamp(P.x - 60 * P.u, w / 2 + 6, VW - w / 2 - 6), y = P.y - 104 * P.u; box(c, '#fff', 3.5, x - w / 2, y - 15, w, 30, 13); text(c, s, x, y + 1, 15, INK, { line: 0 }); }
function mateSeat(P, p, i, S) {
  const n = info(p.id), it = S.items.find(q => q.by === p.id), res = S.res[p.id], m = C.m[p.id] ||= { seq: res?.[0] ?? 0, t: 9, cur: it, r: '' };
  if (res && res[0] !== m.seq) { m.seq = res[0]; if (res[1] !== 'no') { m.t = 0; m.r = res[1]; m.duo = res[3]; m.hit = false; } } const live = m.t < 1.1; if (live) { m.t += dt$; if (m.t >= HIT && !m.hit) { m.hit = true; spark(P.x, P.y - 12 * P.u, 6, '#ffb52e'); if (m.r === 'break' && m.cur) { const k = parts.length; shards(P.x, P.y, m.cur.t, m.cur.lv); for (const q of parts.slice(k)) { q.s *= .6 * P.u; q.x = P.x + (q.x - P.x) * .5; q.vx *= .55; q.vy *= .6; } } } }
  const pre = m.t < HIT, cur = pre ? m.cur : it; if (!pre) m.cur = it && { t: it.t, lv: it.lv, el: it.el }; const up = m.r === 'up' || m.r === 'crit';
  station(P, n.ch, { i: i + 1, cur, ham: live ? swingAt(m.t) : -.9, heat: live && !pre ? .7 * (1.1 - m.t) : 0, face: pre ? 'angry' : live ? up ? 'happy' : m.r === 'break' ? 'ko' : 'hit' : S.boost?.by === p.id ? 'happy' : 'ok' });
  const z = Math.max(13, 17 * P.u / .7), y = P.y - 98 * P.u; if (!C.say[p.id]) { text(c, n.nm, P.x - 40 * P.u, y, Math.min(16, z), '#fff'); if (cur) text(c, '+' + cur.lv, P.x - 40 * P.u, y - 21, 22, tierOf(cur.lv) ? ELEMS[tierOf(cur.lv)].c : '#ffd23f'); }
  if (live && !pre) burst(c, P.x + 26 * P.u, P.y - 74 * P.u, 30 * Math.min(1, (m.t - HIT) * 8, (1.1 - m.t) * 8) * Math.max(.75, P.u), m.duo && up ? '合击' : { up: '叮！', crit: '神锤', down: '退级', break: '碎了', save: '护住' }[m.r] || '叮！', up ? '#ffe04a' : '#ff8d7a', -.12); bubble(P, p.id);
}
let dt$ = 0;
function drawCoop(dt) {
  dt$ = dt; workshop(); const S = shop(), all = seats(), G = stagePos('cStage'), P = all[0], ms = mates(), u = P.u, y = P.y; if (!S || !C) return; if (C.shake > 0) { C.shake -= dt; c.translate((Math.random() - .5) * 14, (Math.random() - .5) * 14); }
  furnace(ms.length ? { ...G, x: G.x - 104 * G.u } : G, S.boost ? 1.35 : 1); C.faceT -= dt; if (C.faceT <= 0) C.face = 'ok';
  const st = C.strike, m = myItem(); let ham = -.9, heat = 0, wob = 0;
  if (st) {
    st.t += dt; const p = st.t; ham = swingAt(p); if (p >= HIT && !st.hit) { st.hit = true; Sfx.play('fire'); Sfx.play('hit'); spark(P.x, y - 12 * u, 9, '#ffb52e'); }
    if (st.hit) { heat = .85; wob = st.hold ? Math.sin(p * 70) * 3.5 : 0; }
    if (p > HIT + .1 + st.hold) { const r = S.res[Net.me]; if (r && r[0] === st.seq) { coopResolve(r); } else if (p > 5) { C.strike = null; toast('网络有点慢，再敲一次'); } }
  }
  if (S.hi[0]) { const x = ms.length ? G.x + 62 * G.u : G.x + 42 * G.u, Y = G.y + 82 * G.u; if (!ms.length) { c.save(); c.translate(x, Y); c.scale(G.u * .72, G.u * .72); drawHero(c, 5, { t: T + 2, ang: 0, face: 'happy' }); c.restore(); } }
  ms.forEach((p, i) => mateSeat(all[i + 1], p, i, S));
  const cur = C.strike ? { t: C.strike.ty, lv: C.strike.lv, el: C.strike.el } : m; station(P, hero, { cur, ham, heat, wob, face: st ? 'angry' : C.face, mallet: hammer() });
  const lx = $('cStage').getBoundingClientRect().left, tx = ms.length ? Math.max(P.x - 24 * u, lx + 104) : P.x - 62 * u, big = ms.length ? .8 : 1;
  if (cur) { const tr = tierOf(cur.lv); text(c, '+' + cur.lv, tx, P.top + 30 * G.u, 50 * G.u * big, tr ? ELEMS[tr].c : '#fff'); text(c, ELEMS[tr].n + WNAME[cur.t], tx, P.top + 62 * G.u, 18 * Math.max(.85, G.u)); }
  else if (!S.night) text(c, '点“打造”开工', tx, P.top + 40 * G.u, 24 * Math.max(.85, G.u) * big, '#ffd23f');
  bubble(P, Net.me);
  if (S.th) { const W = Math.min(VW, 480) - 90, x = G.x + Math.sin(T * 2.1) * W / 2, Y = G.y + 80 * G.u; c.save(); c.translate(x, Y); c.scale(Math.cos(T * 2.1) < 0 ? -.95 : .95, .95); drawHero(c, 4, { t: T, ang: 0, mv: true, walk: T * 14, face: 'hit' }); box(c, INK, 0, -26, -68, 52, 12, 5); for (const e of [-11, 11]) ell(c, '#fff', 0, e, -62, 5, 4); ell(c, '#a5673a', 4, -34, -30, 17, 20); c.restore(); const b = $('catch'), q = $('cStage').getBoundingClientRect(); b.style.transform = `translate(${x - q.left - 42}px,${Y - q.top - 92}px)`; }
  fx(dt); drawPops(dt, P.x + (ms.length ? 40 : 84) * u, P.top + (ms.length ? 96 : 70) * G.u, u); if (news && (news.t += dt) > 2.6) news = null; const gl = $('cGoal'), gt = news ? news.s : C.goal, gc = news ? news.bad ? 'b' : 'n' : ''; if (gl.className !== gc) gl.className = gc; if (gl.textContent !== gt) gl.textContent = gt;
  for (let i = floats.length; i--;) { const f = floats[i]; f.t += dt; if (f.t > 1.3) { floats.splice(i, 1); continue; } text(c, f.s, G.x, G.top + 60 * G.u - f.t * 50, 38, '#ffd23f'); }
  if (C.dawn != null && T - C.dawn < 2.4) { const k = Math.min(1, (T - C.dawn) * 6, (2.4 - (T - C.dawn)) * 6), h = 92 * k, Y = P.top + P.h / 2; c.fillStyle = '#ff7a1a'; c.fillRect(0, Y - h / 2, VW, h); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(-9, Y - h / 2, VW + 18, h); if (k > .8) { text(c, `第${S.day}天 ${today$(S).n}`, VW / 2, Y - 14, 30, '#fff'); text(c, today$(S).d, VW / 2, Y + 22, 18, '#ffe9b8', { line: 4, max: VW - 24 }); } }
}
/* ---------- 按钮 ---------- */
$('goods').replaceChildren(...GOODS.map((g, i) => { const b = btn(null, '', () => { act('buy', i); Sfx.play('tap'); }), k = document.createElement('canvas'); b.append(k, tag('span'), tag('small'), tag('span', '', 'coin')); return b; }));
$('mk').replaceChildren(...WNAME.map((n, i) => { const b = btn(null, '', () => { $('mk').hidden = true; act('make', i); Sfx.play('fire'); }); b.append(document.createElement('canvas'), tag('span', n)); return b; }));
$('cMake').onclick = () => { const M = $('mk'); M.hidden = !M.hidden; if (M.hidden) return; const want = new Set(shop().orders.map(o => o.t)); [...M.children].forEach((b, i) => { b.className = want.has(i) ? 'y' : ''; icon(b.firstChild, (q, w, h) => weaponIcon(q, w, h, i, 1)); }); };
$('cHit').onclick = coopHit; $('blow').onclick = () => { act('blow', 0); Sfx.play('fire'); };
$('cSays').replaceChildren(...CSAY.map((s, i) => btn(s, '', () => { act('say', i); $('cSays').hidden = true; }))); $('cSay').onclick = () => $('cSays').hidden = !$('cSays').hidden;
$('catch').onpointerdown = e => { e.preventDefault(); act('slap', 0); Sfx.play('hit'); }; $('catch').onkeydown = e => { if (e.key === 'Enter') act('slap', 0); };
$('els').replaceChildren(...[1, 2, 3].map(i => { const b = btn(ENCH[i][0], '', () => { $('els').hidden = true; if (shop().gem < ENCH_COST) return toast(`附魔要${ENCH_COST}个魔晶`); act('ench', i); }); b.style.background = ENCH[i][1]; return b; })); $('ench').onclick = () => $('els').hidden = !$('els').hidden;
let meltT = 0; $('melt').onclick = () => { const m = myItem(); if (!m) return; if (Date.now() - meltT > 2500) { meltT = Date.now(); return toast('再点一次熔掉，换3个铁矿'); } meltT = 0; act('melt', m.id); };
const goodsIcons = () => GOODS.forEach((g, i) => icon($('goods').children[i].firstChild, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 34, w / 34); if (i === 0) { box(q, '#b9b2ad', 2.6, -13, -6, 26, 12, 4); box(q, '#e6dfda', 0, -9, -3, 14, 3, 1); } else if (i === 1) { poly(q, '#7d8eab', 2.6, [[-13, 6], [-8, -7], [3, -11], [12, -2], [10, 9], [-6, 11]]); poly(q, '#c3cfdf', 0, [[-7, -3], [1, -8], [3, -2], [-4, 2]]); } else drawProp(q, 2); }));
addEventListener('keydown', e => { if (screen === 'coop' && e.code === 'Space') { e.preventDefault(); if (!e.repeat) coopHit(); } });
