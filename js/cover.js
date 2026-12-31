// 主页封面：自己的照片，或者视频。视频在手机上自己挑一段，最长6秒，做成一组小图循环播放，原声另存一小段，默认不响，点喇叭才播放
const CV_FPS = 10, CV_SEC = 6, CV_MAX = 1350000;   // 每秒张数、最长几秒、图片总字符数上限
const CV = { m: new Map(), on: false, big: false, mov: false, drag: null, at: 0, who: '', vid: '', busy: false }, CV_ERR = { cover: '传不上去，换一个试试', auth: '登录过期了，请重新登录', none: '只有好友能看', old: NEEDSQL };
const cvVer = d => !Cloud.token || d.bot || d.id ? 0 : num(d.me ? Pals.d?.cv : d.pal?.cv, 1e12);
const CV_AU = 'data:audio/basic;base64,', CV_HZ = 16000;   // 原声：单声道，每个采样压成一个字节（mu-law）
function cvSound(s) {   // 存的字节还原成 32000Hz 的采样，有的浏览器放不了更低的
  if (!s) return null; let b; try { b = atob(s.slice(CV_AU.length)); } catch (e) { return null; }
  const n = Math.min(b.length, CV_HZ * 8), o = new Float32Array(n * 2), at = i => { const x = b.charCodeAt(i % n) / 127.5 - 1; return Math.sign(x) * (256 ** Math.abs(x) - 1) / 255; }; for (let i = 0; i < n; i++) { const v = at(i); o[2 * i] = v; o[2 * i + 1] = (v + at(i + 1)) / 2; } return n > 800 ? o : null;
}
async function cvAudio(file, st, sec) {   // 取出视频前几秒的声音；没有声音或读不了就返回空
  if (file.size > 150e6) return null; let b;
  for (const hz of [CV_HZ, 44100]) try { const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, hz, hz), raw = await file.arrayBuffer(); b = await new Promise((ok, no) => { setTimeout(no, 15000); c.decodeAudioData(raw, ok, no)?.catch?.(no); }); break; } catch (e) {}
  if (!b || b.duration - st < .1) return null; const n = Math.round(Math.min(sec, b.duration - st) * CV_HZ), o0 = Math.round(st * b.sampleRate), k = b.sampleRate / CV_HZ, ch = [...Array(Math.min(2, b.numberOfChannels)).keys()].map(i => b.getChannelData(i)), a = new Float32Array(n); let top = 0;
  for (let i = 0; i < n; i++) { const p = o0 + Math.floor(i * k), e = Math.max(p + 1, o0 + Math.floor((i + 1) * k)); let v = 0; for (const c of ch) for (let j = p; j < e; j++) v += c[j] || 0; a[i] = v / ch.length / (e - p); top = Math.max(top, Math.abs(a[i])); }
  if (top < .004) return null; let s = ''; for (let i = 0; i < n; i++) { const v = clamp(a[i] * Math.min(1, i / 240, (n - i) / 240), -1, 1), m = Math.sign(v) * Math.log(1 + 255 * Math.abs(v)) / Math.log(256); s += String.fromCharCode(Math.round((m + 1) * 127.5)); } return CV_AU + btoa(s);
}
const cvImg = s => { const i = new Image(); i.src = s; return i; };
const okVid = s => /^[a-f0-9]{32}$/.test(s || '') ? s : '';
const cvTidy = o => ({ h: num(o?.h, 87), vid: okVid(o?.v), f: (Array.isArray(o?.f) ? o.f : []).slice(0, 70).filter(s => /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s)).map(cvImg), a: cvSound((Array.isArray(o?.f) ? o.f : []).find(s => String(s).startsWith(CV_AU))) });
function cvOf(d) {   // 有封面就返回，没下载好先返回空
  const v = cvVer(d), n = d.me ? Cloud.name : d.acct; if (!v) return null; const c = CV.m.get(n); if (c?.v === v) return c.f?.length ? c : null;
  CV.m.set(n, { v }); svcErr('cover_get', { p_name: n }).then(r => { if (!r.err) CV.m.set(n, { v, ...cvTidy(r.c) }); }).catch(() => setTimeout(() => CV.m.delete(n), 5000)); return null;
}
// 把图放进一个框里：完整显示时四周用同一张图的模糊放大版垫底，铺满时按位置（0到1）裁
const cvCut = document.createElement('canvas'), blurA = document.createElement('canvas'), blurB = document.createElement('canvas');
function fitDraw(k, im, sw, sh, x, y, w, h, fill, pos = .5, more = 0) {   // more 是下面多垫一条模糊底
  const s = (fill ? Math.max : Math.min)(w / sw, h / sh), a = sw * s, b = sh * s, H = h + more, z = Math.max(w / sw, H / sh) * 1.15, under = () => { k.drawImage(blurB, x + (w - sw * z) / 2, y + (H - sh * z) / 2, sw * z, sh * z); k.fillStyle = 'rgba(20,8,24,.28)'; k.fillRect(x, y, w, H); };
  k.save(); k.beginPath(); k.rect(x, y, w, H); k.clip(); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high';
  if (a < w - 1 || b < h - 1 || more) { blurA.width = blurA.height = 12; blurA.getContext('2d').drawImage(im, 0, 0, sw, sh, 0, 0, 12, 12); blurB.width = blurB.height = 64; const q = blurB.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(blurA, 0, 0, 64, 64); under(); }
  const X = x + (w - a) * (fill ? pos : .5), Y = y + (h - b) * (fill ? pos : .5), e = more || !fill ? .006 : 0;
  if (a < w - 8) for (const d of [-1, 1]) { const u = d < 0 ? X : X + a, g = k.createLinearGradient(u, 0, u + d * 16, 0); g.addColorStop(0, 'rgba(10,4,14,.5)'); g.addColorStop(1, 'rgba(10,4,14,0)'); k.fillStyle = g; k.fillRect(Math.min(u, u + d * 16), Y, 16, b); }   // 边上一圈软影子
  k.drawImage(im, sw * e, sh * e, sw * (1 - 2 * e), sh * (1 - 2 * e), X, Y, a, b);   // 收进去一点点，免得露出片源边上的黑线

  k.restore();
}
// h 里存三样：最低位是显示角色；倒数第二位是1就是铺满背景，后面是位置0到20；是0时，后面是0就是完整显示，1到21是顶部平铺和它的位置
const cvFig = o => o.h & 1, cvMode = o => o.h & 2 ? 0 : o.h >> 2 ? 1 : 2, cvFill = o => cvMode(o) < 2, cvPos = o => clamp(((o.h >> 2) - (cvMode(o) === 1 ? 1 : 0)) / 20, 0, 1), cvPack = (fig, m, pos) => fig | (m ? 0 : 2) | (m === 2 ? 0 : Math.round(pos * 20) + m) << 2;
const cvNew = () => { const c = cvMine(); return c ? cvPack(cvFig(c), cvMode(c), .5) : cvPack(0, 0, .5); };   // 换新封面时沿用原来的显示方式，头一次是铺满背景
// 完整视频放在 Supabase 的存储里，边下边播；没下好或者这台设备放不了时，先播那段小图
const cvUrl = p => `${Cloud.cfg.url.replace(/\/+$/, '')}/storage/v1/object/${p}`, cvKey = () => ({ apikey: Cloud.cfg.key, Authorization: 'Bearer ' + Cloud.cfg.key });
function cvPlay(id) {   // 换成要放的视频，空着就是停
  const v = $('cvLive'); if (CV.vid === id) return; CV.vid = id; v.pause(); v.muted = true; if (!id) { v.removeAttribute('src'); v.load(); return; } v.src = cvUrl('public/ddcover/' + id); v.play().catch(() => {});
}
const cvLive = o => { const v = $('cvLive'); return o.vid && CV.vid === o.vid && v.readyState >= 2 && v.videoWidth && v.currentTime > 0 && !v.error ? v : null; };
const cvHears = v => !!v && (v.mozHasAudio || v.webkitAudioDecodedByteCount > 0 || v.audioTracks?.length > 0);
document.addEventListener('visibilitychange', () => { const v = $('cvLive'); if (!CV.vid) return; if (document.hidden) { CV.on = false; v.muted = true; v.pause(); } else v.play().catch(() => {}); });
function cvDraw(k, w, h, o) {
  const i = o.f[Math.floor((Sfx.clip ? Sfx.now - CV.at : T) * CV_FPS) % o.f.length] || o.f[0]; if (!i.naturalWidth) return false; const big = CV.big;
  o.r = i.naturalWidth / i.naturalHeight; const v = cvLive(o); let im = i, W = i.naturalWidth, H = i.naturalHeight;
  if (v) { const a = v.videoWidth, b = v.videoHeight, r = W / H; W = Math.min(a, b * r); H = Math.min(b, a / r); if (a - W < 3 && b - H < 3) { im = v; W = a; H = b; } else { cvCut.width = Math.round(W); cvCut.height = Math.round(H); cvCut.getContext('2d').drawImage(v, (W - a) / 2, (H - b) / 2, a, b); im = cvCut; } }   // 自带黑边的，按小图的比例裁中间
  const m = cvMode(o); if (big || m === 2) fitDraw(k, im, W, H, 0, 0, w, big ? h : h - 26, false, .5, big ? 0 : 26); else fitDraw(k, im, W, H, 0, 0, w, h, true, CV.drag ?? cvPos(o)); return true;   // 顶部那块的下面26像素被名片盖住
}
function cvSize(o) {   // 铺满背景：画布垫在整页后面，上面空出一块看画面，名片从 --sp 开始；另两种：顶部一块，按画面比例定高
  const e = $('proS'), pn = $('pro').firstElementChild, H = pn.clientHeight, w = pn.clientWidth, page = !!o?.r && cvMode(o) === 0, dr = HT.tab === 3, key = o?.r ? `${H},${w},${o.r.toFixed(3)},${page},${dr}` : ''; if (e.dataset.z === key || CV.big) return; e.dataset.z = key;
  pn.classList.toggle('cvon', page); CV.sp = page ? Math.round(H * .42) : 0; pn.style.setProperty('--ph', H + 'px'); pn.style.setProperty('--sp', CV.sp + 'px'); e.style.height = key && !page ? Math.round(clamp(w / o.r + 26, 150, dr ? 172 : Math.max(200, Math.min(H * .5, H - 330)))) + 'px' : '';
}
function cvZoom(v) { CV.big = v; $('proS').classList.toggle('big', v); $('cvBig').setAttribute('aria-label', v ? '退出全屏' : '全屏看封面'); $('cvBig').dataset.s = ''; }
function cvTick(d, o) {   // 小喇叭只在封面有声音时出现；关掉主页、换人看都会停
  const id = d && o ? (d.me ? '我' : d.acct) + o.v : ''; if (id !== CV.who) { CV.who = id; CV.on = CV.mov = false; } cvPlay(o?.vid || ''); const lv = o && cvLive(o), has = !!o?.a || cvHears(lv), b = $('cvSnd'), g = $('cvBig'); cvSize(o); if (!o && CV.big) cvZoom(false); g.hidden = !o; $('proK').style.touchAction = CV.mov ? 'none' : ''; if (o && g.dataset.s !== String(CV.big)) { g.dataset.s = String(CV.big); icon($('cvGk'), (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 30, w / 30); q.strokeStyle = '#fff'; q.lineWidth = 3; q.lineCap = q.lineJoin = 'round'; const e = CV.big ? 4 : 10, c = CV.big ? 10 : 4; q.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.moveTo(a * c, b * e); q.lineTo(a * e, b * e); q.lineTo(a * e, b * c); } q.stroke(); }); } if (!has) CV.on = false;
  const el = $('cvLive'); if (CV.on === 2 ? el.muted || el.paused : CV.on && !Sfx.clip) CV.on = false; if (!CV.on && CV.play) { CV.play = false; Sfx.loop(); Sfx.hush(false); el.muted = true; } const st = has ? CV.on ? 'on' : 'off' : ''; if (b.dataset.s === st) return; b.dataset.s = st; b.hidden = !has; b.setAttribute('aria-label', CV.on ? '关掉视频声音' : '播放视频声音'); b.setAttribute('aria-pressed', CV.on);
  if (has) icon($('cvSk'), (q, w, h) => { q.translate(w / 2, h / 2); q.scale(w / 30, w / 30); q.lineCap = 'round'; poly(q, '#fff', 0, [[-11, -4], [-6, -4], [0, -9], [0, 9], [-6, 4], [-11, 4]]); q.strokeStyle = CV.on ? '#fff' : '#ff8f7d'; q.lineWidth = 3; q.beginPath(); if (CV.on) { q.arc(1, 0, 6, -.8, .8); q.moveTo(8.7, -7.5); q.arc(1, 0, 11, -.75, .75); } else { q.moveTo(4, -4); q.lineTo(12, 4); q.moveTo(12, -4); q.lineTo(4, 4); } q.stroke(); });
}
$('cvSnd').onclick = () => {
  const o = HT.d && cvOf(HT.d), v = o && cvLive(o); if (CV.on || !o) { CV.on = false; Sfx.play('tap'); return; }
  if (cvHears(v)) { v.muted = false; v.play().catch(() => {}); Sfx.hush(true); CV.on = 2; CV.play = true; } else if (o.a) { Sfx.loop(o.a, CV_HZ * 2); CV.at = Sfx.now; CV.on = CV.play = !!Sfx.clip; }
};
const cvSay = s => { setText('cvM', s); setText('vdM', s); };
function cvShot(src, box, area, q) {   // 保持原比例，按总像素缩小
  const z = Math.min(1, Math.sqrt(area / (box[2] * box[3]))), k = document.createElement('canvas'); k.width = Math.max(2, Math.round(box[2] * z)); k.height = Math.max(2, Math.round(box[3] * z)); const c2 = k.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.fillStyle = '#fff'; c2.fillRect(0, 0, k.width, k.height); c2.drawImage(src, box[0], box[1], box[2], box[3], 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', q);
}
function cvBars(src, sw, sh) {   // 量出四边纯黑的宽度（占画面的比例）：[左, 上, 右, 下]
  const n = 120, k = document.createElement('canvas'); k.width = k.height = n; const c2 = k.getContext('2d', { willReadFrequently: true }); c2.drawImage(src, 0, 0, sw, sh, 0, 0, n, n); const d = c2.getImageData(0, 0, n, n).data, dark = (x, y) => { const p = (y * n + x) * 4; return d[p] < 20 && d[p + 1] < 20 && d[p + 2] < 20; }, col = x => { for (let y = 0; y < n; y++) if (!dark(x, y)) return false; return true; }, row = y => { for (let x = 0; x < n; x++) if (!dark(x, y)) return false; return true; };
  const run = (f, a, st) => { let i = 0; while (i < n && f(a + st * i)) i++; return i / n; }; return [run(col, 0, 1), run(row, 0, 1), run(col, n - 1, -1), run(row, n - 1, -1)];
}
function cvTrim(list, sw, sh) {   // 几帧都有、而且两边差不多宽的黑边才裁，免得把夜景当黑边
  let [l, t, r, b] = [0, 1, 2, 3].map(i => Math.min(...list.map(x => x[i]))); const ok = (a, c) => a > .02 && c > .02 && Math.abs(a - c) < .04 && a + c < .8; if (!ok(l, r)) l = r = 0; if (!ok(t, b)) t = b = 0; const pad = v => v ? v + 1 / 120 : 0; [l, t, r, b] = [l, t, r, b].map(pad); return [sw * l, sh * t, sw * (1 - l - r), sh * (1 - t - b)];
}
async function cvPhoto(file) { const u = URL.createObjectURL(file); try { const im = new Image(); im.src = u; await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, box = cvTrim([cvBars(im, W, H)], W, H); let s = ''; for (const [a, q] of [[9e5, .78], [7e5, .7], [5e5, .62], [3e5, .5]]) { s = cvShot(im, box, a, q); if (s.length < 300000) break; } return [s]; } finally { URL.revokeObjectURL(u); } }
const VD = { file: null, url: '', st: 0 }, vdLen = () => Number.isFinite($('vdV').duration) ? $('vdV').duration : 0;
const vdEv = (n, ms) => new Promise((ok, no) => { const v = $('vdV'), end = f => { clearTimeout(t); v.removeEventListener(n, y); v.removeEventListener('error', x); f(); }, y = () => end(ok), x = () => end(() => no(Error('bad'))), t = setTimeout(() => end(() => no(Error('slow'))), ms); v.addEventListener(n, y); v.addEventListener('error', x); });
async function vdOpen(file) {
  const v = $('vdV'); vdClose(); VD.file = file; VD.url = URL.createObjectURL(file); VD.st = 0; v.muted = true; setText('vdS', '听声音'); $('vdZ').value = 0; $('vdPop').hidden = false; cvSay('正在打开视频…'); vdBtns(true); const rd = vdEv('loadeddata', 20000); v.src = VD.url; v.load(); v.play().catch(() => {});
  try { await rd; vdBtns(false); $('vdR').hidden = vdLen() <= CV_SEC + .2; vdSay(); } catch (e) { if (VD.file !== file) return; vdClose(); cvSay('这个视频打不开，换一个试试'); }
}
const VD_MAX = 50 * 1024 * 1024, vdBtns = off => { $('vdOk').disabled = off; $('vdAll').disabled = off || !!VD.file && vdBig() && !vdMime(); };
const VD_SEC = 120, vdLong = () => vdLen() > VD_SEC + 1, vdBig = () => VD.file.size > VD_MAX || vdLong(), vdMime = () => window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '' : '';   // 完整视频最长2分钟
function vdSay() {
  const D = vdLen(), mb = Math.max(1, Math.round(VD.file.size / 1048576)), at = VD.st.toFixed(1), n = Math.min(VD_SEC, D - (vdLong() ? VD.st : 0)), wait = n > 90 ? '2分钟' : n > 45 ? '1分多钟' : '1分钟以内';
  cvSay((D > CV_SEC + .2 ? `片段从第${at}秒开始，取${CV_SEC}秒。` : '') + (!vdBig() ? `完整视频约${mb}MB。` : !vdMime() ? '完整视频超过2分钟或50MB，这台设备压缩不了，可以先用片段。' : vdLong() ? `视频超过2分钟，会从第${at}秒起取2分钟，要先压缩${wait}。` : `视频约${mb}MB，要先压缩${wait}。`));
}
function vdPrep() {   // 在点按钮的当下先把播放器和声音打开，手机才允许带声音播放
  const v = document.createElement('video'), A = window.AudioContext || window.webkitAudioContext, ac = new A(), out = ac.createMediaStreamDestination(); v.playsInline = true; v.preload = 'auto'; v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.append(v); v.src = VD.url; ac.createMediaElementSource(v).connect(out); ac.resume().catch(() => {}); v.play().then(() => v.pause()).catch(() => {}); return { v, ac, out };
}
async function cvShrink({ v, ac, out }, st) {   // 边放边录成720p，声音一起录；放多久就要等多久
  const D = Math.min(VD_SEC, vdLen() - st), z = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight), 720 / Math.min(v.videoWidth, v.videoHeight)), k = document.createElement('canvas'); k.width = Math.round(v.videoWidth * z / 2) * 2; k.height = Math.round(v.videoHeight * z / 2) * 2; const q = k.getContext('2d'), mime = vdMime(); let raf, lock, ok = false;
  try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {}
  v.pause(); v.currentTime = st; await new Promise(r => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 4000); }); await ac.resume(); q.drawImage(v, 0, 0, k.width, k.height);
  const src = k.captureStream(30), rec = new MediaRecorder(new MediaStream([...src.getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: 1.9e6, audioBitsPerSecond: 96000 }), L = []; rec.ondataavailable = e => e.data.size && L.push(e.data);
  const vis = () => { if (document.hidden) { v.pause(); if (rec.state === 'recording') rec.pause(); } else { if (rec.state === 'paused') rec.resume(); v.play().catch(() => {}); ac.resume(); } };
  try {
    document.addEventListener('visibilitychange', vis); rec.start(1000); await v.play();
    await new Promise((done, no) => { let last = -1, at = performance.now(); const go = () => { raf = requestAnimationFrame(go); const now = performance.now(); if (v.currentTime !== last) { last = v.currentTime; at = now; q.drawImage(v, 0, 0, k.width, k.height); cvSay(`正在压缩 ${Math.min(99, Math.round((last - st) / D * 100))}%，请别锁屏或离开`); } else if (now - at > 12000) no(Error('slow')); if (v.ended || last >= st + D) done(); }; go(); }); ok = true;
  } finally { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); v.pause(); await new Promise(r => { if (rec.state === 'inactive') return r(); rec.onstop = r; rec.stop(); setTimeout(r, 5000); }); lock?.release?.().catch(() => {}); }
  const b = new Blob(L, { type: mime.split(';')[0] }); return ok && b.size > 1000 && b.size <= VD_MAX ? b : null;
}
function vdClose() { const v = $('vdV'); v.pause(); v.removeAttribute('src'); v.load(); if (VD.url) URL.revokeObjectURL(VD.url); VD.url = ''; VD.file = null; $('vdPop').hidden = true; }
$('vdV').ontimeupdate = () => { const v = $('vdV'); if (!CV.busy && VD.file && (v.currentTime > VD.st + CV_SEC || v.currentTime < VD.st - .3)) v.currentTime = VD.st; };   // 预览只在选中的一段里循环
$('vdV').onended = () => { const v = $('vdV'); if (!CV.busy && VD.file) { v.currentTime = VD.st; v.play().catch(() => {}); } };
$('vdZ').oninput = e => { VD.st = Math.max(0, vdLen() - CV_SEC) * e.target.value / 1000; $('vdV').currentTime = VD.st; vdSay(); };
$('vdS').onclick = () => { const v = $('vdV'); v.muted = !v.muted; setText('vdS', v.muted ? '听声音' : '关声音'); v.play().catch(() => {}); };
$('vdX').onclick = () => { if (!CV.busy) { vdClose(); cvSay(''); } };
const vdSend = all => { const pre = all && !CV.busy && vdBig() ? vdPrep() : null; return cvDo(async () => {
  vdBtns(true); let file = VD.file, ok = false, full = !all;
  try { const f = await cvVideo(); cvSay('正在上传封面…'); ok = await cvSet(f, cvNew()); if (ok && all) { if (pre) file = await cvShrink(pre, vdLong() ? VD.st : 0).catch(() => null); full = !!file && await cvWhole(file); } } finally { if (pre) { pre.v.remove(); pre.ac.close().catch(() => {}); } if (VD.file) vdBtns(false); }
  if (ok) { vdClose(); $('cvPop').hidden = true; toast(!full ? '完整视频没传上去，先用6秒片段' : all ? '完整视频换好了' : CV.mute ? '封面换好了，这段没读到声音' : '封面换好了'); Sfx.play('win'); }
}); };
$('vdOk').onclick = () => vdSend(false); $('vdAll').onclick = () => vdSend(true);
async function cvWhole(file) {   // 领一个随机文件名，传完再登记；传不上去就留着片段
  try {
    const t = await svcErr('cover_vid', { p_act: 'new', p_v: null }), id = okVid(t.v); if (!id) return false; cvSweep(t.del);
    await new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('POST', cvUrl('ddcover/' + id)); for (const [k, v] of Object.entries(cvKey())) x.setRequestHeader(k, v); x.setRequestHeader('Content-Type', /^video\//.test(file.type) ? file.type.split(';')[0] : 'video/mp4'); x.setRequestHeader('cache-control', 'max-age=31536000'); x.upload.onprogress = e => cvSay(`正在上传完整视频 ${Math.round(e.loaded / e.total * 100)}%`); x.onload = () => x.status < 300 ? ok() : no(Error(x.responseText)); x.onerror = x.ontimeout = () => no(Error('net')); x.timeout = 900000; x.send(file); });
    const r = await svcErr('cover_vid', { p_act: 'on', p_v: id }); if (r.err) return false; const v = num(r.cv, 1e12), c = CV.m.get(Cloud.name); CV.m.set(Cloud.name, { ...c, v, vid: id }); Pals.d.cv = v; return true;
  } catch (e) { return false; }
}
const cvSweep = L => { for (const p of Array.isArray(L) ? L.filter(okVid) : []) fetch(cvUrl('ddcover/' + p), { method: 'DELETE', headers: cvKey() }).catch(() => {}); };   // 换下来的旧视频
async function cvVideo() {
  const v = $('vdV'), st = VD.st, W = v.videoWidth, H = v.videoHeight; v.muted = true; setText('vdS', '听声音'); v.pause(); if (!W) throw Error('bad');
  const D = Math.min(CV_SEC, (vdLen() || CV_SEC) - st), n = clamp(Math.floor(D * CV_FPS), 1, CV_SEC * CV_FPS), out = []; let q = .6, area = 170000, size = 0;
  const to = async at => { at = st + Math.min(at, Math.max(0, D - .05)); if (Math.abs(v.currentTime - at) > .01) { const sk = vdEv('seeked', 6000); v.currentTime = at; await sk; } }, bars = []; cvSay('正在处理视频…'); for (const p of [.15, .5, .85]) { await to(D * p); bars.push(cvBars(v, W, H)); }
  const box = cvTrim(bars, W, H); for (const [a, z] of [[2e5, .66], [17e4, .6], [15e4, .52], [12e4, .45], [9e4, .4], [6e4, .32]]) { area = a; q = z; if (cvShot(v, box, a, z).length * n < CV_MAX * .88) break; }
  for (let i = 0; i < n; i++) { await to(i / CV_FPS); const s = cvShot(v, box, area, q); size += s.length; if (size > CV_MAX) break; out.push(s); cvSay(`正在处理视频 ${Math.round((i + 1) / n * 100)}%`); }
  cvSay('正在取声音…'); const au = await cvAudio(VD.file, st, out.length / CV_FPS); CV.mute = !au; if (au) out.push(au); return out;
}
async function cvSet(f, h) {   // f 空着只改要不要显示角色，空数组是撤掉封面
  const r = await svcErr('cover_set', { p_f: f, p_h: h }); if (r.err) { cvSay(CV_ERR[r.err] || '没成功，稍后再试'); return false; } cvSweep(r.del);
  const old = CV.m.get(Cloud.name); CV.m.set(Cloud.name, f ? { v: num(r.cv, 1e12), ...cvTidy({ f, h }) } : { ...old, v: num(r.cv, 1e12), h }); if (Pals.d) Pals.d.cv = num(r.cv, 1e12); else Pals.d = { cv: num(r.cv, 1e12) }; cvUI(); return true;
}
async function cvDo(f) { if (CV.busy) return; CV.busy = true; cvUI(); try { await f(); } catch (e) { cvSay(e.message === 'slow' || e.message === 'bad' || e.name === 'EncodingError' ? '这个文件打不开，换一个试试' : '连不上服务器，稍后再试'); } CV.busy = false; cvUI(); }
const cvMine = () => { const c = CV.m.get(Cloud.name); return num(Pals.d?.cv, 1e12) && c?.f?.length ? c : null; };
function cvUI() { const m = cvMine(); $('cvF').hidden = !m; $('cvMv').hidden = !m || !cvFill(m); if (m) [...$('cvF').children].forEach((b, i) => { const on = cvMode(m) === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const c = cvMine(); for (const b of $('cvPop').querySelectorAll('button:not(#cvX)')) b.disabled = CV.busy; $('cvH').hidden = $('cvNo').hidden = !c; setText('cvH', c && cvFig(c) ? '藏起角色和兵器' : '显示角色和兵器'); }
$('cvBtn').onclick = () => { if (!Cloud.token) { HT.tab = 3; HT.sub = 1; return homeUI(); } cvSay('横的竖的都不变形，自带的黑边会去掉。视频可以传完整的（最长2分钟），也可以挑6秒，声音默认关着，点小喇叭才响。只有好友看得到。'); $('cvPop').hidden = false; cvUI(); };
$('cvX').onclick = () => { if (!CV.busy) $('cvPop').hidden = true; }; $('cvP').onclick = () => $('cvPf').click(); $('cvV').onclick = () => $('cvVf').click();
$('cvPf').onchange = e => { const file = e.target.files[0]; e.target.value = ''; if (file) cvDo(async () => { cvSay('正在处理…'); const f = await cvPhoto(file); cvSay('正在上传…'); if (await cvSet(f, cvNew())) { $('cvPop').hidden = true; toast('封面换好了'); Sfx.play('win'); } }); };
$('cvVf').onchange = e => { const file = e.target.files[0]; e.target.value = ''; if (file && !CV.busy) vdOpen(file); };
$('cvH').onclick = () => cvDo(async () => { if (await cvSet(null, cvMine().h ^ 1)) cvSay('改好了'); });
[...$('cvF').children].forEach((b, i) => b.onclick = () => cvDo(async () => { const c = cvMine(); if (cvMode(c) !== i && await cvSet(null, cvPack(cvFig(c), i, .5))) cvSay(['视频铺满整个主页，名片半透明浮在上面', '视频铺满顶部那一块', '视频完整显示，两边是半透明的模糊画面'][i]); }));
$('cvMv').onclick = () => { CV.mov = true; $('cvPop').hidden = true; $('pro').firstElementChild.scrollTop = 0; toast('按住封面拖动，松手就存好'); };
$('cvBig').onclick = () => { cvZoom(!CV.big); Sfx.play('tap'); };
{ const k = $('proK'); let g = null;   // 点一下封面全屏看；自己的封面铺满时可以拖动调位置
  k.onpointerdown = e => { if (!CV.big && e.clientY > $('proN').getBoundingClientRect().top) { g = null; return; } const o = HT.d && !HT.on && cvOf(HT.d); g = o ? { x: e.clientX, y: e.clientY, p: cvPos(o), o, me: CV.mov && HT.d.me && cvFill(o) && !CV.big && !CV.busy, mv: false } : null; if (g?.me) try { k.setPointerCapture(e.pointerId); } catch (x) {} };
  k.onpointermove = e => { if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(dx, dy) > 7) g.mv = true; if (!g.me || !g.mv) return; const w = k.clientWidth, h = k.clientHeight, s = Math.max(w / g.o.r, h), over = s - h > 1 ? s - h : h * g.o.r - w, d = s - h > 1 ? dy : dx; if (over > 1) CV.drag = clamp(g.p - d / over, 0, 1); };
  k.onpointerup = () => { const q = g; g = null; if (!q) return; if (!q.mv) return cvZoom(!CV.big); if (CV.drag == null) return; CV.mov = false; const h = cvPack(cvFig(q.o), cvMode(q.o), CV.drag); if (h === q.o.h) { CV.drag = null; return; } cvDo(async () => { await cvSet(null, h); toast('位置存好了'); }).finally(() => CV.drag = null); };
  k.onpointercancel = () => { g = null; CV.drag = null; };
}
$('cvNo').onclick = () => cvDo(async () => { if (await cvSet([], 0)) cvSay('已经用回场景'); });
$('cvS').onclick = () => { $('cvPop').hidden = true; HT.tab = 3; HT.sub = 1; homeUI(); };
