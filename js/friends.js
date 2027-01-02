// 好友和头像：好友申请、在线状态、邀请进房、送礼、排行。全部走账号服务，没登录时不出现。
const FACE_BG = ['#ffb52e', '#ff7a6b', '#7ed9c4', '#8fc7ff', '#c9a6ff', '#ffb3dc', '#b8e07a', '#6b6f8f'], FACE_FR = [['素', '#2b1a2e'], ['铜', '#c97b3c'], ['银', '#aebccb'], ['金', '#ffcf3f'], ['紫', '#a04bff']];
const okFace = f => /^(p:[0-5]:[0-7]:[0-4]|i:[0-4]:data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*)$/.test(f || '') && f.length <= 14000;
const imgs = new Map();
function drawFace(cn, face, name, ring) {   // 圆形头像；图片没下载好时先画默认的
  let h = 0; for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0; if (!okFace(face)) face = `p:${h % 6}:${(h >>> 4) % 8}:0`;
  const pic = face[0] === 'i', [, a, b, d] = face.split(':'), fr = FACE_FR[pic ? a : d] || FACE_FR[0]; let im = null;
  if (pic) { const src = face.slice(4); im = imgs.get(src); if (!im) { if (imgs.size > 90) imgs.clear(); im = new Image(); imgs.set(src, im); im.src = src; } if (!im.complete) im.addEventListener('load', () => cn.isConnected && drawFace(cn, face, name, ring), { once: true }); }
  icon(cn, (q, w, H) => {
    const R = Math.min(w, H) / 2 * (ring ? .76 : 1), x = w / 2, y = H / 2; q.save(); q.beginPath(); q.arc(x, y, R - 1, 0, TAU); q.clip(); q.fillStyle = pic ? '#eee' : FACE_BG[b]; q.fillRect(0, 0, w, H);
    if (pic) { if (im.naturalWidth) q.drawImage(im, x - R, y - R, R * 2, R * 2); } else { q.translate(x, y + R * .12); q.scale(R / 58, R / 58); drawHead(q, +a, 'ok'); } q.restore();
    const t = Math.max(3, R * .13); for (const [c1, k] of [[INK, t + 2], [fr[1], t]]) { q.strokeStyle = c1; q.lineWidth = k; q.beginPath(); q.arc(x, y, R - k / 2 - (c1 === INK ? 0 : 1), 0, TAU); q.stroke(); }
    if (ring) { q.translate(x, y); q.scale(R / 35, R / 35); drawRing(q, ring, 0, 0, 35); }
  });
}
const Pals = {
  d: null, faces: new Map(), timer: 0, tab: 0, sort: 0, open: '', gone: false, inviting: null, busy: false,
  start() { clearInterval(this.timer); this.timer = setInterval(() => { if (!document.hidden) this.poll(); }, 12000); return this.poll(); },
  room() { return Net.code && screen !== 'menu' && !solo ? Net.code : ''; },
  async poll() {
    if (!Cloud.token || this.gone) return; const token = Cloud.token, full = !$('frd').hidden || !$('mom').hidden || screen === 'wait';
    try {
      const r = await Cloud.call('friends', { p_token: token, p_room: this.room(), p_full: full }); if (token !== Cloud.token) return; if (r.err) { if (r.err === 'auth') { Cloud.drop(); Cloud.say('登录过期了，请重新登录'); } return; }
      this.d = { ...this.d, ...r }; if (r.gifts > Profile.v.giftIn) { const n = r.gifts - Profile.v.giftIn; Profile.set({ giftIn: r.gifts }); toast(`收到${n}个好友礼包，开店时自动拆开`); }
      if (r.list && r.list.length > Profile.v.pals) { Profile.set({ pals: r.list.length }); }
      if (r.fv !== +Cloud.get('fv')) this.face(Cloud.name, r.fv); const iv = r.inv?.[0]; if (iv && /^\d{4}$/.test(iv.code) && iv.code !== this.room()) this.asked(iv);
      const n = r.asks?.length || 0; $('frN').hidden = !n; setText('frN', String(n)); waitPals(); homeDot(); if (full) { palsUI(); for (const f of r.list) if (f.fv && this.faces.get(f.name)?.fv !== f.fv) this.face(f.name, f.fv); }
    } catch (e) { if (/http 404/.test(e.message)) this.gone = true; if (full) setText('frMsg', this.gone ? '好友服务还没装好：要在 Supabase 再运行一次 setup.sql' : '连不上服务器，稍后自动重试'); }
  },
  async face(name, fv) {
    if (name !== Cloud.name) this.faces.set(name, { fv, face: this.faces.get(name)?.face || '' });
    try { const r = await Cloud.call('face_get', { p_token: Cloud.token, p_name: name }); if (r.err || (r.face && !okFace(r.face))) return; if (name === Cloud.name) { Cloud.keep('face', r.face); Cloud.keep('fv', String(r.fv)); meUI(); } else { this.faces.set(name, { fv: r.fv, face: r.face }); palsUI(); momUI(); } }
    catch (e) { if (name !== Cloud.name) this.faces.delete(name); }
  },
  asked(iv) { setText('ivT', `${iv.name}邀请你进房间${iv.code}`); $('invite').hidden = false; Sfx.play('go'); $('ivYes').onclick = () => { $('invite').hidden = true; goRoom(iv.code); }; clearTimeout(this.ivT); this.ivT = setTimeout(() => $('invite').hidden = true, 40000); },
  async act(kind, name, code = null) {
    if (this.busy) return; this.busy = true; setText('frMsg', '请稍等…'); let ok = false;
    try { const r = await Cloud.call('friend', { p_token: Cloud.token, p_act: kind, p_name: name, p_code: code }); ok = !r.err; setText('frMsg', r.err ? PAL_ERR[r.err] || '没成功，稍后再试' : { sent: `已向${name}发出申请`, friend: `和${name}成为好友了`, gift: `送了${name}一个礼包`, invite: `已邀请${name}，对方打开游戏就能看到` }[r.ok] || '好了'); if (r.ok === 'gift') { brag(Me.record({ gave: 1 })); Sfx.play('good'); } }
    catch (e) { setText('frMsg', /http 404/.test(e.message) ? '好友服务还没装好：要在 Supabase 再运行一次 setup.sql' : '连不上服务器，稍后再试'); }
    this.busy = false; if (ok) await this.poll(); return ok;
  }
};
const PAL_ERR = { none: '没有这个玩家，检查一下ID', self: '不能加自己', already: '已经是好友了', wait: '已经申请过了，等对方同意', gone: '这个申请已经没了', full: '好友数量满了', done: '今天已经送过了，明天再送', code: '先进一个房间再邀请', auth: '登录过期了，请重新登录' };
function goRoom(code) { $('frd').hidden = $('acct').hidden = $('help').hidden = true; if (Net.status !== 'on') return toast('还没连上联机大厅，稍后再试'); if (screen !== 'menu') leave(); setTimeout(() => enter(code, false), 150); }
async function askPlay(name) {   // 已经在房间里就直接邀请；在主页就先开一间店
  let code = Pals.room(); if (!code) { if (Net.status !== 'on') return setText('frMsg', '还没连上联机大厅，稍后再试'); code = code4(); save('mode', 6); enter(code, 'new'); }
  if (await Pals.act('invite', name, code)) { $('frd').hidden = true; toast(`已邀请${name}`); }
}
const lvOf = p => 1 + Math.floor(Math.sqrt((p.hits + p.games * 10 + p.wins * 30 + p.quests * 40 + p.tower * 20 + p.orders * 5 + p.shop * 15) / 40));
const RANKS = [['段位', p => rpNow(p), v => `${segOf(v).n} ${v}分`], ['等级', p => lvOf(p), v => v + '级'], ['最高强化', p => p.best, v => '+' + v], ['开店天数', p => p.shop, v => v + '天'], ['百炼塔', p => p.tower, v => v + '层'], ['胜场', p => p.wins, v => v + '局'], ['获赞', p => p.likes, v => v + '个']];
function palsUI() {
  if ($('frd').hidden) return; const d = Pals.d, box = $('frList'), top = box.scrollTop; const gd = Pals.tab === 3; setText('frT', gd ? '公会' : '好友'); $('frTabs').hidden = gd; [...$('frTabs').children].forEach((b, i) => { if (i === 3) b.hidden = true; b.className = i === Pals.tab ? 'on' : ''; }); $('frAdd').hidden = Pals.tab > 0; $('frSort').replaceChildren(...(Pals.tab === 1 ? RANKS.map((x, i) => btn(x[0], i === Pals.sort ? 'on' : '', () => { Pals.sort = i; palsUI(); })) : []));
  if (Pals.tab === 3) return guildUI(box); if (Pals.tab === 4 && Cloud.token) return duoUI(box);
  if (!d?.list) return box.replaceChildren(tag('p', '正在读取…')); const draw = [], face = (name, f, ring) => { const k = document.createElement('canvas'); draw.push(() => drawFace(k, f, name, ring)); return k; };
  const pals = d.list.map(f => ({ ...f, name: String(f.name).slice(0, 12), p: Profile.tidy(f.p || {}), g: Gallery.tidy(f.g || {}) })), out = [];
  if (Pals.tab === 2) {
    for (const m of mates$()) { const e = tag('div', null, 'fr'), f = pals.find(x => x.name === m.n), n = line(m.n, 12), t = tag('div', n), bt = tag('div', null, 'bt'), sent = d.sent?.includes(m.n); t.append(tag('small', `一起玩过${num(m.c)}局`)); const b = f ? btn('看主页', '', () => palHome(m.n)) : btn(sent ? '已申请' : '加好友', 'y', () => Pals.act('add', m.n)); b.disabled = !f && sent; bt.append(b); e.append(face(n, Pals.faces.get(m.n)?.face), t, bt); out.push(e); }
    if (!out.length) out.push(tag('p', '和登录过的玩家一起打完一局，就会出现在这里，方便加好友。'));
  } else if (Pals.tab) {
    const R = RANKS[Pals.sort], all = [...pals, { name: Cloud.name, p: Profile.v, me: 1 }].sort((a, b) => R[1](b.p) - R[1](a.p));
    all.forEach((f, i) => { const e = btn(null, 'fr' + (f.me ? ' me' : ''), () => f.me ? myHome() : palHome(f.name)), t = tag('div', `${1 + all.findIndex(x => R[1](x.p) === R[1](f.p))}. ${f.name}`); e.append(face(f.name, f.me ? Cloud.get('face') : Pals.faces.get(f.name)?.face, f.p.lk[1]), t, tag('b', R[2](R[1](f.p)))); out.push(e); }); if (!pals.length) out.push(tag('p', '加了好友就能一起排名。'));
  } else {
    for (const n of d.asks || []) { const e = tag('div', null, 'fr me'), bt = tag('div', null, 'bt'), t = tag('div', n); t.append(tag('small', '想加你为好友')); bt.append(btn('同意', 'y', () => Pals.act('yes', n)), btn('拒绝', '', () => Pals.act('del', n))); e.append(face(n), t, bt); out.push(e); }
    for (const f of pals.sort((a, b) => b.on - a.on || b.bond - a.bond)) {
      const e = tag('div', null, 'fr' + (f.on ? '' : ' off')), nm = btn(null, 'nm', () => palHome(f.name)), bt = tag('div', null, 'bt'), room = /^\d{4}$/.test(f.room) ? f.room : '', here = room && room === Pals.room();
      const st = tag('small', f.on ? here ? '和你在一起' : room ? `在房间${room}` : '在线' : f.ago == null ? '还没上线过' : f.ago < 60 ? `${Math.max(1, f.ago)}分钟前` : f.ago < 1440 ? `${Math.floor(f.ago / 60)}小时前` : `${Math.floor(f.ago / 1440)}天前`); if (f.on) st.prepend(tag('span', null, 'dot')); nm.append(tag('span', nkOf(f)), st); nm.setAttribute('aria-label', `看${f.name}的主页`); if (f.p.sig) nm.append(tag('small', f.p.sig, 'sg'));
      if (f.on && !here) bt.append(room && !Pals.room() ? btn('加入', 't', () => goRoom(room)) : btn(Pals.room() ? '邀请' : '一起玩', 't', () => askPlay(f.name))); const g = btn(f.gave ? '已送' : '送礼', 'y', () => Pals.act('gift', f.name)); g.disabled = !!f.gave; bt.append(g); e.append(face(f.name, Pals.faces.get(f.name)?.face, f.p.lk[1]), nm, bt);
      out.push(e);
    }
    for (const n of d.sent || []) { const e = tag('div', null, 'fr off'), t = tag('div', n), bt = tag('div', null, 'bt'); t.append(tag('small', '等对方同意')); bt.append(btn('撤回', '', () => Pals.act('del', n))); e.append(face(n), t, bt); out.push(e); }
    if (!out.length) out.push(tag('p', '还没有好友。让朋友注册账号，把他的玩家ID填在上面。你的ID是：' + Cloud.name));
  }
  box.replaceChildren(...out); box.scrollTop = top; requestAnimationFrame(() => draw.forEach(f => f())); if (SO.view?.pal) homeUI();
}
// 房间里直接列出在线好友，点名字就邀请
const invited = new Map();
function waitPals() {
  const box = $('onPals'), code = Pals.room(), on = screen === 'wait' && Cloud.token && code ? (Pals.d?.list || []).filter(f => f.on && f.room !== code).slice(0, 6) : []; box.hidden = !on.length; if (!on.length) return;
  const sig = JSON.stringify(on.map(f => [f.name, f.fv, (invited.get(f.name + code) || 0) > Date.now()])); if (box.dataset.s === sig) return; box.dataset.s = sig;
  box.replaceChildren(tag('small', '在线好友，点一下邀请：'), ...on.map(f => { const sent = (invited.get(f.name + code) || 0) > Date.now(), b = btn(null, sent ? 'ok' : '', async () => { if (await Pals.act('invite', f.name, code)) { invited.set(f.name + code, Date.now() + 30000); toast(`已邀请${f.name}`); box.dataset.s = ''; waitPals(); } else toast($('frMsg').textContent); }); const k = document.createElement('canvas'); b.disabled = sent; b.append(k, tag('span', sent ? '已邀请' : String(f.name).slice(0, 12))); requestAnimationFrame(() => drawFace(k, Pals.faces.get(f.name)?.face, f.name)); return b; }));
}
const nkOf = f => { const k = line(f.p?.nk, 8); return k && k !== f.name ? `${k}（${f.name}）` : f.name; };   // 好友列表：昵称（玩家ID）
const openPals = () => { if (Pals.tab === 3) Pals.tab = 0; showPals(); }, openGuild = () => { Pals.tab = 3; showPals(); }, showPals = () => { $('frd').hidden = false; setText('frMsg', ''); Pals.gone = false; palsUI(); Pals.poll(); };
$('gdBtn').onclick = openGuild; $('frBtn').onclick = $('frInv').onclick = openPals; $('frX').onclick = () => { $('frd').hidden = true; }; $('ivNo').onclick = () => { $('invite').hidden = true; };
[...$('frTabs').children].forEach((b, i) => b.onclick = () => { Pals.tab = i; palsUI(); });
$('frAdd').onsubmit = async e => { e.preventDefault(); const n = $('frName').value.trim(); if (!n) return setText('frMsg', '先输入好友的玩家ID'); if (await Pals.act('add', n)) $('frName').value = ''; };
/* ---------- 我的头像和ID ---------- */
let newFace = null;   // 正在挑、还没换上的头像
function meUI() {
  const mine = Cloud.get('face'), f = newFace || mine; drawFace($('acFace'), mine, Cloud.name); typeof meFace === 'function' && meFace(); if ($('acct').hidden) return; drawFace($('faceBig'), f, Cloud.name); const p = okFace(f) ? f.split(':') : ['p', '-1', '-1', '0'], pic = p[0] === 'i';
  [...$('faceH').children].forEach((b, i) => b.className = !pic && +p[1] === i ? 'on' : ''); [...$('faceC').children].forEach((b, i) => b.className = !pic && +p[2] === i ? 'on' : ''); [...$('faceF').children].forEach((b, i) => b.className = +(pic ? p[1] : p[3]) === i ? 'on' : ''); $('faceOk').disabled = !newFace || newFace === mine || acctBusy;
}
function setPick(k, v) { const f = newFace || Cloud.get('face'), p = okFace(f) ? f.split(':') : ['p', '0', '0', '0']; if (p[0] === 'i' && k === 3) newFace = `i:${v}:` + f.slice(4); else { const q = p[0] === 'i' ? ['p', '0', '0', p[1]] : p; q[k] = v; newFace = q.slice(0, 4).join(':'); } meUI(); }
$('faceH').replaceChildren(...HEROES.map((h, i) => { const b = btn(null, '', () => setPick(1, i)); b.append(document.createElement('canvas')); b.setAttribute('aria-label', h.n); return b; }));
$('faceC').replaceChildren(...FACE_BG.map((x, i) => { const b = btn(null, '', () => setPick(2, i)); b.style.background = x; b.setAttribute('aria-label', `底色${i + 1}`); return b; }));
$('faceF').replaceChildren(...FACE_FR.map((x, i) => { const b = btn(x[0], '', () => setPick(3, i)); b.style.borderColor = x[1]; b.setAttribute('aria-label', x[0] + '色边框'); return b; }));
$('faceUp').onclick = () => $('faceFile').click();
// 上传头像：拖动、放大选范围，也能整张放进去（四周垫模糊底）；缩小再存，不会上传原图
const FC = { im: null, x: 0, y: 0, z: 1, p: new Map() }, fcMin = () => Math.min(FC.w / FC.h, FC.h / FC.w);   // z 是 1 时短边刚好铺满
function fcDraw(k, n) { const s = n / Math.min(FC.w, FC.h) * FC.z, a = FC.w * s, b = FC.h * s; fitDraw(k, FC.im, FC.w, FC.h, 0, 0, n, n, false); if (a >= n - 1 || b >= n - 1) k.drawImage(FC.im, n / 2 - a / 2 + FC.x * n, n / 2 - b / 2 + FC.y * n, a, b); }
function fcUI() {   // 位置不许拖出边
  const m = Math.min(FC.w, FC.h), lim = v => Math.max(0, (v / m * FC.z - 1) / 2); FC.z = clamp(FC.z, fcMin(), 4); FC.x = clamp(FC.x, -lim(FC.w), lim(FC.w)); FC.y = clamp(FC.y, -lim(FC.h), lim(FC.h)); const lo = Math.log(fcMin()), hi = Math.log(4); $('fcZ').value = (Math.log(FC.z) - lo) / (hi - lo) * 100;
  icon($('fcK'), (q, w) => { q.imageSmoothingQuality = 'high'; fcDraw(q, w); q.fillStyle = 'rgba(43,26,46,.6)'; q.beginPath(); q.rect(0, 0, w, w); q.arc(w / 2, w / 2, w / 2 - 3, 0, TAU, true); q.fill('evenodd'); q.strokeStyle = '#fff'; q.lineWidth = 3; q.beginPath(); q.arc(w / 2, w / 2, w / 2 - 3, 0, TAU); q.stroke(); });
}
{ const k = $('fcK'), P = FC.p, two = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  k.onpointerdown = e => { P.set(e.pointerId, [e.clientX, e.clientY]); try { k.setPointerCapture(e.pointerId); } catch (x) {} };
  k.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; const d = P.size === 2 && two(); P.set(e.pointerId, [e.clientX, e.clientY]); const n = P.size * k.clientWidth; FC.x += (e.clientX - o[0]) / n; FC.y += (e.clientY - o[1]) / n; if (d) { const z = two() / d; FC.z *= z; FC.x *= z; FC.y *= z; } fcUI(); };
  k.onpointerup = k.onpointercancel = e => P.delete(e.pointerId); k.onwheel = e => { e.preventDefault(); FC.z *= Math.exp(-e.deltaY / 400); fcUI(); };
}
$('fcZ').oninput = e => { const lo = Math.log(fcMin()), hi = Math.log(4), z = Math.exp(lo + (hi - lo) * e.target.value / 100); FC.x *= z / FC.z; FC.y *= z / FC.z; FC.z = z; fcUI(); };
$('fcR').onclick = () => { const o = FC.im, k = document.createElement('canvas'); k.width = FC.h; k.height = FC.w; const q = k.getContext('2d'); q.translate(FC.h, 0); q.rotate(Math.PI / 2); q.drawImage(o, 0, 0); Object.assign(FC, { im: k, w: k.width, h: k.height, x: -FC.y, y: FC.x }); fcUI(); };
$('fcA').onclick = () => { FC.z = fcMin(); FC.x = FC.y = 0; fcUI(); }; $('fcB').onclick = () => { FC.z = 1; FC.x = FC.y = 0; fcUI(); }; $('fcX').onclick = () => { $('fcPop').hidden = true; FC.im = null; };
$('faceFile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; const url = URL.createObjectURL(file);
  try { const im = new Image(); im.src = url; await im.decode(); const z = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), k = document.createElement('canvas'); k.width = Math.max(1, im.naturalWidth * z); k.height = Math.max(1, im.naturalHeight * z); const q = k.getContext('2d'); q.imageSmoothingQuality = 'high'; q.fillStyle = '#fff'; q.fillRect(0, 0, k.width, k.height); q.drawImage(im, 0, 0, k.width, k.height); Object.assign(FC, { im: k, w: k.width, h: k.height, x: 0, y: 0, z: 1 }); FC.p.clear(); $('fcPop').hidden = false; fcUI(); }
  catch (x) { acctMsg('这张图片打不开，换一张试试'); } URL.revokeObjectURL(url);
};
$('fcOk').onclick = () => {
  const old = newFace || Cloud.get('face'), fr = okFace(old) ? old.split(':') : 0, k = document.createElement('canvas'); let out = '';
  for (const [n, q] of [[160, .82], [144, .75], [128, .68], [112, .6], [96, .5], [72, .5]]) { k.width = k.height = n; const c2 = k.getContext('2d'); c2.imageSmoothingQuality = 'high'; fcDraw(c2, n); out = `i:${fr ? fr[0] === 'i' ? fr[1] : fr[3] : 0}:` + k.toDataURL('image/jpeg', q); if (out.length < 13000) break; }
  $('fcPop').hidden = true; FC.im = null; if (!okFace(out)) return acctMsg('这张图片用不了，换一张试试'); newFace = out; meUI(); $('faceOk').click();
};
const svcErr = async (fn, body) => { try { return await Cloud.call(fn, { p_token: Cloud.token, ...body }); } catch (e) { if (/http 404/.test(e.message)) return { err: 'old' }; throw e; } };
$('faceOk').onclick = () => { const f = newFace; if (f) acctDo(async () => { const r = await svcErr('face_set', { p_face: f }); if (r.err) return r.err === 'old' ? '要在 Supabase 再运行一次 setup.sql' : ACCT_ERR[r.err] || '头像没换成'; Cloud.keep('face', f); Cloud.keep('fv', String(r.fv)); newFace = null; return '头像换好了'; }); };
$('idOk').onclick = () => {
  const n = $('newId').value.trim(); if (!/^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(n)) return acctMsg(ACCT_ERR.name.replace('名字', '玩家ID'));
  acctDo(async () => { const r = await svcErr('rename', { p_name: n }); if (r.err) return r.err === 'old' ? '要在 Supabase 再运行一次 setup.sql' : r.err === 'soon' ? '一天只能改一次，明天再来' : r.err === 'taken' ? '这个ID有人用了，换一个' : ACCT_ERR[r.err] || '没改成'; Cloud.name = r.name; Cloud.keep('owner', r.name); $('newId').value = ''; return `改好了，以后用“${r.name}”登录`; });
};
new MutationObserver(() => { if ($('acct').hidden) newFace = null; else if (Cloud.token) { [...$('faceH').children].forEach((b, i) => icon(b.firstChild, (q, w, h) => { q.translate(w / 2, h * .58); q.scale(h / 105, h / 105); drawHead(q, i, 'ok'); })); meUI(); } }).observe($('acct'), { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('visibilitychange', () => { if (!document.hidden) Pals.poll(); });
Cloud.init(); if (Cloud.token) Pals.start();
