// Builder: shared state (items, selection, settings) and the size estimate.
  const $ = id => document.getElementById(id);
  // entries: {kind:'img', uid, name, file, thumb, w, h} | {kind:'sec', uid, name}
  const items = [];
  let busy = false;
  let dragEl = null, uidSeq = 0;
  // multi-select: Shift-click = range, Ctrl/Cmd-click = toggle, plain click = just this one
  const sel = new Set(); let anchor = null, group = null; // group = tiles carried in a multi-drag
  const selected = () => items.filter(x => sel.has(String(x.uid)));
  function syncSel() {
    for (const k of [...sel]) if (!items.some(x => String(x.uid) === k)) sel.delete(k);
    grid.querySelectorAll('.tile').forEach(t => t.classList.toggle('sel', sel.has(t.dataset.uid)));
    $('selBar').hidden = sel.size < 2; $('selN').textContent = sel.size;
    $('dragHint').hidden = items.length < 2 || sel.size >= 2;
  }
  // tiles in the order they will end up in (during a multi-drag the group sits where the dragged tile is)
  function orderTiles() {
    const tiles = [...grid.querySelectorAll('.tile')];
    if (!group) return tiles;
    const out = [];
    for (const t of tiles) { if (t === dragEl) out.push(...group); else if (!group.includes(t)) out.push(t); }
    return out;
  }
  const animating = new Set();
  const drop = $('drop'), fileInput = $('fileInput'), grid = $('grid');
  const imgs = () => items.filter(x => x.kind === 'img');
  const media = () => items.filter(x => x.kind === 'img' || x.kind === 'video');

  // ---------- settings ----------
  const SKEY = 'image-notes-builder-settings';
  const set = Object.assign({ fmt: 'image/jpeg', q: 82, max: 2000, numbering: 'continuous' }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })());
  const webpOK = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').startsWith('data:image/webp'); })();
  if (!webpOK) { const o = $('fmt').querySelector('option[value="image/webp"]'); o.disabled = true; o.textContent += ' (not supported by this browser)'; if (set.fmt === 'image/webp') set.fmt = 'image/jpeg'; }
  $('fmt').value = set.fmt; $('q').value = set.q; $('max').value = String(set.max); $('numbering').value = set.numbering;
  function readSettings() {
    set.fmt = $('fmt').value; set.q = +$('q').value; set.max = +$('max').value; set.numbering = $('numbering').value;
    $('qv').textContent = set.fmt === 'image/png' ? 'lossless' : set.q + '%';
    $('q').disabled = set.fmt === 'image/png';
    try { localStorage.setItem(SKEY, JSON.stringify(set)); } catch (e) {}
  }
  ['fmt', 'q', 'max'].forEach(id => $(id).addEventListener('input', () => { readSettings(); estimate(); }));
  $('numbering').addEventListener('input', () => { readSettings(); renumber(); });
  readSettings();

  // ---------- size estimate (encodes up to 3 sample images with the current settings) ----------
  let estT, estRun = 0;
  function estimate() {
    clearTimeout(estT);
    const list = imgs();
    const vids = items.filter(x => x.kind === 'video');
    const vbytes = vids.reduce((a, v) => a + (v.store === 'embed' ? v.file.size * 1.34 : 0) + ((v.poster || '').length + (v.strip ? v.strip.src.length : 0)) * 0.75, 0);
    if (!list.length) { $('est').textContent = vids.length ? `\u2248 ${fmtMB(vbytes + 20000)} generated file` : ''; return; }
    $('est').textContent = 'Estimating…';
    estT = setTimeout(async () => {
      const run = ++estRun;
      const step = Math.max(1, Math.floor(list.length / 3)), sample = [];
      for (let k = 0; k < list.length && sample.length < 3; k += step) sample.push(list[k]);
      let bytes = 0, origBytes = 0;
      for (const it of sample) {
        try { const { img, url } = await decode(it.file); bytes += encode(img, set.max, set.fmt, set.q).src.length * 0.75; URL.revokeObjectURL(url); } catch (e) {}
        origBytes += it.file.size;
        if (run !== estRun) return;
      }
      const est = bytes / sample.length * list.length, orig = list.reduce((a, x) => a + x.file.size, 0);
      $('est').textContent = `≈ ${fmtMB(est * 1.34 + vbytes)} generated file · originals ${fmtMB(orig + vids.reduce((a, v) => a + v.file.size, 0))}`; // base64 adds ~34%
    }, 350);
  }
  const fmtMB = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
