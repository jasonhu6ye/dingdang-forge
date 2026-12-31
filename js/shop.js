// 合伙开店：规则部分（不碰界面）。由房主计算，其他人只发动作。成功率用 game.js 的 RATE / BREAK。
const GOODS = [{ n: '胚子', k: 'blank', p: 20, q: 1 }, { n: '铁矿', k: 'ore', p: 10, q: 5 }, { n: '魔晶', k: 'gem', p: 24, q: 3 }];
const UPS = [   // m 是满级
  { n: '熔炉', d: '成功率+3%', p: 120, m: 5 }, { n: '柜台', d: '客人耐心+15%', p: 90, m: 5 }, { n: '招牌', d: '收入+10%', p: 120, m: 5 }, { n: '淬火槽', d: '碎裂率-15%', p: 140, m: 5 },
  { n: '仓库', d: '多放1件装备', p: 150, m: 2 }, { n: '加座', d: '同时接4张订单', p: 400, m: 1 }, { n: '大鼓风机', d: '鼓风再+4%，冷却少1秒', p: 100, m: 4 }, { n: '矿道', d: '每晚多挖2下', p: 130, m: 3 },
  { n: '射灯', d: '展示加成上限+10%', p: 140, m: 3 }, { n: '精钢模具', d: '新打造的装备+1', p: 220, m: 3 }, { n: '双人铁砧', d: '合击再+5%', p: 130, m: 3 }, { n: '茶水间', d: '每晚多恢复1点口碑', p: 350, m: 1 },
  { n: '运货车', d: '每天早上送4铁矿', p: 110, m: 3 }, { n: '魔晶矿脉', d: '每天早上送2魔晶', p: 160, m: 3 }, { n: '胚子仓', d: '每天早上送1个胚子', p: 100, m: 3 }, { n: '贵宾室', d: '贵客机会+4%', p: 180, m: 3 },
  { n: '广告牌', d: '每天多来1位客人', p: 150, m: 3 }, { n: '炼金台', d: '附魔订单收入+12%', p: 140, m: 3 }, { n: '幸运风铃', d: '升2级的机会+3%', p: 170, m: 3 }, { n: '保险柜', d: '小偷和火灾损失减半', p: 200, m: 1 }
];
const UP_SETS = [['锻造', [0, 3, 9, 10, 6, 18]], ['生意', [1, 2, 5, 8, 15, 16, 17]], ['后勤', [4, 7, 11, 12, 13, 14, 19]]];
// 家具：买了就一直摆在店里，效果都能叠加
const DECO = [['红灯笼', '客人耐心+5%', 120], ['迎宾地毯', '收入+3%', 150], ['金蟾像', '每天早上+30金币', 180], ['挂墙兵器', '成功率+1%', 220], ['发财树', '客人耐心+5%', 160], ['水晶吊灯', '收入+4%', 320], ['奖杯架', '贵客机会+4%', 260], ['留声机', '散客来得快15%', 240]];
const deco = (S, i) => S.deco >> i & 1;
// 店铺装修：买下后可以随时换，只有正在用的那套有效果
const THEMES = [
  { n: '老铁铺', d: '最初的样子', p: 0, w: '#54305a', l: '#432449', f: '#2f1836', e: '#7b4a4f' }, { n: '樱花小院', d: '客人耐心+10%', p: 300, w: '#d98cab', l: '#c47596', f: '#6b4a3a', e: '#8f6a4e', a: '#ffd6e6' },
  { n: '海港码头', d: '散客来得快30%', p: 450, w: '#3f8fb0', l: '#357c9a', f: '#6a4a30', e: '#9a7046', a: '#c9f3ff' }, { n: '熔岩洞窟', d: '成功率+3%', p: 700, w: '#4a2422', l: '#381818', f: '#25100f', e: '#b5431e', a: '#ff9a3c' },
  { n: '雪山工坊', d: '碎裂率-15%', p: 700, w: '#6f8fb8', l: '#5f7ea6', f: '#c9d8ea', e: '#eef5ff', a: '#ffffff' }, { n: '皇宫大殿', d: '收入+12%', p: 1200, w: '#8a2f3f', l: '#752534', f: '#4a1a30', e: '#e0a83a', a: '#ffe58a' },
  { n: '竹林道场', d: '强化有15%机会不花材料', p: 500, w: '#7fae6a', l: '#6f9c5b', f: '#5a4630', e: '#8a6b42', a: '#d9f0a8' }, { n: '糖果屋', d: '客人耐心+15%', p: 600, w: '#f7b6cf', l: '#f09cbc', f: '#8a5a44', e: '#fff0d8', a: '#fff27a' },
  { n: '幽灵古堡', d: '小偷和火灾都不来', p: 800, w: '#34305e', l: '#29264d', f: '#1b1836', e: '#5b5590', a: '#b9ffd9' }, { n: '星空天台', d: '升2级的机会+6%', p: 1500, w: '#1c2a5e', l: '#22336e', f: '#2b2450', e: '#7f6bd0', a: '#fff6b0' }
];
// 分工：每人选一个，20秒内不能再换
const ROLES = [['锤匠', '自己敲锤成功率+5%'], ['附魔师', '附魔只花1个魔晶'], ['掌柜', '自己交货多赚12%'], ['后勤', '买材料打85折，鼓风冷却减半']];
// 店员：一个人开店时来上班，最多雇3个。ch 形象，p 雇金，w 每天工钱，s 几秒敲一锤，top 敢接的最高等级，up 成功率加成，el 会附魔，buy 进货打折
const STAFF = [
  { n: '阿福', d: '便宜勤快，只会简单的活', ch: 3, p: 150, w: 12, s: 2.4, top: 3 }, { n: '石大锤', d: '敲锤稳，成功率+8%', ch: 1, p: 320, w: 25, s: 2.3, top: 4, up: 8 }, { n: '小灵', d: '会附魔，附魔单也能接', ch: 5, p: 380, w: 28, s: 2.2, top: 4, el: 1 },
  { n: '喵掌柜', d: '精打细算，店员进货打8折', ch: 2, p: 350, w: 25, s: 2.4, top: 4, buy: 1 }, { n: '快手小蓝', d: '手速最快', ch: 4, p: 450, w: 35, s: 1.4, top: 4 }, { n: '炎师傅', d: '老师傅，能做高级装备', ch: 0, p: 800, w: 60, s: 1.9, top: 7, up: 5, el: 1 }
];
const STOCK = [null, ['补一点', [2, 6, 2]], ['多备货', [5, 18, 7]]];   // 店员看到材料低于这个数就去买：胚子、铁矿、魔晶
const STAFF_MAX = 3, TRAIN_MAX = 999, CLERKS = ['学徒', '熟手', '师傅', '大师', '宗师', '传奇'], rankOf = lv => CLERKS[Math.min(5, Math.floor(lv / 10))], topOf = (k, lv) => Math.min(12, STAFF[k].top + lv - 1), paceOf = (k, lv) => Math.max(.45, STAFF[k].s * .9 ** Math.min(4, lv - 1) * .97 ** Math.max(0, lv - 5)), extra = lv => Math.max(0, lv - 5);   // 5级以后每级：成功率+1%（最多+25%），交货收入+2%
const npcOf = who => /^npc\d$/.test(who) ? STAFF[who[3]] : null, trainCost = (k, lv) => Math.round(STAFF[k].p * .5 * lv ** 1.2 / 10) * 10;
const wages = S => S.staff.reduce((a, x) => a + STAFF[x.k].w, 0), atWork = (S, n) => n < 2 && !S.owe ? S.staff : [];
const npcT = {}; let npcSeq = 1;
function staffTick(S, dt) {   // 每个店员：挑单、打造或拿现成的、敲、附魔、交货
  for (const x of S.staff) {
    const who = 'npc' + x.k, K = STAFF[x.k], go = (kind, arg) => shopAct(S, who, ++npcSeq, kind, arg, 1); if ((npcT[who] = (npcT[who] ?? 1) - dt) > 0) continue; const wait = v => { npcT[who] = v * (.85 + Math.random() * .3); };
    if (S.th) { go('slap', 0); wait(1.1); continue; }
    const L = STOCK[S.stock], low = L ? [S.blank, S.ore, S.day > 1 ? S.gem : 99].findIndex((v, i) => v < L[1][i] && S.gold > cost$(S, who, i) + 20) : -1; if (low >= 0 && go('buy', low)) { S.log = [S.log[0] + 1, 'say', who, 6 + low]; wait(.7); continue; }
    const m = S.items.find(i => i.by === who), held = S.items.filter(i => i.by && i.by !== who), busy = o => S.staff.some(y => y !== x && y.o === o.id) || held.some(i => !npcOf(i.by) && (i.ord ? i.ord === o.id : !o.fix && i.t === o.t));
    let o = S.orders.find(o => o.id === x.o); if (!o || (busy(o) && !(m && m.lv > 0))) { o = S.orders.filter(o => !busy(o) && o.lv <= topOf(x.k, x.lv) && (o.max - o.pat > 3 || (m && fits(m, o))) && (!o.el || K.el)).sort((a, b) => (m && fits(m, b)) - (m && fits(m, a)) || a.pat - b.pat)[0]; x.o = o ? o.id : 0; }
    if (!o) { if (m) m.by = ''; wait(.8); continue; }
    if (fits(m, o)) { go('give', o.id); wait(1.4); continue; }
    if (o.fix ? !m || m.ord !== o.id : !m || m.ord || m.t !== o.t) {
      const f = S.items.filter(i => !i.by && (o.fix ? i.ord === o.id : !i.ord && i.t === o.t)).sort((a, b) => fits(b, o) - fits(a, o) || b.lv - a.lv)[0]; if (f) go('take', f.id); else if (o.fix) go('fix', o.id); else if (S.ore > 1) go('make', o.t); wait(1.4); continue;
    }
    if (m.lv >= o.lv && o.el) { go('ench', o.el); wait(1.2); continue; }
    go('hit', m.id); wait(paceOf(x.k, x.lv));
  }
}
// 职业技能，和 ROLES 一一对应，冷却45秒
const SKILLS = [['千锤百炼', '接下来4锤成功率+20%'], ['元素共鸣', '手里的装备+1级，并附上客人要的属性'], ['笑脸相迎', '所有客人耐心恢复35%'], ['紧急补给', '马上得到6铁矿、1胚子、1魔晶']], SKILL_CD = 45;
// 每日挑战：打烊时三选一，也可以不选
const CONS = [['赶时间', '客人耐心-20%，收入+25%'], ['高手局', '订单高2级，收入+40%'], ['脆铁', '碎裂率翻倍，收入+30%'], ['稳如山', '交满5单，自己不敲碎装备，拿奖金'], ['零差评', '没有一位客人生气，拿奖金'], ['精打细算', '白天不能买材料，收入+35%']];
const conPay = [.25, .4, .3, 0, 0, .35], conPrize = S => 80 + 30 * S.day, con = (S, i) => S.con === i + 1;
// 图纸：买到或探险捡到后，才会做、才有客人来要。[装备, 说明, 价格, 单价加成]，对应 WNAME 第9种起
const BPS = [['骑士和卫兵要', 180, .2], ['猎人和游侠要', 220, .25], ['法师要', 320, .35], ['野蛮人要', 420, .4], ['死神也来下单', 560, .5], ['国王的军队要', 750, .65]], bp = (S, i) => S.bp >> i & 1, canMake = (S, t) => t < 9 || (t < 15 && !!bp(S, t - 9)), bpPay = t => t > 8 ? 1 + BPS[t - 9][2] : 1;
const kinds = (S, only) => WNAME.map((_, i) => i).filter(i => canMake(S, i) && (!only || (only === 1) === !(i > 5 && i < 10))), oneOf = L => L[Math.floor(Math.random() * L.length)];   // only 1武器 2防具
// 冒险队：打烊时把闲着的装备借出去，明天打烊回来。[地点, 怪, 要求等级, 开放天数, 金币, 铁矿, 魔晶, 藏品, 藏品效果]
const PLACES = [['后山矿洞', '史莱姆', 2, 1, 40, 12, 2, '发光史莱姆', '每天早上送6铁矿'], ['迷雾森林', '蘑菇怪', 4, 3, 110, 6, 4, '精灵灯', '客人耐心+10%'], ['海盗湾', '章鱼船长', 6, 6, 240, 8, 6, '海神珍珠', '收入+6%'], ['火龙巢', '小火龙', 8, 10, 460, 10, 8, '龙鳞', '碎裂率-15%'], ['天空遗迹', '石巨人', 10, 15, 900, 15, 12, '星辰石', '成功率+3%']], TRIPS = 2;
const tre = (S, i) => S.tre >> i & 1, tripOdds = (S, p, lv) => Math.max(5, Math.min(95, 60 + (lv - PLACES[p][2]) * 15)), lendable = S => [...S.items.filter(i => !i.ord), ...S.shelf].filter(i => i.lv > 0);
// 宠物：可以都养，每次带一只出来，只有它有效果；每晚喂一次，最高10级
const PETS = [['小黑猫', l => `自动抓小偷和扑火，每${(2.6 - .2 * l).toFixed(1)}秒一下`, 160], ['小火狐', l => `成功率+${1 + Math.ceil(l / 2)}%`, 260], ['胖仓鼠', l => `每${15 - l}秒捡1铁矿，偶尔有魔晶`, 200], ['小鹦鹉', l => `会哄客人，耐心+${4 + 2 * l}%`, 220], ['小飞龙', l => `升2级的机会+${2 + l}%`, 600]], PET_MAX = 10, petLv = (S, k) => S.pet === k + 1 ? S.pets[k] : 0, feedCost = l => 30 * l;
// 店铺任务：每条5级，一级级领。st 是累计次数：0散客 1附魔单 2修理单 3贵客 4抓贼灭火 5大委托 6探险 7敲出的最高等级
const JOBS = [['交出订单', S => S.served, [10, 30, 80, 160, 300], 60], ['卖给散客', S => S.st[0], [5, 15, 40, 80, 150], 50], ['交附魔订单', S => S.st[1], [3, 10, 25, 60, 120], 60], ['修好旧装备', S => S.st[2], [2, 6, 15, 30, 60], 60], ['招待贵客', S => S.st[3], [2, 6, 15, 35, 70], 70],
  ['抓小偷或灭火', S => S.st[4], [1, 4, 10, 20, 40], 60], ['完成大委托', S => S.st[5], [1, 3, 6, 10, 16], 90], ['探险成功', S => S.st[6], [1, 4, 10, 20, 40], 70], ['敲出最高等级', S => S.st[7], [5, 7, 9, 11, 13], 80], ['店铺星级', S => stars(S), [1, 2, 3, 4, 5], 120],
  ['打退妖王', S => S.st[8], [1, 3, 6, 10, 15], 100], ['接力做的装备交货', S => S.st[9], [2, 8, 20, 50, 100], 60], ['合体装备', S => S.st[10], [1, 5, 15, 30, 60], 60]];
