// 账号和云端存档。DD_CLOUD（js/config.js）填了服务地址才会出现登录按钮；claude.ai 版没有 config.js，进度直接跟着 Claude 账号存。
const Cloud = {
  cfg: window.DD_CLOUD?.url && window.DD_CLOUD?.key ? window.DD_CLOUD : null, stores: { gallery: Gallery, profile: Profile, shop: Shop },
  name: '', token: '', rev: 0, sent: '', state: '', busy: null, timer: 0,
  get(k) { try { return localStorage.getItem('dd_' + k) || ''; } catch (e) { return ''; } },
  keep(k, v) { try { v ? localStorage.setItem('dd_' + k, v) : localStorage.removeItem('dd_' + k); } catch (e) {} },
  async call(fn, body) {
    const r = await fetch(this.cfg.url.replace(/\/+$/, '') + '/rest/v1/rpc/dd_' + fn, { method: 'POST', headers: { apikey: this.cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(/^(cover|mom)/.test(fn) ? 60000 : 12000) });
    if (!r.ok) throw Error('http ' + r.status); return await r.json() || {};
  },
  pack() { const o = {}; for (const k in this.stores) o[k] = this.stores[k].v; if (o.profile.pic && new Blob([JSON.stringify(o)]).size > 29000) o.profile = { ...o.profile, pic: '' }; return o; },
  take(d) { for (const k in this.stores) this.stores[k].put(d?.[k]); },
  say(s) { this.state = s; acctUI(); },
  drop() { this.token = ''; this.keep('token'); },   // 登录失效：本机进度留着，重新登录后接着存
  // 存到云端；同一时间只跑一个。成功返回 true
  sync() { return this.busy || (this.busy = this.push().finally(() => { this.busy = null; })); },
  async push() {
    clearTimeout(this.timer); this.timer = 0; if (!this.token) return false;
    try {
      for (let i = 0; i < 5; i++) {
        const data = this.pack(), s = JSON.stringify(data); if (s === this.sent) { this.say('进度已存到云端'); return true; }
        this.say('正在保存…'); const r = await this.call('save', { p_token: this.token, p_rev: this.rev, p_data: data });
        if (r.err === 'old') { this.rev = r.rev; this.take(r.data); continue; }
        if (r.err === 'auth') { this.drop(); this.say('登录过期了，请重新登录'); return false; }
        if (r.err) { this.say('没存上，稍后再试'); return false; }
        this.rev = r.rev; this.sent = s;
      }
      this.later(3000); return false;
    } catch (e) { this.say('连不上，进度先存在本机，稍后自动重试'); this.later(20000); return false; }
  },
  later(ms = 3000) { if (this.token && !this.timer) this.timer = setTimeout(() => this.sync(), ms); },
  begin(r) { this.name = r.name; if (r.token) { this.token = r.token; this.keep('token', r.token); } this.keep('owner', r.name); this.rev = r.rev; this.sent = ''; this.take(r.data); return this.sync(); },
  wipe() { for (const k in this.stores) { const s = this.stores[k]; s.v = s.tidy({}); this.keep(k); s.onChange?.(); } this.keep('wins'); this.keep('games'); this.keep('face'); this.keep('fv'); Pals.d = null; Pals.faces.clear(); GD.d = null; GD.at = 0; GD.msg = ''; NT.name = ''; MO.feeds = {}; CV.m.clear(); MO.imgs.clear(); MO.text = ''; MO.pics = []; save('gq', 0); $('homeN').hidden = true; $('frN').hidden = true; },
  async init() {
    for (const k in this.stores) this.stores[k].hook = () => this.later();
    if (!this.cfg) return acctUI(); $('acName').value = this.get('owner'); this.name = this.get('owner'); this.token = this.get('token'); acctUI(); if (!this.token) return;
    addEventListener('online', () => this.sync()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.timer) this.sync(); });
    this.load();
  },
  async load() {
    this.say('正在读取云端进度…');
    try { const r = await this.call('load', { p_token: this.token }); if (r.err) { this.drop(); return this.say('登录过期了，请重新登录'); } await this.begin(r); }
    catch (e) { this.say('连不上，进度先存在本机，稍后自动重试'); setTimeout(() => { if (this.token) this.load(); }, 20000); }
  }
};
const ACCT_ERR = { name: '名字要2到12个字，只能用汉字、字母、数字和下划线', pass: '密码至少8位，也不能太长', taken: '这个名字有人用了，换一个', wrong: '名字或密码不对', locked: '错太多次了，5分钟后再试', busy: '现在注册的人太多，过一会再试', auth: '登录过期了，请重新登录' };
// 没登录的设备先登录或注册才能玩；只有服务器连不上时才允许先跳过，免得谁都进不来
let gateOff = false; const gated = () => !!Cloud.cfg && !Cloud.token && !gateOff;
let acctBusy = false, acctSure = '', delAsk = false;
function acctUI() {
  const on = !!Cloud.token; $('acBtn').hidden = !Cloud.cfg; if (!Cloud.cfg) return;
  if (gated()) $('acct').hidden = false; $('acX').hidden = gated(); if (on) $('acSkip').hidden = true;
  const sw = $('gdBtn').hidden === on; $('frBtn').hidden = $('gdBtn').hidden = !on; if (sw && typeof menuUI === 'function') menuUI(); $('acFace').hidden = !on; typeof momDot === 'function' && momDot(); if (on) typeof meUI === 'function' && meUI(); setText('acBtnT', on ? Cloud.name : '登录存进度'); setText('acT', on ? Cloud.name : gated() ? '先登录或注册' : '登录账号'); $('acIn').hidden = on; $('acOut').hidden = !on; $('acName').hidden = on;
  setText('acState', on ? Cloud.state : ''); $('acDelBox').hidden = !delAsk; for (const b of $('acct').querySelectorAll('button:not(#acX)')) b.disabled = acctBusy;
}
const acctMsg = s => setText('acMsg', s);
async function acctDo(f) { const was = gated(); if (acctBusy) return; acctBusy = true; acctMsg('请稍等…'); acctUI(); try { acctMsg(await f() || ''); } catch (e) { if (was) $('acSkip').hidden = false; acctMsg(/http 404/.test(e.message) ? '账号服务还没装好：要先在 Supabase 运行 setup.sql' : /http 40[13]/.test(e.message) ? '账号服务的密钥不对' : '连不上服务器，稍后再试'); } acctBusy = false; if (was && Cloud.token) { $('acct').hidden = true; toast($('acMsg').textContent); } acctUI(); }
function acctIn(kind) {
  const name = $('acName').value.trim(), pass = $('acPass').value;
  if (!/^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$/.test(name)) return acctMsg(ACCT_ERR.name); if (pass.length < 8 || new Blob([pass]).size > 72) return acctMsg(ACCT_ERR.pass);
  const own = Cloud.get('owner'), other = own && own.toLowerCase() !== name.toLowerCase();
  if (other && acctSure !== name) { acctSure = name; return acctMsg(`本机还留着“${own}”的进度，换账号会清掉没上传的部分。再点一次确定`); }
  acctDo(async () => {
    const r = await Cloud.call(kind, { p_name: name, p_pass: pass }); if (r.err) return ACCT_ERR[r.err] || '没成功，稍后再试';
    if (other) Cloud.wipe(); $('acPass').value = ''; acctSure = ''; await Cloud.begin(r); Pals.start(); if (kind === 'register') await newCode(pass).catch(() => {}); return kind === 'register' ? other ? '注册好了，从头开始' : '注册好了，本机进度已带进账号' : '登录成功，进度已合并';
  });
}
$('acBtn').onclick = () => { acctMsg(''); delAsk = false; if (Cloud.token) Cloud.sync(); else if (!$('acName').value) $('acName').value = Cloud.get('owner'); $('acct').hidden = false; acctUI(); };
$('acSkip').onclick = () => { gateOff = true; $('acSkip').hidden = true; $('acct').hidden = true; acctUI(); };
$('acX').onclick = () => { $('acct').hidden = true; };
$('acIn').onsubmit = e => { e.preventDefault(); acctIn('login'); }; $('acReg').onclick = () => acctIn('register');
$('acSync').onclick = () => acctDo(async () => { await Cloud.sync(); });
$('acLeave').onclick = () => acctDo(async () => {
  if (!await Cloud.sync()) return '进度还没存上，现在退出会丢，等连上再退';
  try { await Cloud.call('logout', { p_token: Cloud.token }); } catch (e) {} Cloud.drop(); Cloud.wipe(); Cloud.keep('owner'); Cloud.name = ''; return '已退出，进度在账号里';
});
$('acDel').onclick = () => { delAsk = !delAsk; $('acDelP').value = ''; acctMsg(''); acctUI(); };
$('acDelOk').onclick = () => acctDo(async () => {
  const r = await Cloud.call('delete', { p_token: Cloud.token, p_pass: $('acDelP').value }); if (r.err) return r.err === 'wrong' ? '密码不对' : ACCT_ERR[r.err] || '没成功';
  Cloud.drop(); Cloud.wipe(); Cloud.keep('owner'); Cloud.name = ''; delAsk = false; return '账号和云端进度已删除';
});
