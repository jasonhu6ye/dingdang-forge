// 音效与背景音乐：WebAudio 现场合成，不需要音频文件
const Sfx = (() => {
  let clip, hold = false, ac, out, on = true, timer, step = 0, next = 0, noiseBuf, mode = '';
  try { on = localStorage.getItem('dd_mute') !== '1'; } catch (e) {}
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(music, 90);
  }
  function tone(f, len, type = 'square', v = .2, to = f, at = 0) {
    const t = Math.max(ac.currentTime, at), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
  }
  function noise(len, freq, v = .3, at = 0) {
    const t = Math.max(ac.currentTime, at), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
  }
  const bank = {
    tap: () => tone(620, .07, 'triangle', .25, 880),
    good: () => { tone(1250, .28, 'triangle', .3, 1180); tone(2100, .18, 'sine', .2); noise(.05, 3000, .4); },
    perfect: () => { tone(1560, .5, 'triangle', .35, 1540); tone(2620, .4, 'sine', .22); tone(3300, .3, 'sine', .12); noise(.06, 4000, .5); },
    miss: () => { tone(180, .2, 'sawtooth', .2, 90); noise(.1, 500, .4); },
    crack: () => { tone(900, .35, 'sawtooth', .22, 60); noise(.35, 2600, .7); noise(.2, 500, .6); },
    fire: () => noise(.22, 700, .35),


    boom: () => { tone(130, .3, 'sine', .7, 38); noise(.2, 300, .7); },

    hit: () => { tone(260, .12, 'square', .2, 80); noise(.09, 1200, .5); },



    eat: () => [784, 1047, 1319].forEach((f, i) => tone(f, .12, 'triangle', .25, f, ac.currentTime + i * .07)),
    hurt: () => { tone(420, .2, 'sawtooth', .2, 120); noise(.12, 900, .5); },
    ko: () => { tone(700, .5, 'square', .22, 70); noise(.3, 500, .6); },

    go: () => [392, 523, 784].forEach((f, i) => tone(f, .16, 'square', .16, f, ac.currentTime + i * .1)),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .2, 'square', .16, f, ac.currentTime + i * .12)),
    tick: () => tone(880, .06, 'square', .12)
  };
  const mel = [0, 0, 4, 0, 7, 0, 9, 7, 4, 0, 2, 4, 0, 0, -3, 0, 0, 0, 4, 0, 7, 0, 12, 9, 7, 0, 4, 2, 4, 0, 0, 0];
  function music() {
    if (!on || clip || hold || !mode || ac.state !== 'running' || document.hidden) { next = 0; return; }
    const d = mode === 'fight' ? .125 : .165; if (!next) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const s = step++ % 32, n = mel[s], root = mode === 'fight' ? 294 : 262;
      if (n || s % 16 === 0) tone(root * 2 ** (n / 12), d * 1.5, 'triangle', .11, undefined, next);
      if (s % 4 === 0) tone(root / 4 * (s % 16 >= 8 ? 1.335 : 1), d * 2, 'triangle', .2, undefined, next);
      if (s % 8 === 0) tone(120, .1, 'sine', .3, 45, next);
      if (s % 8 === 4) noise(.06, 2200, .12, next);
      next += d;
    }
  }
  // 循环播放一小段声音（封面视频的原声），这时背景音乐先停；传空是关掉
  function loop(a, rate) {
    if (clip) { try { clip.stop(); } catch (e) {} clip = null; } if (!a) return; init(); if (!ac) return;
    const b = ac.createBuffer(1, a.length, rate); b.getChannelData(0).set(a); const g = ac.createGain(); g.gain.value = .9; clip = ac.createBufferSource(); clip.buffer = b; clip.loop = true; clip.connect(g).connect(ac.destination); clip.start();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) loop(); });
  return {
    loop, hush(v) { hold = v; }, get clip() { return clip; }, get now() { return ac ? ac.currentTime : 0; },
    init, play(n) { if (ac && on && ac.state === 'running') try { bank[n](); } catch (e) {} },
    setMode(m) { mode = m; }, get on() { return on; },
    toggle() { init(); on = !on; if (out) out.gain.value = on ? .5 : 0; try { localStorage.setItem('dd_mute', on ? '0' : '1'); } catch (e) {} return on; }
  };
})();
