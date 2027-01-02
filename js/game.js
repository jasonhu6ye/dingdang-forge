// 冲到 +1…+20 的成功率；失败后碎掉的概率（其余为退1级）。改数值只改这两行。
const RATE = [100, 92, 84, 75, 60, 56, 50, 45, 40, 34, 28, 23, 18, 14, 10, 9, 8, 7, 6, 5];
const BREAK = [0, .1, .1, .15, .2, .25, .3, .35, .4, .45, .5, .55, .6, .65, .7, .72, .74, .76, .78, .8];
// 对战模式用的成功率和碎裂率（比百炼塔、合伙开店好冲）
const PKR = [100, 94, 88, 82, 75, 70, 65, 60, 56, 52, 48, 45, 42, 39, 36, 34, 32, 30, 28, 26];
const PKB = [0, .08, .1, .12, .15, .2, .25, .3, .35, .4, .44, .48, .52, .56, .6, .62, .64, .66, .68, .7];
const MAX = 20, CAP = 120, TRIO = 5, CRIT = .06;   // CAP：总分上限；TRIO：三件同种武器加几分；CRIT：成功时直接升2级的机会
// 模式：b 胚子数，s 秒数，up 成功率加成，dead 失败必碎，sum 比最高三件总和，goal 先到这个等级就赢，hex 敲出+8以上坑对手，bg 电脑收手等级，h 完整规则
// spr 最后20秒加成功率，combo 连中加成功率，rage 碎了攒怒气，chase 落后加成功率
const MODES = [
  { n: '经典赛', d: '10个胚子，2分钟，比谁的一件等级最高', b: 10, s: 120, spr: 10, bg: 9, h: '每人10个胚子，2分钟内随便敲，挑一件最满意的提交，等级最高的赢。同级时，剩余胚子多的赢。最后20秒是冲刺时间，成功率加10%。' },
  { n: '闪电战', d: '45秒，连着敲中，成功率越来越高', b: 5, s: 45, combo: 3, bg: 9, h: '只有5个胚子和45秒。每连中一锤，下一锤成功率多3%，最多多15%，失败就清零。按住强化键能连敲，手快有优势。' },
  { n: '生死锤', d: '失败必碎，但碎了会攒怒气', b: 10, s: 90, up: 10, dead: 1, rage: 8, bg: 8, h: '成功率加10%，但失败必碎，绝不退级。每碎一个攒一层怒气，下一锤成功率多8%，最多多24%，敲中后清零。' },
  { n: '三件套', d: '比最高三件的总和，三件同种武器再加5', b: 10, s: 150, sum: 1, bg: 7, h: '比等级最高的三件加起来有多高。如果用三件同种武器参赛，总分再加5，游戏会自动选总分最高的搭配。开局先看看哪种武器最多。' },
  { n: '竞速赛', d: '谁先敲出+12谁赢，落后的人更容易成功', b: 10, s: 150, goal: 12, chase: 10, h: '谁先敲出+12谁马上赢，超时就比等级。比领先的人低3级以上时，成功率加10%，随时能追上来。' },
  { n: '互坑赛', d: '敲到+8以上就能坑人，点对手头像选目标', b: 10, s: 120, hex: 1, bg: 9, h: '每次敲到+8以上，就让一个对手最强的胚子退1级。点对手的头像能锁定目标，不选就随机。已经提交的人不会被坑，所以早交早安全。' },
  { n: '合伙开店', d: '1到4人合作接订单、打装备、赚金币、升级店铺', b: 10, s: 120, coop: 1, h: '和朋友一起开铁匠铺：接订单、打装备、赚金币，打烊后升级店铺。详细玩法在主页的“怎么玩”里。' },
  { n: '传炸弹', d: '轮流敲同一件，碎在谁手上谁这回合没分', b: 1, s: 180, h: '每回合随机排顺序，一人敲一锤再传给下一个，每锤7秒。敲到+几就得几分。连着敲中，从第2锤起每锤多1分，最多多4分。每回合第一个敲到+5、+10、+15、+20的人，另得3、6、10、20分。碎在谁手上，谁这回合的分全没了，其他人另加3分，把装备递给他的人再加3分。谁敲到+20，谁独赢这回合。有的回合会出特殊胚子：金胚冲关奖翻倍，硬胚不容易碎，急胚每锤只有4秒但每锤多2分。3分钟到了就是最后一回合，积分双倍，失败必碎。平分打加时赛，加时赛里碎了就淘汰。幸运粉、免碎符、跳过，每局各用一次。' },
  { n: '见好就收', d: '大家一起敲，收手拿分，碎了全没', b: 1, s: 120, pg: 0, h: '大家一起敲同一件，每一步暗中选“收手”还是“再敲”。收手就拿走现在的分，只有你一个人收手再多5分。碎了，还在敲的人这回合都是0分。每人每局有一次“护着敲”：这一锤要是碎了，能保住一半的分。共5回合，最后一回合双倍。' },
  { n: '真假锤', d: '轮流当铁匠，其他人猜这一锤的结果', b: 1, s: 120, pg: 1, h: '轮流当铁匠，偷偷选稳锤、虚锤或猛锤，其他人猜结果。猜中得5分，连着猜中每次再多1分，最多多3分。猜错的人越多，铁匠得分越多。可以用喊话骗人。' },
  { n: '拍卖会', d: '暗中出价抢装备，几个人撞价就作废', b: 1, s: 120, pg: 2, h: '每人100金币，每回合再发10金币，共8件装备，暗中出价。最高价拿走，几个人出一样的价就都作废。装备几级得几分，第2件同种武器多5分，第3件起多10分。每3件有一个神秘箱，可能是+1也可能是+20。最后一件压轴，得分双倍。剩下的每10金币算1分。' },
  { n: '淘汰赛', d: '每隔几锤，等级最低的人出局', b: 1, s: 120, pg: 3, h: '每人一件+3的装备，同时选轻锤、重锤或拼命锤，每3锤等级最低的出局，剩两个人时敲4锤。每人能使坏一次，让领先的人退2级。出局的人变成幽灵，每一锤都能投票：推一把最低的人升1级，或者绊一脚让领先的人退1级。' },
  { n: '锦标赛', d: '连打三场不同模式，总分最高夺冠', b: 1, s: 120, cup: 1, h: '抽三种不同的模式连着打，每场第一名得10分，后面依次得7、5、3、2、1分。三场打完，总分最高的是冠军，另外拿80装扮币，其他人拿20。平分就并列冠军。' },
  { n: '节日赛', d: '节日和周末才开，三成机会连升2级', b: 8, s: 90, up: 8, crit: .3, spr: 10, bg: 10, fest: 1, h: '节日和周六周日才开。每人8个胚子，90秒，成功率加8%，每次敲中有三成机会直接升2级。节日期间打满3局，送限定装扮和100装扮币。' },
  { n: '排位赛', d: '', b: 10, s: 120, hide: 1, h: '' },
  { n: '抢单赛', d: '同样的货堆各找各的，五单拼总分', b: 1, s: 120, cap: 6, who: '2到6人', h: '所有人面前是一模一样的货堆，各找各的，共5单。找对一件10分，连着找对分更高。最先找齐的三个人另加30、20、10分，第一个找齐以后，其他人还有6秒。最后一单双倍。' },
  { n: '抢货赛', d: '大家翻同一堆，被别人拿走就没了', b: 1, s: 120, cap: 4, who: '2到4人', h: '所有人翻同一堆货，谁先点到就归谁，被拿走就没了。每件10分，每单抢得最多的人另加20分。共5单，最后一单双倍。' },
  { n: '翻货淘汰', d: '每一轮最慢的人出局', b: 1, s: 120, cap: 6, who: '3到6人', h: '每一轮最慢找齐的人出局，留到最后的人赢。出局以后还能扔捣乱牌，给场上的人添乱。' },
  { n: '组队翻货', d: '两队对抗，队友分头找', b: 1, s: 120, cap: 6, who: '4到6人', h: '分成红蓝两队，每队一堆货，队友分头找，进度算在一起。先找齐的队每人加30分，两队总分比高低。共5单，最后一单双倍。' },
  { n: '你说我找', d: '一个人描述，其他人找，合作过关', b: 1, s: 120, cap: 4, who: '2到4人', h: '轮流当掌柜。掌柜只看得到要找什么，用词告诉大家它是什么样，不能说名字。其他人只看得到货堆，点错扣2秒。平均每回合找到3件就过关，最高三颗星。' },
  { n: '翻仓打妖王', d: '一起找齐东西，丢过去打妖王', b: 1, s: 120, cap: 4, who: '1到4人', h: '大家一起翻一堆货，找齐就丢过去打妖王一下，找得快打两下。妖王会不停使坏。10单内把它打跑就赢，三次没找齐就输。' },
  { n: '口袋快速局', d: '敲装备走棋，敲到+几走几格', b: 1, s: 120, cap: 4, who: '2到4人', h: '不掷骰子，改敲装备：每回合最多敲5下，敲到+几走几格，碎了不走。+4能起飞，+6走完再来一件。口袋能装3件道具，飞机先全部到家的人赢。' },
  { n: '口袋经典局', d: '没有道具，每人三架飞机', b: 1, s: 120, cap: 4, who: '2到4人', h: '没有道具，也没有突发事件。小地图每人3架飞机，大地图2架，其他规则和快速局一样，一局长一些。' },
  { n: '消消乐比赛', d: '90秒，看谁消得多', b: 1, s: 90, cap: 4, who: '2到4人', h: '大家拿到同一盘，90秒里看谁分高。四个连一起出炮，五个连一起出彩球。消得越多，越能锁住领先的对手。' },
  { n: '翻牌子比赛', d: '轮流翻牌，看谁记得牢', b: 1, s: 120, cap: 4, who: '2到4人', h: '轮流翻两张，一样就拿走，还能接着翻。一对1分，连着对第3次起每对多1分，金牌3分。翻错就换下一个人。' },
  { n: '经典抢猜', d: '一个人画，其他人抢着猜', b: 1, s: 75, cap: 8, who: '2到8人', h: '轮流挑一个词画出来，其他人打字抢着猜。越早猜中分越高，画的人看有几个人猜中拿分。只有两个人就合作得分。' },
  { n: '捣乱画室', d: '每一轮抽一条怪规矩', b: 1, s: 75, cap: 8, who: '2到8人', h: '和经典抢猜一样，可是每一轮都有一条怪规矩：只能画直线、闭着眼睛画、画是倒过来的……一共12条。' },
  { n: '组队对画', d: '两队同时画同一个词，先猜中的得分', b: 1, s: 75, cap: 8, who: '4到8人', h: '分成红蓝两队，两边各有一个人同时画同一个词，只看得到自己队的画。哪队先猜中，那一队拿10分。' },
  { n: '传话画画', d: '看词画画，看画写词，最后看歪成什么样', b: 1, s: 75, cap: 8, who: '4到8人', h: '每人先按词画一幅，传给下一个人看画写词，再传给下一个人看词画画。最后一本一本翻开，看看歪成了什么样。' },
  { n: '抢答翻货', d: '喊一样抢一样，谁先点到归谁', b: 1, s: 55, cap: 6, who: '2到6人', h: '所有人翻同一堆货。上面喊一样东西，谁先点到谁得10分，马上喊下一样。点错要歇一秒。共3回合，每回合抢得最多的人另加20分，最后一回合双倍。' },
  { n: '烫手翻货', d: '找到才能把炸药传出去', b: 1, s: 120, cap: 6, who: '2到6人', h: '炸药在谁手上，谁就得赶快找出上面喊的东西，找到了自动传给下一个人。炸药什么时候炸没人知道，只看得出它越来越烫。炸在谁手上，谁丢一条命，每人两条命，留到最后的赢。' },
  { n: '躲猫猫', d: '先藏好自己，再去抓别人', b: 1, s: 120, cap: 6, who: '2到6人', h: '每回合先用12秒在货堆里挑一样东西躲到后面，只露半个脑袋。然后35秒里去抓别人：抓到一个10分，到最后每有一个人没找到你，你也得10分。共3回合，最后一回合双倍。' },
  { n: '限时大扫除', d: '三分钟一起清单子，看能清几单', b: 1, s: 180, cap: 4, who: '1到4人', h: '大家一起翻同一堆货，一单清完马上来下一单，一共3分钟。清5单过关，8单两颗星，11单三颗星。捡到牌能帮大家提速。' },
  { n: '独苗赛', d: '只有一个胚子，碎了从+0重来', b: 1, s: 75, soul: 1, bg: 8, h: '每人只有一个胚子，75秒。碎了不会没，回到+0接着敲。什么时候收手全看你，提交时等级最高的赢。' },
  { n: '擂主赛', d: '谁的等级最高谁守擂，占得久的赢', b: 10, s: 90, hill: 1, bg: 9, h: '不用提交。90秒里，谁手上最高的一件是全场最高，谁就是擂主，每占一秒得一分，并列时都算。碎掉就会丢擂，占得最久的赢。' },
  { n: '偷级赛', d: '连中3锤，偷走对手1级', b: 10, s: 100, steal: 1, bg: 9, h: '连着敲中3锤，就从一个对手最强的胚子上偷1级，加到你正在敲的这件。点对手头像能锁定目标，不选就随机。已经提交的人偷不到。' },
  { n: '全家福', d: '8个胚子的等级全加起来比', b: 8, s: 120, all: 1, bg: 4, h: '比的是所有没碎的胚子加起来的等级。别只盯着一件敲，平均往上抬更稳，碎一个就少一份。' },
  { n: '赶工赛', d: '按单子交货，等级要刚刚好', b: 4, s: 100, del: 1, bg: 8, h: '大家拿到一样的单子，每张单要一件刚好是某个等级的装备，敲高了也不行。交一件得到和等级一样多的分，+7以上多3分。胚子用不完，碎了马上换新的，100秒里分最高的赢。' },
  { n: '蒙眼赛', d: '看不见等级，全靠自己记', b: 6, s: 90, blind: 1, bg: 8, h: '6个胚子的等级都盖着，对手的也看不见。只告诉你敲中了、退级了还是碎了，自己记住每件大概到几级，再挑一件提交。敲中时偶尔会连升2级，也会告诉你。' },
  { n: '大挪移', d: '每25秒，最好的一件传给下家', b: 6, s: 120, swap: 1, bg: 9, h: '每过25秒，每个人手上最强的一件传给下一位，同时收到上一位的。快到换的时候，先想想敲高了会便宜谁。最后一次换完以后，敲到的都是自己的。提早提交就不用换。' },
  { n: '乱炉赛', d: '炉子每12秒换一种脾气', b: 10, s: 120, storm: 1, bg: 9, h: '炉子每12秒换一种脾气：旺火成功率高，冷炉成功率低，护炉不会碎，脆炉一失败就碎，爆火和猛火容易连升2级。看准时机敲重要的那件。' },
  { n: '三十锤', d: '每人只有30锤，一锤都别浪费', b: 6, s: 120, lim: 30, bg: 9, h: '每人6个胚子，一共只能敲30锤，时间够用。30锤敲完自动交最高的一件，等级最高的赢。' },
  { n: '红蓝战', d: '分两队，全队等级加起来比', b: 8, s: 120, team: 1, bg: 8, h: '分成红蓝两队，人数单数时补一个电脑。每人交一件，全队加起来高的赢。看看两队差多少，再决定稳一点还是冲一把。' },
  { n: '口袋组队局', d: '两人一队，队友之间不会撞', b: 1, s: 120, cap: 4, who: '4人', h: '两两一队，规则和快速局一样，口袋道具也有。队友的飞机撞不到你，和队友停在一起，对手也撞不动。自己的飞机都到家了，就接着帮队友走。一队四架全部到家就赢。' }
];
const capOf = md => MODES[md]?.cap || (MODES[md]?.coop ? 4 : 6), capM = M => M?.rk ? RANK_N : capOf(M?.md);   // 各模式最多几个人
// 百炼塔：单人闯关，每层在限定胚子和时间内敲出目标等级；每逢5的倍数是失败必碎的险关
const FLOORS = 20;
const floorOf = f => { const dead = f % 5 === 0; return { n: `百炼塔 第${f}层`, b: dead ? 8 : [8, 6, 7][f % 3], s: 75, goal: dead ? 4 + f / 5 : Math.min(11, 4 + Math.floor(f * .36)), up: dead ? 10 : 0, dead: dead ? 1 : 0 }; };
const mode = () => Net.M?.tw ? floorOf(Net.M.tw) : MODES[Net.M?.md] || MODES[0];
// 炉火事件：每局两次，各12秒，所有人同时享受（由对局编号算出，不用另外同步）
const EVENTS = [{ n: '炉火旺盛', d: '成功率+15%', hot: 15 }, { n: '护炉时刻', d: '失败不会碎', safe: 1 }, { n: '暴击时刻', d: '升2级机会大增', crit: .4 }];
function eventNow() {
  const M = Net.M; if (M?.ph !== 'forge') return null; const s = mode().s, t = s - (phaseEnd - Date.now()) / 1000; if (mode().storm) return stormNow(M, t, s);
  for (const [i, at] of [s * .3, s * .68].entries()) if (t >= at && t < at + 12) return { ...EVENTS[(M.id >> i * 3) % 3], left: Math.ceil(at + 12 - t) }; return null;
}
const PROPS = [['护身符', '下次失败不退级也不碎'], ['幸运粉', '下一锤成功率+20%'], ['跳级石', '下次成功直接升2级'], ['捣蛋球', '随机让一个对手的最强胚子退1级'], ['万能胶', '修好最近碎掉的一件，等级减2']];
const SAY = ['来战！', '稳了', '哎呀！', '求放过'];
// 各模式自己的加成：f 是敲的人（我的锻造台或电脑）
function edge(f) {
  const m = mode(); if (!f || Net.M?.tw) return []; const o = [], left = (phaseEnd - Date.now()) / 1000;
  if (m.spr && left <= 20) o.push(['冲刺', m.spr]); if (m.combo && f.cb) o.push(['连击', Math.min(15, f.cb * m.combo)]); if (m.rage && f.rg) o.push(['怒气', Math.min(24, f.rg * m.rage)]);
  if (m.chase && Net.M.pl.some(id => (stat(id)?.best || 0) >= (f.pub?.best || 0) + 3)) o.push(['追赶', m.chase]); return o;
}
const rate = (lv, luck, f) => clamp((Net.M?.tw ? RATE : PKR)[lv] + (mode().up || 0) + (eventNow()?.hot || 0) + (luck ? 20 : 0) + edge(f).reduce((a, x) => a + x[1], 0), 1, 100);
const brk = lv => eventNow()?.safe ? 0 : mode().dead || eventNow()?.dead ? 1 : (Net.M?.tw ? BREAK : PKB)[lv];
const top3 = a => a.map(x => x.lv).sort((x, y) => y - x).slice(0, 3).reduce((x, y) => x + y, 0);
const trio = a => { let best = top3(a), t = -1; for (let i = 0; i < 6; i++) { const g = a.filter(x => x.t === i && x.lv > 0); if (g.length > 2 && top3(g) + TRIO > best) { best = top3(g) + TRIO; t = i; } } return [best, t]; };   // 三件套总分，t 是凑成一套的武器
const sum3 = a => trio(a)[0];

