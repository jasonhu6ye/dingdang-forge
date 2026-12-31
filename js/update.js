// 有新版本时在主页提示一下，点了就刷新。加到主屏幕后没有刷新按钮，靠它更新。
(() => {
  const ver = s => (/js\/save\.js\?v=(\d+)/.exec(s) || [])[1], mine = ver(document.documentElement.outerHTML); let at = 0, bar = null; if (!mine) return;
  async function look() {
    if (document.hidden || Date.now() - at < 6e4) return; at = Date.now();
    try { const r = await fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = ver(await r.text()); if (!v || v === mine || bar) return;
      bar = document.createElement('button'); bar.id = 'updB'; bar.textContent = '有新版本，点这里更新'; bar.style.cssText = 'position:fixed;z-index:60;left:50%;transform:translateX(-50%);top:max(10px,env(safe-area-inset-top));background:#ffd23f;padding:0 18px;min-height:46px;white-space:nowrap';
      bar.onclick = () => { bar.textContent = '正在更新…'; location.replace(location.pathname + '?u=' + v); }; document.body.append(bar);
    } catch (e) {}
  }
  setInterval(() => { look(); if (bar) bar.hidden = typeof screen === 'undefined' || document.body.dataset.s !== 'menu'; }, 5000); document.addEventListener('visibilitychange', () => { at = 0; look(); });
})();
