// 个人存档：先存本机，再同步到账号（data/users/<id>/），换设备也能看到。没有保存权限的访客只留在本机。
const LOGN = 20;   // 历史对局留多少局
const num = (v, hi = 1e7) => clamp(Math.floor(Number(v) || 0), 0, hi);
class Store {
  constructor(key, tidy, merge) { this.key = key; this.tidy = tidy; this.join = merge; this.v = tidy({}); this.doc = null; this.remote = null; this.busy = false; this.timer = 0; this.onChange = null; }
  put(more) {
    const next = this.tidy(this.join(this.v, this.tidy(more || {}))); if (JSON.stringify(next) === JSON.stringify(this.v)) return;
    this.v = next; try { localStorage.setItem('dd_' + this.key, JSON.stringify(next)); } catch (e) {} this.onChange?.();
  }
  set(more) { this.put(more); this.later(); this.hook?.(); }
  later() { if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, 2500); }
  // 只有确认读到过服务器上的记录后才写，避免用旧数据盖掉别的设备的进度
  async flush() {
    if (!this.doc || this.remote === null || this.busy) return;
    const s = JSON.stringify(this.v); if (s === this.remote) return;
    this.busy = true;
    try { await this.doc.set(JSON.parse(s)); this.remote = s; } catch (e) { this.doc = null; }
    this.busy = false; if (this.doc && JSON.stringify(this.v) !== this.remote) this.later();
  }
  local() { try { this.put(JSON.parse(localStorage.getItem('dd_' + this.key) || '{}')); } catch (e) {} }
  link(doc) {
    this.doc = doc;
    doc.onSnapshot(s => {
      const got = this.tidy(s.exists ? s.data() : {}); if (!s.metadata?.fromCache) this.remote = JSON.stringify(got);
      this.put(got); if (this.remote !== null && JSON.stringify(this.v) !== this.remote) this.later();
    }, () => { this.doc = null; });
  }
}
// 展品栏：强化等级最高的三件（同一件只算一次，按它到过的最高等级；之后碎了也保留）
const Gallery = new Store('gallery', o => {
  const m = new Map();
  for (const x of Array.isArray(o.items) ? o.items : []) { const q = { id: String(x?.id ?? '').slice(0, 40), t: num(x?.t, 14), lv: num(x?.lv, 20), at: num(x?.at, 1e15) }; if (!q.id || q.lv < 1) continue; const p = m.get(q.id); if (!p || q.lv > p.lv) m.set(q.id, q); }
  return { items: [...m.values()].sort((a, b) => b.lv - a.lv || a.at - b.at || (a.id < b.id ? -1 : 1)).slice(0, 3) };
}, (a, b) => ({ items: [...a.items, ...b.items] }));
// 档案：数字只增不减，合并时取大；每日任务按日期，日期新的为准
const Profile = new Store('profile', o => ({
  hits: num(o.hits), broke: num(o.broke), games: num(o.games), wins: num(o.wins), best: num(o.best, 20), quests: num(o.quests), tower: num(o.tower, 20), shop: num(o.shop, 999), orders: num(o.orders), big: num(o.big), thief: num(o.thief), giftIn: num(o.giftIn), giftUse: num(o.giftUse), gave: num(o.gave), pals: num(o.pals, 999), beat: num(o.beat), likes: num(o.likes),
  md: Array.from({ length: 60 }, (_, i) => [num(o.md?.[i]?.[0]), num(o.md?.[i]?.[1])]), log: (Array.isArray(o.log) ? o.log : []).slice(0, LOGN).map(x => [num(x?.[0], 59), num(x?.[1], 1), num(x?.[2], 1e15), (Array.isArray(x?.[3]) ? x[3] : []).slice(0, 6).map(y => [String(y?.[0] ?? '').replace(/[\p{C}<>]/gu, '').slice(0, 12), clamp(Math.floor(Number(y?.[1]) || 0), -1, 99999), num(y?.[2], 9), num(y?.[3], 1)]), ...(x?.[0] === RANK_MD ? [num(x?.[4], 13)] : [])]).filter(x => x[2]),   // 各模式的局数和胜场；最近的对局 [模式, 赢没赢, 时间, [[名字, 成绩, 名次, 是不是自己]]]
  nk: String(o.nk ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 8), nkAt: num(o.nkAt, 1e15),   // 昵称，和登录用的玩家ID分开
  sig: String(o.sig ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 20), wear: num(o.wear, 60), ch: num(o.ch, 6), bg: num(o.bg, 12), lk: tidyLook(o.lk), pic: okPic(o.pic), own: DRESS.map((x, i) => num(o.own?.[i], 65535)), sigAt: num(o.sigAt, 1e15),
  dex: [0, 1, 2, 3, 4, 5].map(i => num(o.dex?.[i], 63)), day: /^\d{4}-\d\d-\d\d$/.test(o.day) ? o.day : '', dq: [0, 1, 2].map(i => num(o.dq?.[i], 9999)),
  bonus: num(o.bonus), cups: num(o.cups), tut: num(o.tut, 1), fs: num(o.fs, 1023), rh: num(o.rh, TIERS.length - 1), sn: num(o.sn, 99999), sd: num(o.sd, 99999), ss: num(o.ss, 99999),   // 送的装扮币、锦标赛冠军、教学、节日奖励、最高段位；累计签到、上次签到、连签
  wk: num(o.wk, 99999), wq: WEEK.map((_, i) => num(o.wq?.[i], 99999)), sea: num(o.sea, 99999), rp: num(o.rp, 99999), rt: num(o.rt, 1e15), rb: Math.max(num(o.rb, 99999), num(o.rp, 99999), TIERS[num(o.rh, TIERS.length - 1)][1]), rbs: Math.max(1, num(o.rbs, 9999)), rg: num(o.rg), rw: num(o.rw), rs: num(o.rs, 9999),   // 历史最高分和它的赛季；本赛季排位局数、第一名次数、连胜
  fk: num(o.fk, 99999), fq: num(o.fq, 99),   // 周任务；赛季、段位分；这次节日打了几局
  ad: num(o.ad, 99999), aq: [0, 1, 2, 3, 4, 5].map(i => num(o.aq?.[i], 99999)), ac: num(o.ac, 15), sb: num(o.sb, 15), tr: Array.from({ length: 10 }, (_, i) => num(o.tr?.[i], 5)),
  zs: Array.from({ length: 120 }, (_, i) => num(o.zs?.[i], 3)), zk: Array.from({ length: 31 }, (_, i) => num(o.zk?.[i], 3)), zb: Array.from({ length: 12 }, (_, i) => num(o.zb?.[i], 1073741823)), zq: [num(o.zq?.[0], 9999), num(o.zq?.[1], 9999), num(o.zq?.[2], 9999)], ze: num(o.ze, 9999), zd: [num(o.zd?.[0], 99999), num(o.zd?.[1], 9999999)], zt: num(o.zt), zc: num(o.zc, 999), zp: num(o.zp), zr: [num(o.zr?.[0], 99999), num(o.zr?.[1], 99)],   // 翻个底朝天：每关星数、无尽最多几单、每日一翻[哪天, 毫秒]、累计找对、最高连击、零失误的单数、无尽今天打了几次   // 今日活动：哪天、[对局, 胜, 锤, 转盘, 推荐模式]、领过的宝箱；签到里程碑；长期挑战领到第几级
  yb: num(o.yb), yd: [num(o.yd?.[0], 99999), num(o.yd?.[1], 99)],   // 飞行棋：累计撞回几架；[哪天, 打了几局]
  xs: Array.from({ length: 50 }, (_, i) => num(o.xs?.[i], 3)), ks: Array.from({ length: 30 }, (_, i) => num(o.ks?.[i], 3)), xb: num(o.xb, 999999), xd: [num(o.xd?.[0], 99999), num(o.xd?.[1], 99)],   // 消消乐、翻牌子每关星数，消消乐比赛最高分，[哪天, 比了几局]
  wg: num(o.wg), wa: num(o.wa), wf: num(o.wf), wb: num(o.wb, 9999), wd: [num(o.wd?.[0], 99999), num(o.wd?.[1], 99)], pn: num(o.pn, 4), po: num(o.po, 31),   // 你画我猜：累计猜中、全员猜中的画、5秒内猜中、单人最高分、[哪天, 领了几次]、拿着的画笔、换到的画笔
  fv: [...new Set((Array.isArray(o.fv) ? o.fv : []).slice(0, 9).map(x => num(x, 59)))], fvAt: num(o.fvAt, 1e15), mt: Array.from({ length: 60 }, (_, i) => num(o.mt?.[i])), nb: Array.from({ length: 10 }, (_, i) => num(o.nb?.[i], 9999)), nc: Array.from({ length: 10 }, (_, i) => num(o.nc?.[i], 7)),   // 收藏的模式；各模式一共打了几秒；十种新模式单局最好、领过的奖励
  yl: Array.from({ length: 30 }, (_, i) => num(o.yl?.[i], 3)),   // 飞行残局每关星数
  dn: /^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(o.dn ?? '') ? String(o.dn) : '', dnAt: num(o.dnAt, 1e15), dw: [num(o.dw?.[0], 99999), num(o.dw?.[1], 9999), num(o.dw?.[2], 31)],   // 双人周任务：搭档；[哪周, 一起打了几局, 领过的奖励]
  vs: (Array.isArray(o.vs) ? o.vs : []).filter(x => /^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(x?.[0] ?? '')).slice(0, 40).map(x => [String(x[0]), num(x[1], 99999), num(x[2], 99999), num(x[3], 99999), num(x[4], 1e15)]),   // 单挑战绩：[对手ID, 赢, 输, 平, 最近一次]
  gn: String(o.gn ?? '').replace(/[\p{C}<>]/gu, '').slice(0, 8), gl: num(o.gl, 99), gt: num(o.gt, 1e15)   // 公会名、到过的公会等级
}), (a, b) => {
  const r = {}; for (const k of ['hits', 'broke', 'games', 'wins', 'best', 'quests', 'tower', 'shop', 'orders', 'big', 'thief', 'giftIn', 'giftUse', 'gave', 'pals', 'beat', 'likes', 'bonus', 'cups', 'tut', 'rh', 'sn', 'gl', 'ze', 'zt', 'zc', 'zp', 'yb', 'xb', 'wg', 'wa', 'wf', 'wb']) r[k] = Math.max(a[k], b[k]);
  r.md = a.md.map((v, i) => [Math.max(v[0], b.md[i][0]), Math.max(v[1], b.md[i][1])]); r.log = [...new Map([...a.log, ...b.log].map(x => [x[2], x])).values()].sort((x, y) => y[2] - x[2]).slice(0, LOGN);
  const z = b.sigAt >= a.sigAt ? b : a; r.sig = z.sig; r.wear = z.wear; r.ch = z.ch; r.bg = z.bg; r.lk = z.lk; r.pic = z.pic; r.pn = z.pn; r.po = a.po | b.po; r.wd = a.wd[0] === b.wd[0] ? [a.wd[0], Math.max(a.wd[1], b.wd[1])] : a.wd[0] > b.wd[0] ? a.wd : b.wd; r.own = a.own.map((v, i) => v | b.own[i]); r.sigAt = z.sigAt; const nn = b.nkAt >= a.nkAt ? b : a; r.nk = nn.nk; r.nkAt = nn.nkAt; r.dex = a.dex.map((v, i) => v | b.dex[i]); r.day = a.day > b.day ? a.day : b.day;
  r.dq = a.day === b.day ? a.dq.map((v, i) => Math.max(v, b.dq[i])) : (a.day > b.day ? a : b).dq;
  r.xs = a.xs.map((v, i) => Math.max(v, b.xs[i])); r.ks = a.ks.map((v, i) => Math.max(v, b.ks[i])); r.xd = a.xd[0] === b.xd[0] ? [a.xd[0], Math.max(a.xd[1], b.xd[1])] : a.xd[0] > b.xd[0] ? a.xd : b.xd;
  r.zs = a.zs.map((v, i) => Math.max(v, b.zs[i])); r.zk = a.zk.map((v, i) => Math.max(v, b.zk[i])); r.zq = a.zq.map((v, i) => Math.max(v, b.zq[i])); r.zb = a.zb.map((v, i) => v | b.zb[i]); r.zd = a.zd[0] === b.zd[0] ? a.zd[1] && b.zd[1] ? [a.zd[0], Math.min(a.zd[1], b.zd[1])] : a.zd[1] ? a.zd : b.zd : a.zd[0] > b.zd[0] ? a.zd : b.zd; r.zr = a.zr[0] === b.zr[0] ? [a.zr[0], Math.max(a.zr[1], b.zr[1])] : a.zr[0] > b.zr[0] ? a.zr : b.zr;
  r.yd = a.yd[0] === b.yd[0] ? [a.yd[0], Math.max(a.yd[1], b.yd[1])] : a.yd[0] > b.yd[0] ? a.yd : b.yd; r.fs = a.fs | b.fs; r.sb = a.sb | b.sb; r.tr = a.tr.map((v, i) => Math.max(v, b.tr[i])); r.ad = Math.max(a.ad, b.ad); { const x = a.ad > b.ad ? a : b; r.aq = a.ad === b.ad ? a.aq.map((v, i) => Math.max(v, b.aq[i])) : x.aq; r.ac = a.ad === b.ad ? a.ac | b.ac : x.ac; } r.sd = Math.max(a.sd, b.sd); r.ss = a.sd === b.sd ? Math.max(a.ss, b.ss) : (a.sd > b.sd ? a : b).ss; r.wk = Math.max(a.wk, b.wk); r.wq = a.wk === b.wk ? a.wq.map((v, i) => Math.max(v, b.wq[i])) : (a.wk > b.wk ? a : b).wq;
  { const x = b.fvAt >= a.fvAt ? b : a; r.fv = x.fv; r.fvAt = x.fvAt; } r.mt = a.mt.map((v, i) => Math.max(v, b.mt[i])); r.nb = a.nb.map((v, i) => Math.max(v, b.nb[i])); r.nc = a.nc.map((v, i) => v | b.nc[i]);
  { const x = b.dnAt >= a.dnAt ? b : a; r.dn = x.dn; r.dnAt = x.dnAt; r.dw = a.dw[0] === b.dw[0] ? [a.dw[0], Math.max(a.dw[1], b.dw[1]), a.dw[2] | b.dw[2]] : a.dw[0] > b.dw[0] ? a.dw : b.dw; const m = new Map(); for (const v of [...a.vs, ...b.vs]) { const o = m.get(v[0]); m.set(v[0], o ? v.map((z, i) => i ? Math.max(z, o[i]) : z) : v); } r.vs = [...m.values()].sort((x, y) => y[4] - x[4]).slice(0, 40); }
  r.yl = a.yl.map((v, i) => Math.max(v, b.yl[i]));
  const q = b.rt >= a.rt ? b : a; r.sea = q.sea; r.rp = q.rp; r.rt = q.rt; r.rg = q.rg; r.rw = q.rw; r.rs = q.rs; const hi = b.rb > a.rb ? b : a; r.rb = hi.rb; r.rbs = hi.rbs; r.fk = Math.max(a.fk, b.fk); r.fq = a.fk === b.fk ? Math.max(a.fq, b.fq) : (a.fk > b.fk ? a : b).fq; const g = b.gt >= a.gt ? b : a; r.gn = g.gn; r.gt = g.gt; return r;
});
// 店铺进度：最后一次打烊时的店，时间新的为准；关门后存空的
const Shop = new Store('shop', o => ({ at: num(o.at, 1e15), s: typeof o.s === 'string' && o.s.length < 9000 ? o.s : o.day > 1 ? JSON.stringify(o) : '' }), (a, b) => b.at > a.at || (b.at === a.at && b.s > a.s) ? b : a);
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const NBG = [12, 40, 5, 45, 50, 10, 12, 13, 10, 10];   // 十种新对战模式的挑战目标
const QUESTS = [['敲满30锤', 30], ['敲出一件+7', 1], ['赢下一局', 1]];
const TITLES = [[30, '锻神'], [22, '锻造宗师'], [15, '锻造大师'], [10, '锻造师'], [6, '熟练铁匠'], [3, '小铁匠'], [1, '打铁学徒']];
const MEDALS = [ // 名字, 条件说明, 兵器, 品阶, 进度, 目标
  ['开炉', '累计敲10锤', 1, 1, p => p.hits, 10], ['首胜', '赢下第一局', 0, 2, p => p.wins, 1], ['紫电', '敲出+7', 3, 3, p => p.best, 7], ['鎏金', '敲出+10', 2, 4, p => p.best, 10],
  ['神兵', '敲出+13', 4, 5, p => p.best, 13], ['登顶', '敲出+15', 0, 5, p => p.best, 15], ['常胜', '赢下10局', 1, 4, p => p.wins, 10], ['碎碎平安', '敲碎50个', 5, 3, p => p.broke, 50],
  ['登塔', '百炼塔过5层', 2, 2, p => p.tower, 5], ['塔主', '百炼塔过20层', 0, 5, p => p.tower, 20], ['老铁匠', '累计敲500锤', 1, 5, p => p.hits, 500], ['收藏家', '图鉴点亮15格', 4, 4, p => p.dex.reduce((a, v) => a + [1, 2, 3, 4, 5].filter(i => v >> i & 1).length, 0), 15],
  ['开张', '开店交第1单', 1, 1, p => p.orders, 1], ['老主顾', '累计交30单', 5, 3, p => p.orders, 30], ['金字招牌', '店铺撑过5天', 3, 4, p => p.shop, 5], ['百年老店', '店铺撑过10天', 4, 5, p => p.shop, 10],
  ['大单王', '完成5个大委托', 0, 4, p => p.big, 5], ['神捕', '抓住5个小偷', 3, 3, p => p.thief, 5],
  ['好伙伴', '有3个好友', 2, 2, p => p.pals, 3], ['热心肠', '给好友送礼20次', 5, 4, p => p.gave, 20],
  ['行业第一', '赢对手铁铺3次', 0, 5, p => p.beat, 3], ['大富翁', '累计交200单', 1, 5, p => p.orders, 200], ['至尊', '敲出+17', 2, 6, p => p.best, 17], ['满级之神', '敲出满级+20', 4, 6, p => p.best, 20],
  ['人气铁匠', '获得10个赞', 5, 3, p => p.likes, 10], ['万人迷', '获得50个赞', 3, 5, p => p.likes, 50], ['百战', '打完100局', 0, 4, p => p.games, 100], ['全能', '8种模式都赢过', 2, 5, p => p.md.filter(x => x[1]).length, 8],
  ['冠军', '赢下1次锦标赛', 0, 5, p => p.cups, 1], ['全勤', '累计签到30天', 5, 5, p => p.sn, 30], ['登峰', '段位到过钻石', 4, 5, p => p.rh, 4], ['过节啦', '拿到3个节日奖励', 3, 4, p => [0, 1, 2, 3, 4, 5, 6].filter(i => p.fs >> i & 1).length, 3],
  ['初来翻货', '累计找对50件', 5, 1, p => p.zt, 50], ['火眼金睛', '累计找对1000件', 4, 4, p => p.zt, 1000], ['手到擒来', '连着找对20件', 3, 3, p => p.zc, 20], ['稳如泰山', '50单一次没点错', 1, 3, p => p.zp, 50],
  ['无尽高手', '无尽翻过30单', 2, 5, p => p.ze, 30], ['仓库管家', '闯关拿到60星', 0, 4, p => p.zs.reduce((a, v) => a + v, 0), 60], ['翻个底朝天', '闯关拿到180星', 4, 6, p => p.zs.reduce((a, v) => a + v, 0), 180], ['货堆之王', '翻货对战赢20局', 1, 5, p => [15, 16, 17, 18, 29, 30, 31].reduce((a, i) => a + p.md[i][1], 0), 20],
  ['首飞', '打完1局飞行棋', 3, 1, p => p.md[21][0] + p.md[22][0] + p.md[43][0], 1], ['撞机王', '累计撞回50架飞机', 5, 4, p => p.yb, 50], ['机长', '飞行棋赢10局', 4, 4, p => p.md[21][1] + p.md[22][1] + p.md[43][1], 10],
  ['人人都懂', '画一幅全员猜中的画', 2, 4, p => p.wa, 1], ['秒懂', '5秒内猜中一次', 3, 4, p => p.wf, 1], ['读画高手', '累计猜中100次', 0, 5, p => p.wg, 100],
  // 下面十枚对应33到42号模式，nb 是每种模式单局最好成绩
  ['独苗成材', '独苗赛交出+12', 0, 5, p => p.nb[0], NBG[0]], ['铁打擂主', '擂主赛一局占40秒', 1, 4, p => p.nb[1], NBG[1]], ['妙手空空', '偷级赛一局偷5级', 2, 3, p => p.nb[2], NBG[2]], ['全家福气', '全家福总和到45', 3, 4, p => p.nb[3], NBG[3]], ['赶工能手', '赶工赛一局得50分', 4, 4, p => p.nb[4], NBG[4]], ['心里有数', '蒙眼赛交出+10', 5, 5, p => p.nb[5], NBG[5]], ['转运大师', '大挪移交出+12', 0, 5, p => p.nb[6], NBG[6]], ['看火高手', '乱炉赛交出+13', 1, 5, p => p.nb[7], NBG[7]], ['锤锤到位', '三十锤交出+10', 2, 5, p => p.nb[8], NBG[8]], ['红蓝主力', '红蓝战赢，自己交+10', 3, 5, p => p.nb[9], NBG[9]]
];
function weekGo(p, n, add) {   // 周任务进度，完成就发币
  const w = weekNo(), old = p.wk === w ? p.wq : WEEK.map(() => 0), news = []; n.wk = w; n.wq = old.map((v, i) => v + (add[i] || 0));
  WEEK.forEach((x, i) => { if (old[i] < x[1] && n.wq[i] >= x[1]) { n.bonus += WEEK_PAY; news.push(`周任务完成：${x[0]}，+${WEEK_PAY}币`); } });
  if (news.length && WEEK.every((x, i) => n.wq[i] >= x[1])) { n.bonus += WEEK_ALL; news.push(`这周任务全清，再送${WEEK_ALL}币`); } return news;
}
function planGo(p, n, add, o) { guildHit(add.hits);   // 打完一局或敲完一锤，推进周任务、段位、节日
  const news = weekGo(p, n, [add.hits || 0, add.games || 0, add.wins || 0, o.lv >= 10 && p.day ? 1 : 0, add.orders || 0, 0]), R = o.r, me = R?.find(x => x[3]);
  if (me && R.length > 1) {
    if (Net.M?.rk) rankDone(p, n, me[2], R.length, o.bots || 0);
    if (o.md === 13) { const f = festNow(); if (f) { n.fq = (p.fk === f.key ? p.fq : 0) + 1; n.fk = f.key; if (n.fq === FEST_NEED) { n.fs |= 1 << f.i; n.bonus += 100; news.push(`节日奖励：${FESTS[f.i][3]}，+100币`); } } }
  } news.push(...evGo(p, n, add, o)); return news;
}
const Me = {
  day() { const p = Profile.v, d = today(); return p.day === d ? p.dq : [0, 0, 0]; },
  xp() { const p = Profile.v; return p.hits + p.games * 10 + p.wins * 30 + p.quests * 40 + p.tower * 20 + p.orders * 5 + p.shop * 15; },
  // 每级所需经验递增：第 n 级从 40*(n-1)^2 开始
  level() { const x = this.xp(), n = 1 + Math.floor(Math.sqrt(x / 40)), a = 40 * (n - 1) ** 2, b = 40 * n ** 2; return { n, title: TITLES.find(t => n >= t[0])[1], now: x - a, need: b - a }; },
  // add: 要累加的数字；q: 每日任务增量；返回新完成的任务和成就名
  record(add = {}, q = [0, 0, 0], o = {}) {
    const p = Profile.v, old = this.day(), dq = old.map((v, i) => v + q[i]), news = [], before = MEDALS.map(m => m[4](p) >= m[5]);
    const done = QUESTS.filter((x, i) => old[i] < x[1] && dq[i] >= x[1]); const n = { ...p, day: today(), dq, quests: p.quests + done.length, dex: [...p.dex] };
    for (const k in add) n[k] += add[k]; if (o.lv) { n.best = Math.max(n.best, o.lv); if (o.t < 6) n.dex[o.t] |= 1 << Math.min(5, tierOf(o.lv)); }
    if (o.md != null) { const w = add.wins ? 1 : 0, rk = Net.M?.rk, at = rk ? RANK_MD : o.md; n.md = p.md.map((x, i) => i === at ? [x[0] + 1, x[1] + w] : x); const sec = matchT0 ? clamp(Math.round((Date.now() - matchT0) / 1000), 0, 3600) : 0, more = clamp(Math.floor(sec / 60) - 2, 0, 6) * 5; if (more) { n.bonus += more; news.push(`这局打得久，多送${more}装扮币`); } if (sec) n.mt = p.mt.map((v, i) => i === at ? v + sec : v); if (o.nb && at > 32 && at < 43) n.nb = p.nb.map((v, i) => i === at - 33 ? Math.max(v, o.nb) : v); n.log = [[at, w, Date.now(), o.r || [], ...(rk ? [o.md] : [])], ...p.log].slice(0, LOGN); metToday(); news.push(...palGo(n, o, at, w, sec)); }
    news.push(...planGo(p, n, add, o));
    if (o.shop) n.shop = Math.max(n.shop, o.shop);
    if (o.tower) n.tower = Math.max(n.tower, o.tower);
    const lvl = this.level().n; Profile.set(n); done.forEach(x => news.push('每日任务完成：' + x[0])); MEDALS.forEach((m, i) => { if (!before[i] && m[4](Profile.v) >= m[5]) news.push('获得成就：' + m[0]); }); const now = this.level().n; if (now > lvl) { const h = HAMMERS.find(x => x[0] > lvl && x[0] <= now); news.push(`铁匠升到${now}级` + (h ? `，解锁${h[1]}` : '')); } return news;
  },
  // 签到：返回给了多少币，今天签过就返回0
  sign() { const p = Profile.v, d = dayNo(); if (p.sd >= d) return 0; const ss = p.sd === d - 1 ? p.ss + 1 : 1, pay = SIGN[(ss - 1) % 7], n = { ...p, sd: d, ss, sn: p.sn + 1, bonus: p.bonus + pay }; const news = weekGo(p, n, [0, 0, 0, 0, 0, 1]); Profile.set(n); brag(news); return pay; },
  // 换赛季：按上赛季段位发币，分数留一半
  season() { const p = Profile.v, now = seaNo(); if (p.sea === now) return ''; const t = tierAt(p.rp), pay = p.sea && p.rp ? 100 + t * 150 : 0; Profile.set({ ...p, sea: now, rp: p.sea ? Math.floor(p.rp / 2) : p.rp, rt: Date.now(), rg: 0, rw: 0, rs: 0, bonus: p.bonus + pay }); return pay ? `S${seaOf(now)}赛季开始，上赛季${TIERS[t][0]}，奖励${pay}装扮币` : ''; },
  async init() {
    let w = 0, g = 0; try { w = localStorage.getItem('dd_wins'); g = localStorage.getItem('dd_games'); } catch (e) {}
    Gallery.local(); Profile.local(); Shop.local(); Profile.put({ wins: w, games: g });
    try {
      const use = n => window.claude?.use?.(n), [db, user] = await Promise.all([use('db'), use('user')]), id = await user?.id(); if (!db || !id) return;
      const col = db.collection('data/users/' + id); Gallery.link(col.doc('gallery')); Profile.link(col.doc('profile')); Shop.link(col.doc('shop')); HArt.link(col.doc('hart'));
    } catch (e) {}
  }
};