const $ = id => document.getElementById(id);
const cv = $('cv'), c = cv.getContext('2d');
const load = (k, d) => { try { return localStorage.getItem('dd_' + k) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('dd_' + k, v); } catch (e) {} };
const rnd = n => Math.floor(Math.random() * n);
const clean = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 8);
const isBot = id => /^bot\d$/.test(id);

let VW = 0, VH = 0, T = 0, screen = 'menu', busy = false, solo = false;
let hero = clamp(+load('hero', rnd(6)) | 0, 0, 5), heroX = hero;
let F = null;            // 我的锻造台
let bots = {};           // 房主代管的电脑玩家
let phaseEnd = 0, duelT0 = 0, duelSfx = 0, key = '';
const parts = [], pops = [], seenEv = {};
$('nick').value = clean(load('nick', '')) || '铁匠' + (10 + rnd(90));
const nick = () => clean($('nick').value) || '无名铁匠';

/* ---------- 界面切换 ---------- */
function show(s) {
  screen = s; document.body.dataset.s = s; for (const x of ['menu', 'wait', 'forge', 'duel', 'coop', 'bomb', 'party', 'den', 'find', 'fly', 'ludo', 'fun', 'toy', 'paint', 'easel']) $(x).hidden = x !== s; if (s !== 'den') $('dRule').hidden = true; if (s !== 'den' && s !== 'fun' && s !== 'fly') $('fMap').hidden = true; if (s !== 'fun') $('uRule').hidden = true; if (s !== 'fly') $('yRule').hidden = true; if (s !== 'paint') $('hhRule').hidden = $('hhAlb').hidden = true;
  if (s === 'menu') { shelf(); home(); } else $('roomBox').hidden = $('rank').hidden = true;
  if (s === 'coop') requestAnimationFrame(goodsIcons); if (s === 'bomb') requestAnimationFrame(bombIcons);
  Sfx.setMode(s === 'forge' || s === 'bomb' || s === 'party' || s === 'find' || s === 'ludo' || s === 'toy' || s === 'easel' ? 'fight' : 'menu');
}
let waitCode = '', toastT; function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 2200); }
function setText(id, s) { const e = $(id); if (e.textContent !== s) e.textContent = s; }

