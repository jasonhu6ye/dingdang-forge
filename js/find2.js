// “翻个底朝天”的四种新多人玩法：7 抢答翻货、8 烫手翻货、9 躲猫猫、10 限时大扫除（规则大多在 find.js，和打妖王一样共用一堆货）。
// 还有单人关卡的机关：传送带、起雾
const f2Next = (P, i) => { const n = Net.M.pl.length, a = fdHere().filter(k => !P.out[k]); for (let k = 1; k <= n; k++) if (a.includes((i + k) % n)) return (i + k) % n; return -1; };
function f2Ask(P) {   // 出新一回合
  P.hs = 0; P.hd = []; P.fb = P.fb.map(() => 0); P.idle = 0;
  if (P.g === 8) { const a = fdHere().filter(k => !P.out[k]), lo = Math.min(...a.map(i => P.pt[i])); P.who = P.r === 1 ? a[rnd(a.length)] : P.nw != null && a.includes(P.nw) ? P.nw : a.find(i => P.pt[i] === lo); P.b0 = P.bt = 16 + Math.random() * 16; }
}
/* ---------- 规则（只有房主运行） ---------- */
function f2Tick(P, dt) {
  const Q = fdQ(P), n = Net.M.pl.length, al = fdHere().filter(i => !P.out[i]); P.idle += dt; Net.M.pl.forEach((id, i) => { if (isBot(id) && !gone(id)) fdBotGo(P, i, dt); }); const A = Net.M.pl.map((_, i) => { const a = fdRead(P, i); if (a) { if (fdH.seen[i] == null) fdH.seen[i] = a.c[0]; if (a.c[0] > fdH.seen[i]) { fdH.seen[i] = a.c[0]; if (P.g === 7) fdThrow(P, i, a.c[1], a.c[2]); } } return a?.n === P.sn ? a : null; });
  if (P.g === 9) return f2Hide(P, Q, A, al);
  if (P.g === 8) P.t = 99;
  for (let i = 0; i < n; i++) { const a = A[i]; if (!a || P.out[i]) continue; if (a.ok) P.wr[i] = Math.max(P.wr[i], (fdH.w0?.[i] || 0) + a.w); const key = P.sn + '|' + P.sd, s0 = fdH.sa[i]?.[0] === key ? fdH.sa[i][1] : 0; if (!a.ok) continue;
    for (const [q, k] of a.at) { if (q <= s0) continue; fdH.sa[i] = [key, Math.max(q, fdH.sa[i]?.[0] === key ? fdH.sa[i][1] : 0)]; const s = Q.sl[P.cu]; if (!s || P.cl[0][k] || !s.ok.includes(k) || P.g === 8 && P.who !== i) continue; P.cl[0][k] = i + 1; P.cu++; P.idle = 0; P.pr[i]++; fdTell(P, 11, i, -1); if (P.g === 8) { P.pt[i]++; P.who = f2Next(P, i); } } }
  if (P.g === 7) { if (P.idle > 11 && P.cu < Q.sl.length) { P.cu++; P.idle = 0; fdTell(P, 13, 0, -1); } if (P.cu >= Q.sl.length || P.t <= 0) fdScore(P); return; }
  if (!al.includes(P.who)) P.who = f2Next(P, P.who); P.bt -= dt; const q = P.bt / P.b0; P.ek = q > .6 ? 0 : q > .32 ? 1 : q > .13 ? 2 : 3;
  if (P.bt <= 0) { const i = P.who; P.lv[i]--; if (P.lv[i] <= 0) P.out[i] = P.r; P.nw = i; fdTell(P, 14, i, -1); fdScore(P); } else if (P.cu >= Q.sl.length) { P.sd = 1 + rnd(1e8); P.cu = 0; P.cl = [Array(fdQ(P).it.length).fill(0)]; fdBot = {}; }
}
function f2Hide(P, Q, A, al) {   // 躲猫猫：先各自藏，再一起找
  const n = Net.M.pl.length; if (!P.hs) {
    if (P.t > 0) return; const use = new Set(); P.hd = A.map(a => { let k = a && a.s.length > 1 ? a.s[0] * 90 + a.s[1] : rnd(Q.it.length), z = 0; k = clamp(k, 0, Q.it.length - 1); while (use.has(k) && z++ < 400) k = (k + 1) % Q.it.length; use.add(k); return k; }); P.hs = 1; P.t = 35; P.fo = 0; fdTell(P, 15, 0, -1); return;
  }
  A.forEach((a, i) => { if (!a) return; if (a.ok) P.wr[i] = Math.max(P.wr[i], (fdH.w0?.[i] || 0) + a.w); for (const j of a.f) if (j < n && j !== i && !(P.fb[i] >> j & 1) && !gone(Net.M.pl[j])) { P.fb[i] |= 1 << j; P.pr[i]++; fdTell(P, 16, i, j); } });
  if (P.t <= 0 || al.every(i => al.every(j => j === i || P.fb[i] >> j & 1))) fdScore(P);
}
function f2Bot(P, i, b, Q) {   // 新玩法里的电脑
  const sp = b.sp, go = k => { if (k != null) b.at = [...b.at, [++b.a, k]].slice(-4); };
  if (P.g === 9) {
    if (!P.hs) { if (!b.s.length) { const k = rnd(Q.it.length); b.s = [Math.floor(k / 90), k % 90]; } b.nx = .5; b.sk0 = 0; return; } if (!b.sk0) { b.sk0 = 1; b.nx = 4 + Math.random() * 5; return; }
    const o = fdHere().filter(j => j !== i && !b.f.includes(j)); b.nx = (4 + Math.random() * 7) * sp; if (o.length) b.f = [...b.f, o[rnd(o.length)]]; return;
  }
  if (P.g === 8 && P.who !== i) { b.hot = -1; b.nx = .1; return; } if (P.g === 8 && b.hot !== P.cu) { b.hot = P.cu; b.nx = (1.6 + Math.random() * 2.8) * sp; return; } if (P.g === 7 && b.hot !== P.cu) { b.hot = P.cu; b.nx = (2.4 + Math.random() * 4.5) * sp; return; }
  const o = (Q.sl[P.cu]?.ok || []).filter(k => !P.cl[0][k]); b.nx = 1; b.hot = -1; go(o[rnd(o.length)]);
}
function f2Score(P) {
  const n = Net.M.pl.length, x2 = P.r >= P.rs ? 2 : 1, hs = Net.M.pl.map((_, i) => P.cl.flat().filter(v => v === i + 1).length);
  if (P.g === 7) { const hi = Math.max(...hs); P.gp = hs.map(h => (h * 10 + (h && h === hi ? 20 : 0)) * x2); }
  if (P.g === 9) P.gp = Net.M.pl.map((id, i) => gone(id) ? 0 : (P.fb.filter((_, j) => j !== i).length && (P.pr[i] * 10 + Net.M.pl.filter((q, j) => j !== i && !gone(q) && !(P.fb[j] >> i & 1)).length * 10)) * x2);
  if (P.g === 8) P.gp = P.gp.map(() => 0); if (P.g === 10) { P.gp = hs.map(h => h * 10); P.gt = Math.max(0, P.t); Net.M.pl.forEach((_, i) => { const a = fdRead(P, i); if (a?.n === P.sn) P.wr[i] += a.w; }); }
  fdH.w0 = P.wr.slice(); P.pt = P.pt.map((v, i) => v + P.gp[i]); P.ph = 'show'; P.t = P.g === 10 ? P.gt > 0 ? 1.3 : 2 : P.g === 9 ? 6 : 4; if (P.g === 8) P.t = 3.4;
}
/* ---------- 点 ---------- */
function f2Call(P, i, X, Y) {   // 喊一样点一样
  const V = FV, me = fdMe(), s = V.q.sl[P.cu]; if (!s) return; if (P.g === 8 && P.who !== me) { if (T - (V.nt || -9) > 2) { V.nt = T; toast(`现在在${fdNm(P.who)}手上`); } return; } if (V.at.at(-1)?.[1] === i && T - V.atT < 1.2) return;
  if (!s.ok.includes(i)) return fdBad(X, Y, i); V.atT = T; V.at = [...V.at, [++V.atn, i]].slice(-4); V.pend.set(i, T); V.fly.push({ i, x: X, y: Y, t: 0, r: V.q.it[i].r }); V.seen ||= new Set(); V.seen.add(V.q.it[i].g); Sfx.play('good'); fdSend();
}
function f2Seek(P, x, y) {
  const V = FV, me = fdMe(); if (!P.hs) { let i = -1, bd = 1e9; V.q.it.forEach((_, k) => { const [X, Y] = fdXY(k), d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; i = k; } }); if (i < 0 || bd > 40) return; V.my = i; V.fa = { ...V.fa, s: [Math.floor(i / 90), i % 90] }; Sfx.play('tap'); fdSend(); return findDom(); }
  let j = -1, bd = 34; P.hd.forEach((k, q) => { if (q === me || V.f.includes(q) || V.q.it[k] == null) return; const [X, Y] = f2At(k), d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; j = q; } });
  if (j < 0) { let i = -1, b2 = 32; V.q.it.forEach((_, k) => { const [X, Y] = fdXY(k), d = Math.hypot(X - x, Y - y); if (d < b2) { b2 = d; i = k; } }); if (i >= 0) { const [X, Y] = fdXY(i); fdBad(X, Y, i); } return; }
  V.f.push(j); V.found++; V.st++; V.mxAll = Math.max(V.mxAll, V.st); V.last = T; fdPop(`抓到${fdNm(j)}！`, x, y - 20, '#a9f0c4', 26); { const B = fdBox(); spark(B.x + x * B.s, B.y + (y - V.cam) * B.s, 16, '#ffe04a'); } Sfx.play('perfect'); fdSend(); findDom();
}
const f2At = k => { const [x, y] = fdXY(k); return [clamp(x + (k % 3 - 1) * 13, 24, FDW - 24), y - 15]; };   // 躲着的人露出来的半个脑袋在哪
/* ---------- 画 ---------- */
function f2Draw(P, B, X, Y) {
  const V = FV, s = B.s, Q = V.q; if (P.g === 8 && P.ph === 'play' && P.who === fdMe()) { const z = 1.7 + P.ek * .25 + Math.sin(T * (4 + P.ek * 6)) * .1, x = B.x + FDW * s - 56, y = B.y + B.h - 74; ell(c, ['#fffaf0', '#ffe28a', '#ffb03a', '#ff6a4a'][P.ek], 4, x, y, 48, 48); c.save(); c.translate(x + (P.ek > 1 ? Math.sin(T * 50) * 2.5 : 0), y); c.scale(z * .85, z * .85); goodOn(c, GK.keg, 0, 2, 1); c.restore(); }
  if (P.g !== 9 || P.ph === 'ready') return; const me = fdMe(), L = P.hs ? P.hd.map((k, j) => [k, j]) : V.my != null && me >= 0 ? [[V.my, me]] : [];
  for (const [k, j] of L) { const x = Q.it[k], id = Net.M.pl[j]; if (!x || !id) continue; const got = V.f.includes(j), [hx, hy] = f2At(k), [ix, iy] = fdXY(k); c.save(); c.translate(X(hx), Y(hy) - (got || P.ph === 'show' ? Math.abs(Math.sin(T * 5 + j)) * 9 * s : Math.sin(T * 2 + j) * 1.5 * s)); c.scale(s * .46, s * .46); headOf(c, id, got ? 'sad' : 'happy'); c.restore(); if (!got && P.ph !== 'show') { c.save(); c.translate(X(ix), Y(iy)); c.rotate(x.r); c.scale(x.z, x.z); goodOn(c, x.g, 0, 0, s * .84, x.o); c.restore(); } if (got || j === me || P.ph === 'show') { c.strokeStyle = j === me ? '#ffe04a' : '#a9f0c4'; c.lineWidth = 5; c.beginPath(); c.arc(X(hx), Y(hy), 27 * s, 0, TAU); c.stroke(); if (P.ph === 'show' || !P.hs) text(c, j === me ? '你' : fdNm(j), X(hx), Y(hy) + 38 * s, 17, '#fff'); } }
}
function f2Belt(P, dt) {   // 传送带：货堆自己往下走，到头再往回
  const V = FV, S = V.solo; if (S?.L?.tw !== 2 || P.ph !== 'play' || S.over || V.done || V.hold || V.max < 4) return; V.bd ||= 1; V.cam += V.bd * dt * 44; if (V.cam >= V.max) { V.cam = V.max; V.bd = -1; } if (V.cam <= 0) { V.cam = 0; V.bd = 1; }
}
function f2Fog(P, B, w, bh) {   // 大雾：几团雾飘来飘去
  const S = FV.solo; if (S?.L?.tw !== 5 || P.ph !== 'play' || S.over) return; for (let i = 0; i < 7; i++) { const r = (74 + i % 3 * 18) * B.s, x = B.x + (Math.sin(T * (.21 + i * .03) + i * 2.1) * .5 + .5) * w, y = B.y + ((i + .5) / 7 + Math.sin(T * .3 + i) * .07) * bh, g = c.createRadialGradient(x, y, r * .3, x, y, r); g.addColorStop(0, 'rgba(236,240,246,.96)'); g.addColorStop(.6, 'rgba(236,240,246,.8)'); g.addColorStop(1, 'rgba(236,240,246,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
}
const f2Cover = P => P.g === 7 ? [P.r === P.rs ? '最后一回合，双倍！' : `第${P.r}回合，共${P.rs}回合`, '上面喊什么，就抢着点什么'] : P.g === 8 ? [`第${P.r}回合`, `炸药先在${P.who === fdMe() ? '你' : fdNm(P.who)}手上`] : P.g === 9 ? [P.r === P.rs ? '最后一回合，双倍！' : `第${P.r}回合，共${P.rs}回合`, '先藏好自己，再去抓别人'] : [`第${P.r}单`, '大家一起翻，越快越好'];
const f2Round = P => P.g === 7 ? `第${P.r}回合 ${Math.min(P.cu + 1, 14)}/14` : P.g === 8 ? `第${P.r}回合` : P.g === 9 ? `第${P.r}回合，${P.hs ? '找人' : '藏起来'}` : `已经清了${P.hp}单`;
const f2Seat = (P, i) => P.g === 7 ? `${P.pt[i] + (P.ph === 'play' ? P.pr[i] * 10 : 0)}分` : P.g === 8 ? P.out[i] ? '炸飞了' : `${P.lv[i]}条命` : P.g === 9 ? P.ph === 'play' && P.hs ? `抓到${P.pr[i]}` : `${P.pt[i]}分` : `${P.pt[i] / 10 + (P.ph === 'play' ? P.pr[i] : 0)}件`;
function f2Tip(P, tip) {
  const V = FV, me = fdMe(); if (P.ph !== 'play') return ''; if (P.g === 8) return P.out[me] ? '你出局了，看他们传' : P.who === me ? T < V.frz ? '点错了，缓一缓' : '在你手上！找到就传给下一个' : `在${fdNm(P.who)}手上，先看好东西在哪`; if (P.g === 9) return !P.hs ? V.my == null ? '点一样东西，躲到它后面' : '藏好了，还能换地方' : T < V.frz ? '点错了，缓一缓' : '找露出来的半个脑袋'; return tip;
}
function f2Ticket(P, Q, cn) {   // 喊一样点一样的单子：只显示现在要的那样；躲猫猫显示还有谁没抓到
  const V = FV, S = V.solo, box = $('fSl'); let big, sm = '', li = []; if (P.g === 9) { const me = fdMe(); big = P.hs || P.ph === 'show' ? '谁躲在哪儿？' : '找个地方躲起来'; sm = P.hs || P.ph === 'show' ? '找到一个10分，每有一个人没找到你也得10分' : '点一样东西，只露半个脑袋'; if (P.hs) li = Net.M.pl.map((id, j) => j !== me && !gone(id) ? [fdNm(j), V.f.includes(j) ? '✓' : ''] : 0).filter(Boolean); }
  else { const k = S ? cn.findIndex((v, j) => v < Q.sl[j].n) : P.cu, s = Q.sl[k], nx = Q.sl[k + 1]; big = s ? s.lb : '找完了'; sm = P.g === 8 ? '' : nx && S ? `下一样：${nx.lb}` : ''; }
  const sig = ['f2', P.sn, P.sd, big, sm, li.join()].join('|'); if (fdTkSig === sig) return; const fresh = !fdTkSig.startsWith(['f2', P.sn, P.sd].join('|')); fdTkSig = sig; if (fresh) fdHand(); $('fSay').hidden = true; box.dataset.k = ''; $('fTx').textContent = big; $('fTx').className = P.g === 9 ? '' : 'one'; setText('fSb', sm); box.replaceChildren(...li.map(([a, b]) => { const e = tag('span', null, b ? 'ok' : ''); e.append(tag('em', a), tag('b', b)); return e; }));
}
const f2SumT = P => P.g === 8 ? `炸在${P.nw === fdMe() ? '你' : fdNm(P.ce.filter(q => q[1] === 14).at(-1)?.[2] ?? 0)}手上了！` : P.g === 9 ? '都出来吧！' : `第${P.r}回合结果`;
function f2Hear(P, k, a, b) {
  const V = FV, me = fdMe(); if (k === 13) { fdPop('没人找到，换下一样', FDW / 2, V.cam + 130, '#ffe04a', 24); return Sfx.play('tap'); }
  if (k === 14) { V.shake = .9; Sfx.play('boom'); pops.push({ s: '炸了！', t: 0, big: 1, fill: '#ff8d7a' }); spark(VW / 2, VH * .4, 60, '#ff8a2b'); return; }
  if (k === 15) { V.frz = 0; V.w = 0; V.st = 0; V.last = T; fdTkSig = ''; pops.push({ s: '开始找！', t: 0, big: 1, fill: '#ffe04a' }); return Sfx.play('go'); }
  if (k === 16 && b === me) { toast(`你被${fdNm(a)}找到了`); Sfx.play('hurt'); }
}
/* ---------- 大厅里的题型馆和图鉴 ---------- */
const fdTwOf = l => { const ch = Math.floor((l - 1) / 10), k = (l - 1) % 10 + 1; return l < 61 ? 0 : k === 10 ? ch > 7 ? 1 + ch % 3 : 0 : k % 2 ? 0 : 1 + (ch * 4 + k / 2) % 5; };
function denDrill(g = DEN.gr) {   // 借用闯关地图那个窗口
  const p = Profile.v; DEN.gr = g; $('fMap').hidden = false; $('fMap').firstElementChild.style.setProperty('--c', ['#b9814e', '#8d9aab', '#c9a030'][g]); setText('fmT', '题型馆'); setText('fmS', `${p.zk.reduce((a, v) => a + v, 0)}/90块`); $('fmC').style.gridTemplateColumns = 'repeat(3,1fr)'; $('fmG').classList.add('dr');
  $('fmC').replaceChildren(...FDGR.map((n, i) => { const b = btn(n, i === g ? 'on' : '', () => { Sfx.play('tap'); denDrill(i); }); b.setAttribute('aria-label', n + '牌'); return b; }));
  $('fmG').replaceChildren(...FDK.slice(1).map((n, i) => { const k = i + 1, v = p.zk[k], ok = v >= g, b = btn(null, v > g ? 'got' : ok ? '' : 'no', () => ok ? denRun('drl', g, k) : toast(`先拿“${n}”的${FDGR[v]}牌`)); b.append(tag('b', n), tag('small', v > g ? '拿到了' : ok ? '挑战' : `先拿${FDGR[g - 1]}牌`)); return b; })); setText('fmN', `每种题连做3单，限时找完就拿${FDGR[g]}牌，第一次拿到送${[10, 15, 25][g]}装扮币`);
}
function bookUI(out, p) {   // 图鉴：一页30样，没找到过的只有黑影
  const n = DEN.bp = clamp(DEN.bp, 0, bkPages - 1), L = FDBOOK.slice(n * FDPG, n * FDPG + FDPG), had = L.filter(g => bkHas(p.zb, g)).length, h = tag('div', null, 'dbk'), go = d => { DEN.bp = (n + d + bkPages) % bkPages; DEN.bk = -1; Sfx.play('tap'); denUI(); }, a = btn('上一页', '', () => go(-1)), z = btn('下一页', '', () => go(1)), m = tag('div'); m.append(tag('b', `收集${bkSum(p.zb)}/${FDBOOK.length}样`), tag('small', `第${n + 1}页，共${bkPages}页，这页${had}/${L.length}`)); h.append(a, m, z);
  const k = document.createElement('canvas'); k.className = 'dbc'; k.setAttribute('role', 'img'); k.setAttribute('aria-label', `图鉴第${n + 1}页，收集了${had}样`); const C6 = 6, R5 = 5; k.onclick = e => { const r = k.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * C6) + Math.floor((e.clientY - r.top) / r.height * R5) * C6; if (L[i] == null) return; DEN.bk = L[i]; Sfx.play('tap'); tell(); draw(); };
  const d = tag('p', '', 'dbd'), tell = () => { const g = DEN.bk, G = FDG[g]; d.textContent = g < 0 || !L.includes(g) ? had === L.length ? '这一页集齐了！' : '在任何玩法里找到一样东西，就会亮起来。集齐一页送50装扮币。' : bkHas(p.zb, g) ? `${G.n}。${G.rd || `${G.s}，${G.c}色，按“${G.u}”数`}` : `还没找到过。线索：${G.n.length}个字，${G.c}色，${G.s}`; };
  const draw = () => icon(k, (q, w, H) => { const cw = w / C6, ch = H / R5; L.forEach((g, i) => { const x = (i % C6 + .5) * cw, y = (Math.floor(i / C6) + .5) * ch, on = bkHas(p.zb, g); box(q, g === DEN.bk ? '#ffe28a' : on ? '#fffaf0' : '#d8cbb0', 2.5, x - cw / 2 + 3, y - ch / 2 + 3, cw - 6, ch - 6, 7); if (!on) q.globalAlpha = .55; goodOn(q, g, x, y - (on ? 6 : 0), Math.min(cw, ch) / 92, undefined, on ? 0 : 1); q.globalAlpha = 1; if (on) text(q, FDG[g].n, x, y + ch / 2 - 13, 13, INK, { line: 0, max: cw - 10 }); }); }); tell(); requestAnimationFrame(() => k.isConnected && draw()); out.push(h, k, d);
}
