// 主页封面：自己的照片，或者视频。视频在手机上取前4秒做成一组小图循环播放，原声另存一小段，默认不响，点喇叭才播放
const CV = { m: new Map(), on: false, at: 0, who: '', busy: false }, CV_W = 720, CV_H = 334, CV_ERR = { cover: '传不上去，换一个试试', auth: '登录过期了，请重新登录', none: '只有好友能看', old: NEEDSQL };
const cvVer = d => !Cloud.token || d.bot || d.id ? 0 : num(d.me ? Pals.d?.cv : d.pal?.cv, 1e12);
const CV_AU = 'data:audio/basic;base64,', CV_HZ = 16000;   // 原声：单声道，每个采样压成一个字节（mu-law）
function cvSound(s) {   // 存的字节还原成 32000Hz 的采样，有的浏览器放不了更低的
  if (!s) return null; let b; try { b = atob(s.slice(CV_AU.length)); } catch (e) { return null; }
  const n = Math.min(b.length, CV_HZ * 5), o = new Float32Array(n * 2), at = i => { const x = b.charCodeAt(i % n) / 127.5 - 1; return Math.sign(x) * (256 ** Math.abs(x) - 1) / 255; }; for (let i = 0; i < n; i++) { const v = at(i); o[2 * i] = v; o[2 * i + 1] = (v + at(i + 1)) / 2; } return n > 800 ? o : null;
}
async function cvAudio(file, sec) {   // 取出视频前几秒的声音；没有声音或读不了就返回空
  if (file.size > 150e6) return null; let b;
  for (const hz of [CV_HZ, 44100]) try { const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, hz, hz), raw = await file.arrayBuffer(); b = await new Promise((ok, no) => { setTimeout(no, 15000); c.decodeAudioData(raw, ok, no)?.catch?.(no); }); break; } catch (e) {}
  if (!b) return null; const n = Math.round(Math.min(sec, b.duration) * CV_HZ), k = b.sampleRate / CV_HZ, ch = [...Array(Math.min(2, b.numberOfChannels)).keys()].map(i => b.getChannelData(i)), a = new Float32Array(n); let top = 0;
  for (let i = 0; i < n; i++) { const p = Math.floor(i * k), e = Math.max(p + 1, Math.floor((i + 1) * k)); let v = 0; for (const c of ch) for (let j = p; j < e; j++) v += c[j] || 0; a[i] = v / ch.length / (e - p); top = Math.max(top, Math.abs(a[i])); }
  if (top < .004) return null; let s = ''; for (let i = 0; i < n; i++) { const v = clamp(a[i] * Math.min(1, i / 240, (n - i) / 240), -1, 1), m = Math.sign(v) * Math.log(1 + 255 * Math.abs(v)) / Math.log(256); s += String.fromCharCode(Math.round((m + 1) * 127.5)); } return CV_AU + btoa(s);
}
const cvImg = s => { const i = new Image(); i.src = s; return i; };
const cvTidy = o => ({ h: o?.h ? 1 : 0, f: (Array.isArray(o?.f) ? o.f : []).slice(0, 40).filter(s => /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s)).map(cvImg), a: cvSound((Array.isArray(o?.f) ? o.f : []).find(s => String(s).startsWith(CV_AU))) });
function cvOf(d) {   // 有封面就返回，没下载好先返回空
  const v = cvVer(d), n = d.me ? Cloud.name : d.acct; if (!v) return null; const c = CV.m.get(n); if (c?.v === v) return c.f?.length ? c : null;
  CV.m.set(n, { v }); svcErr('cover_get', { p_name: n }).then(r => { if (!r.err) CV.m.set(n, { v, ...cvTidy(r.c) }); }).catch(() => setTimeout(() => CV.m.delete(n), 5000)); return null;
}
function cvDraw(k, w, h, o) { const i = o.f[Math.floor((Sfx.clip ? Sfx.now - CV.at : T) * 8) % o.f.length] || o.f[0]; if (!i.naturalWidth) return false; const s = Math.max(w / i.naturalWidth, h / i.naturalHeight), a = i.naturalWidth * s, b = i.naturalHeight * s; k.drawImage(i, (w - a) / 2, (h - b) / 2, a, b); return true; }
function cvTick(d, o) {   // 小喇叭只在封面有声音时出现；关掉主页、换人看都会停
  const id = d && o ? (d.me ? '我' : d.acct) + o.v : ''; if (id !== CV.who) { CV.who = id; CV.on = false; } const has = !!o?.a, b = $('cvSnd'); if (!has) CV.on = false;
  if (CV.on && !Sfx.clip) CV.on = false; if (!CV.on && CV.play) { CV.play = false; Sfx.loop(); } const st = has ? CV.on ? 'on' : 'off' : ''; if (b.dataset.s === st) return; b.dataset.s = st; b.hidden = !has; b.setAttribute('aria-label', CV.on ? '关掉视频声音' : '播放视频声音'); b.setAttribute('aria-pressed', CV.on);
  if (has) icon($('cvSk'), (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 30, w / 30); q.lineCap = 'round'; poly(q, INK, 1.5, [[-11, -4], [-6, -4], [0, -9], [0, 9], [-6, 4], [-11, 4]]); q.strokeStyle = CV.on ? INK : '#e8372c'; q.lineWidth = 3; q.beginPath(); if (CV.on) { q.arc(1, 0, 6, -.8, .8); q.moveTo(8.7, -7.5); q.arc(1, 0, 11, -.75, .75); } else { q.moveTo(4, -4); q.lineTo(12, 4); q.moveTo(12, -4); q.lineTo(4, 4); } q.stroke(); });
}
$('cvSnd').onclick = () => { const o = HT.d && cvOf(HT.d); if (CV.on || !o?.a) { CV.on = false; Sfx.play('tap'); return; } Sfx.loop(o.a, CV_HZ * 2); CV.at = Sfx.now; CV.on = CV.play = !!Sfx.clip; };
const cvSay = s => setText('cvM', s);
function cvShot(src, sw, sh, w, q) { const h = Math.round(w * CV_H / CV_W), k = document.createElement('canvas'), s = Math.max(w / sw, h / sh); k.width = w; k.height = h; const c2 = k.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(src, (w - sw * s) / 2, (h - sh * s) / 2, sw * s, sh * s); return k.toDataURL('image/jpeg', q); }
async function cvPhoto(file) { const u = URL.createObjectURL(file); try { const im = new Image(); im.src = u; await im.decode(); let s = ''; for (const [w, q] of [[1080, .75], [900, .68], [720, .6]]) { s = cvShot(im, im.naturalWidth, im.naturalHeight, w, q); if (s.length < 200000) break; } return [s]; } finally { URL.revokeObjectURL(u); } }
async function cvVideo(file) {
  const u = URL.createObjectURL(file), v = document.createElement('video'), ev = (n, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(Error('slow')), ms); v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(Error('bad')); }, { once: true }); });
  v.muted = v.playsInline = true; v.preload = 'auto'; v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.append(v);
  try {
    const rd = ev('loadeddata', 15000); v.src = u; v.load(); await rd; await v.play().catch(() => {}); v.pause(); const D = Number.isFinite(v.duration) ? Math.min(4, v.duration) : 4, n = clamp(Math.floor(D * 8), 1, 32), out = []; let q = .55, w = 480, size = 0;
    for (let i = 0; i < n; i++) { const at = Math.min(i / 8, Math.max(0, D - .05)); if (Math.abs(v.currentTime - at) > .01) { const sk = ev('seeked', 4000); v.currentTime = at; await sk; } if (i === 0) { const one = cvShot(v, v.videoWidth, v.videoHeight, w, q).length; if (one * n > 440000) { q = .4; w = 400; } if (one * n > 800000) w = 320; } const s = cvShot(v, v.videoWidth, v.videoHeight, w, q); size += s.length; if (size > 480000) break; out.push(s); cvSay(`正在处理视频 ${i + 1}/${n}`); }
    cvSay('正在取声音…'); const au = await cvAudio(file, out.length / 8); CV.mute = !au; if (au) out.push(au); return out;
  } finally { v.remove(); URL.revokeObjectURL(u); }
}
async function cvSet(f, h) {   // f 空着只改要不要显示角色，空数组是撤掉封面
  const r = await svcErr('cover_set', { p_f: f, p_h: h }); if (r.err) { cvSay(CV_ERR[r.err] || '没成功，稍后再试'); return false; }
  const old = CV.m.get(Cloud.name); CV.m.set(Cloud.name, f ? { v: num(r.cv, 1e12), ...cvTidy({ f, h }) } : { ...old, v: num(r.cv, 1e12), h }); if (Pals.d) Pals.d.cv = num(r.cv, 1e12); else Pals.d = { cv: num(r.cv, 1e12) }; cvUI(); return true;
}
async function cvDo(f) { if (CV.busy) return; CV.busy = true; cvUI(); try { await f(); } catch (e) { cvSay(e.message === 'slow' || e.message === 'bad' || e.name === 'EncodingError' ? '这个文件打不开，换一个试试' : '连不上服务器，稍后再试'); } CV.busy = false; cvUI(); }
const cvMine = () => { const c = CV.m.get(Cloud.name); return num(Pals.d?.cv, 1e12) && c?.f?.length ? c : null; };
function cvUI() { const c = cvMine(); for (const b of $('cvPop').querySelectorAll('button:not(#cvX)')) b.disabled = CV.busy; $('cvH').hidden = $('cvNo').hidden = !c; setText('cvH', c?.h ? '藏起角色和兵器' : '显示角色和兵器'); }
$('cvBtn').onclick = () => { if (!Cloud.token) { HT.tab = 3; HT.sub = 1; return homeUI(); } cvSay('照片会裁成横条；视频取前4秒循环播放，声音默认关着，点小喇叭才响。只有好友看得到。'); $('cvPop').hidden = false; cvUI(); };
$('cvX').onclick = () => { if (!CV.busy) $('cvPop').hidden = true; }; $('cvP').onclick = () => $('cvPf').click(); $('cvV').onclick = () => $('cvVf').click();
for (const [id, fn] of [['cvPf', cvPhoto], ['cvVf', cvVideo]]) $(id).onchange = e => { const file = e.target.files[0]; e.target.value = ''; if (file) cvDo(async () => { cvSay('正在处理…'); const f = await fn(file); cvSay('正在上传…'); if (await cvSet(f, cvMine()?.h ?? 0)) { $('cvPop').hidden = true; toast(id === 'cvVf' && CV.mute ? '封面换好了，这段没读到声音' : '封面换好了'); Sfx.play('win'); } }); };
$('cvH').onclick = () => cvDo(async () => { if (await cvSet(null, cvMine()?.h ? 0 : 1)) cvSay('改好了'); });
$('cvNo').onclick = () => cvDo(async () => { if (await cvSet([], 0)) cvSay('已经用回场景'); });
$('cvS').onclick = () => { $('cvPop').hidden = true; HT.tab = 3; HT.sub = 1; homeUI(); };