/* ---------- 房间 ---------- */
const newM = ep => ({ id: 0, ep, ph: 'wait', md: clamp(+load('mode', 0) | 0, 0, MODES.length - 1), tw: 0, bn: 0, pl: [], bc: [], left: 0, res: null });
function lobbyUI() {
  const on = Net.status === 'on';
  for (const b of ['quick', 'make', 'joinBtn']) $(b).disabled = !on || busy;
  $('solo').disabled = busy;
  setText('netNote', on ? `十个胚子，赌出最强一锤 · ${Math.max(1, new Set(Net.lobby.peers().filter(p => p.kind === 'viewer' && p.presence.on).map(p => p.by || p.peer)).size)}人在线` : Net.status === 'off' ? '当前连不上联机服务器，可以先单人练习，稍后刷新再试' : '正在连接联机大厅…');
  if (screen !== 'menu') return;
  const rs = on ? Net.openRooms().filter(r => !r.k).slice(0, 6) : []; $('rooms').hidden = $('roomN').hidden = !rs.length; setText('roomN', String(rs.length));
  const sig = JSON.stringify(rs); if (sig === $('rooms').dataset.s) return; $('rooms').dataset.s = sig;
  $('rooms').replaceChildren(...rs.map(r => { const b = document.createElement('button'); b.textContent = `${clean(r.by) || '朋友'}的${MODES[r.m]?.n || '房间'} ${r.n}/${capOf(r.m)}`; b.onclick = () => enter(r.c, false); return b; }));
}
async function enter(code, create) {
  if (busy) return; busy = true; lobbyUI(); toast('正在进入房间…');
  try {
    solo = false; await Net.join(code, create);
    if (Net.host) Net.M = newM(1);
    key = ''; F = null; location.hash = 'r-' + code; $('toast').hidden = true; keepBack(code);
    show('wait'); push(); Net.sync(Net.room.peers()); if (Net.M && !Net.host) onM(Net.M);
  } catch (e) {
    Net.leave(); toast(e.message === 'empty' ? '没有找到这个房间' : e.message === 'full' ? '房间已经满了' : '进房失败，请再试一次');
  }
  busy = false; lobbyUI();
}
const code4 = () => String(1000 + rnd(9000));
function leave() {
  dropBack();
  const hb = HUB.from && !FUN.from && !DEN.from && !FLY.from || isHh(Net.M?.md), fn = FUN.from && !DEN.from && !FLY.from || isFun(Net.M?.md), fl = FLY.from || isFly(Net.M?.md), dn = DEN.from || isDen(Net.M?.md); Net.leave(); F = null; SH = C = null; key = ''; bots = {}; solo = false; hb ? hhOpen() : fn ? funOpen() : fl ? flyOpen() : dn ? denOpen() : show('menu'); lobbyUI();
  try { history.replaceState(null, '', '#'); } catch (e) { location.hash = ''; }
}
Net.onEnd = () => { const c0 = Net.code; toast('和房间断开了'); leave(); if (c0) keepBack(c0); };
Net.onLobby = () => { lobbyUI(); if (Net.status === 'on' && !autoJoined) { autoJoined = true; const m = /^#r-(\d{4})$/.exec(location.hash); if (m && screen === 'menu') enter(m[1], true); } };
let autoJoined = false;
Net.onPlayers = () => { seeDrops(); if (Net.host && isCoop()) hostActs(); if (Net.host && Net.M?.ph === 'bomb') bombActs(); };
Net.onHost = () => { if (!Net.M) Net.M = newM(1); if (isCoop()) SH = readShop(Net.M.shop); if (Net.M.ph === 'forge') { phaseEnd = Date.now() + Net.M.left * 1000; for (const id of Net.M.pl) if (isBot(id) && !bots[id]) bots[id] = newBot(); } toast('原房主离开，你来当房主'); };
Net.onM = m => onM(m);

/* ---------- 对局：房主推进，其他人跟随 ---------- */
function people() { return [...Net.players.values()].filter(p => p.ord > 0).sort((a, b) => a.ord - b.ord); }
function roster(M) {   // 等待室里的四个位置
  const cap = capM(M), a = people().slice(0, cap).map(p => p.id); for (let i = 0; i < (MODES[M?.md]?.coop ? 0 : M?.bn || 0) && a.length < cap; i++) a.push('bot' + i); return a;
}
function info(id) {
  const M = Net.M; const r = M?.res?.find?.(x => x.id === id); 
  if (id === Net.me) return { nm: nick(), ch: hero };
  if (isBot(id)) { const i = +id[3], ch = M?.bc?.[i] ?? (hero + 1 + i) % 6; return { nm: '电脑' + HEROES[clamp(ch | 0, 0, 5)].n, ch: clamp(ch | 0, 0, 5) }; }
  const p = Net.players.get(id)?.p || r; return { nm: clean(p?.nm) || '玩家', ch: clamp(p?.ch | 0, 0, 5) };
}
function stat(id) {   // 某人在本局的锻造状态
  const M = Net.M, s = id === Net.me ? F && F.pub : isBot(id) ? (Net.host ? bots[id]?.pub : Net.players.get(Net.auth)?.p.b?.[id]) : Net.players.get(id)?.p.s;
  if (!s || s.k !== M?.id) return null;
  return { hp: clamp(s.hp | 0, 0, CAP), best: clamp(s.best | 0, -1, CAP), left: clamp(s.left | 0, 0, 10), n: clamp(s.n | 0, 0, 999), em: Array.isArray(s.em) ? s.em : [0], sub: Array.isArray(s.sub) ? [clamp(s.sub[0] | 0, 0, 5), clamp(s.sub[1] | 0, -1, CAP), clamp(s.sub[2] | 0, 0, MAX)] : null, ev: Array.isArray(s.ev) ? s.ev : [0], w: clamp(s.w | 0, 0, 5) };
}
function startMatch() {
  if (mode().cup) { const q = cupDraw(); Net.M = { ...Net.M, cup: { r: 0, q, p: {}, id: 1 + rnd(1e6) }, md: q[0] }; }
  if (mode().coop) return startCoop(!!savedShop());
  if (isDen(Net.M.md)) return findStart(); if (isFly(Net.M.md)) return flyStart(); if (isFun(Net.M.md)) return funStart(); if (isHh(Net.M.md)) return hhStart(); if (Net.M.md === 7) return bombStart(); if (mode().pg != null) return partyStart(); if (mode().team && roster(Net.M).length % 2) Net.M = { ...Net.M, bn: (Net.M.bn || 0) + 1 }; const M = Net.M, pl = roster(M); if (pl.length < 2) return toast('至少要两个人，可以加电脑');
  const used = new Set(pl.filter(i => !isBot(i)).map(i => info(i).ch)), free = [0, 1, 2, 3, 4, 5].filter(i => !used.has(i)).sort(() => Math.random() - .5);
  Net.M = { ...M, id: 1 + rnd(1e6), ph: 'forge', pl, bc: M.cup?.r > 0 && M.bc.length ? M.bc : [...free, 0, 1, 2, 3, 4].slice(0, 5), left: mode().s, tw: 0, res: null, sw: null };
  bots = {}; for (const id of pl) if (isBot(id)) bots[id] = newBot();
  onM(Net.M);
}
function startTower(f) {   // 单人闯关
  if (screen === 'menu') { solo = true; Net.solo(); key = ''; }
  Net.M = { ...newM(1), id: 1 + rnd(1e6), ph: 'forge', tw: clamp(f, 1, FLOORS), pl: [Net.me] }; Net.M.left = mode().s; bots = {}; onM(Net.M);
}
function finish() {
  const M = Net.M;
  const res = M.pl.map(id => { const s = stat(id), i = info(id), sub = s?.sub || [s?.w || 0, s ? mode().hill || mode().del ? s.hp : s.best : -1, Math.min(MAX, Math.max(0, s?.best || 0))]; return { id, nm: i.nm, ch: i.ch, t: sub[0], lv: sub[1], top: sub[2], left: s ? s.left : 0, n: s ? s.n : 0 }; });
  const score = r => r.lv * 100 + r.left; res.forEach(r => r.rk = r.lv < 0 ? 9 : 1 + res.filter(o => score(o) > score(r)).length); if (M.tw) res[0].rk = res[0].lv >= mode().goal ? 1 : 2;
  rushRes(res); Net.M = { ...M, ph: 'duel', res }; onM(Net.M);
}
function onM(m) {   // 收到（或自己产生）新的对局状态
  if (!['wait', 'forge', 'duel', 'coop', 'bomb', 'party', 'find', 'ludo', 'toy', 'easel'].includes(m.ph)) return;
  if (!Array.isArray(m.pl) || (m.ph === 'duel' && !Array.isArray(m.res))) return;
  if (!Net.host) m = { ...m, sw: m.sw && Array.isArray(m.sw.g) ? { n: m.sw.n | 0, g: m.sw.g.slice(0, 6).filter(Array.isArray).map(g => [String(g[0]), String(g[1]), g[2] | 0, g[3] | 0]) } : null, pl: m.pl.slice(0, 8).map(String), cw: (Array.isArray(m.cw) ? m.cw : []).slice(0, 30).map(w => hhStr(w).slice(0, 8)).filter(w => hwFlat(w)), kk: (Array.isArray(m.kk) ? m.kk : []).slice(0, 6).map(String), res: Array.isArray(m.res) ? m.res.slice(0, 6).map(r => ({ id: String(r.id), nm: clean(r.nm), ch: clamp(r.ch | 0, 0, 5), t: clamp(r.t | 0, 0, 5), lv: clamp(r.lv | 0, -1, CAP), top: clamp(r.top | 0, 0, MAX), left: clamp(r.left | 0, 0, 10), n: clamp(r.n | 0, 0, 999), rk: r.rk | 0 })) : null };
  if (m.ph === 'coop' && !Net.host) { const S = readShop(m.shop); if (!S) return; m = { ...m, shop: S }; }
  if (m.ph === 'bomb' && !Net.host) { const B = readBomb(m.bm, m.pl); if (!B) return; m = { ...m, bm: B }; }
  if (m.ph === 'party' && !Net.host) { const P = readParty(m.py, m.pl); if (!P) return; m = { ...m, py: P }; }
  if (m.ph === 'find' && !Net.host) { const P = readFind(m.fd, m.pl); if (!P) return; m = { ...m, fd: P }; }
  if (m.ph === 'ludo' && !Net.host) { const P = readLudo(m.lu, m.pl); if (!P) return; m = { ...m, lu: P }; }
  if (m.ph === 'toy' && !Net.host) { const P = readToy(m.ty, m.pl); if (!P) return; m = { ...m, ty: P }; }
  if (m.ph === 'easel' && !Net.host) { const P = hhReadP(m.hh, m.pl); if (!P) return; m = { ...m, hh: P }; }
  if (!MODES[m.md]) m = { ...m, md: 0 }; if (!Net.host) m = { ...m, cup: tidyCup(m.cup) };
  if (!solo && m.tw) m = { ...m, tw: 0 };
  Net.M = m;
  const k = m.id + m.ph, isNew = k !== key;
  if (m.ph === 'forge') { const e = Date.now() + clamp(+m.left || 0, 0, 300) * 1000; if (isNew || Math.abs(e - phaseEnd) > 1500) phaseEnd = e; }
  if (!isNew) { if (m.ph === 'coop') coopDom(); if (m.ph === 'bomb') bombDom(); if (m.ph === 'party') partyDom(); if (m.ph === 'find') findDom(); if (m.ph === 'ludo') flyDom(); if (m.ph === 'toy') toyDom(); if (m.ph === 'easel') hhDom(); return; } key = k; if (m.ph !== 'wait' && m.ph !== 'duel') { matchT0 = Date.now(); pkSeen(m); } $('help').hidden = $('rule').hidden = true;
  if (m.ph === 'wait') { F = SH = C = null; show('wait'); cupEnd(m); }
  else if (m.ph === 'coop') enterCoop();
  else if (m.ph === 'bomb') enterBomb(); else if (m.ph === 'party') enterParty(); else if (m.ph === 'find') enterFind(); else if (m.ph === 'ludo') enterFly(); else if (m.ph === 'toy') enterToy(); else if (m.ph === 'easel') enterEasel();
  else if (m.ph === 'forge') { F = m.pl.includes(Net.me) ? newForge(m.id) : null; parts.length = pops.length = 0; for (const x in seenEv) delete seenEv[x]; show('forge'); buildTray(); if (F) { pops.push({ s: '开锤！', t: 0, big: 1, fill: '#ffe04a' }); Sfx.play('go'); toast(m.tw ? `${mode().n}：敲出+${mode().goal}就过关` : `${mode().n}：${mode().d}`); } }
  else { duelT0 = T; duelSfx = 0; parts.length = pops.length = 0; $('endBox').hidden = true; show('duel'); Sfx.play('go'); const me = m.res.find(r => r.id === Net.me); if (me) { const w = me.rk === 1 ? 1 : 0; duelNews = m.tw ? Me.record({}, [0, 0, 0], { tower: w ? m.tw : 0 }) : Me.record({ games: 1, wins: w }, [0, 0, w], { md: m.md, nb: nbOf(m, me), bots: m.pl.filter(isBot).length, r: [...m.res].sort((a, b) => a.rk - b.rk).map(x => [x.nm, x.lv, x.rk, x.id === Net.me ? 1 : 0]) }); } else duelNews = []; }
  push();
}
const gone = id => { if (isBot(id) || id === Net.me) return false; const q = Net.players.get(id); return !q || Date.now() - q.seen > 20000; };
function push() {
  const b = Net.host ? Object.fromEntries(Object.entries(bots).map(([k, v]) => [k, v.pub])) : null;
  const M = Net.M, B = Net.host && M?.ph === 'bomb' && M.bm; if (B) Net.M = { ...M, bm: packBomb(B) }; const Y = Net.host && M?.ph === 'party' && M.py; if (Y) Net.M = { ...M, py: packParty(Y) }; const Z = Net.host && M?.ph === 'find' && M.fd; if (Z && !solo) Net.M = { ...M, fd: packFind(Z) }; const W = Net.host && M?.ph === 'ludo' && M.lu; if (W && !solo) Net.M = { ...M, lu: packLudo(W) }; const X = Net.host && M?.ph === 'toy' && M.ty; if (X && !solo) Net.M = { ...M, ty: packToy(X) }; const U = Net.host && M?.ph === 'easel' && M.hh; if (U && !solo) Net.M = { ...M, hh: hhPack(U) }; const be = M?.ph === 'party' ? YV?.be : BV?.be;
  Net.send({ nm: nick(), ch: hero, ba: BV?.ba && M?.ph === 'bomb' ? BV.ba : null, be: be?.[0] ? be : null, pa: M?.ph === 'party' && YV?.pa ? YV.pa : null, fa: M?.ph === 'find' && FV?.fa ? FV.fa : null, ...(M?.ph === 'ludo' && LV ? { la: LV.la, lb: LV.lb, le: LV.le } : { la: null, lb: null, le: null }), ta: M?.ph === 'toy' && TV?.ta ? TV.ta : null, ha: M?.ph === 'easel' && HV?.ha && !solo ? HV.ha : null, a: C?.a.length ? C.a : null, s: F?.pub || null, b, ...soState() });
  if (B || Y || Z || W || X || U) Net.M = M;   // 广播取整后的时间，自己留精确的
}

/* ---------- 强化 ---------- */
function roll(lv, luck, f) { if (Math.random() * 100 < rate(lv, luck, f)) return 'up'; return Math.random() < brk(lv) ? 'break' : 'down'; }
function newForge(k) {
  const old = backGame(k); if (old) return old;
  const f = { items: Array.from({ length: mode().b }, (_, i) => ({ t: rnd(mode().sum ? 4 : 6), lv: 0, dead: false, id: `${Date.now().toString(36)}-${i}` })), sel: 0, strike: null, sub: null, hexed: 0, cb: 0, rg: 0, n: 0, tg: '', guard: 0, luck: 0, jump: 0, em: 0, props: [0, 1, 2, 3, 4].filter(i => (i !== 3 || !Net.M.tw) && (i !== 4 || !mode().soul && !mode().del)).sort(() => Math.random() - .5).slice(0, 3).map(k => ({ k, used: false })), ask: 0, ev: 0, face: 'ok', faceT: 0, shake: 0 };
  f.pub = { k, best: 0, left: f.items.length, sub: null, ev: [0], em: [0], w: f.items[0].t }; return f;
}
function pubForge(ev) {
  const live = F.items.filter(i => !i.dead), top = live.reduce((a, b) => b.lv > a.lv ? b : a, live[0] || { lv: -1, t: 0 });
  F.pub = { ...F.pub, hp: mode().hill || mode().del ? score$() : 0, best: live.length && (mode().sum || mode().all) ? score$() : top.lv, n: F.n, w: top.t, left: live.length, sub: F.sub ? [F.sub.t, F.sub.lv, F.sub.top] : null, ev: ev ? [++F.ev, ...ev] : F.pub.ev };
  keepGame();
  push();
}
function strike() {
  if (!F || F.strike || F.sub || screen !== 'forge' || Date.now() > phaseEnd) return;
  swapMe(); if (mode().lim && F.n >= mode().lim) return; const it = F.items[F.sel]; if (it.dead) return toast('先选一个没碎的胚子'); if (it.lv >= MAX) return toast('已经满级了，快提交');
  F.ask = 0; F.strike = { t: 0, r: roll(it.lv, F.luck, F), hold: mode().blind ? .15 : it.lv >= 9 ? .62 : it.lv >= 6 ? .34 : 0, hit: false }; F.luck = 0; F.n++; tray();
}
const HIT = .2;
function resolveStrike() {
  const s = F.strike, it = F.items[F.sel], st = stagePos(); F.strike = null; let ev = null; if (s.r === 'up') { F.cb++; F.rg = 0; } else F.cb = 0;
  if (s.r !== 'up' && F.guard) { F.guard = 0; s.r = 'save'; Sfx.play('good'); pops.push({ s: '护住了！', t: 0, big: 1, fill: '#a9f0c4', col: '#157a49' }); }
  else if (s.r === 'up') {
    const crit = it.lv < MAX - 1 && (F.jump || Math.random() < (eventNow()?.crit || mode().crit || CRIT)); F.jump = 0; it.lv += crit ? 2 : 1; Gallery.set({ items: [{ id: it.id, t: it.t, lv: it.lv, at: Date.now() }] }); const big = it.lv >= 7 && !mode().blind; Sfx.play(big ? 'perfect' : 'good'); F.face = 'happy';
    hitFx(st.x, st.y, big, ELEMS[mode().blind ? 1 : tierOf(it.lv)].c); pops.push({ s: crit ? '连升2级' : big ? '神锤！' : ['叮！', '当！', '铛！'][rnd(3)], t: 0, big: big || crit, fill: big || crit ? '#ffe04a' : '#fff' }); if (big) ev = [1, it.lv, mode().hex && it.lv >= 8 ? victim(Net.me) : '']; if (mode().steal && F.cb % 3 === 0) { const v = victim(Net.me); if (v) { F.stl = (F.stl || 0) + 1; it.lv = Math.min(MAX, it.lv + 1); ev = [1, it.lv, v]; pops.push({ s: '偷到1级！', t: 0, big: 1, fill: '#d9b8ff', col: '#5a2f9e' }); } }
  } else if (s.r === 'down') { it.lv--; Sfx.play('miss'); F.face = 'hit'; pops.push({ s: '退级！', t: 0, fill: '#9fd3ff', col: '#1b4fb0' }); }
  else if (mode().soul || mode().del) { const lost = it.lv; Sfx.play('crack'); F.face = 'ko'; F.shake = .4; holdOn = false; shards(st.x, st.y, it.t, it.lv); it.lv = 0; pops.push({ s: '碎了，重来！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); if (lost >= 5) ev = [2, lost]; }
  else {
    const lost = it.lv; F.rg++; holdOn = false; Sfx.play('crack'); F.face = 'ko'; F.shake = .4; shards(st.x, st.y, it.t, it.lv); it.dead = true; it.was = it.lv; it.deadAt = Date.now(); pops.push({ s: '碎了！', t: 0, big: 1, fill: '#ff8d7a', col: '#7a0f1c' }); if (lost >= 5 && !mode().blind) ev = [2, lost];
    const live = F.items.map((x, i) => i).filter(i => !F.items[i].dead);
    if (live.length) F.sel = live.reduce((a, b) => F.items[b].lv > F.items[a].lv ? b : a);
  }
  const up = s.r === 'up'; brag(Me.record({ hits: 1, broke: s.r === 'break' ? 1 : 0 }, [1, up && it.lv >= 7 ? 1 : 0, 0], up ? { t: it.t, lv: it.lv } : {}));
  F.faceT = .9; pubForge(ev); tray();
  if (F.items.every(i => i.dead)) { 
    const glue = F.props.find(p => p.k === 4 && !p.used); if (glue) { toast('胚子全碎了，自动用掉万能胶'); useProp(glue); }
    else { F.sub = { t: 0, lv: mode().hill ? score$() : -1, top: 0 }; pubForge(); toast('胚子全碎了，这局到此为止'); tray(); }
  } else if (it.lv >= mode().goal) submit(true);
  while (F.hexed > 0 && !F.sub) { F.hexed--; hexMe(); }
}
// 随机挑一个还没提交的对手
function victim(from) { if (from === Net.me && F?.tg && !gone(F.tg) && !stat(F.tg)?.sub) return F.tg; const a = Net.M.pl.filter(id => id !== from && !gone(id) && !stat(id)?.sub && !(mode().team && teamOf(Net.M.pl.indexOf(id)) === teamOf(Net.M.pl.indexOf(from)))); return a.length ? a[rnd(a.length)] : ''; }
function hexMe() {
  if (!F || F.sub) return; if (F.strike) { F.hexed++; return; }
  const live = F.items.filter(i => !i.dead); if (!live.length) return; const it = live.reduce((a, b) => b.lv > a.lv ? b : a); if (it.lv < 1) return;
  it.lv--; Sfx.play('miss'); F.face = 'hit'; F.faceT = .9; F.shake = .25; pops.push({ s: '被坑！', t: 0, big: 1, fill: '#d9b8ff', col: '#5a2f9e' }); pubForge(); tray();
}
function useProp(p) {
  if (!F || F.sub || F.strike || p.used) return;
  if (p.k === 3) { const v = victim(Net.me); if (!v) return toast('对手都提交了，用不上'); p.used = true; pubForge([3, 0, v]); }
  else if (p.k === 4) { const d = F.items.filter(i => i.dead).sort((a, b) => b.deadAt - a.deadAt)[0]; if (!d) return toast('还没有碎掉的胚子'); d.dead = false; d.lv = Math.max(0, d.was - 2); F.sel = F.items.indexOf(d); pubForge(); }
  else if (p.k === 0) F.guard = 1; else if (p.k === 1) F.luck = 1; else F.jump = 1;
  p.used = true; Sfx.play('perfect'); toast(`${PROPS[p.k][0]}：${PROPS[p.k][1]}`); tray();
}
function say(i) { if (!F || F.sayT > Date.now()) return; F.sayT = Date.now() + 1500; F.pub = { ...F.pub, em: [++F.em, i] }; push(); pops.push({ s: SAY[i], t: 0, big: 1, fill: '#fff' }); $('says').hidden = true; }
function submit(auto) {
  if (!F || F.sub || (F.strike && !auto)) return; if (!auto && mode().del) return deliver(); if (!auto && mode().hill) return;
  if (F.strike) resolveStrike(); if (F.sub) return;
  if (auto) { const live = F.items.filter(i => !i.dead); F.sel = F.items.indexOf(live.reduce((a, b) => b.lv > a.lv ? b : a)); }
  let it = F.items[F.sel]; if (it.dead) return toast('碎掉的不能参赛');
  const live = F.items.filter(i => !i.dead); if (big$()) { it = live.reduce((a, b) => b.lv > a.lv ? b : a); F.sel = F.items.indexOf(it); }
  if (!auto && !F.ask) { F.ask = 2.6; return tray(); }
  F.sub = { t: it.t, lv: big$() ? score$() : it.lv, top: it.lv }; pubForge(); Sfx.play('go'); tray();
}
/* 电脑：敲到目标等级就收手 */
function newBot() {
  const m = mode(), k = Net.M.id; return { items: Array(m.b).fill(0), goal: m.goal || (m.bg || 8) + [0, 1, 1, 2, 3][rnd(5)], wait: 1.5 + Math.random() * 2, cb: 0, rg: 0, n: 0, ev: 0, em: 0, guard: 1, ball: Math.random() < .6 ? m.s * (.25 + Math.random() * .5) : -9, pub: { k, best: 0, left: m.b, sub: null, ev: [0], em: [0], w: rnd(6) } };
}
const botBest = b => !b.items.length ? -1 : mode().sum ? top3(b.items.map(lv => ({ lv }))) : mode().all ? b.items.reduce((x, y) => x + y, 0) : Math.max(...b.items);
function botTick(b, dt, id) {
  if (b.pub.sub) return; b.wait -= dt; if (b.wait > 0) return; b.wait = .75 + Math.random() * .75;
  const left = (phaseEnd - Date.now()) / 1000, tops = [...b.items].sort((x, y) => y - x).slice(0, 3), sum = mode().sum; if (rushBot(b, dt, id, left)) return;
  if (b.ball > left) { b.ball = -9; const v = victim(id); if (v) { b.pub = { ...b.pub, ev: [++b.ev, 3, 0, v] }; return; } }
  // 三件套：先补最高三件里没到目标的；其他模式：一直敲最高的那件
  const best = sum ? tops.find(v => v < b.goal) ?? b.goal : tops[0] ?? -1, i = b.items.indexOf(best);
  if (i < 0 || best >= b.goal || (!sum && !mode().goal && !mode().soul && b.items.length <= 1 && best >= 5) || left < 4) { b.pub = { ...b.pub, sub: [b.pub.w, botBest(b), tops[0] || 0] }; return; }
  const x = roll(best, 0, b); b.n++; if (x === 'up') { b.cb++; b.rg = 0; } else { b.cb = 0; if (x === 'break') b.rg++; } let ev = b.pub.ev, em = b.pub.em;
  if (x === 'up') { const lv = b.items[i] = Math.min(MAX, best + (Math.random() < (eventNow()?.crit || mode().crit || CRIT) ? 2 : 1)); if (lv >= 7) { ev = [++b.ev, 1, lv, mode().hex && lv >= 8 ? victim(id) : '']; if (lv >= 8) em = [++b.em, rnd(2)]; } if (mode().steal && b.cb % 3 === 0) { const v = victim(id); if (v) { b.items[i] = Math.min(MAX, lv + 1); ev = [++b.ev, 1, lv + 1, v]; } } if (mode().blind) ev = b.pub.ev; }
  else if (best >= 5 && b.guard) b.guard = 0; else if (x === 'break' && mode().soul) b.items[i] = 0; else if (x === 'down') b.items[i]--;
  else { b.items.splice(i, 1); if (best >= 5 && !mode().blind) { ev = [++b.ev, 2, best]; em = [++b.em, 2]; } }
  b.pub = { ...b.pub, best: botBest(b), left: b.items.length, n: b.n, ev, em };
}

/* ---------- 每 0.2 秒的逻辑 ---------- */
let lastTick = Date.now();
setInterval(() => {
  if (document.readyState === 'loading') return; const now = Date.now(), dt = Math.min(1, (now - lastTick) / 1000); if (now - lastTick > 2500) Net.quiet = now + 4000; lastTick = now;
  Net.resolve(); soTick(); const M = Net.M;
  if (M && screen !== 'menu') {
    if (M.ph === 'coop') coopTick(dt); if (M.ph === 'bomb') bombTick(dt); if (M.ph === 'party') partyTick(dt); if (M.ph === 'find') findTick(dt); if (M.ph === 'ludo') flyTick(dt); if (M.ph === 'toy') toyTick(dt); if (M.ph === 'easel') hhTick(dt);
    if (M.ph === 'forge') {
      rushTick(dt, M); if (now > phaseEnd) submit(true);
      if (Net.host) {
        const rush = M.pl.every(id => isBot(id) || stat(id)?.sub || gone(id)) ? 8 : 1;   // 真人都交了，电脑加快收尾
        for (const [id, b] of Object.entries(bots)) for (let i = 0; i < rush; i++) botTick(b, dt, id);
        Net.M = { ...Net.M, left: Math.max(0, Math.round((phaseEnd - now) / 1000)) };
        const all = M.pl.every(id => stat(id)?.sub || gone(id));
        const won = mode().goal && M.pl.some(id => stat(id)?.sub?.[1] >= mode().goal);
        if (((all || won) && !F?.strike) || now > phaseEnd + 1800) { if (!doneAt) doneAt = now; if (now - doneAt > 900) { doneAt = 0; finish(); } } else doneAt = 0;
      }
      feed();
    }
    push();
    if (!solo) Net.advertise(Net.host && (M.ph === 'wait' || M.ph === 'coop') && roster(M).length < capM(M) ? { c: Net.code, n: people().length, by: nick(), m: M.md, ...(M.rk ? { k: 1, p: Profile.v.rp } : {}) } : null);
  }
  dom();
}, 200);
let doneAt = 0, matchT0 = 0;   // matchT0：这一局几点开始，算时长用
function feed() {   // 对手的大新闻
  for (const id of Net.M.pl) {
    const e = stat(id)?.ev; if (!e || e[0] === (seenEv[id] || 0)) continue; seenEv[id] = e[0]; const n = id === Net.me ? '你' : info(id).nm, v = Net.M.pl.includes(e[3]) && e[3] !== id ? e[3] : '';
    if (v === Net.me) hexMe(); else if (v && Net.host && bots[v] && !bots[v].pub.sub) { const b = bots[v], i = b.items.indexOf(Math.max(...b.items)); if (b.items[i] > 0) { b.items[i]--; b.pub = { ...b.pub, best: botBest(b) }; } }
    if (v) news = { s: `${n}${mode().steal ? '偷' : '坑'}了${v === Net.me ? '你' : info(v).nm}${mode().steal ? '1级' : '，退1级'}！`, t: 0, bad: v === Net.me };
    else if (id !== Net.me && e[1] !== 3) news = { s: e[1] === 1 ? `${n} 敲出了 +${e[2] | 0}！` : `${n} 的 +${e[2] | 0} 碎了！`, t: 0, bad: e[1] !== 1 };
  }
}
let news = null;

/* ---------- 页面元素 ---------- */
function icon(cn, draw) { const d = Math.min(2, devicePixelRatio || 1), w = cn.clientWidth || 60, h = cn.clientHeight || 50; cn.width = w * d; cn.height = h * d; const k = cn.getContext('2d'); k.scale(d, d); draw(k, w, h); }
function buildTray() {
  $('work').hidden = !F; if (!F) return;
  $('tray').replaceChildren(...F.items.map((it, i) => { const b = document.createElement('button'); b.append(document.createElement('canvas'), document.createElement('i')); b.onclick = () => { if (F?.strike || F?.sub || it.dead) return; F.sel = i; F.ask = 0; Sfx.play('tap'); tray(); }; return b; }));
  $('props').replaceChildren(...F.props.map(p => { const b = document.createElement('button'), k = document.createElement('canvas'), t = document.createElement('span'); t.textContent = PROPS[p.k][0]; b.title = PROPS[p.k][1]; b.setAttribute('aria-label', PROPS[p.k].join('：')); b.append(k, t); b.onclick = () => useProp(p); requestAnimationFrame(() => icon(k, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 34, w / 34); drawProp(q, p.k); })); return b; }));
  $('says').hidden = true; tray();
}
const TINT = ['#6b5a52', '#5b6b80', '#1f5f94', '#5a2f9e', '#a8660a', '#9c1f2e', '#8a1f86'];
function shelf() {   // 主页展品栏
  $('show').replaceChildren(...[0, 1, 2].map(i => exCard(Gallery.v.items[i])));
}
function exCard(x) {
    const d = document.createElement('div'); d.className = 'ex' + (x ? '' : ' no'); if (!x) { d.textContent = '虚位以待'; return d; }
    const k = document.createElement('canvas'), b = document.createElement('b'), n = document.createElement('span'), tr = tierOf(x.lv), E = ELEMS[tr];
    b.textContent = '+' + x.lv; b.style.color = E.c; n.textContent = E.n + WNAME[x.t]; d.append(k, b, n); d.style.background = TINT[tr];
    requestAnimationFrame(() => { if (k.clientWidth) icon(k, (q, w, h) => { rays(q, w * .36, h * .4, w, 10, 'rgba(255,255,255,.13)', .2); weaponIcon(q, w * .72, h * .8, x.t, x.lv); }); }); return d;
}
function drawDex(q, w, h, dex) {
      const l = 44, cw = (w - l) / 5, rh = (h - 22) / 6;
      for (let j = 1; j < 6; j++) text(q, ELEMS[j].n, l + cw * (j - .5), 10, 14, INK, { line: 0 });
      for (let i = 0; i < 6; i++) { const y = 22 + rh * i; text(q, WNAME[i], 0, y + rh / 2, 15, INK, { line: 0, align: 'left' });
        for (let j = 1; j < 6; j++) { const x = l + cw * (j - 1), on = dex[i] >> j & 1; box(q, on ? TINT[j] : '#e9dcc6', on ? 2.5 : 0, x + 2, y + 2, cw - 4, rh - 4, 8); q.save(); q.translate(x + cw * .12, y + rh * .12); if (!on) q.globalAlpha = .16; weaponIcon(q, cw * .76, rh * .76, i, on ? j * 3 : 0); q.restore(); } }
}
function drawMedal(k, m, ok) { icon(k, (q, w, h) => { const R = h / 2 - 4, E = ELEMS[m[3]]; q.translate(w / 2, h / 2); ell(q, ok ? E.d : '#cbbfc4', 4, 0, 0, R, R); ell(q, ok ? E.glow || '#fff' : '#e6dcdf', 0, 0, 0, R - 6, R - 6); q.save(); if (!ok) q.globalAlpha = .28; q.rotate(-.7); q.scale(R / 62, R / 62); q.translate(-38, 0); drawWeapon(q, m[2], ok ? m[3] : 0); q.restore(); }); }
let duelNews = [], bragQ = [], bragOn = false;
function brag(a) { bragQ.push(...a); if (!bragOn && bragQ.length) { bragOn = true; (function go() { const s = bragQ.shift(); if (!s) { bragOn = false; return; } toast(s); setTimeout(go, 2300); })(); } }
const hammer = () => Profile.v.lk[6] ? 100 + Profile.v.lk[6] : hamLv(), malletOf = id => id === Net.me ? hammer() : lookOf(id)[6] ? 100 + lookOf(id)[6] : 0, hamLv = () => { const i = clamp(+load('hammer', 0) | 0, 0, 4); return Me.level().n >= HAMMERS[i][0] ? i : 0; };
function home() {   // 档案、任务、成就、图鉴
  setText('towerT', `第${Math.min(FLOORS, Profile.v.tower + 1)}层`); typeof menuUI === 'function' && menuUI();
  const p = Profile.v, L = Me.level(), dq = Me.day(), el = (t, s) => { const e = document.createElement(t); if (s != null) e.textContent = s; return e; };
  setText('lvN', String(L.n)); setText('lvT', L.title); setText('lvX', `经验 ${L.now} / ${L.need}`); $('lvB').style.width = L.now / L.need * 100 + '%';
  $('stats').replaceChildren(...[['胜场', p.wins], ['总局数', p.games], ['胜率', p.games ? Math.round(p.wins / p.games * 100) + '%' : '0%'], ['总锤数', p.hits], ['敲碎', p.broke], ['最高', '+' + p.best]].map(([n, v]) => { const d = el('div'), b = el('b', v); d.append(b, n); return d; }));
  $('quests').replaceChildren(...QUESTS.map(([n, g], i) => { const v = Math.min(dq[i], g), d = el('div'), b = el('div'), f = el('i'); d.className = 'q' + (v >= g ? ' ok' : ''); b.className = 'bar'; f.style.width = v / g * 100 + '%'; b.append(f); d.append(el('span', n), el('span', v >= g ? '已完成' : `${v}/${g}`), b); return d; }));
  const hs = []; $('hams').replaceChildren(...HAMMERS.map((h, i) => { const b = el('button'), k = el('canvas'), ok = L.n >= h[0]; b.className = hammer() === i ? 'on' : ''; b.disabled = !ok; hs.push([k, i, ok]); b.append(k, el('span', ok ? h[1] : `${h[0]}级解锁`)); b.onclick = () => { save('hammer', i); if (Profile.v.lk[6]) setLook({ lk: Profile.v.lk.map((v, j) => j === 6 ? 0 : v) }); Sfx.play('good'); home(); }; return b; }));
  const cs = []; $('medals').replaceChildren(...MEDALS.map(m => { const v = m[4](p), ok = v >= m[5], d = el('div'), k = el('canvas'); d.className = ok ? '' : 'no'; cs.push([k, m, ok]); d.append(k, el('span', m[0]), el('small', ok ? '已达成' : m[1])); return d; }));
  setText('dexN', `${p.dex.reduce((a, v) => a + [1, 2, 3, 4, 5].filter(i => v >> i & 1).length, 0)}/30`);
  requestAnimationFrame(() => {
    if (screen !== 'menu') return;
    for (const [k, i, ok] of hs) icon(k, (q, w, h) => { q.globalAlpha = ok ? 1 : .35; q.translate(w / 2, h / 2); q.rotate(-.8); q.scale(.62, .62); q.translate(-28, 0); drawMallet(q, i); });
    for (const [k, m, ok] of cs) drawMedal(k, m, ok);
    icon($('dex'), (q, w, h) => drawDex(q, w, h, p.dex));
  });
}
Gallery.onChange = () => { if (screen === 'menu') { shelf(); home(); } };
Profile.onChange = () => { if (typeof nickSync !== 'function') return; nickSync(); if (screen === 'menu') home(); };
function weaponIcon(k, w, h, t, lv, dead) {
  const s = Math.min(w / 100, h / 62); k.translate(w * .5, h * .5); k.rotate(-.5); k.scale(s * .8, s * .8); k.translate(-38, 0); if (dead) k.globalAlpha = .35; drawWeapon(k, t, tierOf(lv));
}
function tray() {
  if (!F) return; const it = F.items[F.sel], lock = !!F.sub;
  [...$('tray').children].forEach((b, i) => {
    const bl = mode().blind && !F.sub, x = F.items[i], sig = (bl ? '?' : x.lv) + '|' + x.dead; b.className = x.dead ? 'dead' : i === F.sel ? 'on' : ''; b.disabled = lock;
    b.setAttribute('aria-label', `${i + 1}号${WNAME[x.t]}${x.dead ? '已碎' : bl ? '，等级盖着' : '+' + x.lv}`);
    if (b.dataset.s !== sig) { b.dataset.s = sig; b.lastChild.textContent = x.dead ? '碎' : bl ? '?' : '+' + x.lv; icon(b.firstChild, (k, w, h) => weaponIcon(k, w, h, x.t, bl ? 0 : x.lv, x.dead)); }
  });
  const full = it.lv >= MAX, up = full ? 0 : rate(it.lv, F.luck, F), br = full ? 0 : Math.round((100 - up) * brk(it.lv)), dn = full ? 0 : 100 - up - br;
  for (const [id, v, n] of [['o1', up, '成功'], ['o2', dn, '退级'], ['o3', br, '碎']]) { const e = $(id); e.hidden = !v; e.style.flexGrow = Math.max(v, 16); e.style.flexBasis = '0'; setText(id, `${n}${v}%`); }
  [...$('props').children].forEach((b, i) => { const p = F.props[i]; b.disabled = p.used || lock || !!F.strike; b.className = p.used ? ([F.guard, F.luck, F.jump][p.k] ? 'arm' : 'used') : ''; });
  $('odds').style.visibility = mode().blind || full || lock || it.dead ? 'hidden' : '';
  $('hit').disabled = lock || full || (!!F.strike && !holdOn) || it.dead; $('sub').disabled = lock || !!F.strike || it.dead;
  setText('hit', full ? '满级！' : mode().blind ? '敲一锤' : `强化到+${it.lv + 1}`); const dv = mode().del && !lock ? duty(F.dl || 0) : 0; if (dv) $('sub').disabled ||= it.lv !== dv; setText('sub', lock ? '已提交' : dv ? it.lv === dv ? `交货，得${dutyPay(dv)}分` : `要正好+${dv}` : mode().blind ? F.ask ? '确定交这件？' : '提交参赛' : mode().all ? F.ask ? `确定交，共+${score$()}？` : '全部提交' : F.ask ? `确定交+${mode().sum ? sum3(F.items.filter(i => !i.dead)) : it.lv}？` : mode().sum ? '提交前三件' : '提交参赛'); $('sub').hidden = !!mode().goal || !!mode().hill;
}
function dom() {
  const M = Net.M; if (!M || screen === 'menu') return;
  if (screen === 'wait') {
    rankWait(M); modeTabs(M); [...$('modes').children].forEach((b, i) => { b.className = i === (M.md | 0) ? 'on' : ''; b.disabled = !Net.host; b.setAttribute('aria-pressed', i === (M.md | 0)); }); setText('mdD', `${mode().n}：${mode().d}`);
    const n = roster(M).length; setText('code', Net.code); $('codeBox').hidden = $('inv').hidden = solo; $('frInv').hidden = !window.DD_CLOUD || !Cloud.token; if (!$('frInv').hidden && waitCode !== Net.code) { waitCode = Net.code; Pals.poll(); } waitPals(); const co = mode().coop, sv = co && Net.host && savedShop(); $('botRow').hidden = !Net.host || co || M.cup?.r > 0 && M.cup.r < CUP_N; $('start').hidden = !Net.host; $('fresh').hidden = !sv; setText('start', sv ? `接着开第${sv.day}天` : co ? '开门营业' : mode().cup ? '开始锦标赛' : M.cup ? '开始这一场' : isDen(M.md) ? '开始翻货' : isFly(M.md) ? '开始下棋' : isFun(M.md) ? '开始比赛' : isHh(M.md) ? '开始画画' : '开始锻造'); $('wait').classList.toggle('dnw', isDen(M.md)); $('wait').classList.toggle('w2', isFly(M.md) || isFun(M.md) || isHh(M.md)); $('ncBtn').hidden = !isHh(M.md) && !isFly(M.md) && (!isDen(M.md) || M.md > 18 && M.md !== 29); $('ncBtn').disabled = !Net.host; fyTeamBtn(M); setText('ncBtn', isHh(M.md) ? `自己加词：${(M.cw || []).length}个` : isFly(M.md) ? `地图：${FYMAP[clamp(M.mp | 0, 0, 2)][0]}，共${FYMAP[clamp(M.mp | 0, 0, 2)][1]}格` : M.nc ? '捣乱牌：关，纯比眼力' : '捣乱牌：开');
    setText('botN', `电脑对手 ${roster(M).filter(isBot).length} 个`); $('start').disabled = n < 2 && !co && !isDen(M.md) && !isFly(M.md) && !isFun(M.md) && !isHh(M.md); $('bm').disabled = !M.bn; $('bp').disabled = n >= capOf(M.md);
    setText('waitNote', Net.host && co ? (n < 2 ? '一个人也能开，朋友可以随时进来帮忙' : `${n} 位合伙人就位`) : Net.host && (isDen(M.md) || isFly(M.md) || isFun(M.md) || isHh(M.md)) ? M.md === 43 && people().length < 3 ? people().length > 1 ? '你们俩一队，对面是两个电脑' : '一个人也能开，队友和对手由电脑补' : `${n}人就位，${mode().who}，人不够由电脑补` : Net.host ? (n < 2 ? '等朋友进来，或者加个电脑对手' : `${n} 人就位，随时可以开锤`) : '等房主开始');
  }
  if (screen === 'forge') {
    const l = Math.max(0, Math.ceil((phaseEnd - Date.now()) / 1000)); setText('mdNow', mode().n); setText('clock', `${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`); $('clock').className = l <= 15 ? 'hot' : '';
    if (l <= 5 && l > 0 && l !== lastL && F && !F.sub) Sfx.play('tick'); lastL = l;
    const ids = M.pl.filter(i => i !== Net.me); const box = $('riv');
    if (box.dataset.k !== M.id + ids.join()) { box.dataset.k = M.id + ids.join(); box.className = ids.length > 3 ? 'many' : ''; box.replaceChildren(...ids.map(id => { const d = document.createElement((mode().hex || mode().steal) && F ? 'button' : 'div'), t = document.createElement('div'), k = document.createElement('canvas'); d.append(k, t); t.append(document.createElement('span'), document.createElement('b'), document.createElement('span')); t.firstChild.textContent = ids.length > 3 ? info(id).nm.replace('电脑', '') : info(id).nm; if ((mode().hex || mode().steal) && F) { d.setAttribute('aria-label', `锁定${info(id).nm}`); d.onclick = () => { if (!F) return; F.tg = F.tg === id ? '' : id; Sfx.play('tap'); toast(F.tg ? `盯上${info(id).nm}了` : '改为随机挑人'); dom(); }; } requestAnimationFrame(() => icon(k, (q, w, h) => { q.translate(w / 2, h * .62); q.scale(w / 77, w / 77); headOf(q, id); })); return d; })); }
    if (M.tw) { if (!box.firstChild) { const d = document.createElement('div'); d.className = 'rv goal'; box.append(d); } const g = `目标 +${mode().goal}，${mode().dead ? '失败必碎' : '敲到就过关'}`; if (box.firstChild.textContent !== g) box.firstChild.textContent = g; }
    const E = eventNow(), eg = F ? edge(F).map(x => x.join('')).join() : '', es = (E ? E.n : '') + eg.includes('冲刺'); if (eg !== lastG) { lastG = eg; if (eg.includes('冲刺') && !F?.sub) { pops.push({ s: '冲刺！', t: 0, big: 1, fill: '#ffb03a' }); Sfx.play('go'); } tray(); } if (es !== lastE) { lastE = es; tray(); if (E) { Sfx.play('go'); pops.push({ s: E.n, t: 0, big: 1, fill: '#ffb03a' }); } }
    ids.forEach((id, i) => { const s = stat(id), em = s?.em || [0], d = box.children[i], off = gone(id); const say = em[0] && SAY[em[1]] ? (d.dataset.em !== String(em[0]) && (d.dataset.em = em[0], d.dataset.t = Date.now()), Date.now() - d.dataset.t < 2200) : false; d.className = 'rv' + (s?.sub ? ' ok' : '') + (off ? ' off' : '') + (say ? ' say' : '') + (F?.tg === id ? ' aim' : '') + (mode().goal && !M.tw && s?.best > 0 && s.best >= Math.max(...M.pl.map(p => stat(p)?.best || 0)) ? ' lead' : ''); const [, b, z] = d.lastChild.children; const m$ = mode(); if (m$.team) d.style.borderColor = TEAMC[teamOf(M.pl.indexOf(id))]; else if (d.style.borderColor) d.style.borderColor = ''; const bt = m$.del ? `${s?.hp || 0}分` : m$.blind && !s?.sub ? '+?' : !s ? '+0' : s.best < 0 ? '全碎' : '+' + s.best, zt = off ? '已离开' : say ? SAY[em[1]] : s?.sub ? '已提交' : m$.hill ? `占${s?.hp || 0}秒` : m$.del ? `手上+${Math.max(0, s?.best || 0)}` : m$.lim ? `剩${Math.max(0, m$.lim - (s?.n || 0))}锤` : m$.soul ? `敲了${s?.n || 0}锤` : `剩${s ? s.left : mode().b}个`; if (b.textContent !== bt) b.textContent = bt; if (z.textContent !== zt) z.textContent = zt; });
  }
  if (screen === 'duel') { const d = $('endBox'), v = T - duelT0 > duelLen() + 1; if (d.hidden === v) d.hidden = !v; $('again').disabled = !Net.host; setText('again', M.tw ? (M.res[0].rk === 1 && M.tw < FLOORS ? '下一层' : '再来一次') : M.cup ? Net.host ? '看总分' : '等房主继续' : Net.host ? '再来一局' : '等房主再开'); }
}
let lastL = 0, lastE = 'false', lastG = '';

/* ---------- 特效 ---------- */
function stagePos(id = 'stage') { const r = $(id).getBoundingClientRect(), u = clamp(Math.min(r.height / 262, r.width / 350), .45, 1.7); return { x: r.left + r.width / 2, y: r.top + r.height - 92 * u, u, top: r.top, h: r.height }; }
function spark(x, y, n, col) { if (ECO) n >>= 1; for (let i = 0; i < n; i++) { const a = -Math.random() * Math.PI, v = 120 + Math.random() * 380; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: .4 + Math.random() * .5, c: i % 3 ? col : '#fff6c0', r: 3 + Math.random() * 5 }); } }
function shards(x, y, t, lv) { const E = ELEMS[tierOf(lv)]; for (let i = 0; i < 16; i++) { const a = -Math.random() * Math.PI, v = 150 + Math.random() * 330; parts.push({ x: x + (i - 8) * 8, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: 1.1, c: i % 2 ? E.c : E.d, k: i % 4, a: i, s: .8 + Math.random() * .7 }); } }
function fx(dt) {
  for (let i = parts.length; i--;) {   // hf 是装扮里的敲击特效
    const p = parts[i]; p.t += dt; if (p.t > p.l) { parts.splice(i, 1); continue; } p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = 1 - p.t / p.l;
    if (p.hf) { hfDraw(c, p, q); continue; } if (p.k != null) { c.save(); c.translate(p.x, p.y); c.rotate(p.a + p.t * 9); c.scale(p.s, p.s); c.globalAlpha = Math.min(1, q * 3); poly(c, p.c, 3.5, SHARDS[p.k]); c.restore(); }
    else { c.lineCap = 'round'; for (const [w, s] of [[p.r * q + 4, INK], [p.r * q, p.c]]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); } }
  }
}

