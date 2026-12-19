(() => {
  if (window.top !== window) return;
  const mode = new URLSearchParams(location.search).get('yara');
  if (mode === 'piloto') document.getElementById('dg-entry')?.removeAttribute('hidden');
  const key = 'capy.diplomacy.guia.retorno';
  try {
    const value = Number(sessionStorage.getItem(key));
    if (!value) return;
    sessionStorage.removeItem(key);
    const ago = Date.now() - value;
    if (ago <= 0 || ago > 20 * 60 * 1000) return;
    Promise.resolve().then(() => window.Auth?.ready?.()).then(user => {
      if (user && user.role !== 'guest') location.replace('diplomacy-guia.html');
      else document.getElementById('dg-entry')?.removeAttribute('hidden');
    }).catch(() => document.getElementById('dg-entry')?.removeAttribute('hidden'));
  } catch (_) {}
})();
