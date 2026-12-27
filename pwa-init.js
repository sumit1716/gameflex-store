(function () {
  // 1. Service Worker Register karo
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  // Agar app pehle se installed hai toh prompt mat dikhao
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  if (isStandalone) return;

  // Agar user ne pichle 3 din mein close kiya ho toh disturb mat karo
  const dismissedAt = Number(localStorage.getItem('gf_pwa_dismissed') || 0);
  if (dismissedAt && Date.now() - dismissedAt < 3 * 24 * 60 * 60 * 1000) return;

  // iPhone / iPad detection
  const ua = window.navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOSSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);

  let deferredPrompt = null;

  function showIOSInstallModal() {
    if (document.getElementById('gfIosInstallModal')) return;

    const overlay = document.createElement('div');
    overlay.id = 'gfIosInstallModal';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'background:rgba(0,0,0,0.88)',
      'backdrop-filter:blur(8px)',
      'z-index:100001',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:16px',
      'font-family:Montserrat,sans-serif',
      'color:#ffffff'
    ].join(';');

    const browserHint = isIOSSafari
      ? 'Neeche Safari bar mein <strong>Share</strong> icon par tap karo:'
      : 'Agar install option na dikhe toh site ko <strong>Safari</strong> mein khol kar neeche <strong>Share</strong> icon par tap karo:';

    overlay.innerHTML = `
      <div style="background:linear-gradient(155deg,#151822,#0b0c10);border:1.5px solid rgba(227,24,37,0.8);border-radius:16px;padding:22px 18px;width:340px;max-width:100%;text-align:center;position:relative;box-shadow:0 20px 55px rgba(0,0,0,0.9),0 0 25px rgba(227,24,37,0.28);">
        <button id="gfIosCloseX" type="button" aria-label="Close" style="position:absolute;top:11px;right:11px;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);color:#ccc;font-size:18px;cursor:pointer;line-height:1;">&times;</button>
        <img src="/logo.png" alt="GameFlex" style="width:48px;height:48px;border-radius:12px;object-fit:contain;background:rgba(255,255,255,0.05);border:1px solid rgba(227,24,37,0.5);padding:5px;margin-bottom:10px;">
        <div style="font-family:Orbitron,sans-serif;font-size:15px;font-weight:900;letter-spacing:0.6px;margin-bottom:6px;">INSTALL ON IPHONE</div>
        <p style="font-size:12px;color:#b8becb;line-height:1.5;margin-bottom:14px;">${browserHint}</p>

        <div style="text-align:left;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.09);border-radius:11px;padding:12px 13px;font-size:12px;line-height:1.65;margin-bottom:16px;">
          <div style="display:flex;align-items:center;gap:9px;margin-bottom:8px;">
            <span style="width:22px;height:22px;border-radius:50%;background:#e31825;color:#fff;font-weight:800;font-size:11px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">1</span>
            <span>Tap <strong>Share</strong> icon <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d2ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-left:3px;"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg></span>
          </div>
          <div style="display:flex;align-items:center;gap:9px;margin-bottom:8px;">
            <span style="width:22px;height:22px;border-radius:50%;background:#e31825;color:#fff;font-weight:800;font-size:11px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">2</span>
            <span>Scroll karke <strong>"Add to Home Screen"</strong> par tap karo</span>
          </div>
          <div style="display:flex;align-items:center;gap:9px;">
            <span style="width:22px;height:22px;border-radius:50%;background:#00e676;color:#000;font-weight:900;font-size:11px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">3</span>
            <span>Top-right mein <strong>"Add"</strong> daba do — App ready!</span>
          </div>
        </div>

        <button id="gfIosGotIt" type="button" style="width:100%;background:linear-gradient(90deg,#c1121d,#e31825);color:#fff;border:none;padding:11px;border-radius:9px;font-family:Orbitron,sans-serif;font-weight:800;font-size:12px;cursor:pointer;text-transform:uppercase;letter-spacing:0.7px;">Got It</button>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    document.body.appendChild(overlay);
    document.getElementById('gfIosCloseX').addEventListener('click', () => overlay.remove());
    document.getElementById('gfIosGotIt').addEventListener('click', () => overlay.remove());
  }

  function showInstallBanner(mode) {
    if (document.getElementById('gfPwaInstallBar')) return;

    const bar = document.createElement('div');
    bar.id = 'gfPwaInstallBar';
    bar.style.cssText = [
      'position:fixed',
      'bottom:16px',
      'left:16px',
      'right:80px',
      'max-width:390px',
      'background:linear-gradient(145deg,#151822,#0b0c10)',
      'border:1.5px solid rgba(227,24,37,0.75)',
      'border-radius:14px',
      'padding:11px 13px',
      'display:flex',
      'align-items:center',
      'gap:11px',
      'z-index:9998',
      'box-shadow:0 12px 32px rgba(0,0,0,0.85),0 0 18px rgba(227,24,37,0.28)',
      'font-family:Montserrat,sans-serif',
      'color:#ffffff'
    ].join(';');

    const subtitle =
      mode === 'ios'
        ? 'Add to iPhone Home Screen in 2 taps'
        : 'Fast checkout, Flash Drops &amp; 1-tap access';

    bar.innerHTML = `
      <img src="/logo.png" alt="GameFlex" style="width:38px;height:38px;border-radius:9px;object-fit:contain;background:rgba(255,255,255,0.05);border:1px solid rgba(227,24,37,0.4);padding:3px;flex-shrink:0;">
      <div style="flex:1;min-width:0;">
        <div style="font-family:Orbitron,sans-serif;font-size:12px;font-weight:900;letter-spacing:0.5px;color:#fff;">INSTALL GAMEFLEX APP</div>
        <div style="font-size:10.5px;color:#a3a3a3;margin-top:2px;">${subtitle}</div>
      </div>
      <button id="gfPwaInstallBtn" type="button" style="background:linear-gradient(90deg,#c1121d,#e31825);color:#fff;border:none;padding:8px 13px;border-radius:8px;font-weight:800;font-size:11px;cursor:pointer;text-transform:uppercase;flex-shrink:0;">Install</button>
      <button id="gfPwaCloseBtn" type="button" aria-label="Close" style="background:none;border:none;color:#8b94a5;font-size:16px;cursor:pointer;padding:2px 4px;line-height:1;flex-shrink:0;">&times;</button>
    `;

    document.body.appendChild(bar);

    document.getElementById('gfPwaInstallBtn').addEventListener('click', async () => {
      if (mode === 'ios') {
        showIOSInstallModal();
        return;
      }
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      bar.remove();
      if (outcome !== 'accepted') {
        localStorage.setItem('gf_pwa_dismissed', String(Date.now()));
      }
    });

    document.getElementById('gfPwaCloseBtn').addEventListener('click', () => {
      bar.remove();
      localStorage.setItem('gf_pwa_dismissed', String(Date.now()));
    });
  }

  // Android / Desktop Chrome & Edge
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(() => showInstallBanner('native'), 2200);
  });

  // iPhone / iPad Safari & iOS Browsers
  if (isIOS) {
    window.addEventListener('load', () => {
      setTimeout(() => showInstallBanner('ios'), 2200);
    });
  }

  window.addEventListener('appinstalled', () => {
    const bar = document.getElementById('gfPwaInstallBar');
    if (bar) bar.remove();
    deferredPrompt = null;
  });
})();