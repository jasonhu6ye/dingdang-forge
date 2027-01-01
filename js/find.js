// “翻个底朝天”：掌柜喊单，从货堆里把要的东西翻出来。模式15到20，g = 模式号 - 15：0抢单 1抢货 2淘汰 3组队 4你说我找 5妖王；6是单人（den.js）
// 每个人的货堆由种子算出来；自己找到的东西放在自己状态的 fa 里，房主按种子核对、记分、转发捣乱卡
const FDCARD = [['煤灰糊脸', '糊对手一脸煤灰，得用手指擦'], ['臭袜子雨', '九只臭袜子砸下来，要一只只拍掉'], ['拉闸', '对手眼前一黑，只剩手电筒'], ['天旋地转', '对手的货堆转一整圈'], ['老鼠搬家', '对手的东西全换位置'], ['仓鼠传染', '对手看什么都像仓鼠'], ['放大镜', '亮出一件要找的'], ['扫把', '扫掉眼前二十件没用的'], ['磁铁', '自动吸来要找的'], ['沙漏', '多给你一点时间'], ['铁锅盖', '挡住下一张捣乱卡，弹回去']];
const FDUR = [5, 5, 4, 4, 1.5, 4], FDT = [62, 62, 58, 66, 85, 56], FDROW = [62, 76, 56, 76, 42, 52], FDEV = ['换题了！', '这单双倍！', '停电了！', '大扫除！', '小偷来了，点他得20分！', '妖王打喷嚏，全乱了！'];
const FDTAGS = Object.keys(GCLS), FDCOLS = ['红', '橙', '黄', '绿', '蓝', '紫', '粉', '白', '灰', '黑', '棕'], FDSHS = ['圆圆的', '长长的', '方方的', '尖尖的', '胖胖的'], FDSAY = [...FDTAGS.map(t => GCLS[t][1]), ...FDCOLS.map(x => x + '色'), ...FDSHS, '两个字', '三个字', '四个字'];
const fdIs = (g, k) => { const G = FDG[g]; if (k < 10) return G.k.includes(FDTAGS[k]) || G.a.includes(FDTAGS[k]); k -= 10; if (k < 11) return G.c === FDCOLS[k]; k -= 11; return k < 5 ? G.s === FDSHS[k] : G.n.length === k - 3; };
let FV = null, fdBot = {}, fdH = {}, fdSig = '', fdTkSig = '';
const fdNow = () => Net.M?.fd, fdMe = () => Net.M?.pl.indexOf(Net.me) ?? -1, fdShare = P => P.g === 1 || P.g === 3 || P.g === 5, fdTeam = (P, i) => P.g === 3 ? P.tm[i] : 0, fdCo = P => P.g > 3;
const fdNm = i => i < 0 ? '妖王' : bName(Net.M.pl[i]);
const fdOpt = P => P.g === 6 ? P.o : { rows: FDROW[P.g], d: P.d, th: P.th, fe: P.fe, trap: [1, 1, 1, 1, 0, 1][P.g], gold: P.g < 2 ? 1 : 0, ...(P.g === 1 ? { kinds: [1, 2, 3, 11, 13, 14, 15, 16, 19], need: P.nd } : P.g === 3 ? { kinds: [1, 2, 3, 4, 11, 13, 14, 15, 16, 19], need: P.nd } : P.g === 4 ? { guess: 1 } : {}) };
let fdMemo = { k: '' }; const fdQ = P => { const k = P.g + '|' + P.sd; if (fdMemo.k !== k) fdMemo = { k, q: fdTask(P.sd, fdOpt(P)) }; return fdMemo.q; };
function fdCnt(Q, own) {   // 共用货堆：已经拿走的东西各算进哪一格
  const c0 = Q.sl.map(() => 0); if (Q.seq) Q.sl.forEach((s, k) => { if (own(s.ok[0])) c0[k] = 1; }); else Q.it.forEach((x, i) => { if (own(i) && x.tr !== 2) { const h = fdHit(Q, c0, i); if (h >= 0) c0[h]++; } }); return c0;
}
const fdFull = (Q, c0) => Q.sl.every((s, k) => c0[k] >= s.n);
/* ---------- 规则（只有房主运行） ---------- */
function findStart() {
  const M = Net.M, g = M.md - 15, hum = Math.min(people().length, capM(M)), min = [2, 2, 3, 4, 2, 1][g]; let need = Math.max(min, hum + (M.bn || 0)); if (g === 3 && need % 2) need++; const bn = Math.min(capM(M), need) - hum, pl = roster({ ...M, bn }), n = pl.length, z = v => pl.map(() => v);
  const used = new Set(pl.filter(i => !isBot(i)).map(i => info(i).ch)), free = [0, 1, 2, 3, 4, 5].filter(i => !used.has(i)).sort(() => Math.random() - .5), fe = festNow()?.i ?? -1;
  const P = { g, r: 0, rs: [5, 5, n - 1, 5, Math.max(3, n), 10][g], sn: 0, sd: 0, d: 3, th: 1, fe, nd: 0, ph: 'ready', t: 1, no: M.nc ? 1 : 0, pt: z(0), gp: z(0), dn: z(0), pr: z(0), out: z(0), wr: z(0), mx: z(0), cd: z(0), im: z(0), tm: pl.map((_, i) => i % 2), cl: [], ce: [], en: 0, ek: 0, re: 2 + rnd(3), who: -1, hp: g === 5 ? 5 + n : 0, hm: g === 5 ? 5 + n : 0, ms: 0, cu: 0, sk: 0, sy: [], win: [] };
  Net.M = { ...M, bn, id: 1 + rnd(1e6), ph: 'find', pl, bc: [...free, 0, 1, 2, 3, 4].slice(0, 5), left: 0, tw: 0, res: null, bm: null, py: null, fd: P }; bots = {}; fdBot = {}; fdH = { seen: {}, sh: {} }; onM(Net.M);
}
const fdHere = () => Net.M.pl.map((id, i) => i).filter(i => !gone(Net.M.pl[i]));
function fdAsk(P) {   // 出下一题
  const n = Net.M.pl.length; P.r++; P.sn++; P.sd = 1 + rnd(1e8); P.th = 1 + rnd(6); P.d = clamp([1.4 + P.r * 1.1, 4 + P.r * .5, 2.5 + P.r * 1.2, 3 + P.r * .8, 4, 1.5 + P.r * .6][P.g], 0, 10); P.nd = P.g === 1 ? 10 + n * 5 : P.g === 3 ? 12 + n * 2 : 0; P.ph = 'ready'; P.t = P.g === 4 ? 4 : 2.8; P.ord = 0; P.ek = 0; P.el = 0; P.boss = 7;
  P.dn = P.dn.map(() => 0); P.pr = P.pr.map(() => 0); P.gp = P.gp.map(() => 0); P.who = P.g === 4 ? (P.r - 1) % n : -1; P.cu = 0; P.sk = 0; P.sy = []; const L = fdShare(P) || P.g === 4 ? fdQ(P).it.length : 0; P.cl = L ? (P.g === 3 ? [0, 1] : [0]).map(() => Array(L).fill(0)) : []; fdBot = {}; fdH.got = {};
}
function fdRead(P, i) {   // 某人这一题的状态，核对过的
  const id = Net.M.pl[i], a = isBot(id) ? fdBot[i] : id === Net.me ? FV?.fa : Net.players.get(id)?.p.fa; if (!a || !isBot(id) && a.k !== Net.M.id) return null; const N = (v, h) => clamp(Math.floor(Number(v) || 0), 0, h);
  return { ok: a.n === P.sn && (a.sd === P.sd || a.d), n: a.n, f: Array.isArray(a.f) ? a.f.slice(0, 60).map(v => N(v, 900)) : [], p: N(a.p, 600), d: a.d ? 1 : 0, w: N(a.w, 99), mx: N(a.mx, 99), xt: N(a.xt, 9), c: Array.isArray(a.c) ? [N(a.c[0], 1e6), N(a.c[1], 10), N(a.c[2], 5)] : [0, 0, 0], s: Array.isArray(a.s) ? a.s.slice(0, 9).map(v => N(v, 99)) : [], at: Array.isArray(a.at) ? a.at.slice(-6).map(q => [N(q?.[0], 1e6), N(q?.[1], 900)]) : [], sk: N(a.sk, 9), n0: N(a.c?.[0], 1e6) };
}
const fdTell = (P, card, from, to, kind = 0) => { P.ce = [...P.ce, [++P.en, card, from, to, kind]].slice(-5); };
function fdThrow(P, i, card, to) {   // 处理一张出过来的牌
  P.cd[i]++; if (card === 10) { fdH.sh[i] = 1; return; } if (card > 5 || P.no || fdCo(P) || to === i || !Net.M.pl[to] || P.out[to] || P.g === 3 && P.tm[to] === P.tm[i]) return; if (P.im[to] > 0) return fdTell(P, card, i, to, 2); let v = to, from = i, kind = 0; if (fdH.sh[to]) { fdH.sh[to] = 0; if (P.out[i]) return fdTell(P, card, i, to, 2); v = i; from = to; kind = 1; }
  P.im[v] = FDUR[card] + 4; const b = fdBot[v]; if (b) b.nx += FDUR[card] * .6; fdTell(P, card, from, v, kind);
}
function fdBotGo(P, i, dt) {   // 电脑：过一会儿找到一样，偶尔点错，偶尔扔牌
  const Q = fdQ(P), b = fdBot[i] ||= { n: P.sn, sd: P.sd, f: [], p: 0, d: 0, w: 0, mx: 0, st: 0, c: [fdH.seen[i] || 0, 0, 0], s: [], at: [], a: 0, sp: .8 + Math.random() * .5, nx: 1.6 + Math.random() * 2 }; if (b.sd !== P.sd) { b.sd = P.sd; if (!b.d) b.f = []; } b.nx -= dt; if (b.nx > 0) return;
  if (P.out[i]) { b.nx = 9; if (!P.no && Math.random() < .6) { const o = fdHere().filter(k => !P.out[k]); b.c = [b.c[0] + 1, rnd(6), o[rnd(o.length)]]; } return; }
  if (P.g === 4) { if (P.who === i) { const g = Q.sl[P.cu]?.g, all = g == null ? [] : FDSAY.map((_, k) => k).filter(k => fdIs(g, k) && !P.sy.includes(k) && (k > 9 || FDG[g].k.includes(FDTAGS[k]))); b.nx = 1.5 + Math.random(); if (all.length) b.s = [P.cu, ...P.sy, all[0]]; } else { const c0 = Q.it.map((x, k) => k).filter(k => !P.cl[0][k] && P.sy.every(q => fdIs(Q.it[k].g, q)) && !(b.no?.[0] === P.cu && b.no.includes(k, 1))); b.nx = 1.8 + Math.random() * 2.2; if (P.sy.length && (new Set(c0.map(k => Q.it[k].g)).size < 4 || P.sy.length > 2)) { const k = c0[rnd(c0.length)]; if (k != null) { if (b.no?.[0] !== P.cu) b.no = [P.cu]; b.no.push(k); b.at = [...b.at, [++b.a, k]].slice(-4); } } } return; }
  if (b.d) return; b.nx = (1.25 + Math.random() * 1.7) * b.sp * (1 + Q.it.length / 125) * (P.g === 5 ? 1.2 : 1); if (Math.random() < .1) { b.w++; b.st = 0; b.nx += 1; return; }
  if (fdShare(P)) { const cl = P.cl[fdTeam(P, i)], cn = fdCnt(Q, k => cl[k]), o = Q.it.map((x, k) => k).filter(k => !cl[k] && !Q.it[k].tr && fdHit(Q, cn, k) >= 0); if (!o.length) return; b.f.push(o[rnd(o.length)]); } else { b.f.push(b.f.length); if (b.f.length >= fdNeed(Q)) b.d = 1; }
  b.st++; b.mx = Math.max(b.mx, b.st); b.p += 10 + (b.st > 2 ? Math.min(10, (b.st - 2) * 2) : 0); if (b.st % 5 === 0 && !P.no && !fdCo(P)) { const o = fdHere().filter(k => k !== i && !P.out[k] && !(P.g === 3 && P.tm[k] === P.tm[i])).sort((x, y) => P.pt[y] - P.pt[x]); if (o.length) b.c = [b.c[0] + 1, rnd(6), o[Math.random() < .6 ? 0 : rnd(o.length)]]; }
}
function fdScore(P) {   // 一题结束，算分
  const n = Net.M.pl.length, x2 = (P.r >= P.rs ? 2 : 1) * (P.ek === 2 ? 2 : 1), A = Net.M.pl.map((_, i) => { const a = fdRead(P, i); return a?.n === P.sn ? a : { f: [], p: 0, w: 0, mx: 0 }; }), hs = Net.M.pl.map((_, i) => P.cl.flat().filter(v => v === i + 1).length), Q = fdQ(P);
  A.forEach((a, i) => { P.wr[i] += a.w; P.mx[i] = Math.max(P.mx[i], a.mx); });
  if (P.g === 0) P.gp = A.map((a, i) => (a.p + ([0, 30, 20, 10][P.dn[i]] || 0)) * x2);
  if (P.g === 1 || P.g === 3) { const hi = Math.max(...hs); P.gp = hs.map((h, i) => (h * 10 + P.cl.reduce((q, cl) => q + cl.reduce((w, v, k) => w + (v === i + 1 && Q.it[k].tr === 2 ? 5 : 0), 0), 0) + (P.g === 1 ? h && h === hi ? 20 : 0 : P.dn[i] === 1 ? 30 : 0)) * x2); }
  if (P.g === 5) P.gp = hs.map(h => h * 10); if (P.g === 4) P.gp = hs.map(h => h * 10);
  if (P.g === 2) { const al = fdHere().filter(i => !P.out[i]), key = i => P.dn[i] ? 1000 - P.dn[i] : P.pr[i] * 10 - Math.min(9, A[i].w), lo = Math.min(...al.map(key)), low = al.filter(i => key(i) === lo); P.who = low[rnd(low.length)]; P.out[P.who] = P.r; P.gp = P.gp.map((_, i) => P.out[i] ? 0 : 10); }
  P.pt = P.pt.map((v, i) => v + P.gp[i]); P.ph = 'show'; P.t = P.g === 5 ? 2.6 : 4.2;
}
function fdOver(P) {
  const here = fdHere(), al = here.filter(i => !P.out[i]); if (P.g === 2) P.win = al.slice(0, 1); else if (P.g === 3) { const s = [0, 1].map(t => P.pt.reduce((a, v, i) => a + (P.tm[i] === t ? v : 0), 0)); P.win = here.filter(i => s[P.tm[i]] === Math.max(...s)); }
  else if (P.g === 4) P.win = P.hp >= P.rs * 3 ? here : []; else if (P.g === 5) P.win = P.hp <= 0 ? here : []; else { const key = i => P.pt[i] * 100 - Math.min(99, P.wr[i]), top = Math.max(...here.map(key)); P.win = here.filter(i => key(i) === top); } P.ph = 'end'; P.t = 0;
}
function findTick(dt) {   // 每0.2秒
  const P = fdNow(); if (!P) return; if (P.g === 6) { denTick(dt); return findDom(); }
  if (Net.host && P.ph !== 'end') {
    P.t -= dt; P.im = P.im.map(v => Math.max(0, v - dt)); fdH.seen ||= {}; fdH.sh ||= {}; fdH.sa ||= {}; const n = Net.M.pl.length;
    if (P.r && (fdHere().length < 2 && P.g < 4 || !fdHere().length)) fdOver(P);
    else if (P.ph === 'ready') { if (P.t <= 0) { if (!P.r) fdAsk(P); else { P.ph = 'play'; P.t = FDT[P.g]; } } }
    else if (P.ph === 'show') { if (P.t <= 0) { if (P.g === 2 ? fdHere().filter(i => !P.out[i]).length < 2 : P.g === 5 ? P.hp <= 0 || P.ms > 2 || P.r >= P.rs : P.r >= P.rs) fdOver(P); else fdAsk(P); } }
    else {
      P.el += dt; const Q = fdQ(P); let xt = 0; Net.M.pl.forEach((id, i) => { if (isBot(id) && P.t > 0) fdBotGo(P, i, dt); });
      for (let i = 0; i < n; i++) {
        const a = fdRead(P, i); if (!a) continue; if (fdH.seen[i] == null) fdH.seen[i] = a.c[0]; if (a.c[0] > fdH.seen[i]) { fdH.seen[i] = a.c[0]; fdThrow(P, i, a.c[1], a.c[2]); } if (!a.ok || P.out[i]) continue;
        if (P.g === 4) {
          if (i === P.who) { if (a.s.length && a.s[0] === P.cu) P.sy = a.s.slice(1).filter(k => k < FDSAY.length); if (a.sk > P.sk && P.sk < 3) { P.sk = a.sk; P.cu++; P.sy = []; P.t -= 3; } }
          else { const s0 = fdH.sa[i]?.[0] === P.sn ? fdH.sa[i][1] : 0; for (const [q, k] of a.at) if (q > s0 && P.cu < Q.sl.length) { fdH.sa[i] = [P.sn, q]; if (P.cl[0][k]) continue; if (Q.sl[P.cu].ok.includes(k)) { P.cl[0][k] = i + 1; P.cu++; P.hp++; P.sy = []; fdTell(P, 11, i, -1); } else { P.t -= 2; P.wr[i]++; fdTell(P, 12, i, -1); } } } continue;
        }
        if (fdShare(P)) { const cl = P.cl[fdTeam(P, i)]; for (const k of a.f) if (Q.it[k] && !cl[k]) { if (Q.it[k].tr === 2 || Q.it[k].tr !== 1 && fdHit(Q, fdCnt(Q, q => cl[q]), k) >= 0) cl[k] = i + 1; } P.pr[i] = cl.filter(v => v === i + 1).length; }
        else { P.pr[i] = Math.min(fdNeed(Q), a.f.length); if (a.d && a.f.length >= fdNeed(Q) && !P.dn[i]) { P.dn[i] = ++P.ord; if (P.g === 0 && P.ord === 1) P.t = Math.min(P.t, 9); } if (!P.dn[i]) xt = Math.max(xt, a.xt); }
      }
      if (P.g === 0 && P.r === P.re && !P.ek && P.el > 9 && P.t > 12) { P.ek = 1 + rnd(6); P.en++; if (P.ek === 1) { P.sd = 1 + rnd(1e8); P.t = Math.max(P.t, 38); } }   // 突发事件
      if (P.g === 5 && (P.boss -= dt) <= 0 && P.t > 3) { P.boss = 8 + rnd(4); fdTell(P, [0, 1, 2, 4, 5][rnd(5)], -1, -1); }
      const act = fdHere().filter(i => !P.out[i]), all = i => P.dn[i] || gone(Net.M.pl[i]);
      if (P.g === 4) { if (P.t <= 0 || P.cu >= Q.sl.length) fdScore(P); }
      else if (P.g === 5) { if (fdFull(Q, fdCnt(Q, k => P.cl[0][k]))) { const hit = P.t > FDT[5] * .5 ? 2 : 1; P.hp = Math.max(0, P.hp - hit); P.ek = hit; fdScore(P); } else if (P.t <= 0) { P.ms++; P.ek = 0; fdScore(P); } }
      else if (P.g === 1) { if (P.t <= -.3 || fdFull(Q, fdCnt(Q, k => P.cl[0][k]))) fdScore(P); }
      else if (P.g === 3) { [0, 1].forEach(t => { if (!P.dn.some((v, i) => v && P.tm[i] === t) && fdFull(Q, fdCnt(Q, k => P.cl[t][k]))) { P.ord++; P.dn = P.dn.map((v, i) => P.tm[i] === t ? P.ord : v); if (P.ord === 1) P.t = Math.min(P.t, 9); } }); if (P.t <= -.3 || P.ord > 1) fdScore(P); }
      else if (P.t <= -.3 - xt || act.every(all) || P.g === 2 && act.filter(i => !all(i)).length <= 1 && act.length > 1 && act.some(i => P.dn[i])) fdScore(P);
    }
    Net.M = { ...Net.M, fd: { ...P } };
  }
  findDom();
}
const packFind = P => ({ ...P, t: Math.ceil(P.t * 2) / 2, im: P.im.map(v => v > 0 ? 1 : 0), cl: P.cl.map(a => a.join('')), ord: undefined, el: undefined, boss: undefined });
function readFind(o, pl) {
  if (!o || typeof o !== 'object') return null; const N = (v, a, b) => clamp(Math.floor(Number(v) || 0), a, b), A = (v, b = 1e5) => pl.map((_, i) => N(v?.[i], 0, b)), n = pl.length, L = (v, k) => (Array.isArray(v) ? v : []).slice(0, k);
  return { g: N(o.g, 0, 5), r: N(o.r, 0, 99), rs: N(o.rs, 1, 99), sn: N(o.sn, 0, 1e6), sd: N(o.sd, 0, 1e9), d: clamp(Number(o.d) || 0, 0, 10), th: N(o.th, 1, 6), fe: N(o.fe, -1, 6), nd: N(o.nd, 0, 60), ph: ['ready', 'play', 'show', 'end'].includes(o.ph) ? o.ph : 'ready', t: clamp(Number(o.t) || 0, -9, 99), no: N(o.no, 0, 1), pt: A(o.pt), gp: A(o.gp), dn: A(o.dn, 9), pr: A(o.pr, 900), out: A(o.out, 9), wr: A(o.wr, 999), mx: A(o.mx, 99), cd: A(o.cd, 999), im: A(o.im, 1), tm: A(o.tm, 1), cl: L(o.cl, 2).map(s => Array.from(String(s).slice(0, 900), q => N(q, 0, 6))), ce: L(o.ce, 5).map(q => [N(q?.[0], 0, 1e6), N(q?.[1], 0, 12), N(q?.[2], -1, 5), N(q?.[3], -1, 5), N(q?.[4], 0, 2)]), en: N(o.en, 0, 1e6), ek: N(o.ek, 0, 6), re: 0, who: N(o.who, -1, n - 1), hp: N(o.hp, 0, 99), hm: N(o.hm, 0, 99), ms: N(o.ms, 0, 9), cu: N(o.cu, 0, 40), sk: N(o.sk, 0, 9), sy: L(o.sy, 9).map(v => N(v, 0, FDSAY.length - 1)), win: L(o.win, 6).map(v => N(v, 0, n - 1)) };
}
/* ---------- 我自己的一局 ---------- */
function enterFind() {
  const P = fdNow(), old = FV; FV = { id: Net.M.id, sn: -1, sd: 0, hand: [], sel: -1, fly: [], cf: [], bang: [], ce: P.en, ek: 0, mxAll: 0, found: 0, perf: 0, cam: 0, ptr: [180, 200], seat: {}, end: 0, ph: '', fa: { k: Net.M.id, n: 0, f: [], c: [old?.fa?.c?.[0] || 0, 0, 0] }, solo: P.g === 6 ? DEN.run : null }; F = SH = C = null; fdSig = fdTkSig = ''; parts.length = pops.length = 0; news = null; $('fEnd').hidden = $('fSum').hidden = true; show('find'); Sfx.play('go'); findDom();
}
function fdFresh(P) {   // 换了一题：清掉这题的记录
  const V = FV, keep = V.sn === P.sn; V.q = fdQ(P); V.sn = P.sn; V.sd = P.sd; V.got = new Set(); V.pend = new Map(); V.cut = new Set(); V.cnt = V.q.sl.map(() => 0); V.done = 0; V.w = keep ? V.w : 0; V.wt = []; V.frz = 0; V.fx = null; V.hint = null; V.st = keep ? V.st : V.st || 0; V.mx = keep ? V.mx : V.st; V.pts = keep ? V.pts : 0; V.xt = 0; V.cam = 0; V.vel = 0; V.ord = [...V.q.it.keys()].sort((p, q) => (V.q.it[p].mv ? 2 : V.q.it[p].l) - (V.q.it[q].mv ? 2 : V.q.it[q].l)); V.f = []; V.pos = null; V.at = []; V.atn = 0; V.last = T; V.thief = null; V.say = []; V.skn = 0; V.shk = null;
  V.fa = { k: Net.M.id, n: P.sn, sd: P.sd, f: [], p: V.pts, d: 0, w: V.w, mx: V.mx, xt: 0, c: V.fa.c, s: [], at: [], sk: 0 }; fdTkSig = ''; if (P.g === 2 && P.out[fdMe()] && !P.no) fdDraw(rnd(6));
}
const fdSend = () => { const V = FV; V.fa = { ...V.fa, f: V.f, p: V.pts, d: V.done ? 1 : 0, w: V.w, mx: V.mx, xt: V.xt, at: V.at }; if (!V.solo) push(); };
const fdPop = (s, x, y, col = '#ffe04a', z = 24) => FV.bang.push({ s, x, y, col, z, t: 0 });
function fdPool(P) { const a = []; if (P.g < 4 && !P.no) a.push(0, 1, 2, 3, 4, 5, 0, 2, 4, 10); a.push(6, 6, 7, 7); if (P.g !== 1) a.push(8); if (P.g === 0 || P.g === 2 || P.g === 6) a.push(9); return a; }
function fdDraw(k) { const P = fdNow(), V = FV; if (V.hand.length > 2 || V.solo?.m === 'day') return; if (k == null) { const a = fdPool(P); k = a[rnd(a.length)]; } V.hand.push(k); Sfx.play('perfect'); fdHand(); toast(`抽到“${FDCARD[k][0]}”：${FDCARD[k][1]}`); }
function fdGood(i, k, auto) {   // 找对了
  const P = fdNow(), V = FV, x = V.q.it[i], [X, Y] = fdXY(i); V.last = T; V.found++; V.st++; V.mx = Math.max(V.mx, V.st); V.mxAll = Math.max(V.mxAll, V.st); const add = 10 + (V.st > 2 ? Math.min(10, (V.st - 2) * 2) : 0); V.fly.push({ i, x: X, y: Y, t: 0, r: x.r }); { const z = clamp(+load('dtap', 0) | 0, 0, 3); V.bang.push({ ring: 1, x: X, y: Y, t: 0, col: DTAP[z][2] }); if (z) { const B = fdBox(); z === 2 ? fdPop('♥', X + 20, Y, '#ff5f8f', 30) : spark(B.x + X * B.s, B.y + (Y - V.cam) * B.s, z * 7, DTAP[z][2]); } }
  if (fdShare(P)) { V.pend.set(i, T); V.f.push(i); fdPop('+10', X, Y - 18); } else { V.got.add(i); V.cnt[k]++; V.f.push(i); V.pts += add; fdPop(P.g === 6 ? V.st > 2 ? `${V.st}连` : '找到！' : `+${add}`, X, Y - 18); if (fdFull(V.q, V.cnt)) { V.done = T; if (!V.w) V.perf++; Sfx.play('win'); } }
  Sfx.play(V.st % 5 === 0 ? 'perfect' : 'good'); if (V.solo) denGood(); if (V.st % 5 === 0 && !auto) fdDraw(); fdSend(); findDom();
}
function fdBad(X, Y, i) {   // 点错了
  const V = FV; V.st = 0; V.w++; V.wt = [...V.wt.filter(t => T - t < 3), T]; const wild = V.wt.length > 2; V.frz = T + (wild ? 3 : 1); if (wild) V.wt = []; V.shk = { i, t: T }; Sfx.play('miss'); V.bang.push({ x0: 1, x: X, y: Y, t: 0 }); if (wild) fdPop('手忙脚乱，歇3秒', FDW / 2, V.cam + 150, '#ff8d7a', 26); if (V.solo) denBad(X, Y); fdSend(); findDom();
}
function fdBoom(i, X, Y) {   // 陷阱
  const V = FV, k = FDG[V.q.it[i].g].id; V.cut.add(i); if (k === 'keg') { Sfx.play('boom'); V.shake = .5; fdShuffle(); V.frz = T + 1.2; fdPop('炸飞了！', X, Y, '#ff8d7a', 34); } else if (k === 'ink') { Sfx.play('crack'); fdFx(0); fdPop('墨水洒了', X, Y, '#c9b8ff', 28); } else { Sfx.play('hurt'); setTimeout(() => Sfx.play('hurt'), 160); V.shake = .9; V.frz = T + 1.5; fdPop('嘎嘎嘎！', X, Y, '#ffd84a', 36); }
}
function fdShuffle() { const V = FV, a = V.q.it.map((_, i) => i).filter(i => !V.got.has(i) && !V.cut.has(i)), from = a.map(i => fdSpot(i)), b = a.slice().sort(() => Math.random() - .5); V.pos = { ...V.pos }; a.forEach((i, j) => { const to = V.q.it[b[j]], q = V.pos[b[j]]; V.nx ||= {}; V.nx[i] = [from[j][0], from[j][1], ...(q ? [q[2], q[3]] : [to.x, to.y])]; }); for (const i of a) V.pos[i] = V.nx[i]; V.nx = null; V.posT = T; }
function fdFx(k, dur = FDUR[k]) {   // 中了捣乱
  const V = FV; if (k === 3 && load('norot', '')) k = 2; if (k === 4) { fdShuffle(); Sfx.play('miss'); return; } const h = V.vh || 420; V.fx = { k, t: T, end: T + dur, dur }; if (k === 0) V.fx.b = Array.from({ length: 5 * Math.ceil(h / 80) }, (_, i) => ({ x: (i % 5 + .5) * 72 + rnd(24) - 12, y: (Math.floor(i / 5) + .5) * 80 + rnd(24) - 12, r: 40 + rnd(14), a: 1 })); if (k === 1) V.fx.b = Array.from({ length: 9 }, (_, i) => ({ x: (i % 3 + .5) * 120 + rnd(30) - 15, y: (Math.floor(i / 3) + .5) * h / 3.4 + rnd(24) - 12, r: Math.random() * 6, d: i * .05 })); Sfx.play(['miss', 'eat', 'ko', 'go', 'miss', 'hurt'][k]);
}
const fdOpen = () => { const P = fdNow(), V = FV, cn = fdLive(P); return V.q.it.map((x, i) => i).filter(i => !fdTook(i) && !V.q.it[i].tr && fdHit(V.q, cn, i) >= 0); };
const fdTook = i => { const V = FV, P = fdNow(); return V.got.has(i) || V.cut.has(i) || V.pend.has(i) || (P.cl.length ? !!P.cl[Math.min(P.cl.length - 1, fdMe() < 0 ? 0 : fdTeam(P, fdMe()))]?.[i] : false); };
const fdLive = P => fdShare(P) ? fdCnt(FV.q, i => P.cl[fdMe() < 0 ? 0 : fdTeam(P, fdMe())]?.[i] || FV.pend.has(i)) : P.g === 4 ? FV.q.sl.map((_, k) => k < P.cu ? 1 : 0) : FV.cnt;
function fdUse(j) {   // 出牌
  const P = fdNow(), V = FV, k = V.hand[j]; if (k == null) return; const me = fdMe(); if (P.ph !== 'play' && k !== 10) return toast('开始找了才能用');
  if (k < 6) { const o = fdAims(P); if (!o.length) return toast('现在没有能扔的人'); if (o.length === 1) return fdHurl(j, o[0]); V.sel = V.sel === j ? -1 : j; Sfx.play('tap'); return fdHand(); }
  if (k !== 10 && (V.done || P.out[me])) return toast('这一题你已经找完了'); if (k === 6) { const o = fdOpen(); if (!o.length) return; V.hint = { i: o[rnd(o.length)], end: T + 3.5 }; fdGoto(V.hint.i); } else if (k === 7) { const ok = new Set(V.q.sl.flatMap(s => s.ok)), o = V.q.it.map((x, i) => i).filter(i => !fdTook(i) && (!ok.has(i) || V.q.it[i].tr === 1)).map(i => [Math.abs(fdXY(i)[1] - V.cam - (V.vh || 400) / 2), i]).sort((a, b) => a[0] - b[0]).slice(0, 20).map(q => q[1]); o.forEach(i => { const [x, y] = fdXY(i); V.cut.add(i); V.fly.push({ i, x, y, t: 0, r: 0, sw: 1 }); }); } else if (k === 8) { V.hand.splice(j, 1); for (let q = 0; q < 2; q++) { const i = fdOpen()[0]; if (i != null) fdGood(i, fdHit(V.q, fdLive(P), i), 1); } fdHand(); return; }
  else if (k === 9) { if (V.solo) denTime(5); else V.xt = Math.min(9, V.xt + 3); fdPop(V.solo ? '+5秒' : '+3秒', FDW / 2, V.cam + 60, '#a9f0c4', 30); } else { V.fa = { ...V.fa, c: [V.fa.c[0] + 1, 10, Math.max(0, me)] }; V.lid = 1; }
  V.hand.splice(j, 1); V.sel = -1; Sfx.play('good'); fdHand(); fdSend(); findDom();
}
const fdAims = P => { const me = fdMe(), al = fdHere().filter(i => i !== me && !P.out[i] && !P.im[i] && !(P.g === 3 && P.tm[i] === P.tm[me])), lo = Math.min(...fdHere().map(i => P.pt[i])); return P.g < 2 && P.r > 1 && Net.M.pl.length > 2 && al.some(i => P.pt[i] > lo) ? al.filter(i => P.pt[i] > lo) : al; };   // 垫底的人不能被欺负
function fdHurl(j, to) { const V = FV, k = V.hand[j]; V.hand.splice(j, 1); V.sel = -1; V.fa = { ...V.fa, c: [V.fa.c[0] + 1, k, to] }; Sfx.play('go'); fdHand(); fdSend(); findDom(); }
/* ---------- 点和拖 ---------- */
const fdSpot = i => { const V = FV, x = V.q.it[i], p = V.pos?.[i]; if (!p) return fdAt(x, T); const q = 1 - (1 - clamp((T - V.posT) * 1.8, 0, 1)) ** 3; return [p[0] + (p[2] - p[0]) * q, p[1] + (p[3] - p[1]) * q]; };
const fdXY = i => fdSpot(i), fdGoto = i => { const V = FV; V.vel = 0; if (V.max > 0) V.go = clamp(fdXY(i)[1] - (V.vh || 400) * .42, 0, V.max); };
function fdBox(P) {   // 货堆在屏幕上的位置和大小
  const V = FV, r0 = $('fStage').getBoundingClientRect(), bs = Net.M.fd.g === 5 || V.solo?.L?.boss ? 46 : 0, r = { left: r0.left, right: r0.right, width: r0.width, top: r0.top + bs, bottom: r0.bottom, height: r0.height - bs }, H = V.q?.h || 399, w = r.width, s = Math.min(w / FDW, 1.42); V.vh = r.height / s; V.max = Math.max(0, H + 96 / s - V.vh); V.cam = clamp(V.cam, 0, V.max); return { r, s, x: r.left + r.width / 2 - FDW / 2 * s, y: r.top, h: r.height };
}
const fdRot = () => { const f = FV.fx; return f?.k === 3 ? (p => p * p * (3 - 2 * p))(clamp((T - f.t) / f.dur, 0, 1)) * TAU : 0; };
function fdPt(e) { const B = fdBox(); let x = (e.clientX - B.x) / B.s, y = (e.clientY - B.y) / B.s; const a = -fdRot(); if (a) { const cx = FDW / 2, cy = B.h / B.s / 2, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a); } return [x, y + FV.cam]; }
function fdWipe(x, y) { const f = FV.fx; y -= FV.cam;   // 煤灰和袜子贴在屏幕上，跟着人走
  if (f?.k === 0) { for (const b of f.b) if (Math.hypot(b.x - x, b.y - y) < b.r + 14) b.a -= .34; f.b = f.b.filter(b => b.a > 0); if (!f.b.length) FV.fx = null; return 1; } if (f?.k === 1) { const k = f.b.findIndex(b => Math.hypot(b.x - x, b.y - y) < 46); if (k >= 0) { f.b.splice(k, 1); Sfx.play('tap'); if (!f.b.length) FV.fx = null; return 2; } } return 0; }
