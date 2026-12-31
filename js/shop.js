// 合伙开店：规则部分（不碰界面）。由房主计算，其他人只发动作。成功率用 game.js 的 RATE / BREAK。
const GOODS = [{ n: '胚子', k: 'blank', p: 20, q: 1 }, { n: '铁矿', k: 'ore', p: 10, q: 5 }, { n: '魔晶', k: 'gem', p: 24, q: 3 }];
const UPS = [{ n: '熔炉', d: '成功率+3%', p: 120 }, { n: '柜台', d: '客人耐心+15%', p: 90 }, { n: '招牌', d: '收入+10%', p: 120 }, { n: '淬火槽', d: '碎裂率-15%', p: 140 }];
const UP_MAX = 5, SLOTS = 6, HEARTS = 5, CRYSTAL = 5;   // 从+5往上强化要用魔晶
const PAY = [0, 46, 52, 60, 70, 84, 120, 165, 230, 320, 440, 600, 800, 1000];   // 各等级订单的基础价
// 每天的事件：half 进货半价，more 多来客人，wea/arm 只要武器/防具，cold 成功率，pat 耐心，vip 贵客机会，crit 暴击机会，pay 收入
const DAYS = [
  { n: '平常的一天', d: '客人照常上门' }, { n: '集市日', d: '进货全部半价', half: 1 }, { n: '大客潮', d: '客人多3位，收入+20%', more: 3, pay: .2 }, { n: '比武大会', d: '客人只要武器，收入+15%', wea: 1, pay: .15 },
  { n: '出征前夜', d: '客人只要防具，收入+15%', arm: 1, pay: .15 }, { n: '下雨天', d: '炉火变弱，成功率-5%，客人耐心+30%', cold: -5, pat: .3 }, { n: '贵客日', d: '贵客特别多', vip: .4 }, { n: '神匠附体', d: '升2级的机会到25%', crit: .19 }
];
// 宝物：每两天打烊后三选一，整间店共用
const RELICS = [['招财猫', '每单多赚15金币'], ['老矿工', '每天早上送10铁矿和2魔晶'], ['幸运马蹄', '升2级的机会+10%'], ['热茶', '客人耐心+20%'], ['胚子架', '每天早上送3个胚子'], ['回收炉', '碎掉时退回6铁矿和1魔晶'], ['急救铃', '每天第一位生气的客人不扣口碑'], ['名匠印章', '新打造的装备直接+2']];
const has = (S, i) => S.rel.includes(i), today$ = S => DAYS[S.ev] || DAYS[0];
const price = (S, i) => today$(S).half ? Math.ceil(GOODS[i].p / 2) : GOODS[i].p;
const newShop = () => ({ day: 1, gold: 100, heart: HEARTS, blank: 3, ore: 12, gem: 3, up: [0, 0, 0, 0], items: [], orders: [], left: 0, next: 0, night: false, over: false, earn: 0, lost: 0, served: 0, total: 0, nid: 1, boost: null, cd: {}, res: {}, ack: {}, log: [0], ev: 0, rel: [], pick: [], combo: 0, shelf: [], vis: 9 });
const SHELF = 3, spot = (S, sell) => S.shelf.filter(i => !i.sell === !sell), retail = lv => lv < 1 ? 15 : Math.round(PAY[Math.min(lv, 12)] * .7);   // 售卖货架和展示柜各3格（sell 1/0）；散客价是订单价的七成
const fame = S => Math.min(40, S.shelf.filter(i => !i.sell).reduce((a, i) => a + i.lv, 0));   // 展示的装备，每1级让订单收入+1%
const shopRate = (S, lv, who) => Math.min(100, RATE[lv] + S.up[0] * 3 + (today$(S).cold || 0) + (S.boost && S.boost.by !== who ? 15 : 0));
const shopBreak = (S, lv) => BREAK[lv] * (1 - .15 * S.up[3]);
const hitCost = lv => lv < CRYSTAL ? 'ore' : 'gem';
const upCost = (S, i) => Math.round(UPS[i].p * (S.up[i] + 1) ** 1.3 / 10) * 10;
function openDay(S, n) {
  S.night = false; S.pick = []; let e = 0; if (S.day > 1) do e = Math.floor(Math.random() * DAYS.length); while (e === S.ev); S.ev = e;
  if (has(S, 1)) { S.ore += 10; S.gem += 2; } if (has(S, 4)) S.blank += 3;
  S.left = Math.min(26, 3 + S.day + (n - 1) * 3) + (today$(S).more || 0); S.next = 1.5; S.earn = 0; S.lost = 0; S.gold = Math.max(S.gold, 60);
}
function newOrder(S) {
  const E = today$(S), top = Math.min(12, 2 + S.day), vip = S.day > 1 && Math.random() < .13 + (E.vip || 0); let lv = 1 + Math.floor(Math.random() ** Math.max(.6, 1.2 - S.day * .05) * top); if (vip) lv = Math.min(12, lv + 1);
  const max = Math.round((55 + lv * 7) * Math.max(.3, 1.04 - .045 * S.day) * (1 + .15 * S.up[1] + (E.pat || 0) + (has(S, 3) ? .2 : 0)) * (vip ? .85 : 1));
  return { id: S.nid++, ch: Math.floor(Math.random() * 6), t: E.wea ? Math.floor(Math.random() * 6) : E.arm ? 6 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 9), lv, pay: Math.round(PAY[lv] * (vip ? 2 : 1) * (.92 + Math.random() * .16)), pat: max, max, vip: vip ? 1 : 0 };
}
function shopTick(S, dt, n) {
  if (S.night || S.over) return;
  if (S.boost && (S.boost.left -= dt) <= 0) S.boost = null;
  for (const k in S.cd) if ((S.cd[k] -= dt) <= 0) delete S.cd[k];
  for (const o of S.orders) o.pat -= dt;
  for (const o of S.orders.filter(o => o.pat <= 0)) { if (!(has(S, 6) && !S.lost)) S.heart--; S.lost++; S.combo = 0; S.log = [S.log[0] + 1, 'angry', o.ch, 0]; }
  S.orders = S.orders.filter(o => o.pat > 0);
  const sale = S.shelf.filter(i => i.sell);
  if (sale.length && (S.vis -= dt) <= 0) { const i = sale[Math.floor(Math.random() * sale.length)], pay = Math.round(retail(i.lv) * (1 + .1 * S.up[2])); S.shelf = S.shelf.filter(x => x !== i); S.gold += pay; S.earn += pay; S.total += pay; S.vis = 10 + Math.random() * 9; S.log = [S.log[0] + 1, 'retail', i.t, pay]; }
  if (S.heart <= 0) { S.heart = 0; S.over = true; return; }
  if (S.left > 0 && S.orders.length < 3 && (S.next -= dt) <= 0) { S.orders.push(newOrder(S)); S.left--; S.next = Math.max(5, 19 - S.day) / (1 + .7 * (n - 1)); }
  if (!S.left && !S.orders.length) { S.night = true; S.boost = null; if (!S.lost) S.heart = Math.min(HEARTS, S.heart + 1);
    if (S.day % 2) S.pick = RELICS.map((_, i) => i).filter(i => !has(S, i)).sort(() => Math.random() - .5).slice(0, 3); }
}
// 执行一个动作，成功返回 true；强化的结果放进 S.res[who]
function shopAct(S, who, seq, kind, arg, n) {
  const mine = S.items.find(i => i.by === who), log = (...a) => { S.log = [S.log[0] + 1, ...a]; };
  if (S.over) return false;
  if (kind === 'buy') { const g = GOODS[arg]; if (!g || S.gold < price(S, arg)) return false; S.gold -= price(S, arg); S[g.k] += g.q; return true; }
  if (kind === 'up') { if (!S.night || !UPS[arg] || S.up[arg] >= UP_MAX || S.gold < upCost(S, arg)) return false; S.gold -= upCost(S, arg); S.up[arg]++; return true; }
  if (kind === 'relic') { if (!S.night || !S.pick.includes(arg)) return false; S.rel.push(arg); S.pick = []; log('relic', who, arg); return true; }
  if (kind === 'next') { if (!S.night || arg !== S.day) return false; S.day++; openDay(S, n); return true; }
  if (kind === 'make') { if (!(arg >= 0 && arg < 9) || S.blank < 1 || S.ore < 1 || S.items.length >= SLOTS) return false; S.blank--; S.ore--; if (mine) mine.by = ''; S.items.push({ id: S.nid++, t: arg | 0, lv: has(S, 7) ? 2 : 0, by: who }); return true; }
  if (kind === 'take') { const i = S.items.find(i => i.id === arg); if (!i || (i.by && i.by !== who)) return false; if (mine) mine.by = ''; i.by = who; return true; }
  if (kind === 'hang' || kind === 'show') { const sell = kind === 'hang' ? 1 : 0; if (!mine || mine.id !== arg || spot(S, sell).length >= SHELF) return false; S.items = S.items.filter(i => i !== mine); S.shelf.push({ id: mine.id, t: mine.t, lv: mine.lv, sell }); return true; }
  if (kind === 'flip') { const i = S.shelf.find(i => i.id === arg); if (!i || spot(S, !i.sell).length >= SHELF) return false; i.sell = i.sell ? 0 : 1; return true; }
  if (kind === 'down') { const i = S.shelf.find(i => i.id === arg); if (!i || S.items.length >= SLOTS) return false; S.shelf = S.shelf.filter(x => x !== i); S.items.push({ id: i.id, t: i.t, lv: i.lv, by: '' }); return true; }
  if (kind === 'melt') { if (!mine || mine.id !== arg) return false; S.items = S.items.filter(i => i !== mine); S.ore += 3; return true; }
  if (kind === 'blow') { if (S.night || S.cd[who] || n < 2) return false; S.cd[who] = 12; S.boost = { by: who, left: 6 }; log('blow', who, 0); return true; }
  if (kind === 'give') {
    const o = S.orders.find(o => o.id === arg); if (!o || !mine || mine.t !== o.t || mine.lv < o.lv) return false;
    S.combo++; const pay = (has(S, 0) ? 15 : 0) + Math.round(o.pay * (1 + .1 * S.up[2] + (today$(S).pay || 0) + fame(S) / 100 + Math.min(.5, (S.combo - 1) * .05)) * (1 + .1 * (mine.lv - o.lv)) * (o.pat > o.max / 2 ? 1.2 : 1));
    S.gold += pay; S.earn += pay; S.total += pay; S.served++; S.items = S.items.filter(i => i !== mine); S.orders = S.orders.filter(x => x !== o); if (S.orders.length === 0) S.next = Math.min(S.next, 2.5); log('sold', who, pay); return true;
  }
  if (kind === 'hit') {
    const no = () => { S.res[who] = [seq, 'no', 0]; return false; }; if (!mine || mine.id !== arg || mine.lv >= 15) return no();
    const m = hitCost(mine.lv); if (S[m] < 1) return no(); S[m]--;
    let r = 'up'; if (Math.random() * 100 < shopRate(S, mine.lv, who)) { if (Math.random() < .06 + (today$(S).crit || 0) + (has(S, 2) ? .1 : 0) && mine.lv < 14) { r = 'crit'; mine.lv += 2; } else mine.lv++; }
    else if (Math.random() < shopBreak(S, mine.lv)) { r = 'break'; if (has(S, 5)) { S.ore += 6; S.gem++; } if (mine.lv >= 4) log('broke', who, mine.lv); S.items = S.items.filter(i => i !== mine); } else { r = 'down'; mine.lv = Math.max(0, mine.lv - 1); }
    S.res[who] = [seq, r, mine.lv]; return true;
  }
  return false;
}
// 广播用的精简版：时间取整，避免每一帧都发
const packShop = S => ({ ...S, next: Math.ceil(S.next), vis: Math.ceil(S.vis), orders: S.orders.map(o => ({ ...o, pat: Math.ceil(o.pat) })), boost: S.boost && { by: S.boost.by, left: Math.ceil(S.boost.left) }, cd: Object.fromEntries(Object.entries(S.cd).map(([k, v]) => [k, Math.ceil(v)])) });
// 收到别人广播的店铺时逐项校验
function readShop(o) {
  if (!o || typeof o !== 'object') return null; const S = newShop(), N = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v) || 0))), id = v => String(v ?? '').slice(0, 40), A = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? Object.entries(v).slice(0, 8) : [];
  for (const k of ['day', 'gold', 'blank', 'ore', 'gem', 'left', 'next', 'earn', 'lost', 'served', 'total', 'nid', 'combo', 'vis']) S[k] = N(o[k], 0, 1e8);
  S.heart = N(o.heart, 0, HEARTS); S.up = [0, 1, 2, 3].map(i => N(o.up?.[i], 0, UP_MAX)); S.ev = N(o.ev, 0, DAYS.length - 1); for (const k of ['rel', 'pick']) S[k] = [...new Set(A(o[k]).slice(0, 8).map(i => N(i, 0, 7)))]; S.night = !!o.night; S.over = !!o.over;
  S.items = A(o.items).slice(0, SLOTS).map(i => ({ id: N(i?.id, 0, 1e8), t: N(i?.t, 0, 8), lv: N(i?.lv, 0, 15), by: id(i?.by) }));
  S.shelf = A(o.shelf).slice(0, SHELF * 2).map(i => ({ id: N(i?.id, 0, 1e8), t: N(i?.t, 0, 8), lv: N(i?.lv, 0, 15), sell: i?.sell ? 1 : 0 }));
  S.orders = A(o.orders).slice(0, 3).map(i => ({ id: N(i?.id, 0, 1e8), ch: N(i?.ch, 0, 5), t: N(i?.t, 0, 8), lv: N(i?.lv, 1, 15), pay: N(i?.pay, 0, 1e6), pat: N(i?.pat, 0, 999), max: N(i?.max, 1, 999), vip: i?.vip ? 1 : 0 }));
  S.boost = o.boost ? { by: id(o.boost.by), left: N(o.boost.left, 0, 9) } : null; S.cd = Object.fromEntries(obj(o.cd).map(([k, v]) => [id(k), N(v, 0, 20)])); S.ack = Object.fromEntries(obj(o.ack).map(([k, v]) => [id(k), N(v, 0, 1e9)]));
  S.res = Object.fromEntries(obj(o.res).map(([k, v]) => [id(k), [N(v?.[0], 0, 1e9), id(v?.[1]), N(v?.[2], 0, 15)]])); S.log = [N(o.log?.[0], 0, 1e8), id(o.log?.[1]), typeof o.log?.[2] === 'string' ? id(o.log[2]) : N(o.log?.[2], 0, 8), N(o.log?.[3], 0, 1e7)]; return S;
}
