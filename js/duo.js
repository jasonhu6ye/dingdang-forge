// 好友一起玩的长期目标：双人周任务、单挑战绩、公会对抗赛；还有各模式的全服胜率和时长。前两样只用存档，后两样要 server/setup.sql 里的 dd_gwar 和 dd_mstat。
const DUO = [['一起打3局', 3, '局'], ['两人一共赢8局', 8, '局'], ['两人一共打20局', 20, '局'], ['两人一共敲600锤', 600, '锤']], DUO_PAY = 40, DUO_ALL = 120, acctOf = id => { const q = Net.players.get(id); return q ? readCard(q.p.pc).acct : ''; };
function palGo(n, o, at, w, sec) {   // 打完一局：记单挑、和搭档一起的局数、公会对抗分、全服统计
  const news = [], ids = (Net.M?.pl?.length ? Net.M.pl : people().map(q => q.id)).filter(i => i !== Net.me && !isBot(i)), R = o.r || [], wk = weekNo(), hum = solo ? 0 : ids.length;
  if (hum === 1 && R.length === 2 && !o.bots) { const a = acctOf(ids[0]), me = R.find(x => x[3]), he = R.find(x => !x[3]); if (a && a !== Cloud.name && me && he) { const k = me[2] === he[2] ? 3 : me[2] < he[2] ? 1 : 2, v = [...(n.vs.find(x => x[0] === a) || [a, 0, 0, 0, 0])]; v[k]++; v[4] = Date.now(); n.vs = [v, ...n.vs.filter(x => x[0] !== a)].slice(0, 40); news.push(`和${a}单挑：${v[1]}比${v[2]}`); } }
  if (hum && n.dn && ids.some(i => acctOf(i) === n.dn)) n.dw = n.dw[0] === wk ? [wk, n.dw[1] + 1, n.dw[2]] : [wk, 1, 0];
  if (n.gn && Cloud.token) save('gwq', Math.min(60, num(load('gwq', 0), 60) + (hum ? w ? 3 : 1 : w)));
  if (Cloud.token && sec > 5) { const q = msQ(); q.push([at, w, sec, hum ? 0 : 1]); save('msq', JSON.stringify(q.slice(-30))); } return news;
}
/* ---------- 单挑 ---------- */
function vsRow(x, me = '我', he = x[0]) { const e = tag('div', null, 'v1'); e.append(tag('span', me), tag('b', `${x[1]} : ${x[2]}`), tag('span', he), tag('small', `${x[3] ? `平${x[3]}局，` : ''}上次单挑${ago$(Math.max(0, Math.floor((Date.now() - x[4]) / 60000)))}`)); return e; }
async function vsAsk(name) {   // 开一间经典赛的房间再邀请
  let code = Pals.room(); if (!code) { if (Net.status !== 'on') return toast('还没连上联机大厅，稍后再试'); code = code4(); const old = load('mode', 0); save('mode', 0); enter(code, 'new').finally(() => save('mode', old)); } if (await Pals.act('invite', name, code)) { $('pro').hidden = $('frd').hidden = true; toast(`已邀请${name}，等对方进来`); } else toast($('frMsg').textContent);
}
/* ---------- 双人周任务 ---------- */
const duoPal = () => (Pals.d?.list || []).find(f => f.name === Profile.v.dn);
function duoNow() {   // 四项任务现在的数
  const p = Profile.v, w = weekNo(), q = Profile.tidy(duoPal()?.p || {}), s = i => (p.wk === w ? p.wq[i] : 0) + (q.wk === w ? q.wq[i] : 0); return [p.dw[0] === w ? p.dw[1] : 0, s(2), s(1), s(0)];
}
const duoGot = () => Profile.v.dw[0] === weekNo() ? Profile.v.dw[2] : 0;
function duoTake(i) { const p = Profile.v, w = weekNo(), dw = p.dw[0] === w ? [...p.dw] : [w, 0, 0]; if (dw[2] >> i & 1) return; dw[2] |= 1 << i; let v = DUO_PAY; if (dw[2] === 15) { dw[2] = 31; v += DUO_ALL; } Profile.set({ ...p, dw, bonus: p.bonus + v }); Sfx.play('win'); toast(dw[2] > 15 ? `双人周任务全清，+${v}装扮币` : `双人任务完成，+${v}装扮币`); palsUI(); }
function duoUI(box) {
  const p = Profile.v, f = duoPal(), out = [], draw = [], top = box.scrollTop, face = n => { const k = document.createElement('canvas'); draw.push(() => drawFace(k, n === Cloud.name ? Cloud.get('face') : Pals.faces.get(n)?.face, n)); return k; }, both = f && f.p?.dn === Cloud.name, pals = (Pals.d?.list || []).filter(x => x.name !== p.dn), asks = pals.filter(x => x.p?.dn === Cloud.name);
  if (!Pals.d?.list) { box.replaceChildren(tag('p', '正在读取好友…')); return; }
  const pick = x => { const e = tag('div', null, 'fr'), nm = tag('div', line(nkOf(x), 12)), b = btn(x.p?.dn === Cloud.name ? '同意' : '选择', 'y', () => { Profile.set({ ...Profile.v, dn: x.name, dnAt: Date.now() }); Sfx.play('good'); DUO.pick = 0; palsUI(); }); if (x.p?.dn === Cloud.name) nm.append(tag('small', '想和你搭档')); e.append(face(x.name), nm, b); return e; };
  if (f) {
    const h = tag('div', null, 'duo'), t = tag('div'); t.append(tag('b', `搭档：${line(nkOf(f), 12)}`), tag('small', both ? f.on ? '对方在线' : '两个人的数加在一起算' : '等对方也选你，就开始一起算')); h.append(face(Cloud.name), face(f.name), t, btn(DUO.pick ? '不换了' : '换人', '', () => { DUO.pick = !DUO.pick; palsUI(); })); out.push(h);
    if (both) { const v = duoNow(), g = duoGot(); DUO.forEach((x, i) => { const e = tag('div', null, 'dut'), bar = tag('div', null, 'bar'), j = tag('i'), got = g >> i & 1, ok = v[i] >= x[1], b = btn(got ? '已领' : ok ? `领${DUO_PAY}币` : `${DUO_PAY}币`, ok && !got ? 'r' : '', () => duoTake(i)); b.disabled = !!got || !ok; j.style.width = clamp(v[i] / x[1], 0, 1) * 100 + '%'; bar.append(j); e.append(tag('span', `${x[0]}，${Math.min(v[i], x[1])}/${x[1]}`), bar, b); out.push(e); }); out.push(tag('p', g > 15 ? '这周的四项都做完了，下周一换新的。' : `四项都领完，再送${DUO_ALL}币。下周一重新算。`)); if (f.on) out.push(btn('叫对方一起玩', 't', () => askPlay(f.name))); }
    else out.push(btn('提醒对方：打开好友页，点“搭档”选你', 'lnk', () => { const s = `来「叮当大乱锻」和我做双人周任务：打开好友，点“搭档”，选 ${Cloud.name}`; navigator.clipboard?.writeText(s).then(() => toast('话已复制，发过去就行'), () => toast(`让对方选 ${Cloud.name}`)); }));
  } else out.push(tag('p', '选一个好友做搭档。两个人的数加在一起，每周做四项任务，都能领装扮币。要互相选对方才算。'));
  for (const x of asks) out.push(pick(x)); if (!f || DUO.pick) { const L = pals.filter(x => !asks.includes(x)); for (const x of L) out.push(pick(x)); if (!pals.length) out.push(tag('p', f ? '没有别的好友了。' : '还没有好友，先到“好友”里加一个。')); }
  box.replaceChildren(...out); box.scrollTop = top; requestAnimationFrame(() => draw.forEach(q => q()));
}
/* ---------- 公会对抗赛 ---------- */
const GW = { d: null, msg: '', at: 0, busy: false, off: false };
async function warDo(act, n = 0) {
  if (GW.busy || GW.off || !Cloud.token) return null; GW.busy = true; let r = null; try { r = await svcErr('gwar', { p_act: act, p_n: n }); if (r.err) { GW.off = r.err === 'old'; GW.msg = r.err === 'old' ? NEEDSQL : { done: '上周的奖励领过了', wait: '上周没有出力，没有奖励' }[r.err] || (r.err === 'none' ? '' : '没成功，稍后再试'); r = null; } else { GW.msg = ''; GW.d = r; if (r.pay > 0) { Profile.set({ ...Profile.v, bonus: Profile.v.bonus + num(r.pay, 300) }); Sfx.play('win'); toast(`对抗赛奖励，+${num(r.pay, 300)}装扮币`); } } } catch (e) { GW.msg = '连不上服务器，稍后再试'; }
  GW.at = Date.now(); GW.busy = false; if (Pals.tab === 3) palsUI(); return r;
}
async function warSend() { const n = num(load('gwq', 0), 60); if (n > 0 && Profile.v.gn && await warDo('add', n)) save('gwq', Math.max(0, num(load('gwq', 0), 60) - n)); }
function warUI(out) {
  if (!GW.busy && !GW.off && Date.now() - GW.at > 30000) { GW.at = Date.now(); num(load('gwq', 0), 60) ? warSend() : warDo('get'); } out.push(tag('h3', '公会对抗赛')); const d = GW.d; if (!d) return out.push(tag('p', GW.msg || '正在读取…')); const e = tag('div', null, 'war'), a = num(d.pt), b = num(d.foe?.pt);
  if (d.foe) { const v = tag('div', null, 'wv'), side = (c1, n, s) => { const x = tag('div', null, c1); x.append(tag('b', String(s)), tag('span', n)); return x; }, bar = tag('div', null, 'wb'), i = tag('i'); i.style.width = (a + b ? a / (a + b) * 100 : 50) + '%'; bar.append(i); v.append(side('wl', line(Profile.v.gn, 8), a), tag('em', '对'), side('wr', line(d.foe.n, 8), b)); e.append(v, bar); } else e.append(tag('b', `这周${a}分，还在找对手`), tag('small', '等别的公会这周也打开这一页，就会自动配上。分先攒着，不会白打。'));
  e.append(tag('small', `和真人打，赢一局3分，打完1分；单人赢一局1分。每人每天最多60分，你这周${num(d.me)}分。`)); if (d.top?.length) e.append(tag('small', '出力最多：' + d.top.slice(0, 3).map(x => `${line(x.n, 12)} ${num(x.pt)}分`).join('，'))); out.push(e);
  const L = d.last; if (L) { const w = L.foe ? num(L.pt) - num(L.fpt) : 0; out.push(tag('p', L.foe ? `上周${w > 0 ? '赢了' : w < 0 ? '输给' : '打平'}${line(L.foe, 8)}，${num(L.pt)}比${num(L.fpt)}` : `上周没配到对手，攒了${num(L.pt)}分`)); if (L.can) out.push(btn(`领上周奖励，${num(L.can, 300)}装扮币`, 'r', () => warDo('claim'))); } if (GW.msg) out.push(tag('p', GW.msg));
}
/* ---------- 全服各模式胜率和时长 ---------- */
const MSV = { d: null, at: 0, off: false }, msQ = () => { try { const a = JSON.parse(load('msq', '[]')); return Array.isArray(a) ? a.slice(-30) : []; } catch (e) { return []; } };
async function msGo() { if (!Cloud.token || MSV.off || MSV.busy) return; MSV.busy = 1; const q = msQ(); try { const r = await svcErr('mstat', { p_rows: q }); if (r.err) MSV.off = r.err === 'old'; else { MSV.d = new Map((r.list || []).map(x => [num(x.m, 59), x])); MSV.at = Date.now(); save('msq', JSON.stringify(msQ().slice(q.length))); if (!$('pro').hidden && SO.view?.me) homeUI(); } } catch (e) {} MSV.busy = 0; }
function msAll(m) { if (Cloud.token && !MSV.off && Date.now() - MSV.at > 120000 && !MSV.busy) { MSV.at = Date.now(); setTimeout(msGo); } const x = MSV.d?.get(m); return x && num(x.g) > 19 ? `。全服赢${Math.round(num(x.w) / num(x.g) * 100)}%，平均${mmss(num(x.s) / num(x.g))}` : ''; }
setInterval(() => { if (document.hidden || !Cloud.token) return; warSend(); if (msQ().length > 2) msGo(); }, 50000);
