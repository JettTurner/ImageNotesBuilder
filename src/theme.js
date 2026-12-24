// Shared by the builder page and the review file: the Light / Dark / System theme.
// The inline script in <head> already set data-theme on <html> before the first paint (so there is no flash of the
// wrong colours); this part keeps that attribute in sync with the header control, the system setting and localStorage,
// and tells canvas code (timelines, scrub bar) to repaint when the theme changes. Colours live only in CSS variables
// under [data-theme]; JS reads them with THEME.cssVar('--name') when it has to paint on a canvas.
  const THEME = (() => {
    const root = document.documentElement;
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const key = root.getAttribute('data-theme-key') || 'image-notes-theme';
    const valid = p => p === 'light' || p === 'dark' || p === 'system';
    let pref = valid(root.getAttribute('data-theme-pref')) ? root.getAttribute('data-theme-pref') : 'system';
    const resolved = () => pref === 'system' ? (mq && mq.matches ? 'dark' : 'light') : pref;
    const listeners = [];
    function apply() {
      const mode = resolved();
      root.setAttribute('data-theme', mode); root.setAttribute('data-theme-pref', pref);
      document.querySelectorAll('.theme-seg button').forEach(b => { const on = b.getAttribute('data-t') === pref; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      listeners.forEach(f => { try { f(mode); } catch (e) { console.error(e); } });
    }
    function set(p) {
      pref = valid(p) ? p : 'system';
      try { localStorage.setItem(key, pref); } catch (e) {}
      apply();
    }
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply); }
    document.addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('.theme-seg button') : null; if (b) set(b.getAttribute('data-t')); });
    const cssVar = (name, fallback) => { const v = getComputedStyle(root).getPropertyValue(name).trim(); return v || fallback || ''; };
    apply();
    return { get pref() { return pref; }, get mode() { return resolved(); }, set, onChange: f => listeners.push(f), cssVar };
  })();
