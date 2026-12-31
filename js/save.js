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
  md: Array.from({ length: 12 }, (_, i) => [num(o.md?.[i]?.[0]), num(o.md?.[i]?.[1])]), log: (Array.isArray(o.log) ? o.log : []).slice(0, LOGN).map(x => [num(x?.[0], 11), num(x?.[1], 1), num(x?.[2], 1e15), (Array.isArray(x?.[3]) ? x[3] : []).slice(0, 6).map(y => [String(y?.[0] ?? '').replace(/[\p{C}<>]/gu, '').slice(0, 12), clamp(Math.floor(Number(y?.[1]) || 0), -1, 99999), num(y?.[2], 9), num(y?.[3], 1)])]).filter(x => x[2]),   // 各模式的局数和胜场；最近的对局 [模式, 赢没赢, 时间, [[名字, 成绩, 名次, 是不是自己]]]
  sig: String(o.sig ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 20), wear: num(o.wear, 40), ch: num(o.ch, 6), bg: num(o.bg, 12), lk: tidyLook(o.lk), pic: okPic(o.pic), own: DRESS.map((x, i) => num(o.own?.[i], 65535)), sigAt: num(o.sigAt, 1e15),
  dex: [0, 1, 2, 3, 4, 5].map(i => num(o.dex?.[i], 63)), day: /^\d{4}-\d\d-\d\d$/.test(o.day) ? o.day : '', dq: [0, 1, 2].map(i => num(o.dq?.[i], 9999))
}), (a, b) => {
  const r = {}; for (const k of ['hits', 'broke', 'games', 'wins', 'best', 'quests', 'tower', 'shop', 'orders', 'big', 'thief', 'giftIn', 'giftUse', 'gave', 'pals', 'beat', 'likes']) r[k] = Math.max(a[k], b[k]);
  r.md = a.md.map((v, i) => [Math.max(v[0], b.md[i][0]), Math.max(v[1], b.md[i][1])]); r.log = [...new Map([...a.log, ...b.log].map(x => [x[2], x])).values()].sort((x, y) => y[2] - x[2]).slice(0, LOGN);
  const z = b.sigAt >= a.sigAt ? b : a; r.sig = z.sig; r.wear = z.wear; r.ch = z.ch; r.bg = z.bg; r.lk = z.lk; r.pic = z.pic; r.own = a.own.map((v, i) => v | b.own[i]); r.sigAt = z.sigAt; r.dex = a.dex.map((v, i) => v | b.dex[i]); r.day = a.day > b.day ? a.day : b.day;
  r.dq = a.day === b.day ? a.dq.map((v, i) => Math.max(v, b.dq[i])) : (a.day > b.day ? a : b).dq; return r;
});
// 店铺进度：最后一次打烊时的店，时间新的为准；关门后存空的
const Shop = new Store('shop', o => ({ at: num(o.at, 1e15), s: typeof o.s === 'string' && o.s.length < 9000 ? o.s : o.day > 1 ? JSON.stringify(o) : '' }), (a, b) => b.at > a.at || (b.at === a.at && b.s > a.s) ? b : a);
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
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
  ['人气铁匠', '获得10个赞', 5, 3, p => p.likes, 10], ['万人迷', '获得50个赞', 3, 5, p => p.likes, 50], ['百战', '打完100局', 0, 4, p => p.games, 100], ['全能', '8种模式都赢过', 2, 5, p => p.md.filter(x => x[1]).length, 8]
];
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
    if (o.md != null) { const w = add.wins ? 1 : 0; n.md = p.md.map((x, i) => i === o.md ? [x[0] + 1, x[1] + w] : x); n.log = [[o.md, w, Date.now(), o.r || []], ...p.log].slice(0, LOGN); metToday(); }
    if (o.shop) n.shop = Math.max(n.shop, o.shop);
    if (o.tower) n.tower = Math.max(n.tower, o.tower);
    const lvl = this.level().n; Profile.set(n); done.forEach(x => news.push('每日任务完成：' + x[0])); MEDALS.forEach((m, i) => { if (!before[i] && m[4](Profile.v) >= m[5]) news.push('获得成就：' + m[0]); }); const now = this.level().n; if (now > lvl) { const h = HAMMERS.find(x => x[0] > lvl && x[0] <= now); news.push(`铁匠升到${now}级` + (h ? `，解锁${h[1]}` : '')); } return news;
  },
  async init() {
    let w = 0, g = 0; try { w = localStorage.getItem('dd_wins'); g = localStorage.getItem('dd_games'); } catch (e) {}
    Gallery.local(); Profile.local(); Shop.local(); Profile.put({ wins: w, games: g });
    try {
      const use = n => window.claude?.use?.(n), [db, user] = await Promise.all([use('db'), use('user')]), id = await user?.id(); if (!db || !id) return;
      const col = db.collection('data/users/' + id); Gallery.link(col.doc('gallery')); Profile.link(col.doc('profile')); Shop.link(col.doc('shop'));
    } catch (e) {}
  }
};
