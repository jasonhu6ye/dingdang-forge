// 日历相关的规则：签到、周任务、赛季段位、节日、锦标赛。只算数，不碰界面。
const dayNo = (d = new Date()) => { const x = new Date(d); return Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5); };
const weekNo = d => Math.floor((dayNo(d) + 3) / 7), seaNo = (d = new Date()) => d.getFullYear() * 12 + d.getMonth();
const SIGN = [20, 30, 40, 50, 60, 80, 150];   // 连签第1到7天给的装扮币，之后循环
const WEEK = [['敲满200锤', 200], ['打完10局', 10], ['赢下4局', 4], ['敲出一件+10', 1], ['开店交15单', 15], ['签到5天', 5]], WEEK_PAY = 40, WEEK_ALL = 120;
const TIERS = [['青铜', 0, '#c98a5a'], ['白银', 100, '#c9d4e2'], ['黄金', 250, '#ffcf3f'], ['铂金', 450, '#7fe3d4'], ['钻石', 700, '#7fb8ff'], ['大师', 1000, '#c08bff'], ['王者', 1400, '#ff6b5a']];
const tierAt = p => TIERS.reduce((a, t, i) => p >= t[1] ? i : a, 0);
// 段位分：第一名加、最后一名扣，对手里真人越多分越多；不会掉出已经到过的段位；只打电脑最多到黄金满分
function rankGain(pts, rk, n, bots) {
  const f = n > 1 ? 1 - 2 * (Math.min(rk, n) - 1) / (n - 1) : 0, real = n - 1 - bots, w = real > 0 ? .7 + .3 * real / (n - 1) : .4, d = Math.round((f > 0 ? 10 + 20 * f : 18 * f) * w), floor = TIERS[tierAt(pts)][1];
  if (d <= 0) return Math.max(floor, pts + d); return real > 0 ? pts + d : Math.max(pts, Math.min(TIERS[3][1] - 1, pts + d));
}
// 节日：[名字, 开始, 结束, 奖励说明, [装扮类别, 编号]]；农历节日按年份查表
const FESTS = [['新年烟火节', [12, 28], [1, 5], '特效“烟花”', [6, 8]], ['春节庙会', null, null, '头饰“醒狮帽”', [3, 8]], ['情人节', [2, 10], [2, 16], '摆件“玫瑰”', [5, 8]], ['夏日祭', [7, 1], [7, 14], '摆件“风铃”', [5, 9]], ['中秋灯会', null, null, '摆件“玉兔灯”', [5, 10]], ['万圣夜', [10, 25], [11, 2], '头饰“南瓜帽”', [3, 9]], ['圣诞集市', [12, 18], [12, 27], '摆件“圣诞树”', [5, 11]]];
const LUNAR = { 1: { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13] }, 4: { 2027: [9, 15], 2028: [10, 3], 2029: [9, 22] } };
const FEST_NEED = 3;
function festNow(d = new Date()) {   // {i, key, left}；同一次节日 key 不变，跨年也一样
  const y = d.getFullYear(), t = dayNo(d);
  for (let i = 0; i < FESTS.length; i++) for (const Y of [y - 1, y]) {
    let a, b; const L = LUNAR[i]; if (L) { const q = L[Y]; if (!q) continue; const m = dayNo(new Date(Y, q[0] - 1, q[1])); a = m - (i === 1 ? 2 : 3); b = m + (i === 1 ? 14 : 3); } else { const [, s, e] = FESTS[i]; a = dayNo(new Date(Y, s[0] - 1, s[1])); b = dayNo(new Date(Y + (e[0] < s[0] ? 1 : 0), e[0] - 1, e[1])); }
    if (t >= a && t <= b) return { i, key: Y * 10 + i, left: b - t + 1 };
  }
  return null;
}
const festOpen = (d = new Date()) => !!festNow(d) || d.getDay() % 6 === 0;   // 周末也开
const festName = () => { const f = festNow(); return f ? FESTS[f.i][0] : '周末狂欢'; };
// 锦标赛：三场不同的模式，按名次给分
const CUP_PT = [10, 7, 5, 3, 2, 1], CUP_N = 3, CUP_POOL = [0, 1, 2, 3, 5, 7, 8, 9, 10, 11];
const cupDraw = () => { const p = CUP_POOL.slice().sort(() => Math.random() - .5), a = p.find(x => x < 7), b = p.find(x => x >= 7); return [a, b, p.find(x => x !== a && x !== b)].sort(() => Math.random() - .5); };
const tidyCup = q => { if (!q || !Array.isArray(q.q) || q.q.length !== CUP_N || !q.q.every(x => CUP_POOL.includes(x))) return null; const p = {}; for (const [k, v] of Object.entries(q.p || {}).slice(0, 12)) p[String(k).slice(0, 40)] = [clamp(Math.floor(+v?.[0]) || 0, 0, 99), String(v?.[1] ?? '').replace(/[\p{C}<>]/gu, '').slice(0, 8), clamp(Math.floor(+v?.[2]) || 0, 0, 5)]; return { r: clamp(Math.floor(+q.r) || 0, 0, CUP_N), q: q.q.slice(), p, id: Math.floor(+q.id) || 0 }; };
