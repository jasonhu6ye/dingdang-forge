// 朋友圈：说说、照片、点赞、评论。只有好友看得到；照片在手机上压缩后再传，不带拍摄地点
const MO = { feeds: {}, imgs: new Map(), pics: [], text: '', open: false, busy: false, say: 0, st: '', del: 0 };
const MOM_N = 9, MOM_ERR = { long: '写点什么，或者放一张照片，文字最多160个字', pic: '照片传不上去，换一张试试', pic9: '一次放4张以上，要先在 Supabase 再运行一次 setup.sql', many: '今天发得够多了，明天再来', say: '评论要1到60个字', gone: '这条已经不在了', none: '只有好友能看', auth: '登录过期了，请重新登录', old: NEEDSQL };
const momWho = x => line(x?.k, 8) || line(x?.n, 12);
async function momDo(act, o = {}) {   // 改一条：成功后把各处的这一条都换成新的
  if (MO.busy) return false; MO.busy = true; let ok = false;
  try { const r = await svcErr('mom', { p_act: act, p_name: null, p_id: null, p_body: null, p_pics: null, ...o }); if (r.err) toast(MOM_ERR[r.err === 'pic' && o.p_pics?.length > 3 ? 'pic9' : r.err] || '没成功，稍后再试'); else { ok = true; for (const [k, F] of Object.entries(MO.feeds)) { if (act === 'del') F.list = F.list.filter(x => x.id !== o.p_id); else if (r.p) { if (act === 'add' && (!k || k === Cloud.name)) F.list.unshift(r.p); else F.list = F.list.map(x => x.id === r.p.id ? r.p : x); } } } } catch (e) { toast('连不上服务器，稍后再试'); }
  MO.busy = false; momUI(); return ok;
}
async function momLoad(who = '', more = false) {   // who 空着是全部好友，否则是某个人的
  const F = MO.feeds[who] ||= { list: [], msg: '', end: false, busy: false }; if (F.busy) return; F.busy = true; F.at = Date.now(); if (!F.list.length) F.msg = '正在读取…';
  try { const r = await svcErr('mom', { p_act: 'list', p_name: who || null, p_id: more && F.list.length ? F.list.at(-1).id : null, p_body: null, p_pics: null }); if (r.err) F.msg = MOM_ERR[r.err] || '没读到，稍后再试'; else { const L = Array.isArray(r.list) ? r.list : []; F.msg = ''; F.end = L.length < 10; F.list = more ? [...F.list, ...L.filter(x => !F.list.some(y => y.id === x.id))] : L; if (!who && Pals.d) Pals.d.mw = 0; } } catch (e) { F.msg = '连不上服务器，稍后再试'; }
  F.busy = false; momDot(); momUI();
}
const momDot = () => { const n = num(Pals.d?.mw); $('momBtn').hidden = !Cloud.token; $('momN').hidden = !n; setText('momN', String(Math.min(99, n))); };
async function momPic(el, id, i) {   // 照片看到才下载，下载过的留在内存里
  const k = id + '_' + i; let p = MO.imgs.get(k); if (!p) { if (MO.imgs.size > 60) MO.imgs.clear(); p = svcErr('mom_pic', { p_id: id, p_i: i }).then(r => /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(r.img || '') ? r.img : '').catch(() => ''); MO.imgs.set(k, p); }
  const s = await p; if (!s) { MO.imgs.delete(k); el.classList.add('bad'); return; } el.replaceChildren(Object.assign(new Image(), { src: s, alt: '照片' })); el.onclick = () => { $('picI').src = s; $('picV').hidden = false; };
}
// 正文末尾可以带一张小卡片，写成 ⟦类:数字⟧：w 展品，r 段位，g 战绩，m 心情；数字都重新核对，不认识的不显示
const MOOD = ['开心', '手气爆棚', '碎了一地', '求组队', '摸鱼中', '新年快乐'];
function momParse(s) {
  const o = { b: String(s || '').slice(0, 200) }; o.b = o.b.replace(/⟦([a-z]):([\d,]{1,24})⟧/g, (_, k, v) => { o[k] ||= v.split(',').map(x => num(x, 1e7)); return ''; }).trim(); return o;
}
function momTag(k, a) {   // 正文里的小卡片
  const e = tag('div', null, 'mot'), c2 = document.createElement('canvas'), t = tag('div'), put = (f, x, y) => { requestAnimationFrame(() => c2.isConnected && icon(c2, f)); t.append(tag('b', x), tag('small', y)); e.append(c2, t); return e; };
  if (k === 'w') { const [w, lv] = [num(a[0], 14), num(a[1], 20)]; if (!lv) return null; return put((q, W, H) => { rays(q, W / 2, H / 2, W, 10, 'rgba(255,210,63,.45)', .2); weaponIcon(q, W, H, w, lv); }, `+${lv} ${ELEMS[tierOf(lv)].n}${WNAME[w]}`, '我敲出来的展品'); }
  if (k === 'r') { const q = segOf(num(a[0], 99999)); return put((k2, W, H) => { k2.translate(W / 2, H / 2); k2.scale(H / 80, H / 80); tierArt(k2, q.t); }, q.n, 'S' + Math.max(1, num(a[1], 99)) + '赛季段位'); }
  if (k === 'g') { const n = modeName(num(a[0], 99)); if (!n) return null; return put((q, W, H) => { q.translate(W / 2, H / 2); q.scale(H / 70, H / 70); a[1] ? burst(q, 0, 0, 24, '胜', '#ffe04a') : burst(q, 0, 0, 24, '败', '#c9d4e2'); }, n, `${Math.max(2, num(a[3], 9))}人对局，第${Math.max(1, num(a[2], 9))}名`); }
  if (k === 'd' || k === 'e') { const v = num(a[0], 9999999); if (!v) return null; return put((q, W, H) => goodOn(q, GK[k === 'd' ? 'mail' : 'clock'], W / 2, H / 2, H / 72), k === 'd' ? dSec(v) : `${num(v, 9999)}单`, k === 'd' ? '每日一翻，翻个底朝天' : '无尽，翻个底朝天'); }
  return null;
}
const momCards = () => {   // 能放进朋友圈的卡片
  const o = [], w = Gallery.v.items[0], p = Profile.v, g = p.log[0]; if (w) o.push(['展品', `⟦w:${w.t},${w.lv}⟧`]); if (p.rg || p.rb) o.push(['段位', `⟦r:${rpNow(p)},${seaOf(seaNo())}⟧`]); if (g && g[3].length > 1) o.push(['上一局', `⟦g:${g[0]},${g[1]},${g[3].find(x => x[3])?.[2] || 1},${g[3].length}⟧`]); return o;
};
const momSvg = { heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/></svg>', say: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11h-9l-4 4v-4H4z"/></svg>', cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>', back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4l-8 8 8 8"/></svg>' };
const momIc = (k, s) => { const e = tag('span', null, 'moi'); e.innerHTML = momSvg[k]; if (s) e.append(s); return e; };
function momSayTo(x, to = '') { MO.say = x.id; MO.to = to; MO.st = MO.sayK === x.id + to ? MO.st : ''; MO.sayK = x.id + to; MO.pop = 0; momUI(1); momBar(); if ($('mom').hidden) momOpen(1); $('moI').focus(); }
function momBar() {   // 底下的评论框
  const f = $('moF'); f.hidden = !MO.say; if (!MO.say) return; $('moI').placeholder = MO.to ? `回复${MO.to}` : '评论'; if ($('moI').value !== MO.st) $('moI').value = MO.st;
}
function momCard(x) {
  const e = tag('div', null, 'mo'), k = document.createElement('canvas'), who = momWho(x), nm = line(x.n, 12), pal = Pals.d?.list?.some(q => q.name === nm), home = () => { if (x.me) { $('mom').hidden = true; myHome(); } else if (pal) { $('mom').hidden = true; palHome(nm); } }, av = btn(null, 'mof', home), t = tag('div', null, 'mox'), P = momParse(x.b);
  av.setAttribute('aria-label', `${who}的主页`); av.append(k); requestAnimationFrame(() => k.isConnected && drawFace(k, x.me ? Cloud.get('face') : Pals.faces.get(nm)?.face, nm)); const n0 = btn(who, 'mon', home); t.append(n0);
  if (P.b) { const p = tag('p', P.b), lg = P.b.length > 110 || P.b.split('\n').length > 6; t.append(p); if (lg) { const op = MO.full?.has(x.id); if (!op) p.className = 'cut'; t.append(btn(op ? '收起' : '全文', 'mol', () => { MO.full ||= new Set(); op ? MO.full.delete(x.id) : MO.full.add(x.id); momUI(1); })); } }
  const n = num(x.pics, MOM_N); if (n) { const g = tag('div', null, 'mop n' + n); for (let i = 0; i < n; i++) { const b = btn(null, '', null); b.setAttribute('aria-label', '看大图'); g.append(b); momPic(b, x.id, i); } t.append(g); }
  for (const c of ['w', 'r', 'g', 'd', 'e']) if (P[c]) { const m = momTag(c, P[c]); if (m) t.append(m); } if (P.m && MOOD[P.m[0]]) t.append(tag('div', MOOD[P.m[0]], 'mod2'));
  const L = Array.isArray(x.likes) ? x.likes : [], S = Array.isArray(x.says) ? x.says : [], bar = tag('div', null, 'moa'); bar.append(tag('small', ago$(num(x.ago)))); if (x.me) bar.append(btn(MO.del === x.id ? '确定删除' : '删除', 'mol', () => { if (MO.del !== x.id) { MO.del = x.id; return momUI(1); } MO.del = 0; momDo('del', { p_id: x.id }); })); bar.append(tag('span', null, 'sp'));
  if (MO.pop === x.id) { const m = tag('div', null, 'mom2'), lk = btn(null, '', async () => { MO.pop = 0; if (await momDo('like', { p_id: x.id })) Sfx.play('good'); }), sy = btn(null, '', () => momSayTo(x)); lk.append(momIc('heart', x.liked ? '取消' : '赞')); sy.append(momIc('say', '评论')); m.append(lk, sy); bar.append(m); }
  const dot = btn(null, 'mo2', () => { MO.pop = MO.pop === x.id ? 0 : x.id; momUI(1); }); dot.append(tag('i'), tag('i')); dot.setAttribute('aria-label', '赞和评论'); bar.append(dot); t.append(bar);
  if (L.length || S.length) { const c = tag('div', null, 'moc'); if (L.length) { const l = tag('div', null, 'lk'); l.append(momIc('heart')); L.forEach((q, i) => l.append(tag('b', momWho(q) + (i < L.length - 1 ? '，' : '')))); c.append(l); }
    for (const s of S) { const mine$ = line(s.n, 12) === Cloud.name, w = momWho(s), r = /^回复([^：]{1,12})：([\s\S]+)$/.exec(String(s.b).slice(0, 60)), q = btn(null, MO.cut === s.id ? 'cut on' : 'cut', () => { if (mine$) { MO.cut = MO.cut === s.id ? 0 : s.id; return momUI(1); } momSayTo(x, w); }); q.append(tag('b', w)); if (r) q.append('回复', tag('b', r[1])); q.append('：' + (r ? r[2] : String(s.b).slice(0, 60))); c.append(q); if (s.del && (MO.cut === s.id || !mine$ && x.me && MO.pop === x.id)) c.append(btn('删除这条评论', 'mol', () => { MO.cut = 0; momDo('unsay', { p_id: s.id }); })); } t.append(c); }
  e.append(av, t); return e;
}
function momFeed(who, empty) {   // 一串朋友圈
  const F = MO.feeds[who], out = []; if (!F) { momLoad(who); return [tag('p', '正在读取…', 'sig')]; } if (F.msg) out.push(tag('p', F.msg, 'sig')); else if (!F.list.length) out.push(tag('p', empty, 'sig'));
  if (F.list.length) { const w = tag('div', null, 'mol2'); w.append(...F.list.map(momCard)); out.push(w); out.push(F.end ? tag('p', '没有更早的了', 'sig') : btn(F.busy ? '正在读取…' : '看更早的', 'more', () => momLoad(who, true))); } return out;
}
function momNews() {   // 别人给我的赞和评论，和上次看过的比一比
  let seen; try { seen = JSON.parse(load('momS', '{}')) || {}; } catch (e) { seen = {}; } const now = {}, out = []; for (const x of MO.feeds['']?.list || []) if (x.me) { const L = (x.likes || []).map(q => line(q.n, 12)).filter(q => q !== Cloud.name), S = (x.says || []).filter(q => line(q.n, 12) !== Cloud.name), old = seen[x.id] || [[], 0]; now[x.id] = [L, Math.max(old[1] || 0, 0, ...S.map(s => s.id))]; for (const q of x.likes || []) if (L.includes(line(q.n, 12)) && !old[0].includes(line(q.n, 12))) out.push([x, `${momWho(q)}赞了你`, q]); for (const s of S) if (s.id > (old[1] || 0)) out.push([x, `${momWho(s)}：${String(s.b).slice(0, 60)}`, s]); } return { out, now };
}
function momForm() {   // 写一条：上面取消和发表，中间文字和九宫格，下面加卡片、选心情
  const f = tag('form', null, 'mow'), a = document.createElement('textarea'), top = tag('div', null, 'mowt'); a.maxLength = 160; a.rows = 4; a.value = MO.text; a.placeholder = '这一刻的想法…'; a.setAttribute('aria-label', '说说内容'); a.oninput = () => { MO.text = a.value; };
  const no = btn('取消', 'mol', () => { MO.open = false; momUI(1); }), ok = btn(MO.busy ? '正在发…' : '发表', 'mog'); no.type = 'button'; ok.disabled = MO.busy; top.append(no, ok); f.append(top, a);
  const g = tag('div', null, 'mop n9'); MO.pics.forEach((s, i) => { const b = btn(null, 'x', () => { MO.pics.splice(i, 1); momUI(1); }); b.type = 'button'; b.setAttribute('aria-label', '去掉这张照片'); b.append(Object.assign(new Image(), { src: s, alt: '' })); g.append(b); });
  if (MO.pics.length < MOM_N) { const i = document.createElement('input'), b = btn(MO.load ? '…' : '+', 'add', () => i.click()); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.hidden = true; i.onchange = () => momFiles([...i.files]); b.type = 'button'; b.setAttribute('aria-label', '加照片，可以拍照或从相册选'); g.append(b, i); } f.append(g);
  const row = (n, L, get, set) => { const r = tag('div', null, 'mor'), q = tag('div'); r.append(tag('span', n)); L.forEach(([s, v]) => { const b = btn(s, get() === v ? 'on' : '', () => { MO.text = a.value; set(get() === v ? '' : v); Sfx.play('tap'); momUI(1); }); b.type = 'button'; b.setAttribute('aria-pressed', get() === v); q.append(b); }); r.append(q); f.append(r); }, C = momCards(); if (C.length) row('晒一张', C, () => MO.card || '', v => MO.card = v); row('心情', MOOD.map((s, i) => [s, `⟦m:${i}⟧`]), () => MO.mood || '', v => MO.mood = v); f.append(tag('small', `最多${MOM_N}张照片，只有好友看得到`));
  f.onsubmit = async e => { e.preventDefault(); a.blur(); if (!MO.text.trim() && !MO.pics.length && !MO.card) return toast('写点什么，或者放一张照片'); ok.disabled = true; ok.textContent = '正在发…'; if (await momDo('add', { p_body: [MO.text.trim(), (MO.card || '') + (MO.mood || '')].filter(Boolean).join('\n'), p_pics: MO.pics })) { MO.open = false; MO.text = MO.card = MO.mood = ''; MO.pics = []; Sfx.play('win'); toast('发出去了'); $('momB').scrollTop = 0; momUI(1); } }; return f;
}
async function momFiles(fs) {   // 缩小再传，最长边960像素
  MO.load = 1; momUI(1); const many = MO.pics.length + fs.length > 3, lim = many ? 45000 : 68000; for (const file of fs.slice(0, MOM_N - MO.pics.length)) {
    const url = URL.createObjectURL(file); try { const im = new Image(); im.src = url; await im.decode(); let out = ''; for (const [m, q] of [[many ? 800 : 960, .72], [800, .65], [640, .6], [480, .5], [320, .5]]) { const z = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), k = document.createElement('canvas'); k.width = Math.max(1, im.naturalWidth * z); k.height = Math.max(1, im.naturalHeight * z); const c2 = k.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(0, 0, k.width, k.height); c2.imageSmoothingQuality = 'high'; c2.drawImage(im, 0, 0, k.width, k.height); out = k.toDataURL('image/jpeg', q); if (out.length < lim) break; } if (out.length > 70000) throw 0; MO.pics.push(out); } catch (e) { toast('有张照片打不开，换一张试试'); } URL.revokeObjectURL(url);
  } MO.load = 0; momUI(1);
}
function momUI(force) {
  if (!$('pro').hidden && HT.tab === 5) homeUI(); if ($('mom').hidden) return; const act = document.activeElement; if (!force && $('mom').contains(act) && act.tagName === 'TEXTAREA') return; const B = $('momB'), top = B.scrollTop; $('moW').hidden = !MO.open; if (MO.open) $('moW').replaceChildren(momForm()); else $('moW').replaceChildren(); momBar();
  setText('moNm', nick()); const s = Profile.v.sig; setText('moSg', s); $('moSg').hidden = !s; requestAnimationFrame(() => { if ($('moAv').clientWidth) drawFace($('moAv'), Cloud.get('face'), Cloud.name); });
  const N = MO.news?.out || [], out = []; if (N.length) { const b = btn(null, 'mnb', () => { MO.newsOn = !MO.newsOn; momUI(1); }); b.append(tag('span', `${N.length}条新消息`)); out.push(b); if (MO.newsOn) { const w = tag('div', null, 'mnl'); N.slice(0, 20).forEach(([x, t]) => w.append(btn(t, '', () => { const F = MO.feeds[''].list.findIndex(q => q.id === x.id); $('moL').querySelectorAll('.mo')[F]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }))); out.push(w); } }
  $('moL').replaceChildren(...out, ...momFeed('', '还没有动态。点右上角的相机，发第一条。')); B.scrollTop = top;
}
function momTab(d, out) {   // 个人主页里的朋友圈
  const who = d.me ? Cloud.name : d.acct; if (d.me) out.push(btn('发朋友圈', 'r', () => { $('pro').hidden = true; MO.open = true; momOpen(); })); const w = tag('div', null, 'mohm'); w.append(...momFeed(who, d.me ? '你还没发过朋友圈。' : '还没发过朋友圈。')); out.push(w);
}
function momOpen(keep) { $('mom').hidden = false; MO.newsOn = false; MO.news = null; if (keep !== 1) { MO.say = 0; $('momB').scrollTop = 0; } momUI(1); momLoad().then(() => { MO.news = momNews(); save('momS', JSON.stringify(MO.news.now)); momUI(); }); if (!Pals.d?.list) Pals.poll(); momTop(); }
const momTop = () => { const y = $('momB').scrollTop, on = y > $('moC').offsetHeight - 70; $('moH').className = on ? 'on' : ''; };
function momDraw() {   // 顶上的封面，和主页用同一张；一秒画12次
  if ($('mom').hidden || MO.open || T - (MO.dt || 0) < .08 && MO.dt <= T) return; MO.dt = T; const k = $('moK'); if ($('momB').scrollTop > k.clientHeight || !k.clientWidth) return; const p = Profile.v, cv = cvOf({ me: 1, bg: p.bg, pic: p.pic }); if (cv?.vid && $('pro').hidden) cvPlay(cv.vid); icon(k, (q, w, h) => { q.lineJoin = 'round'; let ok = false; if (cv) { const h0 = cv.h; cv.h = cvPack(0, 0, cvPos(cv)); ok = cvDraw(q, w, h, cv); cv.h = h0; } if (!ok) homeScene(q, w, h, p.bg === MYPIC && !p.pic ? 0 : p.bg, T, p.pic); const g = q.createLinearGradient(0, h - 90, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); q.fillStyle = g; q.fillRect(0, h - 90, w, 90); });
}
const momShut = () => { $('mom').hidden = true; MO.say = 0; $('moI').blur(); if ($('pro').hidden) cvPlay(''); };
$('momBtn').onclick = momOpen; $('momX').onclick = momShut; $('picV').onclick = () => { $('picV').hidden = true; }; $('momX').innerHTML = momSvg.back; $('moCam').innerHTML = momSvg.cam; $('moCam').onclick = () => { MO.open = true; MO.say = 0; momUI(1); };
$('moAv').onclick = () => { momShut(); myHome(); }; $('moC').onclick = e => { if (e.target.id !== 'moAv') { momShut(); myHome(); $('cvBtn').click(); } };
$('momB').addEventListener('scroll', () => { momTop(); const b = $('momB'), F = MO.feeds['']; if (F?.list.length && !F.end && !F.busy && b.scrollTop + b.clientHeight > b.scrollHeight - 300) momLoad('', true); if (MO.say && document.activeElement !== $('moI')) { MO.say = 0; momBar(); } }, { passive: true });
$('moI').oninput = () => { MO.st = $('moI').value; }; $('moF').onsubmit = async e => { e.preventDefault(); const v = $('moI').value.trim(); if (!v || !MO.say) return; if (await momDo('say', { p_id: MO.say, p_body: ((MO.to ? `回复${MO.to}：` : '') + v).slice(0, 60) })) { MO.say = 0; MO.st = ''; $('moI').value = ''; $('moI').blur(); Sfx.play('good'); momUI(1); } };
{ const vv = window.visualViewport, fit = () => { $('moF').style.bottom = Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px'; }; if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); } }
