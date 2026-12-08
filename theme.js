const STORAGE_KEY = 'lanmao_shop_theme_v1';

function resolveTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(mode) {
  document.body.dataset.theme = mode;
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-label', mode === 'dark' ? '切换到浅色外观' : '切换到深色外观');
    btn.title = mode === 'dark' ? '切换到浅色外观' : '切换到深色外观';
  }
}

applyTheme(resolveTheme());

document.getElementById('theme-toggle')?.addEventListener('click', () => {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(STORAGE_KEY, next); } catch {}
});
