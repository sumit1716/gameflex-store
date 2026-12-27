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

  let deferredPrompt = null;

  function showInstallBanner() {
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

    bar.innerHTML = `
      <img src="/logo.png" alt="GameFlex" style="width:38px;height:38px;border-radius:9px;object-fit:contain;background:rgba(255,255,255,0.05);border:1px solid rgba(227,24,37,0.4);padding:3px;flex-shrink:0;">
      <div style="flex:1;min-width:0;">
        <div style="font-family:Orbitron,sans-serif;font-size:12px;font-weight:900;letter-spacing:0.5px;color:#fff;">INSTALL GAMEFLEX APP</div>
        <div style="font-size:10.5px;color:#a3a3a3;margin-top:2px;">Fast checkout, Flash Drops &amp; 1-tap access</div>
      </div>
      <button id="gfPwaInstallBtn" type="button" style="background:linear-gradient(90deg,#c1121d,#e31825);color:#fff;border:none;padding:8px 13px;border-radius:8px;font-weight:800;font-size:11px;cursor:pointer;text-transform:uppercase;flex-shrink:0;">Install</button>
      <button id="gfPwaCloseBtn" type="button" aria-label="Close" style="background:none;border:none;color:#8b94a5;font-size:16px;cursor:pointer;padding:2px 4px;line-height:1;flex-shrink:0;">&times;</button>
    `;

    document.body.appendChild(bar);

    document.getElementById('gfPwaInstallBtn').addEventListener('click', async () => {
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

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(showInstallBanner, 2200);
  });

  window.addEventListener('appinstalled', () => {
    const bar = document.getElementById('gfPwaInstallBar');
    if (bar) bar.remove();
    deferredPrompt = null;
  });
})();