function fdTap(x, y) {
  const P = fdNow(), V = FV, me = fdMe(); if (!P || !V?.q || P.ph !== 'play' || me < 0 || V.done || P.out[me] || P.who === me && P.g === 4 || (V.solo && V.solo.over)) return; if (T < V.frz) return; if (V.fx && V.fx.k < 2 && fdWipe(x, y) && V.fx?.k !== 0) return; if (V.fx?.k === 0 && V.fx.b.some(b => Math.hypot(b.x - x, b.y + V.cam - y) < b.r * .7)) return;
  if (V.thief && Math.hypot(V.thief.x - x, V.thief.y - y) < 46) { V.thief = null; V.pts += 20; fdPop('抓到小偷 +20', x, y, '#a9f0c4', 26); Sfx.play('win'); return fdSend(); }
  let i = -1, bd = 1e9; V.q.it.forEach((q, k) => { if (fdTook(k)) return; const [X, Y] = fdXY(k), d = Math.hypot(X - x, Y - y) / Math.max(.8, q.z); if (d < bd) { bd = d; i = k; } }); if (i < 0 || bd > 32) return; const it = V.q.it[i], [X, Y] = fdXY(i);
  if (it.tr === 1) return fdBoom(i, X, Y); if (it.tr === 2) { V.fly.push({ i, x: X, y: Y, t: 0, r: 0 }); if (fdShare(P)) { V.f.push(i); V.pend.set(i, T); } else { V.cut.add(i); V.pts += 15; } fdPop(V.solo ? '+3秒' : '元宝 +15', X, Y, '#ffcf3f', 28); if (V.solo) denTime(3); Sfx.play('win'); return fdSend(); }
  if (P.g === 4) { if (V.at.at(-1)?.[1] === i && T - V.atT < 1.2) return; V.atT = T; V.at = [...V.at, [++V.atn, i]].slice(-4); V.shk = { i, t: T }; Sfx.play('tap'); return fdSend(); }
  const h = fdHit(V.q, fdLive(P), i); if (h === -2) { fdPop('够了，找别的', X, Y - 16, '#fff', 18); return Sfx.play('tap'); } h < 0 ? fdBad(X, Y, i) : fdGood(i, h);
}
{ const st = $('fStage'); let d0 = null;
  st.addEventListener('pointerdown', e => { if (!FV?.q || e.target !== st) return; e.preventDefault(); st.setPointerCapture?.(e.pointerId); const [x, y] = fdPt(e); FV.ptr = [x, y]; d0 = { x: e.clientX, y: e.clientY, cam: FV.cam, mv: 0, ly: e.clientY, lt: e.timeStamp, st: Math.abs(FV.vel || 0) > 260 }; FV.vel = 0; FV.go = null; if (FV.max < 4) fdTap(x, y); });
  st.addEventListener('pointermove', e => { if (!FV?.q) return; const [x, y] = fdPt(e); FV.ptr = [x, y]; if (!d0) return; if (FV.fx?.k === 0) { fdWipe(x, y); d0.mv = 1; return; } if (Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 9) d0.mv = 1; if (d0.mv && FV.max >= 4) { const s = fdBox().s, q = Math.max(1, e.timeStamp - d0.lt); FV.cam = clamp(d0.cam - (e.clientY - d0.y) / s, 0, FV.max); FV.vel = (FV.vel || 0) * .4 + (d0.ly - e.clientY) / s / q * 600; d0.ly = e.clientY; d0.lt = e.timeStamp; } });
  st.addEventListener('pointerup', e => { if (d0 && FV?.q) { if (!d0.mv && !d0.st && FV.max >= 4) fdTap(...fdPt(e)); if (e.timeStamp - d0.lt > 90 || Math.abs(FV.vel) < 60) FV.vel = 0; } d0 = null; }); st.addEventListener('pointercancel', () => d0 = null); st.addEventListener('wheel', e => { if (FV?.max > 0) FV.cam = clamp(FV.cam + e.deltaY * .8, 0, FV.max); }, { passive: true }); }
