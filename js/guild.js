// 要账号才有的内容：留言板、公会、恢复码。后端函数在 server/setup.sql，没装新版时会提示。
const NEEDSQL = '这个功能还没开通：要在 Supabase 再运行一次 setup.sql';
const ago$ = m => m < 1 ? '刚刚' : m < 60 ? `${m}分钟前` : m < 1440 ? `${Math.floor(m / 60)}小时前` : `${Math.floor(m / 1440)}天前`;
/* ---------- 留言板 ---------- */
const NT = { name: '', d: null, msg: '', busy: false, text: '' };
const NOTE_ERR = { long: '留言要1到60个字', many: '今天给他留了10条了，明天再来', done: '今天送过花了，明天再送', none: '只有好友能留言', self: '不能给自己送花', auth: '登录过期了，请重新登录', old: NEEDSQL };
async function noteDo(name, act, body = '') {
  if (NT.name !== name) Object.assign(NT, { name, d: null, msg: '', text: '' }); if (NT.busy) return false; NT.busy = true; let ok = false;
  try { const r = await svcErr('note', { p_name: name, p_act: act, p_body: body }); if (NT.name === name) { if (r.err) NT.msg = NOTE_ERR[r.err] || '没成功，稍后再试'; else { ok = true; NT.msg = ''; NT.d = r; if (name === Cloud.name && Pals.d) Pals.d.nw = 0; } } } catch (e) { NT.msg = '连不上服务器，稍后再试'; }
  NT.busy = false; homeUI(); homeDot(); return ok;
}
const homeDot = () => { const n = num(Pals.d?.nw); $('homeN').hidden = $('meN').hidden = !n; setText('homeN', String(Math.min(99, n))); typeof momDot === 'function' && momDot(); };
function noteTab(d, out) {
  const name = d.me ? Cloud.name : d.acct, N = NT.name === name ? NT.d : null; if (NT.name !== name) noteDo(name, 'list'); if (NT.msg) out.push(tag('p', NT.msg, 'sig')); if (!N) { if (!NT.msg) out.push(tag('p', '正在读取留言…', 'sig')); return; }
  const top = tag('div', null, 'flw'); top.append(tag('b', `收到${num(N.fl)}朵花`)); if (!d.me) { const b = btn(N.today ? '今天送过了' : '送一朵花', 'y', async () => { if (await noteDo(name, 'flower')) { Sfx.play('good'); toast(`送了${name}一朵花`); } }); b.disabled = !!N.today; top.append(b); } out.push(top);
  const f = tag('form', null, 'row'), i = document.createElement('input'); i.id = 'ntI'; i.maxLength = 60; i.value = NT.text; i.oninput = () => { NT.text = i.value; }; i.placeholder = d.me ? '在自己主页写点什么' : `给${name}留言`; i.setAttribute('aria-label', '留言内容'); f.append(i, btn('留言', 'r')); f.onsubmit = async e => { e.preventDefault(); const s = i.value.trim(); if (!s) return; i.blur(); if (await noteDo(name, 'add', s)) { NT.text = ''; Sfx.play('good'); homeUI(); } }; out.push(f);
  if (N.vis?.length) { out.push(tag('h3', '最近访客')); const v = tag('div', null, 'vis'); for (const x of N.vis) { const n = line(x.n, 12), fr = Pals.d?.list?.some(q => q.name === n), b = btn(null, '', () => fr && palHome(n)), k = document.createElement('canvas'); requestAnimationFrame(() => drawFace(k, Pals.faces.get(n)?.face, n)); b.append(k, tag('span', n), tag('small', ago$(num(x.ago)))); v.append(b); } out.push(v); }
  out.push(tag('h3', '留言')); const L = Array.isArray(N.list) ? N.list : []; if (!L.length) out.push(tag('p', d.me ? '还没有留言，去好友主页逛逛，他们会回访的。' : '还没有人留言，来当第一个。', 'sig'));
  for (const x of L) { const n = line(x.n, 12), e = tag('div', null, 'ntc' + (x.nw ? ' nw' : '')), k = document.createElement('canvas'), t = tag('div'); requestAnimationFrame(() => drawFace(k, n === Cloud.name ? Cloud.get('face') : Pals.faces.get(n)?.face, n)); t.append(tag('small', `${n}，${ago$(num(x.ago))}`), tag('span', x.k === 1 ? '送来一朵花' : String(x.b).slice(0, 60))); e.append(k, t); if (x.del && x.k !== 1) { const b = btn('删', '', () => noteDo(name, 'del', String(num(x.id, 1e15)))); b.setAttribute('aria-label', `删除${n}的留言`); e.append(b); } out.push(e); }
}
/* ---------- 公会 ---------- */
const GD = { d: null, msg: '', busy: false, at: 0, sure: '', in: '', nm: '', nt: null };
const GUILD_ERR = { name: '公会名要2到8个字，只能用汉字、字母、数字和下划线', taken: '这个公会名有人用了', none: '没有找到，检查一下邀请码', full: '这个公会满20人了', in: '你已经在公会里了', lead: '只有会长能这样做', wait: '打倒妖王后，这周出过力的人才能领', done: '这周领过了', auth: '登录过期了，请重新登录', old: NEEDSQL };
const gq = () => num(load('gq', 0), 5000);
function guildHit(n) { if (n && Cloud.token && Profile.v.gn) save('gq', gq() + n); }
async function guildDo(act, arg = '', n = 0) {
  if (GD.busy || !Cloud.token) return null; GD.busy = true; let r = null;
  try { r = await svcErr('guild', { p_act: act, p_arg: arg, p_n: n }); if (r.err) { GD.msg = GUILD_ERR[r.err] || '没成功，稍后再试'; r = null; } else {
    GD.msg = ''; GD.d = r; GD.at = Date.now(); const g = r.g, nm = g ? line(g.name, 8) : '', lv = Math.max(Profile.v.gl, g ? num(g.lv, 99) : 0); if (nm !== Profile.v.gn || lv !== Profile.v.gl) Profile.set({ ...Profile.v, gn: nm, gl: lv, gt: Date.now() }); if (!g) save('gq', 0);
    if (r.pay > 0) { Profile.set({ ...Profile.v, bonus: Profile.v.bonus + num(r.pay, 300) }); Sfx.play('win'); toast(`打倒妖王，+${num(r.pay, 300)}装扮币`); }
  } } catch (e) { GD.msg = '连不上服务器，稍后再试'; }
  GD.busy = false; palsUI(); return r;
}
async function guildSend() { const n = Math.min(200, gq()); if (n < 1 || !Profile.v.gn) return; const hp = GD.d?.g?.hp, r = await guildDo('hit', '', n); if (r) { save('gq', Math.max(0, gq() - n)); if (hp > 0 && r.g?.hp === 0) toast('公会打倒了这周的妖王！去公会领奖励'); } }
setInterval(() => { if (!document.hidden) guildSend(); }, 45000);
function guildUI(box) {
  if (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; if (Date.now() - GD.at > 30000 && !GD.busy && !GD.msg) { GD.at = Date.now(); (gq() && Profile.v.gn ? guildSend() : guildDo('get')); }
  const out = [], draw = [], top = box.scrollTop, g = GD.d?.g, field = (ph, max, key, label, go) => { const f = tag('form', null, 'row'), i = document.createElement('input'); i.maxLength = max; i.value = GD[key] || ''; i.placeholder = ph; i.setAttribute('aria-label', ph); i.oninput = () => { GD[key] = i.value; }; f.append(i, btn(label, 'y')); f.lastChild.style.flex = '.5'; f.onsubmit = e => { e.preventDefault(); i.blur(); go(i.value.trim()); }; return f; };
  if (GD.msg) out.push(tag('p', GD.msg)); if (!GD.d) { if (!GD.msg) out.push(tag('p', '正在读取公会…')); }
  else if (!g) out.push(tag('p', '公会最多20人。大家平时敲的每一锤，都会一起打公会妖王、给公会涨经验。'), tag('h3', '加入公会'), field('输入8位邀请码', 8, 'in', '加入', s => guildDo('join', s)), tag('h3', '自己建一个'), field('公会名，2到8个字', 8, 'nm', '创建', s => guildDo('make', s)));
  else {
    const lv = num(g.lv, 99), a = 500 * (lv - 1) ** 2, b = 500 * lv ** 2, hd = tag('div', null, 'gh'), t = tag('div'), bar = v => { const e = tag('div', null, 'bar'), i = tag('i'); i.style.width = clamp(v, 0, 1) * 100 + '%'; e.append(i); return e; }, k = document.createElement('canvas'); draw.push(() => icon(k, (q, w, h) => { q.translate(w / 2, h - 4); q.scale(h / 78, h / 78); drawDeco(q, 12, 1); }));
    t.append(tag('b', line(g.name, 8)), tag('small', `${lv}级，共${GD.d.m.length}人，经验${num(g.exp) - a}/${b - a}`), bar((num(g.exp) - a) / (b - a))); hd.append(k, t); out.push(hd); if (g.note || g.lead) out.push(tag('p', g.note ? `公告：${line(g.note, 40)}` : '还没写公告'));
    const bs = tag('div', null, 'boss'), bk = document.createElement('canvas'), wk = num(g.wk), F = wk % FOES.length, hp = num(g.hp), mx = Math.max(1, num(g.max)); draw.push(() => icon(bk, (q, w, h) => { q.fillStyle = '#54305a'; q.fillRect(0, 0, w, h); rays(q, w / 2, h / 2, w, 12, 'rgba(255,255,255,.09)', .2); if (!hp) q.globalAlpha = .4; q.translate(w / 2, h * .55); q.scale(h / 78, h / 78); drawFoe(q, F); }));
    const bt = tag('div'); bt.append(tag('b', `本周妖王：${FOES[F][0]}`), tag('small', hp ? `还剩${hp}点血。你敲一锤就打掉1点，每天最多算600锤` : '已经打倒了，下周一来新的'), bar(hp / mx)); bs.append(bk, bt); out.push(bs); if (!hp) { const c1 = btn(g.got ? '这周的奖励领过了' : g.can ? `领奖励，${80 + 20 * Math.min(10, lv)}装扮币` : '这周没出力，不能领', 'r', () => guildDo('claim')); c1.disabled = !g.can; out.push(c1); }
    warUI(out);
    const cp = tag('div', null, 'row'); cp.append(btn(`邀请码 ${line(g.code, 8)}，点一下复制`, 't', () => { const s = `来「叮当大乱锻」加入我的公会“${line(g.name, 8)}”，邀请码 ${line(g.code, 8)}`; navigator.clipboard?.writeText(s).then(() => toast('邀请已复制'), () => toast(`邀请码是 ${line(g.code, 8)}`)); })); out.push(cp);
    out.push(tag('h3', '成员，按本周出力排')); for (const x of GD.d.m) { const n = line(x.n, 12), me = n === Cloud.name, e = tag('div', null, 'fr' + (me ? ' me' : '') + (x.on ? '' : ' off')), c1 = document.createElement('canvas'), nm = tag('div', n + (x.l ? '（会长）' : '')); draw.push(() => drawFace(c1, me ? Cloud.get('face') : Pals.faces.get(n)?.face, n)); nm.append(tag('small', `本周${num(x.d)}锤，累计${num(x.e)}`)); e.append(c1, nm); if (g.lead && !me) { const q = tag('div', null, 'bt'), s1 = GD.sure === 'k' + n, s2 = GD.sure === 'l' + n; q.append(btn(s2 ? '确定' : '让位', '', () => { if (!s2) { GD.sure = 'l' + n; return palsUI(); } GD.sure = ''; guildDo('lead', n); }), btn(s1 ? '确定' : '移出', '', () => { if (!s1) { GD.sure = 'k' + n; return palsUI(); } GD.sure = ''; guildDo('kick', n); })); e.append(q); } out.push(e); }
    if (g.lead) out.push(field(g.note || '写公告，最多40个字', 40, 'nt', '改公告', s => { GD.nt = ''; guildDo('note', s); })); const L = GD.sure === 'out'; out.push(btn(L ? '确定退出公会' : '退出公会', 'lnk', () => { if (!L) { GD.sure = 'out'; return palsUI(); } GD.sure = ''; guildDo('leave'); }));
  }
  box.replaceChildren(...out); box.scrollTop = top; requestAnimationFrame(() => draw.forEach(f => f()));
}
/* ---------- 恢复码 ---------- */
const fmtCode = s => String(s).replace(/[^0-9A-F]/g, '').match(/.{1,4}/g)?.join('-') || '';
function showCode(c0) { const s = fmtCode(c0); setText('rcShow', s); $('rcPop').hidden = false; $('rcCopy').onclick = () => navigator.clipboard?.writeText(`叮当大乱锻 玩家ID：${Cloud.name} 恢复码：${s}`).then(() => toast('已复制，找个地方存好'), () => toast('复制不了，截图保存吧')); }
$('rcOk').onclick = () => { $('rcPop').hidden = true; };
async function newCode(pass) { const r = await svcErr('code_new', { p_pass: pass }); if (r.err) return r.err === 'old' ? NEEDSQL : r.err === 'wrong' ? '密码不对' : ACCT_ERR[r.err] || '没成功，稍后再试'; showCode(r.code); return '新的恢复码已生成，旧的作废'; }
$('rcNew').onclick = () => { $('rcAsk').hidden = !$('rcAsk').hidden; $('rcP').value = ''; };
$('rcGo').onclick = () => acctDo(async () => { const s = await newCode($('rcP').value); if (!$('rcPop').hidden) { $('rcP').value = ''; $('rcAsk').hidden = true; } return s; });
$('acForgot').onclick = () => { const b = $('acRc'); b.hidden = !b.hidden; $('rcName').value = $('acName').value.trim(); acctMsg(''); };
$('acRc').onsubmit = e => {
  e.preventDefault(); const name = $('rcName').value.trim(), pass = $('rcPass').value; if (!name) return acctMsg('先填玩家ID'); if (pass.length < 8 || new Blob([pass]).size > 72) return acctMsg(ACCT_ERR.pass);
  const own = Cloud.get('owner'), other = own && own.toLowerCase() !== name.toLowerCase(); if (other && acctSure !== name) { acctSure = name; return acctMsg(`本机还留着“${own}”的进度，换账号会清掉没上传的部分。再点一次确定`); }
  acctDo(async () => {
    let r; try { r = await Cloud.call('recover', { p_name: name, p_code: $('rcCode').value, p_pass: pass }); } catch (x) { if (/http 404/.test(x.message)) return NEEDSQL; throw x; } if (r.err) return r.err === 'code' ? '玩家ID或恢复码不对' : r.err === 'locked' ? '错太多次了，10分钟后再试' : ACCT_ERR[r.err] || '没成功，稍后再试';
    if (other) Cloud.wipe(); acctSure = ''; $('rcCode').value = $('rcPass').value = ''; $('acRc').hidden = true; await Cloud.begin(r); Pals.start(); await newCode(pass).catch(() => {}); return '密码改好了，已经登录。恢复码换了新的';
  });
};