/* ---------- 画面 ---------- */
function glow(x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function sunburst(a, b, x, y) { c.fillStyle = a; c.fillRect(0, 0, VW, VH); rays(c, x, y, Math.hypot(VW, VH), 14, b, T * .06); dots(c, 0, 0, VW, VH * .3, 'rgba(255,255,255,.35)', 14); }
function ground(y, a, b) { c.fillStyle = b; c.fillRect(0, y, VW, VH - y); c.fillStyle = a; c.beginPath(); c.ellipse(VW / 2, y + 20, Math.max(VW * .62, 300), 46, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); }
function drawMenu() {
  sunburst('#ff8a2b', '#ffa53d', VW / 2, VH * .4);
  const r = $('prev').parentElement.getBoundingClientRect(); if (!r.height) return; const y = r.bottom - 26, s = clamp(r.height / 160, .62, 2);
  ground(y - 14, '#ffcf73', '#c94a24'); dots(c, 0, y + 20, VW, VH - y, 'rgba(43,26,46,.14)', 14);
  heroX += (hero - heroX) * .18;
  for (const i of [0, 1, 2, 3, 4, 5].sort((a, b) => Math.abs(b - heroX) - Math.abs(a - heroX))) {
    const d = i - heroX, k = Math.max(0, 1 - Math.abs(d) * .28); if (Math.abs(d) * 98 * s > (VW >= 1000 ? 230 : VW / 2 + 80)) continue;
    c.save(); c.translate(VW / 2 + d * 98 * s, y + 6 - Math.abs(d) * 10); c.fillStyle = 'rgba(43,26,46,.3)'; c.beginPath(); c.ellipse(0, 0, 34 * s * k, 9 * s * k, 0, 0, TAU); c.fill(); c.scale(s * k, s * k);
    const on = i === hero; drawHero(c, i, { ht: on ? Profile.v.lk[2] : 0, t: T, ang: -.35, w: on ? [i, 5 - i % 3] : [i, 1], face: on ? 'happy' : 'ok', ws: .68 }); c.restore();
  }
  text(c, HEROES[hero].n, VW / 2, y + 12, 22, '#fff');
}
function mate(id, x, y, s) { const k = lookOf(id)[3]; if (!k) return; c.save(); c.translate(x, y); c.scale(s, s); drawPet(c, k - 1, T); c.restore(); }   // 跟在脚边的宠物
function drawWait(dt) {
  const dn = isDen(Net.M?.md); fw = isFly(Net.M?.md); isHh(Net.M?.md) ? hhBg() : fw ? fyDenim() : isFun(Net.M?.md) ? toyBg(Net.M.md - 23) : dn ? shelves('#17404a', '#0c2830', 14) : Net.auth && roomDraw(solo ? Net.me : Net.auth) ? 0 : sunburst('#1fa99a', '#35bfae', VW / 2, VH * .3); if (!Net.M) return;   // 并桌的一瞬间还没有新房间
  const r = $('wait').querySelector('.gap').getBoundingClientRect(), y0 = r.bottom - 28, y = y0, ids = roster(Net.M), cap = capM(Net.M), rows = cap > 6 && VW < 700 ? 2 : 1, per = Math.ceil(cap / rows), w = Math.min(VW - (cap > 4 ? 30 : 12), cap > 6 ? 960 : cap > 4 ? 780 : 560) / per, s = rows > 1 ? clamp(Math.min(w / 88, (r.height - 92) / 256), .3, 1.2) : clamp(Math.min(w / (cap > 4 ? 96 : 88), r.height / (cap > 4 ? 184 : 170)), .5, 1.5), hw = isHh(Net.M?.md);
  hw ? ground(y - 8, '#fff6dd', '#a87538') : fw ? ground(y - 8, '#fbf3df', '#274668') : dn ? ground(y - 8, '#d9a066', '#0c2830') : ground(y - 8, '#8fe0c8', '#0f6a66');
  text(c, Net.M?.rk ? '排位赛' : hw ? '画室集合！' : fw ? '准备起飞！' : isFun(Net.M?.md) ? '谁来比一比？' : dn ? '翻货集合！' : solo ? '单人练习' : '铁匠集合！', VW / 2, r.top + 16, 36, '#ffd23f', { rot: -.04 });
  for (let i = 0; i < cap; i++) {
    const x = VW / 2 + (i % per - (per - 1) / 2) * w, id = ids[i], y = y0 - (rows - 1 - Math.floor(i / per)) * (128 * s + 18); c.fillStyle = 'rgba(43,26,46,.28)'; c.beginPath(); c.ellipse(x, y, 32 * s, 9 * s, 0, 0, TAU); c.fill();
    if (!id) { text(c, '空位', x, y - 34 * s, 17, 'rgba(255,255,255,.9)'); continue; }
    const n = info(id); c.save(); c.translate(x, y); c.scale(s, s); drawHero(c, n.ch, { ht: lookOf(id)[2], t: T + i, ang: i < cap / 2 ? -.3 : Math.PI + .3, face: SO.face[id]?.[1] > T ? SO.face[id][0] : 'ok' }); c.restore(); mate(id, x + 31 * s, y + 3, s * .5);
    text(c, n.nm, x, y + 20, 16, id === Net.me ? '#ffd23f' : '#fff', { max: w - 6 }); if (id === Net.auth) text(c, '房主', x, y - (lookOf(id)[2] ? 146 : 122) * s, 15, '#fff', { ink: '#e8372c' });
  }
  drawSocial(ids, dt);
}
let decor = null;   // 合伙开店的店铺装修，其他模式为空
function workshop() {
  if (!decor && screen === 'forge' && roomDraw(Net.me)) return;
  c.fillStyle = decor?.w || '#54305a'; c.fillRect(0, 0, VW, VH); c.strokeStyle = decor?.l || '#432449'; c.lineWidth = 4;
  for (let y = 0, r = 0; y < VH; y += 38, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); for (let x = r % 2 * 45; x < VW + 90; x += 90) { c.moveTo(x, y); c.lineTo(x, y + 38); } c.stroke(); }
}
function furnace(S, boost = 1) {
  const u = S.u, y = S.y;
  // 炉子
  const fy = y + 88 * u; c.fillStyle = decor?.f || '#2f1836'; c.fillRect(-20, fy - 8, VW + 40, VH); c.fillStyle = decor?.e || '#7b4a4f'; c.fillRect(-20, fy - 12, VW + 40, 12); decor?.draw?.();
  c.save(); c.translate(S.x + 118 * u, fy - 10); c.scale(u, u); glow(0, -60, 210, 'rgba(255,150,40,.5)');
  box(c, '#8d8196', 5, -20, -232, 46, 110, 6); shape(c, '#a99bb0', 5, k => { k.moveTo(-62, 0); k.lineTo(-62, -84); k.quadraticCurveTo(-58, -146, 2, -146); k.quadraticCurveTo(64, -146, 66, -84); k.lineTo(66, 0); k.closePath(); });
  for (const [a, b] of [[-50, -100], [30, -118], [44, -60], [-54, -44], [-14, -134]]) box(c, '#8d8196', 0, a, b, 18, 10, 4);
  shape(c, '#3b1220', 5, k => { k.moveTo(-38, -6); k.lineTo(-38, -58); k.quadraticCurveTo(2, -112, 42, -58); k.lineTo(42, -6); k.closePath(); }); flame(c, 2, -8, .98 * boost, T); c.restore();
}
const swingAt = p => p < HIT * .55 ? -.9 - p / HIT * 1.6 : p < HIT ? -1.8 + (p - HIT * .55) / (HIT * .45) * 2.35 : .55 - Math.min(1, (p - HIT) * 5) * 1.45;
function drawForge(dt) {
  workshop(); const S = stagePos(), u = S.u, y = S.y; if (F?.shake > 0) { F.shake -= dt; c.translate((Math.random() - .5) * 16, (Math.random() - .5) * 16); }
  furnace(S);
  if (!F) { text(c, '本局进行中', S.x, S.top + S.h * .3, 32, '#ffd23f'); text(c, '结束后自动加入', S.x, S.top + S.h * .3 + 38, 20); return drawNews(dt, S); }
  if (holdOn && !F.strike && !F.sub && F.items[F.sel].lv < 7 && !mode().blind) strike(); const it = F.items[F.sel], st = F.strike; F.faceT -= dt; if (F.faceT <= 0) F.face = 'ok'; if (F.ask) { F.ask -= dt; if (F.ask <= 0) { F.ask = 0; tray(); } }
  let ham = -.9, heat = 0, wob = 0;
  if (st) {
    st.t += dt; const p = st.t; ham = swingAt(p);
    if (p >= HIT && !st.hit) { st.hit = true; Sfx.play('fire'); Sfx.play('hit'); spark(S.x, y - 12 * u, 9, '#ffb52e'); }
    if (st.hit) { heat = .85; wob = st.hold ? Math.sin(p * 70) * 3.5 : 0; }
    if (p > HIT + .1 + st.hold) { resolveStrike(); }
  }
  if (mode().fest) drawFx(c, FESTFX[festNow()?.i ?? 7], VW, S.top + S.h, T);
  // 铁匠
  c.save(); c.translate(S.x - 92 * u, y + 84 * u); c.fillStyle = 'rgba(20,8,24,.4)'; c.beginPath(); c.ellipse(0, 0, 48 * u, 12 * u, 0, 0, TAU); c.fill(); c.scale(u * 1.55, u * 1.55); drawHero(c, hero, { ht: Profile.v.lk[2], t: T, ang: 0, face: st ? 'angry' : F.face }); c.restore(); mate(Net.me, S.x - 136 * u, y + 88 * u, u * .85);
  c.save(); c.translate(S.x, y); c.scale(u, u); drawAnvil(c); c.restore();
  // 作品
  const cur = F.items[F.sel], bl = mode().blind && !F.sub, tier = bl ? 0 : tierOf(cur.lv);
  if (!cur.dead) {
    c.save(); c.translate(S.x + 4 * u + wob, y - 22 * u); c.scale(u, u); const E = ELEMS[tier];
    if (E.glow) { glow(0, 0, 92 + 8 * Math.sin(T * 5), E.glow + '99'); }
    if (F.sub) { c.translate(0, -10 + Math.sin(T * 3) * 5); }
    c.translate(-58, 0); c.scale(1.35, 1.35); drawWeapon(c, cur.t, tier, heat); c.restore();
    if (tier >= 4) for (let i = 0; i < 6; i++) { const a = T * 1.6 + i * TAU / 6; star(S.x + Math.cos(a) * 95 * u, y - 28 * u + Math.sin(a) * 34 * u, 7 * u, ELEMS[tier].glow); }
  } else text(c, F.sub ? '全碎了…' : '', S.x, S.top + 50 * u, 40 * u, '#ff8d7a');
  if (!F.sub) { c.save(); c.translate(S.x - 62 * u, y - 40 * u); c.rotate(ham); c.scale(u * 1.25, u * 1.25); drawMallet(c, hammer()); c.restore(); }
  if (!cur.dead) {
    const ly = S.top + 30 * u; const pulse = pops.length ? 1 + .25 * Math.max(0, 1 - pops[pops.length - 1].t * 4) : 1;
    rushText(c, S, u, S.x, ly + 78 * u + (edge(F).length && !F.sub ? 22 * u : 0), Math.min(VW - 24, 460)); text(c, bl ? '?' : F.sub ? fmt$(F.sub.lv) : '+' + cur.lv, S.x + (F.sub ? 0 : -8 * u), ly + 10 * u, 62 * u * pulse, tier ? ELEMS[tier].c : '#fff'); const eg = F.sub ? [] : edge(F); if (eg.length) text(c, eg.map(x => `${x[0]}+${x[1]}%`).join(' '), S.x, ly + 78 * u, 18 * Math.max(.8, u), '#ffb03a'); if (mode().sum && !F.sub) { const [q, k] = trio(F.items.filter(i => !i.dead)); text(c, `前三件 +${q}`, S.x + 118 * u, ly + 4 * u, 19 * Math.max(.8, u), '#ffd23f'); if (k >= 0) text(c, `${WNAME[k]}成套+${TRIO}`, S.x + 118 * u, ly + 28 * u, 15 * Math.max(.8, u), '#a9f0c4'); } text(c, F.sub ? (mode().goal ? '' : mode().sum ? '前三件总和，等对手' : big$() ? '等时间到' : '已提交，等对手亮兵器') : `${ELEMS[tier].n}${WNAME[cur.t]}`, S.x, ly + 52 * u, 20 * Math.max(.8, u), '#fff');
  }
  fx(dt); drawPops(dt, S.x + 74 * u, S.top + 92 * u, u); drawNews(dt, S);
}
function star(x, y, r, col) { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? r * .4 : r * 1.4; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(c, col, 2.5, p); }
function drawPops(dt, x, y, u) { for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; const l = p.big ? 1 : .6; if (p.t > l) { pops.splice(i, 1); continue; } if (i < pops.length - 1) continue; const k = Math.min(1, p.t * 9) * (p.t > l - .12 ? (l - p.t) / .12 : 1); if (k > 0) burst(c, x, y, (p.big ? 50 : 36) * k * Math.max(.8, u), p.s, p.fill, -.12, p.col); } }
function drawNews(dt, S) {
  const E = eventNow(); if (E) { const w = 236, x = VW / 2 - w / 2, y = S.top + S.h - 24; box(c, '#ff7a1a', 4, x, y, w, 30, 15); text(c, `${E.n} ${E.d} ${E.left}秒`, VW / 2, y + 16, 16, '#fff', { line: 0, max: w - 16 }); }
  if (!news) return; news.t += dt; if (news.t > 2.2) { news = null; return; } const k = Math.min(1, news.t * 7, (2.2 - news.t) * 7), w = 230, x = VW / 2 - Math.min(VW, 480) / 2 - w + (w + 12) * k;
  box(c, news.bad ? '#5b4bb5' : '#e8372c', 4, x - 20, S.top + S.h - 66, w + 20, 32, 10); text(c, news.s, x + w / 2, S.top + S.h - 49, 17, '#fff', { line: 0, max: w - 14 });
}

