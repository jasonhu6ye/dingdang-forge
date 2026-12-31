// 合伙开店：规则部分（不碰界面）。由房主计算，其他人只发动作。成功率用 game.js 的 RATE / BREAK。
const GOODS = [{ n: '胚子', k: 'blank', p: 20, q: 1 }, { n: '铁矿', k: 'ore', p: 10, q: 5 }, { n: '魔晶', k: 'gem', p: 24, q: 3 }];
const UPS = [{ n: '熔炉', d: '成功率+3%', p: 120 }, { n: '柜台', d: '客人耐心+15%', p: 90 }, { n: '招牌', d: '收入+10%', p: 120 }, { n: '淬火槽', d: '碎裂率-15%', p: 140 }];
const UP_MAX = 5, SLOTS = 6, HEARTS = 5, CRYSTAL = 5;   // 从+5往上强化要用魔晶
const PAY = [0, 46, 52, 60, 70, 84, 120, 165, 230, 320, 440, 600, 800, 1000];   // 各等级订单的基础价
// 每天的事件：half 进货半价，more 多来客人，wea/arm 只要武器/防具，cold 成功率，pat 耐心，vip 贵客机会，crit 暴击机会，pay 收入
const DAYS = [
  { n: '平常的一天', d: '客人照常上门' }, { n: '集市日', d: '进货全部半价', half: 1 }, { n: '大客潮', d: '客人多3位，收入+20%', more: 3, pay: .2 }, { n: '比武大会', d: '客人只要武器，收入+15%', wea: 1, pay: .15 },
  { n: '出征前夜', d: '客人只要防具，收入+15%', arm: 1, pay: .15 }, { n: '下雨天', d: '炉火变弱，成功率-5%，客人耐心+30%', cold: -5, pat: .3 }, { n: '贵客日', d: '贵客特别多', vip: .4 }, { n: '神匠附体', d: '升2级的机会到25%', crit: .19 },
  { n: '赶集人潮', d: '散客来得快一倍，货架快挂满', walk: 1 }, { n: '大丰收', d: '每交一单，送2个铁矿', bounty: 1 }, { n: '挑剔日', d: '客人要求高1级，收入+30%', hard: 1, pay: .3 },
  { n: '庙会', d: '客人赶时间，耐心-20%，收入+35%', pat: -.2, pay: .35 }, { n: '小偷出没', d: '小偷一定会来，抓到赏金翻倍', thief: 1 }, { n: '淬火吉日', d: '碎裂率减半', soft: 1 }
];
// 宝物：每两天打烊后三选一，整间店共用
const RELICS = [['招财猫', '每单多赚15金币'], ['老矿工', '每天早上送10铁矿和2魔晶'], ['幸运马蹄', '升2级的机会+10%'], ['热茶', '客人耐心+20%'], ['胚子架', '每天早上送3个胚子'], ['回收炉', '碎掉时退回6铁矿和1魔晶'], ['急救铃', '每天第一位生气的客人不扣口碑'], ['名匠印章', '新打造的装备直接+2'], ['铜算盘', '散客多付30%'], ['大风箱', '鼓风多吹5秒'], ['省料锤', '强化有20%机会不花材料'], ['红灯笼', '每天多来2位客人'], ['聚宝盆', '每天早上金币+8%，最多150'], ['护身玉', '每天早上送1张护符']];
// 帮手：雇一次就一直在店里干活
const HELP = [['小学徒', '自动把空闲装备敲到+4', 260], ['矿工', '一直挖铁矿，偶尔挖到魔晶', 200], ['跑堂', '客人耐心掉得慢15%', 220], ['镖师', '小偷不敢来，散客多30%', 240]];
// 流浪商人的货
const WARES = [['护符', '下次碎掉时保住装备', 70], ['幸运石', '接下来3锤成功率+20%', 60], ['神秘半成品', '一件+4到+6的随机装备', 90], ['材料大包', '2胚子、10铁矿、3魔晶', 55], ['招牌点心', '口碑恢复1点', 80]];
const BOSS = ['将军', '国王', '龙骑士', '老侠客', '船长', '公主'], GOALS = ['交出N单', '敲出一件+N', '连单达到N', '散客买走N件'];
// 附魔：给手里的装备加属性，有的客人指定要；修理单：客人带来自己的旧装备，敲到要求再还给他
const ENCH = [null, ['火', '#ff5a2c'], ['冰', '#35b6ff'], ['雷', '#b45cff']], ENCH_COST = 2;
const fits = (m, o) => !!m && m.lv >= o.lv && (o.fix ? m.ord === o.id : !m.ord && m.t === o.t && (!o.el || m.el === o.el));
// 夜间挖矿：打烊后大家一起挖，挖到什么随机。0没挖 1铁矿 2魔晶 3金币 4胚子 5塌方 6宝箱
const DIGS = ['', '铁矿3', '魔晶2', '金币', '胚子', '塌方', '宝箱'], CELLS = 12;
const KEEP = 3, love = (S, ch) => Math.min(5, Math.floor(S.fav[ch] / KEEP));   // 熟客：同一位客人每交3单好感+1
const has = (S, i) => S.rel.includes(i), today$ = S => DAYS[S.ev] || DAYS[0];
const price = (S, i) => today$(S).half ? Math.ceil(GOODS[i].p / 2) : GOODS[i].p;
const newShop = () => ({ day: 1, gold: 100, heart: HEARTS, blank: 3, ore: 12, gem: 3, up: [0, 0, 0, 0], items: [], orders: [], left: 0, next: 0, night: false, over: false, earn: 0, lost: 0, served: 0, total: 0, nid: 1, boost: null, cd: {}, res: {}, ack: {}, log: [0], ev: 0, rel: [], pick: [], combo: 0, shelf: [], vis: 9, hi: [0, 0, 0, 0], fav: [0, 0, 0, 0, 0, 0], big: null, mer: null, th: null, pl: [-1, -1], goal: null, guard: 0, luck: 0, duo: null, dig: 0, cave: [] });
const SHELF = 3, spot = (S, sell) => S.shelf.filter(i => !i.sell === !sell), retail = lv => lv < 1 ? 15 : Math.round(PAY[Math.min(lv, 12)] * .7);   // 售卖货架和展示柜各3格（sell 1/0）；散客价是订单价的七成
const sellFor = (S, lv, el) => Math.round(retail(lv) * (1 + (el ? .2 : 0) + .1 * S.up[2] + (has(S, 8) ? .3 : 0)));
const fame = S => Math.min(40, S.shelf.filter(i => !i.sell).reduce((a, i) => a + i.lv, 0));   // 展示的装备，每1级让订单收入+1%
const shopRate = (S, lv, who) => Math.min(100, RATE[lv] + S.up[0] * 3 + (today$(S).cold || 0) + (S.boost && S.boost.by !== who ? 15 : 0) + (S.luck > 0 ? 20 : 0) + (S.duo && S.duo.by !== who ? 12 : 0));
const shopBreak = (S, lv) => BREAK[lv] * (1 - .15 * S.up[3]) * (today$(S).soft ? .5 : 1);
const hitCost = lv => lv < CRYSTAL ? 'ore' : 'gem';
const upCost = (S, i) => Math.round(UPS[i].p * (S.up[i] + 1) ** 1.3 / 10) * 10;
function openDay(S, n) {
  S.night = false; S.pick = []; let e = 0; if (S.day > 1) do e = Math.floor(Math.random() * DAYS.length); while (e === S.ev); S.ev = e;
  if (has(S, 1)) { S.ore += 10; S.gem += 2; } if (has(S, 4)) S.blank += 3; if (has(S, 12)) S.gold += Math.min(150, Math.floor(S.gold * .08)); if (has(S, 13)) S.guard++;
  S.left = Math.min(26, 3 + S.day + (n - 1) * 3) + (today$(S).more || 0) + (has(S, 11) ? 2 : 0); S.next = 1.5; S.earn = 0; S.lost = 0; S.gold = Math.max(S.gold, 60);
  const R = k => Math.floor(Math.random() * k), D = S.day; S.mer = S.th = S.duo = S.big = null;
  if (D % 3 === 0) { const arm = R(2), ts = (arm ? [6, 7, 8] : [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5).slice(0, 3)), lv = Math.min(10, 2 + Math.floor(D / 2)), need = ts.map((t, i) => [t, Math.min(11, lv + (i === 2 ? 1 : 0)), 0]); S.big = { ch: R(6), who: R(BOSS.length), need, pay: Math.round(need.reduce((a, x) => a + PAY[x[1]], 0) * 1.7), left: 30 }; }
  const thief = !S.hi[3] && D > 1 && (today$(S).thief || Math.random() < .4); S.pl = [thief ? Math.floor(S.left / 2) : -1, D > 1 && !S.big && Math.random() < .75 ? Math.floor(S.left / 3) : -1];
  const k = R(4), g = [Math.max(2, Math.floor(S.left * .8)), Math.min(10, 3 + Math.ceil(D / 2)), Math.min(8, 3 + Math.floor(D / 3)), 1 + (D > 4 ? 1 : 0)][k]; S.goal = { k, n: g, got: 0, pay: 40 + D * 15 };
}
function goalUp(S, k, v, add) {   // 今日目标的进度，达成当场发奖
  const g = S.goal; if (!g || g.k !== k || g.got >= g.n) return; g.got = add ? g.got + v : Math.max(g.got, v); if (g.got >= g.n) { g.got = g.n; S.gold += g.pay; S.earn += g.pay; S.total += g.pay; S.log = [S.log[0] + 1, 'goal', g.k, g.pay]; }
}
const helpT = [0, 0, 0];
function newOrder(S, n = 1) {
  const E = today$(S), top = Math.min(12, 2 + S.day), vip = S.day > 1 && Math.random() < .13 + (E.vip || 0); let lv = 1 + Math.floor(Math.random() ** Math.max(.6, 1.2 - S.day * .05) * top); if (vip) lv = Math.min(12, lv + 1);
  if (E.hard) lv = Math.min(12, lv + 1);
  const fix = S.day > 1 && !vip && lv > 2 && Math.random() < .2 ? 1 : 0, el = !fix && S.day > 1 && Math.random() < .35 ? 1 + Math.floor(Math.random() * 3) : 0;
  const ch = Math.floor(Math.random() * 6), max = Math.round((55 + lv * 7) * Math.max(.24, 1.04 - .045 * S.day) * (1 - .07 * (n - 1)) * (1 + .15 * S.up[1] + (E.pat || 0) + (has(S, 3) ? .2 : 0) + love(S, ch) * .04) * (vip ? .85 : 1));
  return { id: S.nid++, ch, t: E.wea ? Math.floor(Math.random() * 6) : E.arm ? 6 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 9), lv, el, fix, from: fix ? Math.max(1, lv - 2 - Math.floor(Math.random() * 2)) : 0, pay: Math.round(PAY[lv] * (vip ? 2 : 1) * (el ? 1.3 : 1) * (fix ? .85 : 1) * (.92 + Math.random() * .16)), pat: max, max, vip: vip ? 1 : 0 };
}
function shopTick(S, dt, n) {
  if (S.night || S.over) return;
  if (S.boost && (S.boost.left -= dt) <= 0) S.boost = null;
  for (const k in S.cd) if ((S.cd[k] -= dt) <= 0) delete S.cd[k];
  if (S.duo && (S.duo.left -= dt) <= 0) S.duo = null;
  if (S.hi[0] && (helpT[0] += dt) > 7) { helpT[0] = 0; const i = S.items.find(i => !i.by && i.lv < 4); if (i && S.ore > 0) { S.ore--; i.lv++; S.log = [S.log[0] + 1, 'kid', i.t, i.lv]; } }
  if (S.hi[1] && (helpT[1] += dt) > 10) { helpT[1] = 0; if (++helpT[2] % 6) S.ore++; else S.gem++; }
  if (S.mer && (S.mer.left -= dt) <= 0) S.mer = null;
  if (S.left === S.pl[1] && !S.mer) { S.pl[1] = -1; const k = Math.floor(Math.random() * (S.heart < HEARTS ? 5 : 4)); S.mer = { k, p: Math.round(WARES[k][2] * (1 + S.day * .05)), left: 30 }; S.log = [S.log[0] + 1, 'mer', k, 0]; }
  if (S.left === S.pl[0] && !S.th) { S.pl[0] = -1; S.th = { hp: 5 + 3 * n, left: 11 }; S.log = [S.log[0] + 1, 'thief', 0, 0]; }
  if (S.th && (S.th.left -= dt) <= 0) { S.th = null; const L = S.shelf.slice().sort((a, b) => b.lv - a.lv)[0]; if (L) { S.shelf = S.shelf.filter(x => x !== L); S.log = [S.log[0] + 1, 'stole', L.t, L.lv]; } else { const g = Math.min(80, Math.floor(S.gold * .15)); S.gold -= g; S.log = [S.log[0] + 1, 'purse', 0, g]; } }
  for (const o of S.orders) o.pat -= dt * (S.hi[2] ? .85 : 1);
  for (const o of S.orders.filter(o => o.pat <= 0)) { if (!(has(S, 6) && !S.lost)) S.heart--; S.lost++; S.combo = 0; S.log = [S.log[0] + 1, 'angry', o.ch, 0]; }
  S.orders = S.orders.filter(o => o.pat > 0); S.items = S.items.filter(i => !i.ord || S.orders.some(o => o.id === i.ord));   // 修理的客人走了，旧装备也带走
  const sale = S.shelf.filter(i => i.sell);
  if (sale.length && (S.vis -= dt * (today$(S).walk ? 2 : 1) * (S.hi[3] ? 1.3 : 1)) <= 0) { const i = sale[Math.floor(Math.random() * sale.length)], pay = sellFor(S, i.lv, i.el); S.shelf = S.shelf.filter(x => x !== i); S.gold += pay; S.earn += pay; S.total += pay; S.vis = 10 + Math.random() * 9; S.log = [S.log[0] + 1, 'retail', i.t, pay]; goalUp(S, 3, 1, 1); }
  if (S.heart <= 0) { S.heart = 0; S.over = true; return; }
  if (S.left > 0 && S.orders.length < 3 && (S.next -= dt) <= 0) { S.orders.push(newOrder(S, n)); S.left--; S.next = Math.max(5, 19 - S.day) / (1 + .7 * (n - 1)); }
  if (!S.left && !S.orders.length && S.big && S.big.need.some(x => !x[2])) S.big.left -= dt;
  if (!S.left && !S.orders.length && !S.th && (!S.big || S.big.left <= 0 || S.big.need.every(x => x[2]))) { S.night = true; S.dig = 3 + 2 * Math.min(4, n); S.cave = Array(CELLS).fill(0); S.boost = S.mer = S.duo = S.big = null; if (!S.lost) S.heart = Math.min(HEARTS, S.heart + 1);
    if (S.day % 2) S.pick = RELICS.map((_, i) => i).filter(i => !has(S, i)).sort(() => Math.random() - .5).slice(0, 3); }
}
// 执行一个动作，成功返回 true；强化的结果放进 S.res[who]
function shopAct(S, who, seq, kind, arg, n) {
  const mine = S.items.find(i => i.by === who), log = (...a) => { S.log = [S.log[0] + 1, ...a]; };
  if (S.over) return false;
  if (kind === 'say') { if (!(arg >= 0 && arg < 6)) return false; log('say', who, arg); return true; }
  if (kind === 'hire') { if (!S.night || !HELP[arg] || S.hi[arg] || S.gold < HELP[arg][2]) return false; S.gold -= HELP[arg][2]; S.hi[arg] = 1; log('hire', who, arg); return true; }
  if (kind === 'deal') {
    const m = S.mer; if (!m || arg !== m.k || S.gold < m.p || (m.k === 2 && S.items.length >= SLOTS)) return false; S.gold -= m.p; S.mer = null;
    if (m.k === 0) S.guard++; else if (m.k === 1) S.luck += 3; else if (m.k === 2) S.items.push({ id: S.nid++, t: S.orders.length && Math.random() < .5 ? S.orders[0].t : Math.floor(Math.random() * 9), lv: 4 + Math.floor(Math.random() * 3), el: Math.floor(Math.random() * 4), ord: 0, by: '' }); else if (m.k === 3) { S.blank += 2; S.ore += 10; S.gem += 3; } else S.heart = Math.min(HEARTS, S.heart + 1);
    log('deal', who, m.k); return true;
  }
  if (kind === 'slap') { if (!S.th) return false; if (--S.th.hp <= 0) { const g = (40 + 10 * S.day) * (today$(S).thief ? 2 : 1); S.th = null; S.gold += g; S.earn += g; S.total += g; log('caught', who, g); } return true; }
  if (kind === 'gbig') {
    const x = S.big?.need[arg]; if (!x || x[2] || !mine || mine.ord || mine.t !== x[0] || mine.lv < x[1]) return false; x[2] = 1; S.items = S.items.filter(i => i !== mine);
    if (S.big.need.every(x => x[2])) { const g = Math.round(S.big.pay * (1 + .1 * S.up[2])); S.gold += g; S.earn += g; S.total += g; S.gem += 3; log('big', who, g); } else log('part', who, arg); return true;
  }
  if (kind === 'ench') { if (!mine || mine.ord || !ENCH[arg] || mine.el === arg || S.gem < ENCH_COST || S.night) return false; S.gem -= ENCH_COST; mine.el = arg; log('ench', who, arg); return true; }
  if (kind === 'fix') { const o = S.orders.find(o => o.id === arg); if (!o || !o.fix || S.items.some(i => i.ord === o.id) || S.items.length >= SLOTS) return false; if (mine) mine.by = ''; S.items.push({ id: S.nid++, t: o.t, lv: o.from, el: 0, ord: o.id, by: who }); return true; }
  if (kind === 'dig') {
    if (!S.night || S.dig < 1 || S.cave[arg] !== 0) return false; S.dig--; const x = Math.random(), k = x < .34 ? 1 : x < .54 ? 2 : x < .76 ? 3 : x < .86 ? 4 : x < .95 ? 5 : 6, g = k === 6 ? 80 + S.day * 15 : k === 3 ? 20 + S.day * 5 : 0; S.cave[arg] = k;
    if (k === 1) S.ore += 3; else if (k === 2) S.gem += 2; else if (k === 4) S.blank++; else if (k === 5) S.dig = Math.max(0, S.dig - 1); S.gold += g; S.total += g; log('dig', who, k); return true;
  }
  if (kind === 'buy') { const g = GOODS[arg]; if (!g || S.gold < price(S, arg)) return false; S.gold -= price(S, arg); S[g.k] += g.q; return true; }
  if (kind === 'up') { if (!S.night || !UPS[arg] || S.up[arg] >= UP_MAX || S.gold < upCost(S, arg)) return false; S.gold -= upCost(S, arg); S.up[arg]++; return true; }
  if (kind === 'relic') { if (!S.night || !S.pick.includes(arg)) return false; S.rel.push(arg); S.pick = []; log('relic', who, arg); return true; }
  if (kind === 'next') { if (!S.night || arg !== S.day) return false; S.day++; openDay(S, n); return true; }
  if (kind === 'make') { if (!(arg >= 0 && arg < 9) || S.blank < 1 || S.ore < 1 || S.items.length >= SLOTS) return false; S.blank--; S.ore--; if (mine) mine.by = ''; S.items.push({ id: S.nid++, t: arg | 0, lv: has(S, 7) ? 2 : 0, el: 0, ord: 0, by: who }); return true; }
  if (kind === 'take') { const i = S.items.find(i => i.id === arg); if (!i || (i.by && i.by !== who)) return false; if (mine) mine.by = ''; i.by = who; return true; }
  if (kind === 'hang' || kind === 'show') { const sell = kind === 'hang' ? 1 : 0; if (!mine || mine.ord || mine.id !== arg || spot(S, sell).length >= SHELF) return false; S.items = S.items.filter(i => i !== mine); S.shelf.push({ id: mine.id, t: mine.t, lv: mine.lv, el: mine.el, sell }); return true; }
  if (kind === 'flip') { const i = S.shelf.find(i => i.id === arg); if (!i || spot(S, !i.sell).length >= SHELF) return false; i.sell = i.sell ? 0 : 1; return true; }
  if (kind === 'down') { const i = S.shelf.find(i => i.id === arg); if (!i || S.items.length >= SLOTS) return false; S.shelf = S.shelf.filter(x => x !== i); S.items.push({ id: i.id, t: i.t, lv: i.lv, el: i.el, ord: 0, by: '' }); return true; }
  if (kind === 'melt') { if (!mine || mine.ord || mine.id !== arg) return false; S.items = S.items.filter(i => i !== mine); S.ore += 3; return true; }
  if (kind === 'blow') { if (S.night || S.cd[who] || n < 2) return false; S.cd[who] = 12; S.boost = { by: who, left: has(S, 9) ? 11 : 6 }; log('blow', who, 0); return true; }
  if (kind === 'give') {
    const o = S.orders.find(o => o.id === arg); if (!o || !fits(mine, o)) return false;
    S.combo++; const pay = (has(S, 0) ? 15 : 0) + Math.round(o.pay * (1 + .1 * S.up[2] + (today$(S).pay || 0) + fame(S) / 100 + Math.min(.5, (S.combo - 1) * .05)) * (1 + .1 * (mine.lv - o.lv)) * (o.pat > o.max / 2 ? 1.2 : 1));
    S.gold += pay; S.earn += pay; S.total += pay; S.served++; S.items = S.items.filter(i => i !== mine); S.orders = S.orders.filter(x => x !== o); if (S.orders.length === 0) S.next = Math.min(S.next, 2.5); S.fav[o.ch]++; if (today$(S).bounty) S.ore += 2; log('sold', who, pay);
    if (S.fav[o.ch] % KEEP === 0 && S.fav[o.ch] <= KEEP * 5) { const g = 20 + 15 * love(S, o.ch); S.gold += g; S.gem += 2; log('fav', o.ch, g); } goalUp(S, 0, 1, 1); goalUp(S, 2, S.combo); return true;
  }
  if (kind === 'hit') {
    const no = () => { S.res[who] = [seq, 'no', 0]; return false; }; if (!mine || mine.id !== arg || mine.lv >= 15) return no();
    const m = hitCost(mine.lv); if (S[m] < 1) return no(); if (!(has(S, 10) && Math.random() < .2)) S[m]--; const rate = shopRate(S, mine.lv, who), duo = S.duo && S.duo.by !== who; if (S.luck > 0) S.luck--; S.duo = duo ? null : { by: who, left: 2.2 };
    let r = 'up'; if (Math.random() * 100 < rate) { if (Math.random() < .06 + (today$(S).crit || 0) + (has(S, 2) ? .1 : 0) && mine.lv < 14) { r = 'crit'; mine.lv += 2; } else mine.lv++; goalUp(S, 1, mine.lv); }
    else if (Math.random() < shopBreak(S, mine.lv)) { if (S.guard > 0) { S.guard--; r = 'save'; } else { r = 'break'; if (has(S, 5)) { S.ore += 6; S.gem++; } if (mine.ord) { S.orders = S.orders.filter(o => o.id !== mine.ord); S.gold = Math.max(0, S.gold - 20); S.combo = 0; } if (mine.lv >= 4) log('broke', who, mine.lv); S.items = S.items.filter(i => i !== mine); } } else { r = 'down'; mine.lv = Math.max(0, mine.lv - 1); }
    S.res[who] = [seq, r, mine.lv, duo ? 1 : 0]; return true;
  }
  return false;
}
// 广播用的精简版：时间取整，避免每一帧都发
const packShop = S => ({ ...S, next: Math.ceil(S.next), vis: Math.ceil(S.vis), big: S.big && { ...S.big, left: Math.ceil(S.big.left) }, mer: S.mer && { ...S.mer, left: Math.ceil(S.mer.left) }, th: S.th && { ...S.th, left: Math.ceil(S.th.left) }, duo: S.duo && { by: S.duo.by, left: Math.ceil(S.duo.left) }, orders: S.orders.map(o => ({ ...o, pat: Math.ceil(o.pat) })), boost: S.boost && { by: S.boost.by, left: Math.ceil(S.boost.left) }, cd: Object.fromEntries(Object.entries(S.cd).map(([k, v]) => [k, Math.ceil(v)])) });
// 收到别人广播的店铺时逐项校验
function readShop(o) {
  if (!o || typeof o !== 'object') return null; const S = newShop(), N = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v) || 0))), id = v => String(v ?? '').slice(0, 40), A = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? Object.entries(v).slice(0, 8) : [];
  for (const k of ['day', 'gold', 'blank', 'ore', 'gem', 'left', 'next', 'earn', 'lost', 'served', 'total', 'nid', 'combo', 'vis', 'guard', 'luck', 'dig']) S[k] = N(o[k], 0, 1e8);
  S.heart = N(o.heart, 0, HEARTS); S.up = [0, 1, 2, 3].map(i => N(o.up?.[i], 0, UP_MAX)); S.ev = N(o.ev, 0, DAYS.length - 1); for (const k of ['rel', 'pick']) S[k] = [...new Set(A(o[k]).slice(0, 20).map(i => N(i, 0, RELICS.length - 1)))]; S.night = !!o.night; S.over = !!o.over;
  S.cave = A(o.cave).slice(0, CELLS).map(i => N(i, 0, 6)); S.hi = [0, 1, 2, 3].map(i => o.hi?.[i] ? 1 : 0); S.fav = [0, 1, 2, 3, 4, 5].map(i => N(o.fav?.[i], 0, 1e6)); S.pl = [0, 1].map(i => N(o.pl?.[i] ?? -1, -1, 99));
  S.big = o.big ? { ch: N(o.big.ch, 0, 5), who: N(o.big.who, 0, BOSS.length - 1), need: A(o.big.need).slice(0, 3).map(x => [N(x?.[0], 0, 8), N(x?.[1], 1, 15), x?.[2] ? 1 : 0]), pay: N(o.big.pay, 0, 1e6), left: N(o.big.left, 0, 99) } : null;
  S.mer = o.mer ? { k: N(o.mer.k, 0, WARES.length - 1), p: N(o.mer.p, 0, 1e5), left: N(o.mer.left, 0, 99) } : null; S.th = o.th ? { hp: N(o.th.hp, 0, 99), left: N(o.th.left, 0, 99) } : null;
  S.goal = o.goal ? { k: N(o.goal.k, 0, 3), n: N(o.goal.n, 1, 99), got: N(o.goal.got, 0, 99), pay: N(o.goal.pay, 0, 1e5) } : null; S.duo = o.duo ? { by: id(o.duo.by), left: N(o.duo.left, 0, 9) } : null;
  S.items = A(o.items).slice(0, SLOTS).map(i => ({ id: N(i?.id, 0, 1e8), t: N(i?.t, 0, 8), lv: N(i?.lv, 0, 15), el: N(i?.el, 0, 3), ord: N(i?.ord, 0, 1e8), by: id(i?.by) }));
  S.shelf = A(o.shelf).slice(0, SHELF * 2).map(i => ({ id: N(i?.id, 0, 1e8), t: N(i?.t, 0, 8), lv: N(i?.lv, 0, 15), el: N(i?.el, 0, 3), sell: i?.sell ? 1 : 0 }));
  S.orders = A(o.orders).slice(0, 3).map(i => ({ id: N(i?.id, 0, 1e8), ch: N(i?.ch, 0, 5), t: N(i?.t, 0, 8), lv: N(i?.lv, 1, 15), el: N(i?.el, 0, 3), fix: i?.fix ? 1 : 0, from: N(i?.from, 0, 15), pay: N(i?.pay, 0, 1e6), pat: N(i?.pat, 0, 999), max: N(i?.max, 1, 999), vip: i?.vip ? 1 : 0 }));
  S.boost = o.boost ? { by: id(o.boost.by), left: N(o.boost.left, 0, 20) } : null; S.cd = Object.fromEntries(obj(o.cd).map(([k, v]) => [id(k), N(v, 0, 20)])); S.ack = Object.fromEntries(obj(o.ack).map(([k, v]) => [id(k), N(v, 0, 1e9)]));
  S.res = Object.fromEntries(obj(o.res).map(([k, v]) => [id(k), [N(v?.[0], 0, 1e9), id(v?.[1]), N(v?.[2], 0, 15), v?.[3] ? 1 : 0]])); S.log = [N(o.log?.[0], 0, 1e8), id(o.log?.[1]), typeof o.log?.[2] === 'string' ? id(o.log[2]) : N(o.log?.[2], 0, 8), N(o.log?.[3], 0, 1e7)]; return S;
}
