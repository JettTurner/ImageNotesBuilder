// Builder: the photo gallery export (themes, preview, dialog).
  // ---------- photo gallery export ----------
  const GKEY = 'image-notes-builder-gallery';
  const PRESETS = [
    { name: 'Light', bg: '#f3f4f7', card: '#ffffff', text: '#1d2330', accent: '#2f6fed' },
    { name: 'Dark', bg: '#0f1218', card: '#1a1f2a', text: '#e8ebf2', accent: '#5b8cff' },
    { name: 'Warm paper', bg: '#f6efe3', card: '#fffaf1', text: '#3b2f22', accent: '#c2561f' },
    { name: 'Slate', bg: '#1e2733', card: '#2a3544', text: '#e5ecf5', accent: '#4fb3e8' },
    { name: 'Forest', bg: '#15201a', card: '#1f2e26', text: '#e4eee7', accent: '#6ccf8e' },
    { name: 'Mono', bg: '#ffffff', card: '#f5f5f5', text: '#111111', accent: '#111111' }
  ];
  const gal = Object.assign({ bg: '#f3f4f7', card: '#ffffff', text: '#1d2330', accent: '#2f6fed', cols: 'auto', captions: true, sections: true, altSwitch: false },
    (() => { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch (e) { return {}; } })());
  const HEX = /^#[0-9a-f]{6}$/i;
  const toRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = rgb => '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => toHex(toRGB(a).map((v, i) => v + (toRGB(b)[i] - v) * t)); // a -> b by t
  const lum = h => { const [r, g, b] = toRGB(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // derived colours: muted text and hairlines sit between the text and the background, so they stay readable on any theme
  const themeVars = t => ({ bg: t.bg, card: t.card, text: t.text, accent: t.accent, muted: mix(t.text, t.bg, 0.4), line: mix(t.text, t.bg, 0.86) });
  const themeCSS = t => Object.entries(themeVars(t)).map(([k, v]) => `--${k}:${v}`).join(';');
  const COLOR_IDS = { bg: 'gBg', card: 'gCard', text: 'gText', accent: 'gAccent' };
  // light / dark base: which side the chosen background is on, and the counterpart colour set (same accent when it stays
  // readable on the other background, else that preset's accent) used by the optional switch in the gallery
  const baseOf = t => lum(t.bg) > 0.3 ? 'light' : 'dark';
  const counterpart = t => {
    const p = PRESETS[baseOf(t) === 'light' ? 1 : 0];
    return { bg: p.bg, card: p.card, text: p.text, accent: contrast(t.accent, p.bg) >= 3 ? t.accent : p.accent };
  };

  // presets row
  PRESETS.forEach(p => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'preset'; b.title = `${p.name} theme`;
    b.innerHTML = `<span class="sw"><i style="background:${p.bg}"></i><i style="background:${p.card}"></i><i style="background:${p.text}"></i><i style="background:${p.accent}"></i></span>${p.name}`;
    b.addEventListener('click', () => { Object.assign(gal, { bg: p.bg, card: p.card, text: p.text, accent: p.accent }); galSync(); });
    $('gPresets').appendChild(b);
  });
  Object.entries(COLOR_IDS).forEach(([k, id]) => {
    $(id).addEventListener('input', () => { gal[k] = $(id).value; galSync(); });
    const hex = $(id + 'Hex');
    hex.addEventListener('input', () => { let v = hex.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (HEX.test(v)) { gal[k] = v.toLowerCase(); galSync(true); } });
    hex.addEventListener('blur', () => { hex.value = gal[k]; });
  });
  $('gCols').addEventListener('input', () => { gal.cols = $('gCols').value; galSync(); });
  $('gBase').addEventListener('input', () => { if ($('gBase').value !== baseOf(gal)) { const c = counterpart(gal); Object.assign(gal, { bg: c.bg, card: c.card, text: c.text }); } galSync(); });
  $('gSwitch').addEventListener('input', () => { gal.altSwitch = $('gSwitch').checked; galSync(); });
  $('gCaps').addEventListener('input', () => { gal.captions = $('gCaps').checked; galSync(); });
  $('gSecs').addEventListener('input', () => { gal.sections = $('gSecs').checked; galSync(); });

  // put the current theme/options into the controls and the live preview; typingHex=true leaves the hex field alone
  function galSync(typingHex) {
    Object.entries(COLOR_IDS).forEach(([k, id]) => { $(id).value = gal[k]; if (!typingHex) $(id + 'Hex').value = gal[k]; });
    $('gCols').value = gal.cols; $('gCaps').checked = gal.captions; $('gSecs').checked = gal.sections;
    $('gBase').value = baseOf(gal); $('gSwitch').checked = !!gal.altSwitch;
    const secs = items.some(x => x.kind === 'sec');
    $('gSecs').disabled = !secs; $('gSecs').parentElement.title = secs ? '' : 'Add sections in the builder to use headings';
    $('gPresets').querySelectorAll('.preset').forEach((b, k) => { const p = PRESETS[k]; b.classList.toggle('on', ['bg', 'card', 'text', 'accent'].every(c => p[c] === gal[c])); });
    const ct = contrast(gal.text, gal.bg), cc = contrast(gal.text, gal.card), ca = contrast(gal.accent, gal.bg);
    const warn = [];
    if (ct < 4.5) warn.push(`text on background (${ct.toFixed(1)}:1)`);
    if (cc < 4.5) warn.push(`text on cards (${cc.toFixed(1)}:1)`);
    if (ca < 3) warn.push(`accent on background (${ca.toFixed(1)}:1)`);
    $('gContrast').classList.toggle('show', warn.length > 0);
    $('gContrast').textContent = warn.length ? `Low contrast: ${warn.join(', ')}. Aim for at least 4.5:1 so the text stays readable.` : '';
    try { localStorage.setItem(GKEY, JSON.stringify(gal)); } catch (e) {}
    galPreview();
  }
  function galPreview() {
    const pv = $('gPrev'), v = themeVars(gal);
    Object.entries(v).forEach(([k, c]) => pv.style.setProperty('--g-' + k, c));
    pv.classList.toggle('nocap', !gal.captions);
    pv.style.setProperty('--pc', gal.cols === 'auto' ? 3 : gal.cols);
    const { out: all, groups } = collect(); const out = all.filter(o => o.it.kind === 'img');
    const title = $('gTitle').value.trim() || 'Photo gallery';
    const useSecs = gal.sections && groups.length > 0;
    const n = out.length;
    let h = `<div class="pt"></div><div class="pm">${n} photo${n === 1 ? '' : 's'}${useSecs ? ` in ${groups.length} section${groups.length > 1 ? 's' : ''}` : ''}</div>`;
    if (useSecs) h += `<div class="pj">${groups.slice(0, 4).map((g, k) => `<span>${k + 1}. ${esc(g.name)}</span>`).join('')}${groups.length > 4 ? '<span>…</span>' : ''}</div>`;
    const sample = out.slice(0, 6);
    if (useSecs && sample.length) { const g0 = sample[0].g; const first = groups[[...new Set(out.map(o => o.g).filter(x => x >= 0))].indexOf(g0)]; if (first) h += `<div class="ps"><b>SECTION 1</b><span>${esc(first.name)}</span></div>`; }
    h += `<div class="pg">${sample.map(o => `<figure><div class="ph"><img src="${o.it.thumb}" alt=""></div><figcaption><b>#${o.label}</b><span>${esc(o.it.name)}</span></figcaption></figure>`).join('')}</div>`;
    pv.innerHTML = h; pv.querySelector('.pt').textContent = title;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  $('gTitle').addEventListener('input', galPreview);

  const galModal = $('galModal');
  const galOpenFn = () => {
    if (!imgs().length || busy) return;
    if (!$('gTitle').value.trim() || $('gTitle').dataset.auto === '1') { $('gTitle').value = $('docTitle').value.trim(); $('gTitle').dataset.auto = '1'; }
    const nv = items.filter(x => x.kind === 'video').length;
    $('gEst').textContent = ($('est').textContent ? `Same image settings as above: ${$('est').textContent.replace(' generated file', '')}` : '') + (nv ? ` · Videos are not included in the gallery (${nv} skipped).` : '');
    galSync(); galModal.classList.add('open'); $('galExport').focus();
  };
  $('gTitle').addEventListener('input', () => { $('gTitle').dataset.auto = '0'; });
  const galCloseFn = () => galModal.classList.remove('open');
  $('galOpen').addEventListener('click', galOpenFn);
  $('galClose').addEventListener('click', galCloseFn);
  $('galCancel').addEventListener('click', galCloseFn);
  galModal.addEventListener('click', e => { if (e.target === galModal) galCloseFn(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && galModal.classList.contains('open')) { e.stopImmediatePropagation(); galCloseFn(); } }, true);

  $('galExport').addEventListener('click', async () => {
    if (busy) return;
    readSettings(); galSync();
    const title = $('gTitle').value.trim();
    const { out: all, remap, groups } = collect(); const out = all.filter(o => o.it.kind === 'img');
    if (!out.length) return;
    galCloseFn();
    busy = true; lockUi();
    const { enc, failed } = await encodeAll(out, remap);
    const data = {
      title, groups, options: { cols: gal.cols, captions: gal.captions, sections: gal.sections, altSwitch: !!gal.altSwitch },
      theme: themeVars(gal), altTheme: gal.altSwitch ? themeVars(counterpart(gal)) : null,
      items: enc.map(e => ({ name: e.name, src: e.src, w: e.w, h: e.h, g: e.g, label: e.label }))
    };
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    let html = decodeTemplate('gallery-template').split('__GALLERY_DATA__').join(json);
    if (gal.altSwitch) {
      const alt = counterpart(gal), altName = baseOf(alt), key = 'image-notes-gallery-theme:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      html = html.split('<style id="theme">:root{__THEME__}</style>').join(`<style id="theme">:root{${themeCSS(gal)}}[data-theme=alt]{${themeCSS(alt)}}</style>`)
        .replace('<html lang="en">', `<html lang="en" data-alt="${altName}" data-theme-key="${key}">`);
    } else html = html.split('__THEME__').join(themeCSS(gal));
    const name = fileBase(title || $('docTitle').value.trim()) + '_gallery.html';
    finish(enc, failed, name, download(html, name), 'Open it to browse the photos.');
  });