/* 亮兵器：等级一起往上数，撑不住的先碎，最后站着的赢 */
const step = () => big$() ? Math.min(.14, 6 / Math.max(1, ...(Net.M?.res || []).map(r => r.lv))) : .34;
const duelLen = () => 2 + Math.max(0, ...(Net.M?.res || []).map(r => r.lv)) * step() + .9;
const PAN = ['#ff8a2b', '#2f86e0', '#8a5cff', '#1fa99a', '#e0508a', '#7a9a2b'];
function duelRow(r, i, o) {   // 人多时的窄版：头像、名字、武器、等级排一行
  const { y, h, my, L, cnt, t, at, out, over, W, win } = o, X = v => L > 0 ? v * VW : VW - v * VW, s = clamp(h / 128, .4, .9), sh = !out && t > 2 && !over ? Math.sin(T * 60) * 2.5 : 0, wx = X(.62), nx = X(.35);
  c.save(); c.translate(X(.13), y + h - 8); c.scale(s, s); const wp = over && W ? winPose(c, lookOf(r.id)[8], t - end) : 0; drawHero(c, r.ch, { ht: lookOf(r.id)[2], t: T + i, ang: L > 0 || wp ? 0 : Math.PI, face: out ? 'ko' : over && W ? 'happy' : 'angry' }); c.restore();
  if (r.lv >= 0 && !(out && t > at)) { const n = clamp(cnt, 0, r.lv), tr = tierOf(big$() ? Math.round(n / Math.max(1, r.lv) * r.top) : n); c.save(); c.translate(wx + sh, my); c.scale(L * s * 1.2, s * 1.2); c.rotate(-.3); c.translate(-36, 0); drawWeapon(c, r.t, tr); c.restore(); }
  if (r.lv >= 0 && !W && out && !r.pop) { r.pop = 1; shards(wx, my, r.t, r.top); Sfx.play('crack'); }
  text(c, t > 2 ? r.lv < 0 ? '全碎' : fmt$(clamp(cnt, 0, r.lv)) : '?', X(.86), my, 34, out ? '#d8d0da' : '#fff', { max: VW * .24 }); text(c, r.nm, nx, my - 11, 17, r.id === Net.me ? '#ffd23f' : '#fff', { max: VW * .26 });
  if (over) W ? burst(c, nx, my + 17, 20, win.length > 1 && (!mode().team || win.length === R$n()) ? '平局' : '胜！', '#ffe04a', -.1) : text(c, `敲${r.n}锤，剩${r.left}个`, nx, my + 12, 13, '#fff', { max: VW * .28 });
}
function drawDuel(dt) {
  const R = Net.M?.res; if (!R) return; const n = R.length, t = T - duelT0, end = duelLen(), cnt = Math.floor((t - 2) / step()), over = t > end;
  const top = 0, bot = over ? VH - 84 : VH, h = (bot - top) / n, sk = Math.min(34, h * .2);
  if (cnt > duelSfx && !over && t > 2) { duelSfx = cnt; Sfx.play('tick'); }
  c.fillStyle = INK; c.fillRect(0, 0, VW, VH); const win = R.filter(r => r.rk === 1);
  R.forEach((r, i) => {
    const y = top + h * i, L = i % 2 ? -1 : 1, slide = 1 - (1 - clamp(t * 2.4 - i * .35, 0, 1)) ** 3, out = (r.rk !== 1 && (cnt > r.lv || over)), at = 2 + (r.lv + 1) * step(), W = r.rk === 1;
    c.save(); c.translate((1 - slide) * -L * VW, 0);
    c.beginPath(); c.moveTo(0, y + (i ? sk / 2 + 3 : 0)); c.lineTo(VW, y + (i ? -sk / 2 + 3 : 0)); c.lineTo(VW, y + h - (i < n - 1 ? sk / 2 + 3 : 0)); c.lineTo(0, y + h + (i < n - 1 ? sk / 2 - 3 : 0)); c.closePath(); c.save(); c.clip();
    c.fillStyle = out ? '#6d6470' : mode().team ? TEAMC[teamOf(i)] : PAN[i]; c.fillRect(0, y - sk, VW, h + sk * 2); const cx = VW / 2 - L * Math.min(VW * .29, 210), wx = VW / 2 + L * Math.min(VW * .17, 130), my = y + h / 2;
    if (!out) rays(c, wx, my, VW, 12, 'rgba(255,255,255,.2)', T * .3); dots(c, 0, y - sk, VW, h * .4, 'rgba(255,255,255,.22)', 14);
    if (h < 118) { duelRow(r, i, { y, h, my, L, cnt, t, at, out, over, W, win }); c.restore(); c.restore(); return; }
    const s = Math.min(clamp(h / 150, .7, 2.1) * (VW < 420 ? .92 : 1), VW / 280), sh = !out && t > 2 && !over ? Math.sin(T * 60) * 2.5 : 0;
    c.save(); c.translate(cx, Math.min(my + 58 * s, y + h - 36)); c.scale(s, s); const wp = over && W ? winPose(c, lookOf(r.id)[8], t - end) : 0; drawHero(c, r.ch, { ht: lookOf(r.id)[2], t: T + i, ang: L > 0 || wp ? 0 : Math.PI, face: out ? 'ko' : over && W ? 'happy' : 'angry' }); c.restore();
    if (r.lv >= 0 && !(out && t > at)) { const lvN = clamp(cnt, 0, r.lv), tr = tierOf(big$() ? Math.round(lvN / Math.max(1, r.lv) * r.top) : lvN), E = ELEMS[tr]; c.save(); c.translate(wx + sh, my - 8 * s); if (E.glow) glow(0, 0, 90 * s, E.glow + 'bb'); c.scale(L * s * 1.15, s * 1.15); c.rotate(-.3); c.translate(-36, 0); drawWeapon(c, r.t, tr); c.restore(); }
    if (r.lv >= 0 && r.rk !== 1 && out && !r.pop) { r.pop = 1; shards(wx, my, r.t, r.top); Sfx.play('crack'); }
    if (t > 2) text(c, r.lv < 0 ? '全碎' : fmt$(clamp(cnt, 0, r.lv)), wx + L * 52 * s, my + 34 * s, 46 * s, out ? '#d8d0da' : '#fff', { max: 130 * s });
    else text(c, '?', wx + L * 60 * s, my + 30 * s, 44 * s, '#fff');
    text(c, r.nm, cx, Math.min(my + 58 * s, y + h - 36) + 13, 18, r.id === Net.me ? '#ffd23f' : '#fff', { max: VW * .36 });
    if (over && W) burst(c, wx - L * 40 * s, my - 48 * s, 34 * s, Net.M.tw ? '过关' : win.length > 1 && (!mode().team || win.length === R$n()) ? '平局' : '胜！', '#ffe04a', -.15);
    if (over && !W && r.lv >= 0) text(c, `敲${r.n}锤，剩${r.left}个`, wx, my - 36 * s, 16, '#fff');
    c.restore(); c.restore();
  });
  if (t < 1.9 && t > .9) burst(c, VW / 2, VH / 2, 62 * Math.min(1, (t - .9) * 6), Net.M.tw ? '验货' : 'PK！', '#ffe04a', -.1);
  if (over && duelSfx !== 99) { duelSfx = 99; brag(duelNews); duelNews = []; const me = R.find(r => r.id === Net.me); Sfx.play(!me || me.rk === 1 ? 'win' : 'ko'); for (const w of win) { const i = R.indexOf(w); spark(VW / 2, top + h * (i + .5), 46, '#ffe04a'); } }
  fx(dt);
  if (over) { const tw = Net.M.tw, ld = win[0], ts = mode().team && !tw ? [0, 1].map(t => R.reduce((a, r, i) => a + (teamOf(i) === t ? Math.max(0, r.lv) : 0), 0)) : 0; if (ts) { box(c, INK, 0, VW / 2 - 130, bot - 34, 260, 28, 10); text(c, ts[0] === ts[1] ? `两队都是+${ts[0]}，打平` : `红队+${ts[0]}，蓝队+${ts[1]}，${TEAMN[ts[0] > ts[1] ? 0 : 1]}赢`, VW / 2, bot - 20, 17, '#fff', { line: 0 }); } const tie = !ts && win.length === 1 && R.some(r => r !== ld && r.lv === ld.lv); if (tie) { box(c, INK, 0, VW / 2 - 130, bot - 34, 260, 28, 10); text(c, `同为${fmt$(ld.lv)}，剩余胚子多者胜`, VW / 2, bot - 20, 17, '#fff', { line: 0 }); } text(c, tw ? (ld ? (tw >= FLOORS ? '登顶了！你就是塔主' : `第${tw}层通过，下一层目标+${floorOf(tw + 1).goal}`) : `差一点，这层要敲到+${mode().goal}`) : `我的战绩 ${Profile.v.wins}胜 / ${Profile.v.games}局`, VW / 2, bot + 12, 15, '#fff', { line: 0 }); }
}
let prev = 0, slow = 16;
function frame(ms) {
  requestAnimationFrame(frame); if (ECO && ms - prev < 30) return; if (ms - prev < 400) slow = slow * .98 + (ms - prev) * .02; const dt = Math.min(.05, (ms - prev) / 1000 || 0); prev = ms; T += dt;
  const d = Math.min(ECO ? 1.25 : 2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (screen === 'forge') for (const b of $('tray').children) b.dataset.s = ''; VW = w; VH = h; tray(); homeUI(); if (screen === 'menu') { shelf(); home(); } if (screen === 'coop') { coopSig = {}; goodsIcons(); } if (screen === 'bomb') { bSig = ''; bombIcons(); bombDom(); } if (screen === 'party') { ySig = ''; partyDom(); } if (screen === 'find') { fdSig = fdTkSig = ''; findDom(); } if (screen === 'den') denUI(); if (screen === 'fly') flyUI(); if (screen === 'ludo') { fySig = ''; $('lBag').dataset.k = ''; flyDom(); } if (screen === 'fun') funUI(); if (screen === 'toy') { fnSig = ''; $('tGoal').dataset.k = $('tGoal').dataset.l = ''; toyDom(); } if (screen === 'paint') paintUI(); if (screen === 'easel') { hhSig = ''; hhDom(); } }
  c.setTransform(d, 0, 0, d, 0, 0); c.lineJoin = 'round';
  if (screen === 'menu') drawMenu(); else if (screen === 'wait') drawWait(dt); else if (screen === 'forge') drawForge(dt); else if (screen === 'coop') drawCoop(dt); else if (screen === 'bomb') drawBomb(dt); else if (screen === 'party') drawParty(dt); else if (screen === 'den') drawDen(dt); else if (screen === 'find') drawFind(dt); else if (screen === 'fly') drawFlyLobby(dt); else if (screen === 'ludo') drawFly(dt); else if (screen === 'fun') drawFunHall(dt); else if (screen === 'toy') drawToy(dt); else if (screen === 'paint') drawPaint(dt); else if (screen === 'easel') drawEasel(dt); else drawDuel(dt);
  homeDraw(); moreDraw();
}

