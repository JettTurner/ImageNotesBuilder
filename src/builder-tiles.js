// Builder: numbering, tile rendering, sections, drag-reorder (builder only) and the unsaved-work warning.
  // ---------- numbering ----------
  function labels() {
    const out = new Map(); let n = 0, sec = 0, inSec = 0;
    const order = orderTiles().map(t => byUid().get(t.dataset.uid)).filter(Boolean);
    for (const it of order) {
      if (it.kind === 'sec') { sec++; inSec = 0; out.set(it.uid, String(sec)); continue; }
      n++; inSec++;
      out.set(it.uid, set.numbering === 'section' && sec ? `${sec}.${inSec}` : String(n));
    }
    return out;
  }
  const byUid = () => new Map(items.map(x => [String(x.uid), x]));
  function renumber() {
    const L = labels();
    grid.querySelectorAll('.tile').forEach(t => {
      const it = byUid().get(t.dataset.uid); if (!it) return;
      const lab = t.querySelector('.n'); if (lab) lab.textContent = (it.kind === 'sec' ? 'Section ' : '#') + L.get(it.uid);
    });
    // per-section image counts
    let cur = null;
    const counts = new Map();
    orderTiles().forEach(t => { const it = byUid().get(t.dataset.uid); if (!it) return; if (it.kind === 'sec') { cur = it.uid; counts.set(cur, 0); } else if (cur) counts.set(cur, counts.get(cur) + 1); });
    grid.querySelectorAll('.tile.sec').forEach(t => { const c = counts.get(+t.dataset.uid) || 0; t.querySelector('.cnt').textContent = c ? `${c} item${c > 1 ? 's' : ''}` : 'Empty: drag images or videos below this'; });
  }

  // ---------- render ----------
  function render() {
    grid.innerHTML = '';
    if (!items.length) grid.innerHTML = '<div class="empty">Your images and videos will appear here.</div>';
    items.forEach((it, i) => {
      const el = document.createElement('div');
      el.draggable = true; el.dataset.uid = it.uid;
      const first = i === 0, last = i === items.length - 1;
      if (it.kind === 'sec') {
        el.className = 'tile sec';
        el.innerHTML = `<span class="grip" title="Drag to move this section">⋮⋮</span>
          <span class="n"></span>
          <input class="sec-name" placeholder="Section name" draggable="false">
          <span class="cnt"></span>
          <button data-a="up" ${first ? 'disabled' : ''} title="Move up">↑</button>
          <button data-a="down" ${last ? 'disabled' : ''} title="Move down">↓</button>
          <button data-a="del" class="del" title="Remove section (images stay)">✕</button>`;
        const inp = el.querySelector('.sec-name');
        inp.value = it.name;
        inp.addEventListener('input', () => it.name = inp.value);
        // let the name field be typed in without starting a drag
        inp.addEventListener('mousedown', () => el.draggable = false);
        inp.addEventListener('blur', () => el.draggable = true);
      } else if (it.kind === 'video') {
        el.className = 'tile vid';
        el.innerHTML = `<div class="im"><img alt="" draggable="false"><span class="vbadge"></span>${it.confirmed ? '' : '<span class="vwarn" title="Open Video settings and confirm the frame rate">Check settings</span>'}</div>
          <div class="bar"><span class="grip" title="Drag to reorder">⋮⋮</span><span class="n"></span><span class="f"></span>
          <button data-a="up" ${first ? 'disabled' : ''} title="Move earlier">←</button>
          <button data-a="down" ${last ? 'disabled' : ''} title="Move later">→</button>
          <button data-a="del" class="del" title="Remove">✕</button></div>
          <div class="vrow"><button data-a="vset" class="vset">Video settings</button><span>${it.clips.length} clip${it.clips.length > 1 ? 's' : ''} · ${it.store === 'embed' ? 'embedded' : 'sidecar'}${it.compressed ? ' · ' + cmpLine(it) : ''}</span></div>`;
        el.querySelector('img').src = it.thumb;
        el.querySelector('.vbadge').textContent = `▶ ${fmtDur(it.duration)} · ${it.fps} fps`;
        el.querySelector('.f').textContent = it.name; el.querySelector('.f').title = it.name;
      } else {
        el.className = 'tile';
        el.innerHTML = `<div class="im"><img alt="" draggable="false"></div>
          <div class="bar"><span class="grip" title="Drag to reorder">⋮⋮</span><span class="n"></span><span class="f"></span>
          <button data-a="up" ${first ? 'disabled' : ''} title="Move earlier">←</button>
          <button data-a="down" ${last ? 'disabled' : ''} title="Move later">→</button>
          <button data-a="del" class="del" title="Remove">✕</button></div>`;
        el.querySelector('img').src = it.thumb;
        el.querySelector('.f').textContent = it.name; el.querySelector('.f').title = it.name;
      }
      el.addEventListener('click', e => {
        const a = e.target.dataset && e.target.dataset.a;
        const key = String(it.uid);
        if (a === 'vset') { if (!busy) openVid(it, false); return; }
        if (!a) {
          if (e.target.closest('input,button')) return;
          if (e.shiftKey && anchor !== null && items.some(x => String(x.uid) === anchor)) {
            const ia = items.findIndex(x => String(x.uid) === anchor);
            const [lo, hi] = ia < i ? [ia, i] : [i, ia];
            if (!(e.ctrlKey || e.metaKey)) sel.clear();
            for (let k = lo; k <= hi; k++) sel.add(String(items[k].uid));
          } else if (e.ctrlKey || e.metaKey) {
            if (sel.has(key)) sel.delete(key); else sel.add(key);
            anchor = key;
          } else {
            const only = sel.size === 1 && sel.has(key);
            sel.clear(); if (!only) sel.add(key); anchor = only ? null : key;
          }
          syncSel(); return;
        }
        const multi = sel.has(key) && sel.size > 1;
        if (a === 'del') {
          if (multi) { if (!confirm(`Remove the ${sel.size} selected items?`)) return; const had = selected().some(x => x.kind !== 'sec'); items.splice(0, items.length, ...items.filter(x => !sel.has(String(x.uid)))); sel.clear(); render(); if (had) estimate(); return; }
          items.splice(i, 1);
        }
        if (multi && (a === 'up' || a === 'down')) {
          // move the whole selection one step, keeping gaps between selected items
          const isSel = x => sel.has(String(x.uid));
          if (a === 'up') { for (let k = 1; k < items.length; k++) if (isSel(items[k]) && !isSel(items[k - 1])) [items[k - 1], items[k]] = [items[k], items[k - 1]]; }
          else { for (let k = items.length - 2; k >= 0; k--) if (isSel(items[k]) && !isSel(items[k + 1])) [items[k + 1], items[k]] = [items[k], items[k + 1]]; }
          render(); return;
        }
        if (a === 'up' && i > 0) [items[i - 1], items[i]] = [items[i], items[i - 1]];
        if (a === 'down' && i < items.length - 1) [items[i + 1], items[i]] = [items[i], items[i + 1]];
        render(); if (a === 'del' && it.kind !== 'sec') estimate();
      });
      el.addEventListener('dragstart', e => {
        if (e.target !== el) return;
        dragEl = el;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(it.uid)); // required by Firefox
        const key = String(it.uid);
        if (sel.size > 1 && sel.has(key)) {
          group = [...grid.querySelectorAll('.tile')].filter(t => sel.has(t.dataset.uid));
          const badge = document.createElement('span'); badge.className = 'stack'; badge.textContent = `${group.length} items`;
          el.appendChild(badge); // shows in the drag ghost
          setTimeout(() => { badge.remove(); flip(() => group.forEach(t => { if (t !== el) t.classList.add('carried'); })); el.dataset.count = `${group.length} items`; el.classList.add('dragging', 'multi'); renumber(); }, 0);
        } else {
          if (!sel.has(key)) { sel.clear(); anchor = null; syncSel(); }
          group = null;
          setTimeout(() => el.classList.add('dragging'), 0);
        }
      });
      el.addEventListener('dragend', e => {
        if (!dragEl) return;
        const cancelled = e.dataTransfer.dropEffect === 'none'; // Esc, or released outside the window
        if (!cancelled) {
          const m = byUid();
          items.splice(0, items.length, ...orderTiles().map(t => m.get(t.dataset.uid)));
        }
        dragEl = null; group = null;
        render();
      });
      grid.appendChild(el);
    });
    renumber();
    syncSel();
    const n = imgs().length, nv = media().length - n, s = items.length - n - nv;
    const parts = []; if (n) parts.push(`${n} image${n > 1 ? 's' : ''}`); if (nv) parts.push(`${nv} video${nv > 1 ? 's' : ''}`);
    $('count').textContent = parts.length ? `${parts.join(' and ')}${s ? ` in ${s} section${s > 1 ? 's' : ''}` : ''}` : 'No images or videos yet';
    lockUi();
  }
  function lockUi() {
    const n = media().length;
    $('clearAll').disabled = !items.length || busy;
    $('generate').disabled = !n || busy;
    $('galOpen').disabled = !imgs().length || busy;
    $('addSec').disabled = busy;
    syncDirty();
  }

  // ---------- Unsaved-work warning: images live only in this page until "Generate HTML" ----------
  // Snapshot of what was last generated (order, images, section names, title); anything different counts as unsaved.
  const snap = () => JSON.stringify([$('docTitle').value.trim(), items.map(x => x.kind === 'sec' ? 's:' + x.name : x.kind === 'video' ? `v:${x.uid}:${x.file.size}:${x.fps}:${x.tcStart}:${x.store}:${x.clips.map(c => c.t.toFixed(3) + '=' + c.name).join(',')}` : 'i:' + x.uid)]);
  let genSnap = null;
  const isDirty = () => busy || (items.length > 0 && snap() !== genSnap);
  function syncDirty() { const d = $('dirty'); if (d) d.hidden = !isDirty(); }
  document.addEventListener('input', syncDirty); // title and section-name typing
  window.addEventListener('beforeunload', e => {
    if (!isDirty()) return;
    e.preventDefault(); e.returnValue = ''; // the browser shows its own "Leave site?" dialog
    return '';
  });

  $('addSec').addEventListener('click', () => {
    const k = items.filter(x => x.kind === 'sec').length + 1;
    // first section goes to the top so existing images fall inside it; later ones go to the end
    const entry = { kind: 'sec', uid: ++uidSeq, name: `Section ${k}` };
    if (k === 1) items.unshift(entry); else items.push(entry);
    render();
    const inp = grid.querySelector(`.tile.sec[data-uid="${entry.uid}"] .sec-name`);
    if (inp) { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); inp.focus(); inp.select(); }
  });
  $('clearAll').addEventListener('click', () => { if (confirm('Remove all images, videos and sections?')) { items.length = 0; sel.clear(); render(); estimate(); } });
  $('selClear').addEventListener('click', () => { sel.clear(); anchor = null; syncSel(); });
  grid.addEventListener('click', e => { if (!e.target.closest('.tile') && sel.size) { sel.clear(); anchor = null; syncSel(); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !dragEl && sel.size && !e.target.closest('input,textarea,select')) { sel.clear(); anchor = null; syncSel(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && !e.target.closest('input,textarea,select') && items.length) { e.preventDefault(); items.forEach(x => sel.add(String(x.uid))); syncSel(); }
  });

  // ---------- live drag preview ----------
  grid.addEventListener('dragover', e => {
    if (!dragEl) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    const target = e.target.closest && e.target.closest('.tile');
    if (!target || target === dragEl || animating.has(target) || target.classList.contains('carried')) return;
    const r = target.getBoundingClientRect();
    // section rows span the full width, so decide above/below; image tiles decide left/right
    const after = target.classList.contains('sec') ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    const ref = after ? target.nextSibling : target;
    if (ref === dragEl || ref === dragEl.nextSibling) return;
    flip(() => grid.insertBefore(dragEl, ref));
    renumber();
  });
  grid.addEventListener('drop', e => { if (dragEl) { e.preventDefault(); e.stopPropagation(); } });

  function flip(mutate) {
    const tiles = [...grid.querySelectorAll('.tile')];
    const first = new Map(tiles.map(t => [t, t.getBoundingClientRect()]));
    mutate();
    tiles.forEach(t => {
      if (t === dragEl) return;
      const a = first.get(t), b = t.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) return;
      t.style.transition = 'none';
      t.style.transform = `translate(${dx}px,${dy}px)`;
      t.offsetWidth;
      t.style.transition = 'transform .18s ease';
      t.style.transform = '';
      animating.add(t);
      setTimeout(() => { animating.delete(t); t.style.transition = ''; }, 190);
    });
  }
  function status(s) { $('status').textContent = s; }
