// 朋友圈：说说、照片、点赞、评论。只有好友看得到；照片在手机上压缩后再传，不带拍摄地点
const MO = { feeds: {}, imgs: new Map(), pics: [], text: '', open: false, busy: false, say: 0, st: '', del: 0 };
const MOM_N = 3, MOM_ERR = { long: '写点什么，或者放一张照片，文字最多200个字', pic: '照片传不上去，换一张试试', many: '今天发得够多了，明天再来', say: '评论要1到60个字', gone: '这条已经不在了', none: '只有好友能看', auth: '登录过期了，请重新登录', old: NEEDSQL };
const momWho = x => line(x?.k, 8) || line(x?.n, 12);
async function momDo(act, o = {}) {   // 改一条：成功后把各处的这一条都换成新的
  if (MO.busy) return false; MO.busy = true; let ok = false;
  try { const r = await svcErr('mom', { p_act: act, p_name: null, p_id: null, p_body: null, p_pics: null, ...o }); if (r.err) toast(MOM_ERR[r.err] || '没成功，稍后再试'); else { ok = true; for (const [k, F] of Object.entries(MO.feeds)) { if (act === 'del') F.list = F.list.filter(x => x.id !== o.p_id); else if (r.p) { if (act === 'add' && (!k || k === Cloud.name)) F.list.unshift(r.p); else F.list = F.list.map(x => x.id === r.p.id ? r.p : x); } } } } catch (e) { toast('连不上服务器，稍后再试'); }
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
function momCard(x) {
  const e = tag('div', null, 'mo'), hd = tag('div', null, 'moh'), k = document.createElement('canvas'), who = momWho(x), nm = line(x.n, 12), pal = Pals.d?.list?.some(q => q.name === nm), av = btn(null, 'mof', () => { if (x.me) { $('mom').hidden = true; myHome(); } else if (pal) { $('mom').hidden = true; palHome(nm); } }); av.setAttribute('aria-label', `${who}的主页`); av.append(k); requestAnimationFrame(() => k.isConnected && drawFace(k, x.me ? Cloud.get('face') : Pals.faces.get(nm)?.face, nm));
  const t = tag('div'); t.append(tag('b', who), tag('small', ago$(num(x.ago)))); hd.append(av, t); if (x.me) hd.append(btn(MO.del === x.id ? '确定删除' : '删除', 'mod', () => { if (MO.del !== x.id) { MO.del = x.id; return momUI(); } MO.del = 0; momDo('del', { p_id: x.id }); })); e.append(hd); if (x.b) e.append(tag('p', String(x.b).slice(0, 200)));
  const n = num(x.pics, MOM_N); if (n) { const g = tag('div', null, 'mop n' + n); for (let i = 0; i < n; i++) { const b = btn(null, '', null); b.setAttribute('aria-label', '看大图'); g.append(b); momPic(b, x.id, i); } e.append(g); }
  const L = Array.isArray(x.likes) ? x.likes : [], S = Array.isArray(x.says) ? x.says : [], bar = tag('div', null, 'moa'), lk = btn(x.liked ? `已赞 ${L.length}` : L.length ? `点赞 ${L.length}` : '点赞', x.liked ? 'on' : '', async () => { if (await momDo('like', { p_id: x.id })) Sfx.play('good'); }); lk.setAttribute('aria-pressed', !!x.liked);
  bar.append(lk, btn(S.length ? `评论 ${S.length}` : '评论', '', () => { MO.say = MO.say === x.id ? 0 : x.id; MO.st = ''; momUI(); if (MO.say) document.querySelector('.mos input')?.focus(); })); e.append(bar);
  if (L.length || S.length) { const c = tag('div', null, 'moc'); if (L.length) c.append(tag('div', L.map(momWho).join('、') + '觉得很赞', 'lk')); for (const s of S) { const r = tag('div'), q = tag('span'); q.append(tag('b', momWho(s) + '：'), String(s.b).slice(0, 60)); r.append(q); if (s.del) { const b = btn('删', '', () => momDo('unsay', { p_id: s.id })); b.setAttribute('aria-label', '删除这条评论'); r.append(b); } c.append(r); } e.append(c); }
  if (MO.say === x.id) { const f = tag('form', null, 'row mos'), i = document.createElement('input'); i.maxLength = 60; i.value = MO.st; i.placeholder = `评论${who}`; i.setAttribute('aria-label', '写评论'); i.oninput = () => { MO.st = i.value; }; f.append(i, btn('发送', 'r')); f.onsubmit = async ev => { ev.preventDefault(); if (!i.value.trim()) return; const v = i.value.trim(); i.blur(); if (await momDo('say', { p_id: x.id, p_body: v })) { MO.say = 0; MO.st = ''; Sfx.play('good'); momUI(); } }; e.append(f); }
  return e;
}
function momFeed(who, empty) {   // 一串朋友圈
  const F = MO.feeds[who], out = []; if (!F) { momLoad(who); return [tag('p', '正在读取…', 'sig')]; } if (F.msg) out.push(tag('p', F.msg, 'sig')); else if (!F.list.length) out.push(tag('p', empty, 'sig'));
  out.push(...F.list.map(momCard)); if (F.list.length && !F.end) out.push(btn('看更早的', 'more', () => momLoad(who, true))); return out;
}
function momForm() {   // 写说说
  const f = tag('form', null, 'mow'), a = document.createElement('textarea'); a.maxLength = 200; a.rows = 3; a.value = MO.text; a.placeholder = '这一刻的想法…'; a.setAttribute('aria-label', '说说内容'); a.oninput = () => { MO.text = a.value; }; f.append(a);
  if (MO.pics.length) { const g = tag('div', null, 'mop n3'); MO.pics.forEach((s, i) => { const b = btn(null, 'x', () => { MO.pics.splice(i, 1); momUI(); }); b.setAttribute('aria-label', '去掉这张照片'); b.append(Object.assign(new Image(), { src: s, alt: '' })); g.append(b); }); f.append(g); }
  const pick = (cap, n) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; if (cap) i.setAttribute('capture', 'environment'); else i.multiple = true; i.onchange = () => momFiles([...i.files]); const b = btn(n, '', () => i.click()); b.type = 'button'; b.disabled = MO.pics.length >= MOM_N; return [b, i]; };
  const r = tag('div', null, 'moa'); r.append(...pick(1, '拍照'), ...pick(0, '相册')); const no = btn('取消', '', () => { MO.open = false; momUI(1); }), ok = btn(MO.busy ? '正在发…' : '发表', 'r'); no.type = 'button'; ok.disabled = MO.busy; r.append(no, ok); f.append(r, tag('small', `最多${MOM_N}张照片，200个字，只有好友看得到`));
  f.onsubmit = async e => { e.preventDefault(); a.blur(); if (!MO.text.trim() && !MO.pics.length) return toast(MOM_ERR.long); ok.disabled = true; ok.textContent = '正在发…'; if (await momDo('add', { p_body: MO.text, p_pics: MO.pics })) { MO.open = false; MO.text = ''; MO.pics = []; Sfx.play('win'); toast('发出去了'); momUI(1); } }; return f;
}
async function momFiles(fs) {   // 缩小再传，最长边960像素
  for (const file of fs.slice(0, MOM_N - MO.pics.length)) {
    const url = URL.createObjectURL(file); try { const im = new Image(); im.src = url; await im.decode(); let out = ''; for (const [m, q] of [[960, .72], [800, .65], [640, .6], [480, .5], [320, .5]]) { const z = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), k = document.createElement('canvas'); k.width = Math.max(1, im.naturalWidth * z); k.height = Math.max(1, im.naturalHeight * z); const c2 = k.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(0, 0, k.width, k.height); c2.imageSmoothingQuality = 'high'; c2.drawImage(im, 0, 0, k.width, k.height); out = k.toDataURL('image/jpeg', q); if (out.length < 68000) break; } if (out.length > 70000) throw 0; MO.pics.push(out); } catch (e) { toast('有张照片打不开，换一张试试'); } URL.revokeObjectURL(url);
  } momUI(1);
}
function momUI(force) {
  if (!$('pro').hidden && HT.tab === 5) homeUI(); if ($('mom').hidden) return; const box = $('momB'), act = document.activeElement; if (!force && box.contains(act) && /INPUT|TEXTAREA/.test(act.tagName) && act.type !== 'file') return; const top = box.scrollTop;
  box.replaceChildren(MO.open ? momForm() : btn('发朋友圈', 'r', () => { MO.open = true; momUI(); }), ...momFeed('', '还没有动态。发第一条，让好友看看你的神兵。')); box.scrollTop = top;
}
function momTab(d, out) {   // 个人主页里的朋友圈
  const who = d.me ? Cloud.name : d.acct; if (d.me) out.push(btn('发朋友圈', 'r', () => { $('pro').hidden = true; MO.open = true; momOpen(); })); out.push(...momFeed(who, d.me ? '你还没发过朋友圈。' : '还没发过朋友圈。'));
}
function momOpen() { $('mom').hidden = false; $('momB').scrollTop = 0; momUI(1); momLoad(); if (!Pals.d?.list) Pals.poll(); }
$('momBtn').onclick = momOpen; $('momX').onclick = () => { $('mom').hidden = true; }; $('picV').onclick = () => { $('picV').hidden = true; };