/* ---------- 按钮 ---------- */
const spk = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M17 9c1.6 1.8 1.6 4.200 0 6"/>' : '<path d="M17 9.500l5 5m0-5l-5 5"/>'}</svg>`;
const sndUI = () => document.querySelectorAll('.snd').forEach(b => b.innerHTML = spk(Sfx.on)); sndUI();
document.querySelectorAll('.snd').forEach(b => b.onclick = () => { Sfx.toggle(); sndUI(); });
let quitT = 0;
document.querySelectorAll('.quit').forEach(b => { b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'; b.onclick = () => { if ((screen === 'forge' || screen === 'coop' || screen === 'bomb' || screen === 'party' || (screen === 'find' || screen === 'ludo' || screen === 'toy' || screen === 'easel') && !solo) && Date.now() - quitT > 2500) { quitT = Date.now(); return toast(rankLive() ? `排位中途离开扣${RANK_QUIT}分，再点一次离开` : '再点一次离开本局'); } rankQuit(); leave(); }; });
addEventListener('pointerdown', () => Sfx.init(), true); addEventListener('keydown', () => Sfx.init(), true);
const pick = d => { hero = (hero + d + 6) % 6; save('hero', hero); setLook({ ch: hero + 1 }); Sfx.play('tap'); };
$('prev').onclick = () => pick(-1); $('next').onclick = () => pick(1);
$('nick').onchange = () => setNick($('nick').value);
$('quick').onclick = () => { const r = Net.openRooms().find(r => !r.k && !isDen(r.m) && !isFly(r.m) && !isFun(r.m) && !isHh(r.m)); r ? enter(r.c, true) : enter(code4(), 'new'); };
$('make').onclick = () => enter(code4(), 'new');
$('joinBtn').onclick = () => { const v = $('codeIn').value.trim(); /^\d{4}$/.test(v) ? enter(v, false) : toast('请输入四位数字房间码'); };
$('codeIn').onkeydown = e => { if (e.key === 'Enter') $('joinBtn').click(); };
$('solo').onclick = () => { solo = true; Net.solo(); Net.M = { ...newM(1), bn: 2 }; key = ''; onM(Net.M); dom(); };
const setBots = d => { if (!Net.host || Net.M.ph !== 'wait') return; Net.M = { ...Net.M, bn: clamp(roster(Net.M).filter(isBot).length + d, 0, capOf(Net.M.md) - 1) }; dom(); push(); };
$('bm').onclick = () => setBots(-1); $('bp').onclick = () => setBots(1);
$('fresh').onclick = () => { if (Net.host && Net.M?.ph === 'wait') { if (Date.now() - quitT > 2500) { quitT = Date.now(); return toast('旧进度会清掉，再点一次确定'); } setSaved(null); startCoop(false); } };
$('coopBtn').onclick = () => { save('mode', 6); if (Net.status === 'on') enter(code4(), 'new'); else $('solo').click(); };
$('start').onclick = () => { if (Net.host && Net.M?.ph === 'wait') startMatch(); };
$('copy').onclick = () => { const s = `来「叮当大乱锻」比打铁！房间码 ${Net.code}，点开直接进房：${location.href.split("#")[0]}#r-${Net.code}`; navigator.clipboard?.writeText(s).then(() => toast('邀请已复制'), () => toast(`房间码是 ${Net.code}`)); };
// 按住强化键连敲，敲到+7停下，免得手滑敲碎
let holdOn = false, holdT = 0, held = 0;
$('hit').onclick = () => { if (Date.now() - held < 400) return; strike(); };
$('hit').addEventListener('pointerdown', e => { if (e.button) return; clearTimeout(holdT); holdT = setTimeout(() => { if (screen === 'forge' && F && !F.sub) holdOn = true; }, 350); });
const holdEnd = () => { clearTimeout(holdT); if (holdOn) { holdOn = false; held = Date.now(); if (screen === 'forge') tray(); } };
for (const e of ['pointerup', 'pointercancel', 'touchend', 'mouseup', 'blur']) addEventListener(e, holdEnd, true); $('hit').addEventListener('pointerleave', holdEnd); $('hit').addEventListener('contextmenu', e => e.preventDefault()); $('sub').onclick = () => submit(false);
$('again').onclick = () => { if (!Net.host) return; if (Net.M.cup) Net.M = cupStep(Net.M); if (Net.M.tw) return startTower(Net.M.tw + (Net.M.res[0].rk === 1 ? 1 : 0)); Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', res: null, pl: [] }; bots = {}; onM(Net.M); };
$('bye').onclick = leave;
$('qBtn').onclick = () => $('help').hidden = false; $('hOk').onclick = () => $('help').hidden = true;
$('modes').replaceChildren(...MODES.map((m, i) => { const b = document.createElement('button'); b.textContent = m.n; b.dataset.g = m.hide ? 9 : i === 43 ? 4 : i > 32 ? 0 : i > 28 ? 3 : i > 24 ? 6 : i > 22 ? 5 : i > 20 ? 4 : i > 14 ? 3 : m.coop ? 2 : m.cup || i >= 7 && i < 12 ? 1 : 0; b.onclick = () => { if (!Net.host || Net.M?.ph !== 'wait') return; if (m.fest && !festOpen()) return toast('节日赛周末和节日才开'); if (people().length > capOf(i)) return toast(`${m.n}最多${capOf(i)}个人`); Net.M = { ...Net.M, md: i, cup: null, bn: Math.min(Net.M.bn, capOf(i) - 1) }; save('mode', i); Sfx.play('tap'); dom(); push(); }; return b; }));
const lines = a => a.map(([n, d]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = n + '：'; p.append(b, d); return p; });
$('mdList').replaceChildren(...lines(MODES.filter(m => !m.coop && !m.hide).map(m => [m.n, m.h]))); $('ruOk').onclick = () => $('rule').hidden = true; $('prList').replaceChildren(...lines(PROPS));
$('tower').onclick = () => startTower(Math.min(FLOORS, Profile.v.tower + 1));
$('sayBtn').onclick = () => { $('says').hidden = !$('says').hidden; };
$('says').replaceChildren(...SAY.map((x, i) => { const b = document.createElement('button'); b.textContent = x; b.onclick = () => say(i); return b; }));
$('tab').innerHTML = PKR.map((r, i) => `<div>+${i + 1}<br>${r}%</div>`).join('');
addEventListener('keydown', e => { if (screen !== 'forge' || !F) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) strike(); } const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.code]; if (d) { e.preventDefault(); $('tray').children[(F.sel + d + F.items.length) % F.items.length].click(); } });

Me.init(); show('menu'); lobbyUI(); Net.init(); document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(frame));   // 等后面的脚本都读完再开画