const questPay = (i, k) => [JOBS[i][3] * (k + 1), k + 1], questReady = (S, i) => S.qs[i] < 5 && JOBS[i][1](S) >= JOBS[i][2][S.qs[i]];
// 合作：默契值 mo 攒到100可以开“全员狂热” fev 秒；接力 sm 记录敲过这件的人（用 hid 的编号）
const hid = id => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7), FEVER = 10, moUp = (S, v) => { if (!S.fev) S.mo = Math.min(100, S.mo + v); }, relay = i => Math.min(.3, .12 * Math.max(0, (i.sm?.length || 0) - 1)), touch = (i, who) => { const h = hid(who); if (!i.sm.includes(h) && i.sm.length < 4) i.sm.push(h); };
let crewIds = () => [];   // coop.js 会换成真正的名单，用来找队友
const idOf = h => crewIds().find(x => hid(x) === h);
const mateFor = (S, m) => S.items.filter(i => i !== m && !i.by && !i.ord && i.t === m.t && Math.abs(i.lv - m.lv) < 2).sort((a, b) => twin(m, b) - twin(m, a) || b.lv - a.lv)[0], twin = (a, b) => a.sm[0] !== b.sm[0] ? 1 : 0, mergeTo = (a, b) => Math.min(20, Math.max(a.lv, b.lv) + 1 + twin(a, b)), MERGE = 3;   // 合体：同一种、等级差不超过1；两个人各做的升2级
// 妖王攻店：每4天打烊前来一次
const FOES = [['史莱姆王', 1], ['蘑菇大王', 1], ['章鱼船长', 3], ['火龙王', 2], ['石巨人王', 3]], foeDay = S => S.day % 4 === 0, foeDmg = (S, m) => Math.round((2 + (m && !m.ord ? m.lv : 0)) * (m && m.el === FOES[S.foe.k][1] ? 1.5 : 1) * (S.fev ? 2 : 1));
const tally = (S, who, i, v = 1) => { (S.td[who] ||= [0, 0, 0, 0, 0])[i] += v; }, BOXES = 3;   // 今天每人的 0交货 1敲锤 2敲碎 3合击和接力 4打妖王
function foeEnd(S, win) {
  const D = S.day; if (win) { const g = 120 + 35 * D; S.gold += g; S.earn += g; S.total += g; S.gem += 5; S.tro++; S.st[8]++; moUp(S, 20); S.log = [S.log[0] + 1, 'foewin', S.foe.k, g]; } else { const g = Math.min(300, Math.floor(S.gold * .1)); S.gold -= g; S.log = [S.log[0] + 1, 'foelose', S.foe.k, g]; } S.foe = null;
}
function foeTick(S, dt, n) {
  const f = S.foe; f.left -= dt; for (const x of atWork(S, n)) f.hp -= dt * (2 + x.lv * .3) * (S.fev ? 2 : 1);
  if (f.warn > 0) { if ((f.warn -= dt) <= 0) { const miss = Math.max(0, n - Object.keys(f.df).length); f.warn = 0; f.df = {}; f.next = 7; if (miss) { const g = miss * Math.min(40 + 8 * S.day, Math.ceil(S.gold * .06)); S.gold -= g; S.log = [S.log[0] + 1, 'foehit', miss, g]; } else { f.hp -= f.max * .12; moUp(S, 10); S.log = [S.log[0] + 1, 'foeblock', 0, 0]; } } }
  else if ((f.next -= dt) <= 0) f.warn = 3.5;
  if (f.hp <= 0) foeEnd(S, 1); else if (f.left <= 0) foeEnd(S, 0);
}
const STARS = ['路边小摊', '街角铁铺', '知名工坊', '百年名店', '皇家御用', '传说铁匠铺'], RIVALS = ['黑炉铁铺', '金牙商会', '飞天锤坊'];
const SLOTS = 6, HEARTS = 5, CRYSTAL = 5;   // 从+5往上强化要用魔晶
const PAY = [0, 46, 52, 60, 70, 84, 120, 165, 230, 320, 440, 600, 800, 1000];   // 各等级订单的基础价
// 每天的事件：half 进货半价，more 多来客人，wea/arm 只要武器/防具，cold 成功率，pat 耐心，vip 贵客机会，crit 暴击机会，pay 收入
const DAYS = [
  { n: '平常的一天', d: '客人照常上门' }, { n: '集市日', d: '进货全部半价', half: 1 }, { n: '大客潮', d: '客人多3位，收入+20%', more: 3, pay: .2 }, { n: '比武大会', d: '客人只要武器，收入+15%', wea: 1, pay: .15 },
  { n: '出征前夜', d: '客人只要防具，收入+15%', arm: 1, pay: .15 }, { n: '下雨天', d: '炉火变弱，成功率-5%，客人耐心+30%', cold: -5, pat: .3 }, { n: '贵客日', d: '贵客特别多', vip: .4 }, { n: '神匠附体', d: '升2级的机会到25%', crit: .19 },
  { n: '赶集人潮', d: '散客来得快一倍，货架快挂满', walk: 1 }, { n: '大丰收', d: '每交一单，送2个铁矿', bounty: 1 }, { n: '挑剔日', d: '客人要求高1级，收入+30%', hard: 1, pay: .3 },
  { n: '庙会', d: '客人赶时间，耐心-20%，收入+35%', pat: -.2, pay: .35 }, { n: '小偷出没', d: '小偷一定会来，抓到赏金翻倍', thief: 1 }, { n: '淬火吉日', d: '碎裂率减半', soft: 1 }
];
// 宝物：每两天打烊后三选一，整间店共用
const RELICS = [['招财猫', '每单多赚15金币'], ['老矿工', '每天早上送10铁矿和2魔晶'], ['幸运马蹄', '升2级的机会+10%'], ['热茶', '客人耐心+20%'], ['胚子架', '每天早上送3个胚子'], ['回收炉', '碎掉时退回6铁矿和1魔晶'], ['急救铃', '每天第一位生气的客人不扣口碑'], ['名匠印章', '新打造的装备直接+2'], ['铜算盘', '散客多付30%'], ['大风箱', '鼓风多吹5秒'], ['省料锤', '强化有20%机会不花材料'], ['红灯笼', '每天多来2位客人'], ['聚宝盆', '每天早上金币+8%，最多150'], ['护身玉', '每天早上送1张护符'], ['金算筹', '加急单再多赚30%'], ['回音铃', '合击的时间延长到4秒'], ['夜明珠', '每晚多挖3下'], ['水晶球', '贵客机会+10%'], ['磨刀石', '+7以上成功率+4%'], ['集章卡', '熟客的谢礼翻倍']];
// 帮手：雇一次就一直在店里干活
const HELP = [['小学徒', '自动把空闲装备敲到+4', 260], ['矿工', '一直挖铁矿，偶尔挖到魔晶', 200], ['跑堂', '客人耐心掉得慢15%', 220], ['镖师', '小偷不敢来，散客多30%', 240]];
// 流浪商人的货
const WARES = [['护符', '下次碎掉时保住装备', 70], ['幸运石', '接下来3锤成功率+20%', 60], ['神秘半成品', '一件+4到+6的随机装备', 90], ['材料大包', '2胚子、10铁矿、3魔晶', 55], ['招牌点心', '口碑恢复1点', 80]];
const BOSS = ['将军', '国王', '龙骑士', '老侠客', '船长', '公主'], GOALS = ['交出N单', '敲出一件+N', '连单达到N', '散客买走N件'];
// 附魔：给手里的装备加属性，有的客人指定要；修理单：客人带来自己的旧装备，敲到要求再还给他
const ENCH = [null, ['火', '#ff5a2c'], ['冰', '#35b6ff'], ['雷', '#b45cff']], ENCH_COST = 2, enchCost = (S, who) => roleOf(S, who) === 2 ? 1 : ENCH_COST;
const fits = (m, o) => !!m && m.lv >= o.lv && (o.fix ? m.ord === o.id : !m.ord && m.t === o.t && (!o.el || m.el === o.el));
// 夜间挖矿：打烊后大家一起挖，挖到什么随机。0没挖 1铁矿 2魔晶 3金币 4胚子 5塌方 6宝箱
const DIGS = ['', '铁矿3', '魔晶2', '金币', '胚子', '塌方', '宝箱'], CELLS = 12;
const KEEP = 3, love = (S, ch) => Math.min(5, Math.floor(S.fav[ch] / KEEP));   // 熟客：同一位客人每交3单好感+1
const has = (S, i) => S.rel.includes(i), today$ = S => DAYS[S.ev] || DAYS[0];
const price = (S, i) => today$(S).half ? Math.ceil(GOODS[i].p / 2) : GOODS[i].p;
const newShop = () => ({ day: 1, gold: 100, heart: HEARTS, blank: 3, ore: 12, gem: 3, up: UPS.map(() => 0), items: [], orders: [], left: 0, next: 0, night: false, over: false, earn: 0, lost: 0, served: 0, total: 0, nid: 1, boost: null, cd: {}, res: {}, ack: {}, log: [0], ev: 0, rel: [], pick: [], combo: 0, shelf: [], vis: 9, hi: [0, 0, 0, 0], fav: [0, 0, 0, 0, 0, 0], big: null, mer: null, th: null, pl: [-1, -1], goal: null, guard: 0, luck: 0, duo: null, dig: 0, cave: [], role: {}, art: [0, 0], thm: 0, own: 1, rv: null, deco: 0, staff: [], stock: 1, owe: 0, paid: 0, con: 0, offer: [], brk: 0, sv: 0, bp: 0, trips: [], rep: [], tre: 0, pet: 0, pets: PETS.map(() => 0), fed: 0, qs: JOBS.map(() => 0), st: Array(11).fill(0), mo: 0, fev: 0, five: null, foe: null, fd: 0, tro: 0, td: {}, mvp: '', box: {}, bw: -1 });
const slots = S => SLOTS + S.up[4], tables = S => 3 + S.up[5], roleOf = (S, who) => S.role[who] || 0;
const artNeed = lv => 20 + 20 * lv, ART_MAX = 10;   // 镇店神器：献上装备攒经验，每级收入+3%、成功率+1%
const stars = S => Math.min(5, Math.floor((S.up.reduce((a, b) => a + b, 0) + S.rel.length + S.hi.reduce((a, b) => a + b, 0) + S.art[0] + THEMES.filter((_, i) => i && S.own >> i & 1).length * 2 + DECO.filter((_, i) => deco(S, i)).length) / 12));
const payAdd = (S, who) => (S.con ? conPay[S.con - 1] : 0) + .1 * S.up[2] + S.art[0] * .03 + stars(S) * .04 + (S.thm === 5 ? .12 : 0) + .03 * deco(S, 1) + .04 * deco(S, 5) + (roleOf(S, who) === 3 ? .12 : 0) + .02 * Math.min(10, S.tro) + .06 * tre(S, 2) + .02 * extra(S.staff.find(x => 'npc' + x.k === who)?.lv || 0);
const cost$ = (S, who, i) => Math.ceil(price(S, i) * (roleOf(S, who) === 4 ? .85 : 1) * (npcOf(who) && S.staff.some(x => STAFF[x.k].buy) ? .8 : 1));
const SHELF = 3, spot = (S, sell) => S.shelf.filter(i => !i.sell === !sell), retail = lv => lv < 1 ? 15 : Math.round(PAY[Math.min(lv, 12)] * 1.25 ** Math.max(0, lv - 12) * .7);   // 售卖货架和展示柜各3格（sell 1/0）；散客价是订单价的七成
const sellFor = (S, lv, el) => Math.round(retail(lv) * (1 + (el ? .2 : 0) + .1 * S.up[2] + (has(S, 8) ? .3 : 0)));
const fame = S => Math.min(40 + 10 * S.up[8], S.shelf.filter(i => !i.sell).reduce((a, i) => a + i.lv, 0));   // 展示的装备，每1级让订单收入+1%
const shopRate = (S, lv, who) => Math.min(100, RATE[lv] + S.up[0] * 3 + (today$(S).cold || 0) + (S.boost && S.boost.by !== who ? 15 + 4 * S.up[6] : 0) + S.art[0] + (S.thm === 3 ? 3 : 0) + deco(S, 3) + (npcOf(who)?.up || 0) + (S.fev ? 15 : 0) + Math.min(25, extra(S.staff.find(x => 'npc' + x.k === who)?.lv || 0)) + 3 * tre(S, 4) + (petLv(S, 1) ? 1 + Math.ceil(petLv(S, 1) / 2) : 0) + (roleOf(S, who) === 1 ? 5 : 0) + (has(S, 18) && lv >= 7 ? 4 : 0) + (S.luck > 0 && !npcOf(who) ? 20 : 0) + (S.duo && S.duo.by !== who ? 12 + 5 * S.up[10] : 0));
const shopBreak = (S, lv) => BREAK[lv] * (1 - .15 * S.up[3]) * (today$(S).soft ? .5 : 1) * (S.thm === 4 ? .85 : 1) * (tre(S, 3) ? .85 : 1) * (con(S, 2) ? 2 : 1);
const hitCost = lv => lv < CRYSTAL ? 'ore' : 'gem';
const upCost = (S, i) => Math.round(UPS[i].p * (S.up[i] + 1) ** 1.3 / 10) * 10;
function openDay(S, n) {
  if (S.con < 0) S.con = 0;
  S.night = false; S.fd = 0; S.foe = S.five = null; S.td = {}; S.box = {}; S.bw = -1; S.fev = 0; S.pick = []; S.rep = []; S.fed = 0; if (tre(S, 0)) S.ore += 6; let e = 0; if (S.day > 1) do e = Math.floor(Math.random() * DAYS.length); while (e === S.ev); S.ev = e;
  if (has(S, 1)) { S.ore += 10; S.gem += 2; } if (has(S, 4)) S.blank += 3; S.ore += 4 * S.up[12]; S.gem += 2 * S.up[13]; S.blank += S.up[14]; if (deco(S, 2)) S.gold += 30; if (has(S, 12)) S.gold += Math.min(150, Math.floor(S.gold * .08)); if (has(S, 13)) S.guard++;
  S.left = Math.min(26, 3 + S.day + Math.round((n - 1 + .15 * atWork(S, n).length) * 3)) + (today$(S).more || 0) + (has(S, 11) ? 2 : 0) + S.up[16]; S.next = 1.5; S.earn = S.lost = S.brk = S.sv = 0; S.offer = []; S.gold = Math.max(S.gold, 60);
  const R = k => Math.floor(Math.random() * k), D = S.day; S.mer = S.th = S.duo = S.big = S.rv = null;
  if (D % 5 === 0) S.rv = { who: R(RIVALS.length), all: S.left, sum: 0, goal: Math.round(S.left * PAY[Math.min(10, 1 + Math.round(D * .4))] * 1.35 / 10) * 10 };
  if (D % 3 === 0) { const arm = R(2), ts = kinds(S, arm ? 2 : 1).sort(() => Math.random() - .5).slice(0, 3), lv = Math.min(10, 2 + Math.floor(D / 2)), need = ts.map((t, i) => [t, Math.min(11, lv + (i === 2 ? 1 : 0)), 0]); S.big = { ch: R(6), who: R(BOSS.length), need, pay: Math.round(need.reduce((a, x) => a + PAY[x[1]], 0) * 1.7), left: 30 }; }
  const thief = D > 1 && S.thm !== 8 && (today$(S).thief || Math.random() < (S.hi[3] ? .25 : .5)); S.pl = [thief ? Math.floor(S.left / 2) : -1, D > 1 && !S.big && Math.random() < .75 ? Math.floor(S.left / 3) : -1, D > 1 && Math.random() < .45 ? Math.floor(S.left * .66) : -1]; S.mess = null;
  const k = R(4), g = [Math.max(2, Math.floor(S.left * .8)), Math.min(10, 3 + Math.ceil(D / 2)), Math.min(8, 3 + Math.floor(D / 3)), 1 + (D > 4 ? 1 : 0)][k]; S.goal = { k, n: g, got: 0, pay: 40 + D * 15 };
}
function goalUp(S, k, v, add) {   // 今日目标的进度，达成当场发奖
  const g = S.goal; if (!g || g.k !== k || g.got >= g.n) return; g.got = add ? g.got + v : Math.max(g.got, v); if (g.got >= g.n) { g.got = g.n; S.gold += g.pay; S.earn += g.pay; S.total += g.pay; S.log = [S.log[0] + 1, 'goal', g.k, g.pay]; }
}
const helpT = [0, 0, 0, 0, 0];
function newOrder(S, n = 1) {
  const E = today$(S), top = Math.min(12, 2 + S.day), vip = S.day > 1 && Math.random() < .13 + (E.vip || 0) + (has(S, 17) ? .1 : 0) + .04 * S.up[15] + .04 * deco(S, 6); let lv = 1 + Math.floor(Math.random() ** Math.max(.6, 1.2 - S.day * .05) * top); if (vip) lv = Math.min(12, lv + 1);
  if (E.hard) lv = Math.min(12, lv + 1); if (con(S, 1)) lv = Math.min(12, lv + 2);
  const fix = S.day > 1 && !vip && lv > 2 && Math.random() < .2 ? 1 : 0, el = !fix && S.day > 1 && Math.random() < .35 ? 1 + Math.floor(Math.random() * 3) : 0;
  const kind = Math.random(), rush = !vip && !fix && S.day > 1 && kind < .13 ? 1 : 0, cnt = !vip && !fix && !rush && S.day > 2 && kind > .87 && lv < 7 ? 2 : 1;
  const ch = Math.floor(Math.random() * 6), max = Math.round((55 + lv * 7) * Math.max(.24, 1.04 - .045 * S.day) * (1 - .1 * (n - 1)) / (1 + Math.max(0, S.day - 9) * .085 * (n > 1 ? 1.6 : .8)) * (1 + .15 * S.up[1] + (E.pat || 0) + (has(S, 3) ? .2 : 0) + love(S, ch) * .04) * (vip ? .85 : 1) * (rush ? .6 : 1) * (cnt > 1 ? 1.5 : 1) * (con(S, 0) ? .8 : 1) * (S.thm === 1 ? 1.1 : S.thm === 7 ? 1.15 : 1) * (1 + .05 * (deco(S, 0) + deco(S, 4))) * (1 + .1 * tre(S, 1) + (petLv(S, 3) ? .04 + .02 * petLv(S, 3) : 0))), t = oneOf(kinds(S, E.wea ? 1 : E.arm ? 2 : 0));
  return { id: S.nid++, ch, t, lv, el, fix, rush, cnt, from: fix ? Math.max(1, lv - 2 - Math.floor(Math.random() * 2)) : 0, pay: Math.round(PAY[lv] * bpPay(t) * (vip ? 2 : 1) * (el ? 1.3 : 1) * (fix ? .85 : 1) * (rush ? has(S, 14) ? 1.9 : 1.6 : 1) * (.92 + Math.random() * .16)), pat: max, max, vip: vip ? 1 : 0 };
}
function shopTick(S, dt, n) {
  if (S.night || S.over) return; const crew$ = atWork(S, n), m = n + .06 * crew$.length; if (crew$.length) staffTick(S, dt);
  if (S.boost && (S.boost.left -= dt) <= 0) S.boost = null;
  if (S.fev && (S.fev -= dt) <= 0) S.fev = 0; if (S.five && (S.five.left -= dt) <= 0) S.five = null; if (S.foe) foeTick(S, dt, n);
  for (const k in S.cd) if ((S.cd[k] -= dt) <= 0) delete S.cd[k];
  if (S.duo && (S.duo.left -= dt) <= 0) S.duo = null;
  if (S.hi[0] && (helpT[0] += dt) > 7) { helpT[0] = 0; const i = S.items.find(i => !i.by && i.lv < 4); if (i && S.ore > 0) { S.ore--; i.lv++; S.log = [S.log[0] + 1, 'kid', i.t, i.lv]; } }
  if (S.hi[1] && (helpT[1] += dt) > 10) { helpT[1] = 0; if (++helpT[2] % 6) S.ore++; else S.gem++; }
  if (petLv(S, 2) && (helpT[3] += dt) > 15 - petLv(S, 2)) { helpT[3] = 0; if (Math.random() < .2) S.gem++; else S.ore++; }
  if (petLv(S, 0) && S.th && (helpT[4] += dt) > 2.6 - .2 * petLv(S, 0)) { helpT[4] = 0; shopAct(S, 'pet', 0, 'slap', 0, n); }
  if (S.mer && (S.mer.left -= dt) <= 0) S.mer = null;
  if (S.left === S.pl[1] && !S.mer) { S.pl[1] = -1; const k = Math.floor(Math.random() * (S.heart < HEARTS ? 5 : 4)); S.mer = { k, p: Math.round(WARES[k][2] * (1 + S.day * .05)), left: 30 }; S.log = [S.log[0] + 1, 'mer', k, 0]; }
  if (S.left === S.pl[0] && !S.th) { S.pl[0] = -1; const k = S.hi[3] ? 1 : today$(S).thief ? 0 : Math.random() < .4 ? 1 : 0; S.th = { hp: 5 + 3 * n, left: 11, k }; S.log = [S.log[0] + 1, k ? 'fire' : 'thief', 0, 0]; }
  if (S.left === S.pl[2] && !S.th && !S.mess && !S.foe) { S.pl[2] = -1; S.mess = { sd: 1 + Math.floor(Math.random() * 1e8), n: Math.min(8, 3 + n), f: [], left: 26 }; S.log = [S.log[0] + 1, 'mess', 0, 0]; }   // 仓库翻乱了：大家一起把单子上的东西找出来
  if (S.mess && (S.mess.left -= dt) <= 0) { S.mess = null; S.log = [S.log[0] + 1, 'messno', 0, 0]; }
  if (S.th && (S.th.left -= dt) <= 0) { if (S.th.k) { const g = Math.ceil(S.ore * (S.up[19] ? .15 : .3)); S.ore -= g; S.th = null; S.log = [S.log[0] + 1, 'burnt', 0, g]; } else { S.th = null; const L = S.up[19] && Math.random() < .5 ? null : S.shelf.slice().sort((a, b) => b.lv - a.lv)[0]; if (L) { S.shelf = S.shelf.filter(x => x !== L); S.log = [S.log[0] + 1, 'stole', L.t, L.lv]; } else { const g = Math.min(80, Math.floor(S.gold * .15)) >> S.up[19]; S.gold -= g; S.log = [S.log[0] + 1, 'purse', 0, g]; } } }
  if (!S.fev) for (const o of S.orders) o.pat -= dt * (S.hi[2] ? .85 : 1);
  for (const o of S.orders.filter(o => o.pat <= 0)) { if (!(has(S, 6) && !S.lost)) S.heart--; S.lost++; S.combo = 0; S.log = [S.log[0] + 1, 'angry', o.ch, 0]; }
  S.orders = S.orders.filter(o => o.pat > 0); S.items = S.items.filter(i => !i.ord || S.orders.some(o => o.id === i.ord));   // 修理的客人走了，旧装备也带走
  const sale = S.shelf.filter(i => i.sell);
  if (sale.length && (S.vis -= dt * (today$(S).walk ? 2 : 1) * (S.hi[3] ? 1.3 : 1) * (S.thm === 2 ? 1.3 : 1) * (1 + .15 * deco(S, 7))) <= 0) { const i = sale[Math.floor(Math.random() * sale.length)], pay = sellFor(S, i.lv, i.el); S.shelf = S.shelf.filter(x => x !== i); S.gold += pay; S.earn += pay; S.total += pay; S.vis = 10 + Math.random() * 9; S.st[0]++; S.log = [S.log[0] + 1, 'retail', i.t, pay]; goalUp(S, 3, 1, 1); }
  if (S.heart <= 0) { S.heart = 0; S.over = true; return; }
  if (S.left > 0 && S.orders.length < tables(S) && (S.next -= dt) <= 0) { S.orders.push(newOrder(S, n)); S.left--; if (S.rv) S.rv.sum = Math.round(S.rv.goal * (1 - S.left / S.rv.all)); S.next = Math.max(5, 19 - S.day) / (1 + .7 * (m - 1)); }
  if (!S.left && !S.orders.length && S.big && S.big.need.some(x => !x[2])) S.big.left -= dt;
  if (!S.left && !S.orders.length && !S.th && !S.mess && !S.fd && foeDay(S) && (!S.big || S.big.left <= 0 || S.big.need.every(x => x[2]))) { const D = S.day, hp = Math.round((200 + 60 * D) * (.5 + .5 * n)); S.fd = 1; S.foe = { k: (D / 4 - 1) % FOES.length, hp, max: hp, left: 45, next: 6, warn: 0, df: {} }; S.log = [S.log[0] + 1, 'foe', S.foe.k, 0]; }
  if (!S.left && !S.orders.length && !S.th && !S.mess && !S.foe && (!S.big || S.big.left <= 0 || S.big.need.every(x => x[2]))) { S.night = true; S.fev = 0; S.mvp = Object.entries(S.td).sort((a, b) => b[1][0] - a[1][0]).filter(x => x[1][0])[0]?.[0] || ''; S.owe = S.paid = 0; if (n < 2 && S.staff.length) { const w = wages(S); if (S.gold < w) S.owe = 1; else { S.gold -= w; S.paid = w; } }
    if ((con(S, 3) && !S.brk && S.sv > 4) || (con(S, 4) && !S.lost)) { const g = conPrize(S); S.gold += g; S.earn += g; S.total += g; S.con = -1; S.log = [S.log[0] + 1, 'conwin', 0, g]; } else S.con = 0; S.offer = CONS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3);
    S.rep = S.trips.map(x => {   // 冒险队回来：赢了带战利品，输了装备掉2级
      const L = PLACES[x.p], ok = Math.random() * 100 < tripOdds(S, x.p, x.lv) ? 1 : 0; let g = 0, b = 0, z = 0; if (ok) { g = Math.round(L[4] * (.85 + Math.random() * .3)); S.gold += g; S.total += g; S.ore += L[5]; S.gem += L[6]; S.st[6]++; if (!tre(S, x.p) && Math.random() < .35) { S.tre |= 1 << x.p; z = 1; } const no = BPS.map((_, i) => i).filter(i => !bp(S, i)); if (no.length && Math.random() < .12 + .04 * x.p) { b = oneOf(no) + 1; S.bp |= 1 << b - 1; } }
      const lv = ok ? x.lv : Math.max(0, x.lv - 2); let sold = 0; if (S.items.length < slots(S)) S.items.push({ id: S.nid++, t: x.t, lv, el: x.el, ord: 0, by: '', sm: [] }); else if (spot(S, 1).length < SHELF) S.shelf.push({ id: S.nid++, t: x.t, lv, el: x.el, sell: 1 }); else { sold = retail(lv); S.gold += sold; } return [x.p, ok, g, b, z, x.t, lv, sold];
    }); S.trips = [];
    S.dig = 3 + 2 * Math.min(4, n) + 2 * S.up[7] + (has(S, 16) ? 3 : 0); if (S.up[11]) S.heart = Math.min(HEARTS, S.heart + 1);
    if (S.rv) { const v = S.rv; if (S.earn >= v.goal) { const g = Math.round(v.goal * .5); S.gold += g; S.total += g; S.gem += 5; v.won = 1; S.log = [S.log[0] + 1, 'beat', v.who, g]; } else { S.heart = Math.max(1, S.heart - 1); S.log = [S.log[0] + 1, 'lose', v.who, 0]; } }
    S.cave = Array(CELLS).fill(0); S.boost = S.mer = S.duo = S.big = null; if (!S.lost) S.heart = Math.min(HEARTS, S.heart + 1);
    if (S.day % 2) S.pick = RELICS.map((_, i) => i).filter(i => !has(S, i)).sort(() => Math.random() - .5).slice(0, 3); }
}
// 执行一个动作，成功返回 true；强化的结果放进 S.res[who]
function shopAct(S, who, seq, kind, arg, n) {
  const mine = S.items.find(i => i.by === who), log = (...a) => { S.log = [S.log[0] + 1, ...a]; };
  if (S.over) return false;
  if (kind === 'role') { if (!ROLES[arg] || S.cd['r' + who] || roleOf(S, who) === arg + 1) return false; S.role[who] = arg + 1; S.cd['r' + who] = 20; log('role', who, arg); return true; }
  if (kind === 'art') { if (!mine || mine.ord || mine.id !== arg || mine.lv < 1 || S.art[0] >= ART_MAX) return false; S.items = S.items.filter(i => i !== mine); S.art[1] += mine.lv ** 2 + (mine.el ? 5 : 0); let up = 0; while (S.art[0] < ART_MAX && S.art[1] >= artNeed(S.art[0])) { S.art[1] -= artNeed(S.art[0]); S.art[0]++; up = 1; } log(up ? 'artup' : 'art', who, S.art[0]); return true; }
  if (kind === 'theme') { const t = THEMES[arg]; if (!S.night || !t || S.thm === arg) return false; if (!(S.own >> arg & 1)) { if (S.gold < t.p) return false; S.gold -= t.p; S.own |= 1 << arg; } S.thm = arg; log('theme', who, arg); return true; }
  if (kind === 'con') { if (!S.night || !(arg === 0 || S.offer.includes(arg - 1))) return false; S.con = arg; return true; }
  if (kind === 'skill') {
    const k = roleOf(S, who); if (S.night || !k || S.cd['s' + who]) return false;
    if (k === 1) S.luck += 4; else if (k === 2) { if (!mine || mine.lv >= 10) return false; mine.lv++; const o = S.orders.find(o => o.el && o.t === mine.t); if (!mine.ord && (o || !mine.el)) mine.el = o ? o.el : 1 + Math.floor(Math.random() * 3); goalUp(S, 1, mine.lv); } else if (k === 3) { if (!S.orders.length) return false; for (const o of S.orders) o.pat = Math.min(o.max, o.pat + o.max * .35); } else { S.ore += 6; S.blank++; S.gem++; }
    S.cd['s' + who] = SKILL_CD; log('skill', who, k - 1); return true;
  }
  if (kind === 'stock') { if (!(arg >= 0 && arg < STOCK.length)) return false; S.stock = arg | 0; return true; }
  if (kind === 'staff') { if (!S.night || !STAFF[arg] || S.staff.length >= STAFF_MAX || S.staff.some(x => x.k === arg) || S.gold < STAFF[arg].p) return false; S.gold -= STAFF[arg].p; S.staff.push({ k: arg, lv: 1, o: 0 }); log('staff', who, arg); return true; }
  if (kind === 'train') { const x = S.staff.find(x => x.k === arg); if (!S.night || !x || x.lv >= TRAIN_MAX || S.gold < trainCost(arg, x.lv)) return false; S.gold -= trainCost(arg, x.lv); x.lv++; return true; }
  if (kind === 'bp') { if (!S.night || !BPS[arg] || bp(S, arg) || S.gold < BPS[arg][1]) return false; S.gold -= BPS[arg][1]; S.bp |= 1 << arg; log('bp', who, arg); return true; }
  if (kind === 'trip') {   // arg = 装备id*10 + 地点
    const p = arg % 10, L = PLACES[p], i = lendable(S).find(i => i.id === Math.floor(arg / 10)); if (!S.night || !L || S.day < L[3] || !i || S.trips.length >= TRIPS || S.trips.some(x => x.p === p)) return false;
    S.items = S.items.filter(x => x !== i); S.shelf = S.shelf.filter(x => x !== i); S.trips.push({ p, t: i.t, lv: i.lv, el: i.el }); log('trip', who, p); return true;
  }
  if (kind === 'pet') { const own = S.pets[arg]; if (!S.night || !PETS[arg]) return false; if (!own) { if (S.gold < PETS[arg][2]) return false; S.gold -= PETS[arg][2]; S.pets[arg] = 1; } S.pet = own && S.pet === arg + 1 ? 0 : arg + 1; if (!own) log('pet', who, arg); return true; }
  if (kind === 'feed') { const l = S.pets[arg]; if (!S.night || !l || l >= PET_MAX || S.fed || S.gold < feedCost(l)) return false; S.gold -= feedCost(l); S.pets[arg]++; S.fed = 1; return true; }
  if (kind === 'quest') { if (!JOBS[arg] || !questReady(S, arg)) return false; const [g, m] = questPay(arg, S.qs[arg]); S.qs[arg]++; S.gold += g; S.total += g; S.gem += m; log('quest', who, g); return true; }
  if (kind === 'fire') { if (!S.night || !S.staff.some(x => x.k === arg)) return false; S.staff = S.staff.filter(x => x.k !== arg); return true; }
  if (kind === 'fever') { if (S.night || S.mo < 100) return false; S.mo = 0; S.fev = FEVER; log('fever', who, 0); return true; }
  if (kind === 'pass') {   // 把手里的装备递给队友；他手上有东西就先放着
    const to = idOf(arg); if (S.night || !mine || !to || to === who || npcOf(to)) return false; mine.by = S.items.some(i => i.by === to) ? '' : to; log('pass', who, arg); return true;
  }
  if (kind === 'toss') { if (!idOf(Math.floor(arg / 10)) || S.night) return false; log('toss', who, arg); return true; }
  if (kind === 'five') {   // 击掌：对方6秒内也点击掌就成功
    const to = idOf(arg); if (S.night || !to || to === who || S.cd.five) return false; if (npcOf(to) || (S.five && S.five.by === to && S.five.to === hid(who))) { S.five = null; S.cd.five = 40; S.luck += 2; moUp(S, 15); log('five', who, arg); } else { S.five = { by: who, to: arg, left: 6 }; log('fiveask', who, arg); } return true;
  }
  if (kind === 'merge') { const b = mine && !mine.ord && mine.lv < 20 && mateFor(S, mine); if (S.night || !b || S.gem < MERGE) return false; S.gem -= MERGE; mine.lv = mergeTo(mine, b); if (!mine.el) mine.el = b.el; mine.sm = [...new Set([...mine.sm, ...b.sm])].slice(0, 4); S.items = S.items.filter(i => i !== b); S.st[10]++; S.st[7] = Math.max(S.st[7], mine.lv); moUp(S, 10); goalUp(S, 1, mine.lv); log('merge', who, mine.lv); return true; }
  if (kind === 'atk') { const f = S.foe; if (!f) return false; const d = foeDmg(S, mine); f.hp -= d; tally(S, who, 4, d); if (f.hp <= 0) foeEnd(S, 1); return true; }
  if (kind === 'def') { const f = S.foe; if (!f || !f.warn || f.df[who]) return false; f.df[who] = 1; return true; }
  if (kind === 'box') {   // 默契宝箱：每人偷偷选一个，全选一样有大奖
    if (!S.night || S.bw >= 0 || !(arg >= 0 && arg < BOXES) || S.box[who] != null) return false; S.box[who] = arg | 0; const v = Object.values(S.box); if (v.length < n) return true;
    const ok = n > 1 ? v.every(x => x === v[0]) : Math.random() < 1 / 3, g = ok ? 80 + 25 * S.day : 15 + 4 * S.day; S.bw = g; S.gold += g; S.total += g; if (ok) { S.gem += 3; S.mo = Math.min(100, S.mo + 30); } log(ok ? 'boxwin' : 'box', who, g); return true;
  }
  if (kind === 'train10') { let k = 0; while (k < 10 && shopAct(S, who, seq, 'train', arg, n)) k++; return k > 0; }
  if (kind === 'deco') { if (!S.night || !DECO[arg] || deco(S, arg) || S.gold < DECO[arg][2]) return false; S.gold -= DECO[arg][2]; S.deco |= 1 << arg; log('deco', who, arg); return true; }
  if (kind === 'say') { if (!(arg >= 0 && arg < 6)) return false; log('say', who, arg); return true; }
  if (kind === 'hire') { if (!S.night || !HELP[arg] || S.hi[arg] || S.gold < HELP[arg][2]) return false; S.gold -= HELP[arg][2]; S.hi[arg] = 1; log('hire', who, arg); return true; }
  if (kind === 'deal') {
    const m = S.mer; if (!m || arg !== m.k || S.gold < m.p || (m.k === 2 && S.items.length >= slots(S))) return false; S.gold -= m.p; S.mer = null;
    if (m.k === 0) S.guard++; else if (m.k === 1) S.luck += 3; else if (m.k === 2) S.items.push({ id: S.nid++, t: S.orders.length && Math.random() < .5 ? S.orders[0].t : oneOf(kinds(S)), lv: 4 + Math.floor(Math.random() * 3), el: Math.floor(Math.random() * 4), ord: 0, by: '', sm: [] }); else if (m.k === 3) { S.blank += 2; S.ore += 10; S.gem += 3; } else S.heart = Math.min(HEARTS, S.heart + 1);
    log('deal', who, m.k); return true;
  }
  if (kind === 'tidy') { const M = S.mess, i = arg | 0; if (!M || M.f.includes(i)) return false; const Q = messQ(M); if (!Q.it[i] || fdHit(Q, fdCnt(Q, k => M.f.includes(k)), i) < 0) return false; M.f.push(i); moUp(S, 1); if (fdFull(Q, fdCnt(Q, k => M.f.includes(k)))) { const g = 60 + 14 * S.day; S.mess = null; moUp(S, 6); S.gold += g; S.earn += g; S.total += g; log('messok', who, g); } return true; }
  if (kind === 'slap') { if (!S.th) return false; if (--S.th.hp <= 0) { const g = (40 + 10 * S.day) * (today$(S).thief ? 2 : 1), f = S.th.k; S.th = null; S.st[4]++; moUp(S, 6); S.gold += g; S.earn += g; S.total += g; log(f ? 'doused' : 'caught', who, g); } return true; }
  if (kind === 'gbig') {
    const x = S.big?.need[arg]; if (!x || x[2] || !mine || mine.ord || mine.t !== x[0] || mine.lv < x[1]) return false; x[2] = 1; S.items = S.items.filter(i => i !== mine);
    if (S.big.need.every(x => x[2])) { S.st[5]++; const g = Math.round(S.big.pay * (1 + payAdd(S, who))); S.gold += g; S.earn += g; S.total += g; S.gem += 3; log('big', who, g); } else log('part', who, arg); return true;
  }
  if (kind === 'ench') { if (!mine || mine.ord || !ENCH[arg] || mine.el === arg || S.gem < enchCost(S, who) || S.night) return false; S.gem -= enchCost(S, who); mine.el = arg; log('ench', who, arg); return true; }
  if (kind === 'fix') { const o = S.orders.find(o => o.id === arg); if (!o || !o.fix || S.items.some(i => i.ord === o.id) || S.items.length >= slots(S)) return false; if (mine) mine.by = ''; S.items.push({ id: S.nid++, t: o.t, lv: o.from, el: 0, ord: o.id, by: who, sm: [] }); return true; }
  if (kind === 'dig') {
    if (!S.night || S.dig < 1 || S.cave[arg] !== 0) return false; S.dig--; const x = Math.random(), k = x < .34 ? 1 : x < .54 ? 2 : x < .76 ? 3 : x < .86 ? 4 : x < .95 ? 5 : 6, g = k === 6 ? 80 + S.day * 15 : k === 3 ? 20 + S.day * 5 : 0; S.cave[arg] = k;
    if (k === 1) S.ore += 3; else if (k === 2) S.gem += 2; else if (k === 4) S.blank++; else if (k === 5) S.dig = Math.max(0, S.dig - 1); S.gold += g; S.total += g; log('dig', who, k); return true;
  }
  if (kind === 'buy') { const g = GOODS[arg]; if (!g || (con(S, 5) && !S.night) || S.gold < cost$(S, who, arg)) return false; S.gold -= cost$(S, who, arg); S[g.k] += g.q; return true; }
  if (kind === 'up') { if (!S.night || !UPS[arg] || S.up[arg] >= UPS[arg].m || S.gold < upCost(S, arg)) return false; S.gold -= upCost(S, arg); S.up[arg]++; return true; }
  if (kind === 'relic') { if (!S.night || !S.pick.includes(arg)) return false; S.rel.push(arg); S.pick = []; log('relic', who, arg); return true; }
  if (kind === 'next') { if (!S.night || arg !== S.day) return false; S.day++; openDay(S, n); return true; }
  if (kind === 'make') { if (!(arg >= 0 && canMake(S, arg | 0)) || S.blank < 1 || S.ore < 1 || S.items.length >= slots(S)) return false; S.blank--; S.ore--; if (mine) mine.by = ''; S.items.push({ id: S.nid++, t: arg | 0, lv: (has(S, 7) ? 2 : 0) + S.up[9], el: 0, ord: 0, by: who, sm: [hid(who)] }); return true; }
  if (kind === 'take') { const i = S.items.find(i => i.id === arg); if (!i || (i.by && i.by !== who)) return false; if (mine) mine.by = ''; i.by = who; return true; }
  if (kind === 'hang' || kind === 'show') { const sell = kind === 'hang' ? 1 : 0; if (!mine || mine.ord || mine.id !== arg || spot(S, sell).length >= SHELF) return false; S.items = S.items.filter(i => i !== mine); S.shelf.push({ id: mine.id, t: mine.t, lv: mine.lv, el: mine.el, sell, sm: mine.sm }); return true; }
  if (kind === 'flip') { const i = S.shelf.find(i => i.id === arg); if (!i || spot(S, !i.sell).length >= SHELF) return false; i.sell = i.sell ? 0 : 1; return true; }
  if (kind === 'down') { const i = S.shelf.find(i => i.id === arg); if (!i || S.items.length >= slots(S)) return false; S.shelf = S.shelf.filter(x => x !== i); S.items.push({ id: i.id, t: i.t, lv: i.lv, el: i.el, ord: 0, by: '', sm: i.sm || [] }); return true; }
  if (kind === 'melt') { if (!mine || mine.ord || mine.id !== arg) return false; S.items = S.items.filter(i => i !== mine); S.ore += 3; return true; }
  if (kind === 'blow') { if (S.night || S.cd[who] || n < 2) return false; S.cd[who] = (12 - S.up[6]) / (roleOf(S, who) === 4 ? 2 : 1); S.boost = { by: who, left: has(S, 9) ? 11 : 6 }; log('blow', who, 0); return true; }
  if (kind === 'give') {
    const o = S.orders.find(o => o.id === arg); if (!o || !fits(mine, o)) return false;
    S.combo++; const pay = (has(S, 0) ? 15 : 0) + Math.round(o.pay * (1 + payAdd(S, who) + relay(mine) + (o.el ? .12 * S.up[17] : 0) + (today$(S).pay || 0) + fame(S) / 100 + Math.min(.5, (S.combo - 1) * .05)) * (1 + .1 * (mine.lv - o.lv)) * (o.pat > o.max / 2 ? 1.2 : 1));
    S.gold += pay; S.earn += pay; S.total += pay; S.served++; S.sv++; if (o.el) S.st[1]++; if (o.fix) S.st[2]++; if (o.vip) S.st[3]++; S.items = S.items.filter(i => i !== mine); if (o.cnt > 1) { o.cnt--; o.pat = Math.min(o.max, o.pat + o.max * .3); } else S.orders = S.orders.filter(x => x !== o); if (S.orders.length === 0) S.next = Math.min(S.next, 2.5); S.fav[o.ch]++; moUp(S, 3); tally(S, who, 0); if (relay(mine)) { S.st[9]++; moUp(S, 8); tally(S, who, 3); } if (today$(S).bounty) S.ore += 2; log('sold', who, pay);
    if (S.fav[o.ch] % KEEP === 0 && S.fav[o.ch] <= KEEP * 5) { const g = (20 + 15 * love(S, o.ch)) * (has(S, 19) ? 2 : 1); S.gold += g; S.gem += 2; log('fav', o.ch, g); } goalUp(S, 0, 1, 1); goalUp(S, 2, S.combo); return true;
  }
  if (kind === 'hit') {
    const no = () => { S.res[who] = [seq, 'no', 0]; return false; }; if (!mine || mine.id !== arg || mine.lv >= 20) return no();
    const m = hitCost(mine.lv); if (S[m] < 1 && !S.fev) return no(); if (!S.fev && Math.random() >= (has(S, 10) ? .2 : 0) + (S.thm === 6 ? .15 : 0)) S[m]--; const rate = shopRate(S, mine.lv, who), duo = S.duo && S.duo.by !== who; if (S.luck > 0 && !npcOf(who)) S.luck--; tally(S, who, 1); if (duo) { moUp(S, 8); tally(S, who, 3); } S.duo = duo ? null : { by: who, left: has(S, 15) ? 4 : 2.2 };
    let r = 'up'; if (Math.random() * 100 < rate) { if (Math.random() < .06 + (today$(S).crit || 0) + (has(S, 2) ? .1 : 0) + .03 * S.up[18] + (S.thm === 9 ? .06 : 0) + (petLv(S, 4) ? .02 + .01 * petLv(S, 4) : 0) && mine.lv < 19) { r = 'crit'; mine.lv += 2; } else mine.lv++; S.st[7] = Math.max(S.st[7], mine.lv); touch(mine, who); goalUp(S, 1, mine.lv); }
    else if (Math.random() < shopBreak(S, mine.lv)) { if (S.guard > 0) { S.guard--; r = 'save'; } else { r = 'break'; tally(S, who, 2); if (!npcOf(who)) S.brk++; if (has(S, 5)) { S.ore += 6; S.gem++; } if (mine.ord) { S.orders = S.orders.filter(o => o.id !== mine.ord); S.gold = Math.max(0, S.gold - 20); S.combo = 0; } if (mine.lv >= 4) log('broke', who, mine.lv); S.items = S.items.filter(i => i !== mine); } } else { r = 'down'; mine.lv = Math.max(0, mine.lv - 1); }
    S.res[who] = [seq, r, mine.lv, duo ? 1 : 0]; return true;
  }
  return false;
}
// 广播用的精简版：时间取整，避免每一帧都发
const messQ = M => fdTask(M.sd, { d: 2, rows: 5, kinds: [1, 2, 3], need: M.n });
const packShop = S => ({ ...S, mess: S.mess && { ...S.mess, left: Math.ceil(S.mess.left) }, next: Math.ceil(S.next), vis: Math.ceil(S.vis), big: S.big && { ...S.big, left: Math.ceil(S.big.left) }, mer: S.mer && { ...S.mer, left: Math.ceil(S.mer.left) }, th: S.th && { ...S.th, left: Math.ceil(S.th.left) }, fev: Math.ceil(S.fev), foe: S.foe && { ...S.foe, hp: Math.ceil(S.foe.hp), left: Math.ceil(S.foe.left), next: Math.ceil(S.foe.next), warn: Math.ceil(S.foe.warn) }, five: S.five && { ...S.five, left: Math.ceil(S.five.left) }, duo: S.duo && { by: S.duo.by, left: Math.ceil(S.duo.left) }, orders: S.orders.map(o => ({ ...o, pat: Math.ceil(o.pat) })), boost: S.boost && { by: S.boost.by, left: Math.ceil(S.boost.left) }, cd: Object.fromEntries(Object.entries(S.cd).map(([k, v]) => [k, Math.ceil(v)])) });
// 收到别人广播的店铺时逐项校验
function readShop(o) {
  if (!o || typeof o !== 'object') return null; const S = newShop(), N = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v) || 0))), id = v => String(v ?? '').slice(0, 40), A = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? Object.entries(v).slice(0, 24) : [];
  for (const k of ['day', 'gold', 'blank', 'ore', 'gem', 'left', 'next', 'earn', 'lost', 'served', 'total', 'nid', 'combo', 'vis', 'guard', 'luck', 'dig', 'paid', 'brk', 'sv', 'fed']) S[k] = N(o[k], 0, 1e8);
  S.heart = N(o.heart, 0, HEARTS); S.up = UPS.map((x, i) => N(o.up?.[i], 0, x.m)); S.art = [N(o.art?.[0], 0, ART_MAX), N(o.art?.[1], 0, 1e6)]; S.own = N(o.own, 0, 1023) | 1; S.thm = N(o.thm, 0, THEMES.length - 1); S.deco = N(o.deco, 0, 255); if (!(S.own >> S.thm & 1)) S.thm = 0; S.role = Object.fromEntries(obj(o.role).map(([k, v]) => [id(k), N(v, 0, 4)]));
  S.rv = o.rv ? { who: N(o.rv.who, 0, 2), all: N(o.rv.all, 1, 99), sum: N(o.rv.sum, 0, 1e6), goal: N(o.rv.goal, 1, 1e6), won: o.rv.won ? 1 : 0 } : null; S.ev = N(o.ev, 0, DAYS.length - 1); for (const k of ['rel', 'pick']) S[k] = [...new Set(A(o[k]).slice(0, 30).map(i => N(i, 0, RELICS.length - 1)))]; S.night = !!o.night; S.over = !!o.over;
  S.con = Math.max(-1, Math.min(CONS.length, Math.floor(Number(o.con) || 0))); S.offer = A(o.offer).slice(0, 3).map(i => N(i, 0, CONS.length - 1));
  S.staff = A(o.staff).slice(0, STAFF_MAX).map(x => ({ k: N(x?.k, 0, STAFF.length - 1), lv: N(x?.lv, 1, TRAIN_MAX), o: N(x?.o, 0, 1e8) })).filter((x, i, a) => a.findIndex(y => y.k === x.k) === i); S.owe = o.owe ? 1 : 0; S.stock = N(o.stock ?? 1, 0, 2);
  const sm = v => [...new Set(A(v).slice(0, 4).map(x => N(x, 0, 996)))]; S.mo = N(o.mo, 0, 100); S.fev = N(o.fev, 0, FEVER); S.fd = o.fd ? 1 : 0; S.tro = N(o.tro, 0, 1e4); S.mvp = id(o.mvp); S.bw = Math.max(-1, Math.floor(Number(o.bw ?? -1) || 0)); S.five = o.five ? { by: id(o.five.by), to: N(o.five.to, 0, 996), left: N(o.five.left, 0, 9) } : null;
  S.td = Object.fromEntries(obj(o.td).map(([k, v]) => [id(k), [0, 1, 2, 3, 4].map(i => N(v?.[i], 0, 1e6))])); S.box = Object.fromEntries(obj(o.box).map(([k, v]) => [id(k), N(v, 0, 2)])); S.foe = o.foe ? { k: N(o.foe.k, 0, 4), hp: N(o.foe.hp, 0, 1e7), max: N(o.foe.max, 1, 1e7), left: N(o.foe.left, 0, 99), next: N(o.foe.next, 0, 20), warn: N(o.foe.warn, 0, 9), df: Object.fromEntries(obj(o.foe.df).map(([k]) => [id(k), 1])) } : null;
  S.bp = N(o.bp, 0, 63); S.tre = N(o.tre, 0, 31); S.pets = PETS.map((_, i) => N(o.pets?.[i], 0, PET_MAX)); S.pet = N(o.pet, 0, PETS.length); if (S.pet && !S.pets[S.pet - 1]) S.pet = 0; S.qs = JOBS.map((_, i) => N(o.qs?.[i], 0, 5)); S.st = S.st.map((_, i) => N(o.st?.[i], 0, 1e6));
  S.trips = A(o.trips).slice(0, TRIPS).map(x => ({ p: N(x?.p, 0, 4), t: N(x?.t, 0, 14), lv: N(x?.lv, 0, 20), el: N(x?.el, 0, 3) })); S.rep = A(o.rep).slice(0, TRIPS).map(x => [N(x?.[0], 0, 4), x?.[1] ? 1 : 0, N(x?.[2], 0, 1e5), N(x?.[3], 0, 6), x?.[4] ? 1 : 0, N(x?.[5], 0, 14), N(x?.[6], 0, 20), N(x?.[7], 0, 1e5)]);
  S.cave = A(o.cave).slice(0, CELLS).map(i => N(i, 0, 6)); S.hi = [0, 1, 2, 3].map(i => o.hi?.[i] ? 1 : 0); S.fav = [0, 1, 2, 3, 4, 5].map(i => N(o.fav?.[i], 0, 1e6)); S.pl = [0, 1, 2].map(i => N(o.pl?.[i] ?? -1, -1, 99)); S.mess = o.mess ? { sd: N(o.mess.sd, 1, 1e9), n: N(o.mess.n, 3, 8), f: A(o.mess.f).slice(0, 12).map(i => N(i, 0, 40)), left: N(o.mess.left, 0, 60) } : null;
  S.big = o.big ? { ch: N(o.big.ch, 0, 5), who: N(o.big.who, 0, BOSS.length - 1), need: A(o.big.need).slice(0, 3).map(x => [N(x?.[0], 0, 14), N(x?.[1], 1, 15), x?.[2] ? 1 : 0]), pay: N(o.big.pay, 0, 1e6), left: N(o.big.left, 0, 99) } : null;
  S.mer = o.mer ? { k: N(o.mer.k, 0, WARES.length - 1), p: N(o.mer.p, 0, 1e5), left: N(o.mer.left, 0, 99) } : null; S.th = o.th ? { hp: N(o.th.hp, 0, 99), left: N(o.th.left, 0, 99), k: o.th.k ? 1 : 0 } : null;
  S.goal = o.goal ? { k: N(o.goal.k, 0, 3), n: N(o.goal.n, 1, 99), got: N(o.goal.got, 0, 99), pay: N(o.goal.pay, 0, 1e5) } : null; S.duo = o.duo ? { by: id(o.duo.by), left: N(o.duo.left, 0, 9) } : null;
  S.items = A(o.items).slice(0, SLOTS + 2).map(i => ({ id: N(i?.id, 0, 1e8), t: N(i?.t, 0, 14), lv: N(i?.lv, 0, 20), el: N(i?.el, 0, 3), ord: N(i?.ord, 0, 1e8), by: id(i?.by), sm: sm(i?.sm) }));
  S.shelf = A(o.shelf).slice(0, SHELF * 2).map(i => ({ id: N(i?.id, 0, 1e8), t: N(i?.t, 0, 14), lv: N(i?.lv, 0, 20), el: N(i?.el, 0, 3), sell: i?.sell ? 1 : 0, sm: sm(i?.sm) }));
  S.orders = A(o.orders).slice(0, 4).map(i => ({ id: N(i?.id, 0, 1e8), ch: N(i?.ch, 0, 5), t: N(i?.t, 0, 14), lv: N(i?.lv, 1, 15), el: N(i?.el, 0, 3), fix: i?.fix ? 1 : 0, rush: i?.rush ? 1 : 0, cnt: N(i?.cnt, 1, 2), from: N(i?.from, 0, 15), pay: N(i?.pay, 0, 1e6), pat: N(i?.pat, 0, 999), max: N(i?.max, 1, 999), vip: i?.vip ? 1 : 0 }));
  S.boost = o.boost ? { by: id(o.boost.by), left: N(o.boost.left, 0, 20) } : null; S.cd = Object.fromEntries(obj(o.cd).map(([k, v]) => [id(k), N(v, 0, 60)])); S.ack = Object.fromEntries(obj(o.ack).map(([k, v]) => [id(k), N(v, 0, 1e9)]));
  S.res = Object.fromEntries(obj(o.res).map(([k, v]) => [id(k), [N(v?.[0], 0, 1e9), id(v?.[1]), N(v?.[2], 0, 20), v?.[3] ? 1 : 0]])); S.log = [N(o.log?.[0], 0, 1e8), id(o.log?.[1]), typeof o.log?.[2] === 'string' ? id(o.log[2]) : N(o.log?.[2], 0, 20), N(o.log?.[3], 0, 1e7)]; return S;
}