/* ---------- 画面 ---------- */
function shelves(a, b, y0 = 0) {   // 仓库的木架子背景
  c.fillStyle = a; c.fillRect(0, 0, VW, VH); const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, 'rgba(255,240,190,.2)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  for (let y = y0 + 96, k = 0; y < VH; y += 104, k++) { for (let x = 26 + k % 2 * 30, j = 0; x < VW; x += 62, j++) { const q = (k * 37 + j * 11) % (FDG.length - 4); c.globalAlpha = .28; goodOn(c, q, x, y - 24, .74, undefined, 1); c.globalAlpha = 1; } c.fillStyle = b; c.fillRect(0, y, VW, 13); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y + 13, VW, 6); }
}
function drawFind(dt) {
  const P = fdNow(), V = FV; if (!P || !V) return; const ch = FDCH[P.th - 1] || FDCH[0]; shelves(ch[2], 'rgba(30,14,34,.42)'); if (!V.q) return fx(dt); const B = fdBox(), { r, s } = B, me = fdMe(), Q = V.q, spk = P.g === 4 && P.who === me && P.ph !== 'end'; if (V.shake > 0) { V.shake -= dt; c.translate((Math.random() - .5) * 14, (Math.random() - .5) * 14); }
  if (V.go != null) { const q = V.go - V.cam; V.cam += q * Math.min(1, dt * 9); if (Math.abs(q) < 2) V.go = null; } else if (V.vel) { const c0 = V.cam; V.cam = clamp(V.cam + V.vel * dt, 0, V.max); V.ptr[1] += V.cam - c0; V.vel *= Math.exp(-dt * 2.6); if (Math.abs(V.vel) < 14) V.vel = 0; }
  const w = FDW * s, bh = VH - B.y; c.fillStyle = ch[1]; c.fillRect(B.x, B.y, w, bh); if (w < VW - 4) { c.fillStyle = INK; c.fillRect(B.x - 5, B.y, 5, bh); c.fillRect(B.x + w, B.y, 5, bh); } c.save(); c.beginPath(); c.rect(B.x, B.y, w, bh); c.clip();
  c.strokeStyle = 'rgba(43,26,46,.16)'; c.lineWidth = 3; for (let y = (-V.cam * s) % (96 * s); y < bh; y += 96 * s) { c.beginPath(); c.moveTo(B.x, B.y + y); c.lineTo(B.x + w, B.y + y); c.stroke(); }
  if (P.ph === 'ready' && P.r || spk) { fdCover(P, B, spk); c.restore(); fdOver2(P, B, dt); return; } if (!P.r) { c.restore(); text(c, MODES[Net.M.md].n, r.left + r.width / 2, r.top + r.height * .4, 44, '#ffd23f', { max: Math.min(r.width, w) - 30 }); return fx(dt); }
  const a = fdRot(), X = x => B.x + x * s, Y = y => B.y + (y - V.cam) * s; if (a) { const cx = B.x + FDW / 2 * s, cy = B.y + B.h / 2; c.translate(cx, cy); c.rotate(a); c.translate(-cx, -cy); }
  const show$ = P.ph === 'show' || V.solo?.over, ans = show$ ? new Set(Q.sl.flatMap(q => q.ok)) : null, ham = V.fx?.k === 5 && Math.floor((T - V.fx.t) * 2.2) % 3 < 2, ord = V.ord;
  for (const i of ord) { const x = Q.it[i], [px, py] = fdXY(i); if (py < V.cam - 40 || py > V.cam + bh / s + 40 || fdTook(i)) continue; const sh = V.shk?.i === i && T - V.shk.t < .4 ? Math.sin((T - V.shk.t) * 50) * 5 : 0; if (show$ && !ans.has(i)) c.globalAlpha = .35; c.save(); c.translate(X(px + sh), Y(py)); c.rotate(x.r + (x.mv ? Math.sin(T * 9 + i) * .16 : 0)); c.scale(x.z, x.z); goodOn(c, ham ? GK.p2 : x.g, 0, 0, s * .84, ham ? undefined : x.o); c.restore(); c.globalAlpha = 1; }
  let dn = 0; const lp = V.hint && T < V.hint.end && !fdTook(V.hint.i) ? V.hint.i : V.solo && denHint(); if (lp != null && lp !== false && lp >= 0) { const [px, py] = fdXY(lp); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(X(px), Y(py), (32 + Math.sin(T * 9) * 4) * s, 0, TAU); c.stroke(); c.strokeStyle = '#e8372c'; c.lineWidth = 5; c.stroke(); dn = py > V.cam + B.h / s - 90 ? 1 : py < V.cam ? -1 : 0; if (dn) { const ay = dn > 0 ? B.y + B.h - 128 : B.y + 46, m = Math.sin(T * 7) * 6; poly(c, '#ffe04a', 4, [[0, 24], [-24, -4], [-9, -4], [-9, -22], [9, -22], [9, -4], [24, -4]].map(([a, b]) => [B.x + w / 2 + a, ay + b * dn + m])); text(c, dn > 0 ? '在下面' : '在上面', B.x + w / 2, ay - dn * 40 + m, 19, '#fff'); } }
  if (V.thief) { const q = V.thief; q.x += dt * 78 * q.d; q.y = q.y0 + Math.sin(T * 9) * 9; if (q.x < -50 || q.x > FDW + 50) V.thief = null; else { c.save(); c.translate(X(q.x), Y(q.y)); c.scale(q.d * s, s); goodOn(c, GK.p0, 0, 0, 1.25, { st: 2 }); goodOn(c, GK.ingot, -26, -10, .6); c.restore(); } }
  const f = V.fx; if (f && T > f.end) V.fx = null; else if (f?.k === 0) for (const b of f.b) { c.globalAlpha = b.a * Math.min(1, (f.end - T) * 2); ell(c, '#2b2430', 0, X(b.x), Y(b.y + V.cam), b.r * s, b.r * s * .92); ell(c, '#46394e', 0, X(b.x - 8), Y(b.y + V.cam - 9), b.r * s * .45, b.r * s * .3); c.globalAlpha = 1; }
  else if (f?.k === 1) for (const b of f.b) { const q = clamp((T - f.t - b.d) * 3, 0, 1); c.save(); c.translate(X(b.x), Y(b.y + V.cam - (1 - q) * 300)); c.rotate(b.r); goodOn(c, GK.sock, 0, 0, 1.9 * s); c.restore(); }
  else if (f?.k === 2) { const [lx, ly] = V.ptr, R0 = 92 * s, g = c.createRadialGradient(X(lx), Y(ly), R0 * .7, X(lx), Y(ly), R0); g.addColorStop(0, 'rgba(18,8,26,0)'); g.addColorStop(1, 'rgba(18,8,26,.97)'); c.fillStyle = g; c.fillRect(B.x - 40, B.y - 40, w + 80, bh + 80); }
  c.restore();
  if (V.max > 4) { const L = B.h - 16, h = Math.max(40, L * V.vh / (V.max + V.vh)), y = B.y + 8 + (L - h) * V.cam / V.max; c.globalAlpha = .55; box(c, INK, 0, B.x + w - 8, B.y + 8, 5, L, 3); c.globalAlpha = 1; box(c, '#fffaf0', 2, B.x + w - 10, y, 8, h, 4); if (!dn && V.cam < 4 && P.ph === 'play' && T - V.last > 1.5 && T % 1.6 < 1.1) { box(c, INK, 0, B.x + w / 2 - 92, B.y + B.h - 130, 184, 34, 17); text(c, '往上滑，下面还有', B.x + w / 2, B.y + B.h - 112, 18, '#ffd23f', { line: 0 }); } }
  if (T < V.frz && P.ph === 'play') { c.fillStyle = 'rgba(232,55,44,.2)'; c.fillRect(B.x, B.y, w, bh); }
  fdOver2(P, B, dt);
}
function fdOver2(P, B, dt) {   // 飞走的东西、飘字、扔过来的牌
  const V = FV, { r, s } = B, X = x => B.x + x * s, Y = y => B.y + (y - V.cam) * s; for (let i = V.fly.length; i--;) { const q = V.fly[i]; q.t += dt; const p = Math.min(1, q.t / .45); if (p >= 1) { V.fly.splice(i, 1); continue; } const e = p * p, tx = q.sw ? r.right + 60 : r.left + r.width / 2, ty = q.sw ? Y(q.y) : r.top - 10; c.save(); c.globalAlpha = 1 - e * .5; c.translate(X(q.x) + (tx - X(q.x)) * e, Y(q.y) + (ty - Y(q.y)) * e - Math.sin(p * Math.PI) * 26); c.rotate(q.r + p * 3); goodOn(c, V.q.it[q.i]?.g ?? 0, 0, 0, s * (1.1 - e * .6), V.q.it[q.i]?.o); c.restore(); }
  for (let i = V.bang.length; i--;) { const q = V.bang[i]; q.t += dt; const l = q.s ? 1 : .4; if (q.t > l) { V.bang.splice(i, 1); continue; } if (q.ring) { c.globalAlpha = 1 - q.t / l; c.strokeStyle = q.col || '#ffe04a'; c.lineWidth = 6; c.beginPath(); c.arc(X(q.x), Y(q.y), (24 + q.t * 70) * s, 0, TAU); c.stroke(); c.globalAlpha = 1; } else if (q.x0) { c.lineCap = 'round'; for (const [w, col] of [[14, INK], [8, '#ff4a3d']]) { c.strokeStyle = col; c.lineWidth = w; const z = 17 * s; c.beginPath(); c.moveTo(X(q.x) - z, Y(q.y) - z); c.lineTo(X(q.x) + z, Y(q.y) + z); c.moveTo(X(q.x) + z, Y(q.y) - z); c.lineTo(X(q.x) - z, Y(q.y) + z); c.stroke(); } } else text(c, q.s, clamp(X(q.x), r.left + 60, r.right - 60), Math.max(r.top + 22, Y(q.y) - q.t * 34), q.z * Math.min(1, q.t * 9), q.col, { max: r.width - 30 }); }
  for (let i = V.cf.length; i--;) { const q = V.cf[i]; q.t += dt; const p = Math.min(1, q.t / .55); if (p >= 1) { V.cf.splice(i, 1); q.fn?.(); continue; } const at = k => { const e = $('fRow').children[k]; if (!e || k === fdMe() || k < 0) return [r.left + r.width / 2, k < 0 ? r.top - 20 : r.top + r.height / 2]; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, r.top + 14]; }, [x0, y0] = at(q.a), [x1, y1] = at(q.b); c.save(); c.translate(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 60); c.rotate(p * TAU); c.scale(1.2, 1.2); fdFace(c, q.k); c.restore(); }
  if (P.g === 5 || V.solo?.L?.boss) fdBossDraw(P, r); fx(dt); drawPops(dt, r.left + r.width / 2, r.top + r.height * .4, 1.1);
}
function fdBossDraw(P, r) {   // 妖王蹲在货堆上沿，旁边是血条
  const k = V$boss(P), x = r.right - 40, y = r.top - 16, S = FV.solo, z = P.g === 5 && P.ph === 'show' && P.ek ? 'hit' : '', v = S ? 1 - (S.ok + (FV.done && !S.over ? 1 : 0)) / S.qs.length : P.hp / P.hm, w = r.width - 96; box(c, INK, 0, r.left + 6, y - 6, w, 18, 6); if (v > 0) box(c, '#e8372c', 0, r.left + 9, y - 3, (w - 6) * v, 12, 4); text(c, S ? '头目' : `${P.hp}/${P.hm}`, r.left + 6 + w / 2, y + 3, 14, '#fff'); c.save(); c.translate(x + (z ? Math.sin(T * 40) * 5 : 0), y + Math.sin(T * 2.4) * 3); goodOn(c, GK['f' + k], 0, 0, .98, { st: z ? 3 : 4 }); c.restore();
}
const V$boss = P => (P.g === 5 ? Net.M.id : FV.solo?.L?.ch || 0) % 5;
function fdFace(q, k) {   // 牌面
  box(q, k < 6 ? '#ffb8a8' : '#bfeee4', 3.5, -19, -24, 38, 48, 7); q.save(); const one = (id, z = .62, o) => goodOn(q, GK[id], 0, 0, z, o);
  if (k === 0) { ell(q, '#2b2430', 0, 0, 2, 13, 12); ell(q, '#fff', 0, -5, 0, 3, 4); ell(q, '#fff', 0, 5, 0, 3, 4); } else if (k === 1) one('sock'); else if (k === 2) { ell(q, '#ffe27a', 3, 0, -3, 10, 11); box(q, '#a9b8c9', 3, -6, 7, 12, 8, 2); q.strokeStyle = '#e8372c'; q.lineWidth = 4; q.beginPath(); q.moveTo(-13, 14); q.lineTo(13, -16); q.stroke(); } else if (k === 3) { q.strokeStyle = INK; q.lineWidth = 4; q.beginPath(); for (let a = 0; a < 15; a += .3) q.lineTo(Math.cos(a) * a, Math.sin(a) * a); q.stroke(); } else if (k === 4) { q.strokeStyle = '#2f74e8'; q.lineWidth = 4; for (const s of [1, -1]) { q.beginPath(); q.moveTo(-11 * s, -6 * s); q.lineTo(11 * s, -6 * s); q.stroke(); poly(q, '#2f74e8', 0, [[14 * s, -6 * s], [6 * s, -13 * s], [6 * s, 1 * s]]); } } else if (k === 5) one('p2');
  else if (k === 6) one('mirr'); else if (k === 7) one('broom'); else if (k === 8) one('magnet'); else if (k === 9) one('glass'); else one('w5'); q.restore();
}
function fdCover(P, B, spk) {   // 开题前盖着布；喊单的人看不到货堆，只看到要找什么
  const cx = B.x + FDW / 2 * B.s, cy = B.y + B.h / 2, z = Math.min(B.s, B.h / 300), V = FV; rays(c, cx, cy, 420, 12, 'rgba(255,255,255,.12)', T * .2); if (P.ph === 'ready') { const q = clamp(P.t < 1 && P.r ? 1 : 0, 0, 1); void q; goodOn(c, GK.chest, cx, cy + 34 * z, 2 * z); text(c, V.solo ? V.solo.m === 'end' ? `第${P.r}单` : `第${P.r}单，共${P.rs}单` : P.g === 4 ? spk ? '这回合你来喊单' : `${fdNm(P.who)}喊单，你来找` : P.g === 2 ? `第${P.r}轮，最慢的出局` : P.r === P.rs && P.g !== 5 ? '最后一单，双倍！' : `第${P.r}单`, cx, cy - 58 * z, 34 * z, '#ffd23f', { max: FDW * B.s - 20 }); text(c, V.solo?.L?.nw && P.r === 1 ? `新题型：${FDK[V.solo.L.nw]}` : P.g === 4 ? spk ? '只能点下面的词，不能说名字' : '看准了再点，点错扣2秒' : '看好上面的单子', cx, cy - 24 * z, 18 * z, '#fff', { max: FDW * B.s - 20 }); return; }
  const s = V.q.sl[P.cu]; if (!s) return; text(c, '让大家找出', cx, cy - 104 * z, 20 * z, '#fff'); goodOn(c, s.g, cx, cy - 10 * z, 2.4 * z); text(c, FDG[s.g].n, cx, cy + 88 * z, 34 * z, '#ffd23f');
}
/* ---------- 界面 ---------- */
function fdHand() {
  const V = FV, P = fdNow(); if (!V || !P) return; $('fHand').hidden = !!V.solo && V.solo.m === 'day' || P.g === 4 || !V.hand.length; $('fHand').replaceChildren(...V.hand.map((_, j) => { const k = V.hand[j], b = btn(null, k == null ? 'no' : V.sel === j ? 'on' : k < 6 ? 'bad' : '', () => fdUse(j)); b.disabled = k == null; if (k == null) { b.append(tag('span', '')); return b; } const cn = document.createElement('canvas'); b.title = FDCARD[k][1]; b.append(cn, tag('span', FDCARD[k][0])); requestAnimationFrame(() => cn.isConnected && icon(cn, (q, w, h) => { q.translate(w / 2, h / 2); q.scale(h / 54, h / 54); fdFace(q, k); })); return b; }));
}
function fdTicket(P, Q, cn) {   // 单子
  const V = FV, sig = [P.sn, P.sd, P.g, P.who].join(); if (fdTkSig !== sig) {
    fdTkSig = sig; fdHand(); const spk = P.g === 4 && P.who === fdMe(); $('fTx').textContent = P.g === 4 ? spk ? '用下面的词告诉大家' : `${fdNm(P.who)}说` : Q.txt; $('fTx').className = Q.txt.length > 13 || Q.txt.includes('\n') ? 'long' : ''; setText('fSb', P.g === 4 ? '' : Q.sub || ''); const ez = V.solo?.L && V.solo.L.l < 7;
    $('fSl').replaceChildren(...(P.g === 4 ? [] : Q.sl.map(s => { const e = tag('span'), pic = Q.dark || ez && s.g != null; if (pic) { const k = document.createElement('canvas'); e.append(k); requestAnimationFrame(() => k.isConnected && icon(k, (q, w, h) => goodOn(q, s.g, w / 2, h / 2, h / 76, s.o, Q.dark))); } else e.append(tag('em', s.lb)); e.append(tag('b')); return e; })));
    $('fSay').hidden = !spk; if (spk && !$('fSay').firstChild) { $('fSay').replaceChildren(...FDSAY.map((x, k) => btn(x, k < 10 ? '' : k < 21 ? 'y' : 't', () => { const V = FV, P = fdNow(); if (!P || P.ph !== 'play') return; if (V.say[0] !== P.cu) V.say = [P.cu]; if (V.say.includes(k, 1)) V.say = V.say.filter((v, j) => !j || v !== k); else if (V.say.length < 8) V.say.push(k); V.fa = { ...V.fa, s: V.say }; Sfx.play('tap'); fdSend(); findDom(); })), btn('换一个，扣3秒', 'r', () => { const V = FV, P = fdNow(); if (P.ph !== 'play' || V.skn > 2) return toast('每回合最多换三次'); V.fa = { ...V.fa, sk: ++V.skn }; fdSend(); })); }
  }
  if (P.g === 4) { const say = P.who === fdMe() ? V.say[0] === P.cu ? V.say.slice(1) : [] : P.sy, box = $('fSl'), k = say.join() + P.cu; if (box.dataset.k !== k) { box.dataset.k = k; box.replaceChildren(...(say.length ? say.map(v => tag('span', FDSAY[v], 'say')) : [tag('span', '……', 'say')])); [...$('fSay').children].forEach((b, i) => b.classList.toggle('on', say.includes(i))); } return; } $('fSl').dataset.k = '';
  const cur = Q.seq ? cn.findIndex((v, k) => v < Q.sl[k].n) : -1; [...$('fSl').children].forEach((e, k) => { const s = Q.sl[k], ok = cn[k] >= s.n, t = ok ? '✓' : s.n > 1 ? `${cn[k]}/${s.n}` : ''; if (e.lastChild.textContent !== t) e.lastChild.textContent = t; const cl = ok ? 'ok' : k === cur ? 'cur' : ''; if (e.className !== cl) e.className = cl; });
}
function findDom() {
  const M = Net.M, P = fdNow(), V = FV; if (screen !== 'find' || !P || !V) return; const me = fdMe(), S = V.solo; if (P.r && (P.sn !== V.sn || P.sd !== V.sd && !V.done)) fdFresh(P); if (P.ph !== V.ph) fdTurn(P);
  for (const [i, t] of [...V.pend || []]) { const own = P.cl[fdTeam(P, Math.max(0, me))]?.[i]; if (own) { V.pend.delete(i); if (own !== me + 1) { const [x, y] = fdXY(i); fdPop(P.g === 1 ? '被抢先了' : '队友拿了', x, y, '#9fd3ff', 20); V.st = Math.max(0, V.st - 1); } } else if (T - t > 2.5) V.pend.delete(i); }
  if (!V.solo) fdHear(P);
  const left = S ? denLeft() : Math.max(0, P.ph === 'play' ? P.t + (V.xt || 0) : 0), full = S ? S.max || 60 : FDT[P.g]; setText('fClock', P.ph === 'end' ? '结束' : S?.m === 'day' ? `${left.toFixed(1)}秒` : P.ph === 'play' || S ? String(Math.ceil(left)) : '准备'); $('fClock').className = P.ph === 'play' && S?.m !== 'day' && left <= 5 ? 'hot' : ''; if (P.ph === 'play' && left <= 5 && left > 0 && Math.ceil(left) !== V.tk && !V.done) { V.tk = Math.ceil(left); if (S?.m !== 'day') Sfx.play('tick'); } $('fBar').style.width = clamp(left / full, 0, 1) * 100 + '%'; $('fBar').parentElement.hidden = S?.m === 'day';
  setText('fRound', S ? S.m === 'lv' ? `第${S.L.l}关 ${P.r}/${P.rs}` : S.m === 'end' ? `无尽，第${P.r}单` : `每日一翻 ${P.r}/${P.rs}` : !P.r ? MODES[M.md].n : P.g === 2 ? `还剩${P.out.filter(v => !v).length}人` : P.g === 5 ? `妖王 ${P.hp}/${P.hm}血` : `第${P.r}单，共${P.rs}单`);
  // 座位
  const box = $('fRow'), sig = M.id + M.pl.join(); box.hidden = !!S; if (!S) {
    if (fdSig !== sig) { fdSig = sig; box.style.setProperty('--n', M.pl.length); box.replaceChildren(...M.pl.map((id, i) => { const b = btn(null, 'fs', () => { if (V.sel < 0) return; if (!fdAims(fdNow()).includes(i)) return toast(i === fdMe() ? '不能扔自己' : '现在不能扔他'); fdHurl(V.sel, i); }), k = document.createElement('canvas'), t = tag('div'); t.append(tag('span', M.pl.length > 3 ? fdNm(i).replace('电脑', '') : fdNm(i)), tag('b')); b.append(k, t, tag('i')); requestAnimationFrame(() => icon(k, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, id); })); return b; })); }
    const need = V.q ? fdNeed(V.q) : 1, aims = V.sel >= 0 ? fdAims(P) : []; M.pl.forEach((id, i) => { const b = box.children[i], q = b.children[1].lastChild, t = P.g === 2 ? P.out[i] ? '出局' : P.dn[i] ? '找完了' : `${P.pr[i]}/${need}` : P.g === 5 ? `${P.pt[i] / 10 + (P.ph === 'play' ? P.pr[i] : 0)}件` : P.g === 4 ? P.who === i ? '喊单' : `${P.pt[i] / 10 + (P.cl[0] || []).filter(v => v === i + 1).length * (P.ph === 'play')}件` : `${P.pt[i]}分`, cl = 'fs' + (id === Net.me ? ' me' : '') + (P.out[i] || gone(id) ? ' off' : '') + (P.dn[i] ? ' fin' : '') + (aims.includes(i) ? ' aim' : '') + (P.im[i] ? ' im' : '') + (P.g === 3 ? P.tm[i] ? ' tb' : ' ta' : '') + (P.g === 4 && P.who === i ? ' fin' : ''); if (q.textContent !== t) q.textContent = t; if (b.className !== cl) b.className = cl; b.lastChild.style.width = (P.ph === 'play' && P.g < 4 && P.g !== 1 ? clamp((P.g === 3 ? (P.cl[P.tm[i]] || []).filter(Boolean).length : P.pr[i]) / need, 0, 1) * 100 : 0) + '%'; });
  }
  if (V.q && P.r) { $('fTk').hidden = false; fdTicket(P, V.q, fdLive(P)); } else $('fTk').hidden = true;
  let tip = ''; if (P.ph === 'end') tip = ''; else if (me < 0) tip = '观战中，下一局自动加入'; else if (V.sel >= 0) tip = '点上面的对手头像，扔过去'; else if (P.out[me]) tip = P.no ? '你出局了，看他们抢' : '你出局了，还能扔捣乱卡'; else if (V.done && !S) tip = '找完了，等其他人'; else if (P.ph === 'play' && T < V.frz) tip = '点错了，缓一缓'; else if (V.st > 2) tip = `连着找对${V.st}件${P.g === 4 ? '' : `，再${5 - V.st % 5}件抽一张牌`}`; else if (S?.m !== 'day' && P.g !== 4) tip = V.hand.length ? '点下面的牌就能用' : P.r < 2 ? '连着找对5件，抽一张牌' : ''; if (P.g === 4 && P.who === me) tip = ''; setText('fTip', tip); $('fTip').hidden = !tip;
  if (P.ph === 'end' && !S) { if (!V.end) V.end = Date.now(); if (Date.now() - V.end > 700 && $('fEnd').hidden) fdEndUI(P); $('fAgain').disabled = !Net.host; setText('fAgain', Net.host ? '再来一局' : '等房主'); }
}
function fdTurn(P) {   // 阶段变了
  const V = FV, was = V.ph; V.ph = P.ph; $('fSum').hidden = true; V.sel = -1; if (P.ph === 'ready' && P.r) Sfx.play('tap'); if (P.ph === 'play') { Sfx.play('go'); pops.push({ s: '开翻！', t: 0, big: 1, fill: '#ffe04a' }); V.last = T; }
  if (P.ph === 'show' && was === 'play' && !V.solo) { V.fx = null; fdHand(); const me = fdMe(), M = Net.M, L = M.pl.map((_, i) => i).sort((a, b) => P.gp[b] - P.gp[a] || P.pt[b] - P.pt[a]); if (P.g === 5) { P.ek ? (Sfx.play('boom'), pops.push({ s: P.ek > 1 ? '暴击！' : '打中了！', t: 0, big: 1, fill: '#ffe04a' })) : (Sfx.play('ko'), toast(`没找齐，仓库更乱了，再有${3 - P.ms}次就输了`)); return; }
    setText('fSumT', P.g === 2 ? P.who === me ? '你最慢，出局了' : `${fdNm(P.who)}最慢，出局` : P.g === 4 ? `这回合找到${P.cu - P.sk}件` : P.g === 3 ? `第${P.r}单，${P.dn.some(v => v === 1) ? (P.tm[P.dn.indexOf(1)] ? '蓝队' : '红队') + '先找齐' : '都没找齐'}` : `第${P.r}单结果`); $('fSumL').replaceChildren(...(P.g === 2 ? [] : L.map(i => { const e = tag('div', null, i === me ? 'me' : ''); e.append(tag('span', fdNm(i)), tag('small', P.g === 0 && P.dn[i] ? `第${P.dn[i]}个找完` : ''), tag('b', `+${P.gp[i]}`), tag('i', P.g === 4 ? `${P.pt[i] / 10}件` : `共${P.pt[i]}`)); return e; }))); $('fSum').hidden = false; Sfx.play(P.who === me && P.g === 2 ? 'ko' : P.gp[me] >= Math.max(...P.gp) ? 'win' : 'good'); }
}
function fdHear(P) {   // 听房主转发的事：谁扔了什么、突发事件
  const V = FV, me = fdMe(); for (const [n, k, a, b, z] of P.ce) { if (n <= V.ce) continue; V.ce = n;
    if (k === 11) { fdPop(`${fdNm(a)}找到了！`, FDW / 2, V.cam + 120, '#a9f0c4', 28); Sfx.play('good'); if (a === me) { V.found++; V.st++; V.mxAll = Math.max(V.mxAll, V.st); } continue; } if (k === 12) { fdPop(`${fdNm(a)}点错了，-2秒`, FDW / 2, V.cam + 150, '#ff8d7a', 24); Sfx.play('miss'); if (a === me) V.st = 0; continue; }
    if (a < 0) { toast(`妖王使坏：${FDCARD[k][0]}`); if (P.ph === 'play' && me >= 0) fdFx(k); continue; }
    V.cf.push({ k, a, b, t: 0, fn: () => { if (b === me) { if (z === 2) return; V.lid = 0; if (fdNow()?.ph === 'play' && !V.done) fdFx(k); } } }); const s = z === 1 ? `${fdNm(a)}用锅盖弹了回去` : z === 2 ? `${fdNm(b)}躲开了` : `${b === me ? '你' : fdNm(b)}中了${a === me ? '你' : fdNm(a)}的“${FDCARD[k][0]}”`; if (a === me || b === me) toast(s); }
  if (P.ek && P.ek !== V.ek && P.ph === 'play' && P.g === 0) { const k = P.ek - 1; toast(FDEV[k]); Sfx.play('go'); pops.push({ s: FDEV[k].slice(0, 4), t: 0, big: 1, fill: '#ffb03a' }); if (me >= 0 && !V.done) { if (k === 2) fdFx(2); if (k === 3) { const ok = new Set(V.q.sl.flatMap(s => s.ok)); V.q.it.map((x, i) => i).filter(i => !ok.has(i) && !fdTook(i)).sort(() => Math.random() - .5).slice(0, 90).forEach(i => { const [x, y] = fdXY(i); V.cut.add(i); V.fly.push({ i, x, y, t: 0, r: 0, sw: 1 }); }); } if (k === 4) V.thief = { x: -40, y: 0, y0: V.cam + 110 + rnd(220), d: 1 }; if (k === 5) fdShuffle(); } } V.ek = P.ek;
}
function fdTitles(P) {   // 赛后头衔
  if (fdCo(P)) return {}; const o = {}, n = Net.M.pl.length, best = (a, lo) => { const v = lo ? Math.min(...a) : Math.max(...a), w = a.map((x, i) => x === v ? i : -1).filter(i => i >= 0); return w.length < n && w.length === 1 ? w[0] : -1; }, put = (i, s) => { if (i >= 0) o[i] ||= s; }; put(best(P.wr, 1), '火眼金睛'); if (Math.max(...P.mx) > 4) put(best(P.mx), '连击王'); if (Math.max(...P.cd) > 1) put(best(P.cd), '捣蛋鬼'); if (Math.max(...P.wr) > 4) put(best(P.wr), '乱点大师'); return o;
}
function fdEndUI(P) {
  const M = Net.M, V = FV, me = fdMe(), won = P.win.includes(me), key = i => P.g === 2 ? P.out[i] || 99 : P.g === 3 ? (P.win.includes(i) ? 1e6 : 0) + P.pt[i] : P.pt[i] * 100 - Math.min(99, P.wr[i]), L = M.pl.map((_, i) => i).sort((a, b) => key(b) - key(a)), tt = fdTitles(P), co = fdCo(P); $('fEnd').hidden = false; $('fSum').hidden = true; let no = 0;
  $('fWin').textContent = P.g === 4 ? won ? `默契过关，找到${P.hp}件！` : `找到${P.hp}件，差${P.rs * 3 - P.hp}件过关` : P.g === 5 ? won ? '妖王被打跑了！' : '仓库乱成一团，输了' : P.g === 3 ? P.win.length > M.pl.length / 2 ? '两队打平！' : won ? '你的队赢了！' : '对面赢了' : won ? P.win.length > 1 ? '并列第一！' : '你赢了！' : P.win.length ? `${fdNm(P.win[0])}赢了！` : '比赛结束';
  $('fStars').hidden = P.g !== 4; if (P.g === 4) $('fStars').replaceChildren(...[3, 5, 7].map(v => tag('i', '★', P.hp >= P.rs * v ? 'on' : '')));
  $('fList').replaceChildren(...L.map((i, k) => { if (!k || key(i) !== key(L[k - 1])) no = k + 1; const d = tag('div', null, 'bl' + (P.win.includes(i) && !co ? ' win' : '') + (P.g === 3 ? P.tm[i] ? ' tb' : ' ta' : '')), n = document.createElement('canvas'), t = tag('div'); t.append(tag('span', fdNm(i)), tag('small', tt[i] || (P.g === 3 ? P.tm[i] ? '蓝队' : '红队' : `点错${P.wr[i]}次`))); d.append(tag('i', co ? '' : String(no)), n, t, tag('b', P.g === 2 ? P.win.includes(i) ? '活到最后' : `第${P.out[i]}轮出局` : co ? `${P.pt[i] / 10}件` : `${P.pt[i]}分`)); requestAnimationFrame(() => icon(n, (q, w, H) => { q.translate(w / 2, H * .62); q.scale(H / 110, H / 110); headOf(q, M.pl[i], P.win.includes(i) ? 'happy' : 'ok'); })); return d; }));
  Sfx.play(won || me < 0 ? 'win' : 'ko'); if (won) spark(VW / 2, VH * .3, 50, '#ffe04a'); $('fShare').hidden = true; setText('fPay', ''); if (me < 0) return;
  const sc = i => P.g === 2 ? P.out[i] || P.rs + 1 : co ? P.pt[i] / 10 : P.pt[i], news = Me.record({ games: 1, wins: won ? 1 : 0 }, [0, 0, won ? 1 : 0], { md: M.md, bots: M.pl.filter(isBot).length, r: L.map(i => [info(M.pl[i]).nm, sc(i), co ? won ? 1 : 2 : 1 + L.filter(j => key(j) > key(i)).length, i === me ? 1 : 0]) }); brag([...news, ...fdPay({ n: V.found, mx: V.mxAll, pf: V.perf, md: M.md, boss: P.g === 5 && won ? 1 : 0 })]);
}
/* ---------- 按钮 ---------- */
$('fBye').onclick = () => leave(); $('fAgain').onclick = () => { if (FV?.solo) return denAgain(); if (!Net.host) return; Net.M = { ...Net.M, id: Net.M.id + 1, ph: 'wait', res: null, fd: null, pl: [] }; onM(Net.M); };
addEventListener('keydown', e => { if (screen !== 'find') return; const k = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (k != null && !e.repeat) $('fHand').children[k]?.click(); });
