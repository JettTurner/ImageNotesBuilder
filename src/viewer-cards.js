// Review file: cards, sections, multi-select and list/grid view.

  const pages = $('pages');
  const groups = data.groups || [];
  const lab = (it, i) => it.label || String(i + 1);
  const THUMB_W = 800; // thumbnail overlay resolution (image px); markup is scaled down onto it
  // R = everything that can be reviewed, in page order: photos and video comments. Each has {it, el, video?, cmt?, num, file}.
  let R = [];
  const entryOf = it => R.find(e => e.it === it) || null;
  const picked = new Set(); let anchor = null; // picked holds the reviewed objects themselves, so indices may shift freely
  function reindex() {
    R = [...pages.querySelectorAll('.page')].map(el => el._entry).filter(Boolean);
    R.forEach((e, k) => { e.el._idx = k; });
    syncPick(); reviewSummary();
  }
  // one card: photos and video comments share the same markup, editor and review flow
  function makeCard(e) {
    const it = e.it;
    it.marks = Array.isArray(it.marks) ? it.marks : [];
    const el = document.createElement('section');
    el.className = 'page' + (e.cmt ? ' cmt' : '');
    el.innerHTML = `
      <input type="checkbox" class="pick" title="Select (Shift-click for a range)">
      <div class="thumb"><span class="stamp"></span><div class="stage"><img alt="" draggable="false"><canvas draggable="false"></canvas></div></div>
      <div class="body">
        <div class="row"><span class="num"></span><span class="fname"></span><span class="mk-n" title="Markup strokes on this image">${ICON.pencil}<span></span></span><span class="open-hint">${ICON.pencil}${e.cmt ? 'Click to open in the player' : 'Click to edit'}</span></div>
        <div class="ttl"></div>
        <div class="prev"></div>
      </div>`;
    const img = el.querySelector('img'); img.src = it.src; img.alt = e.file || it.name || '';
    imgCache.set(it, img);
    el.querySelector('.num').textContent = e.num;
    el.querySelector('.fname').textContent = e.file;
    // thumbnail markup overlay, drawn at reduced resolution
    const cv = el.querySelector('canvas'), s = Math.min(1, THUMB_W / it.w);
    cv.width = Math.round(it.w * s); cv.height = Math.round(it.h * s);
    const cctx = cv.getContext('2d');
    el._paint = () => { cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, cv.width, cv.height); cctx.setTransform(s, 0, 0, s, 0, 0); it.marks.forEach(m => drawMark(cctx, m)); };
    // text, status and markup count on the card
    el._refresh = () => {
      const ttl = el.querySelector('.ttl'), pv = el.querySelector('.prev'), notes = (it.notes || '').trim();
      ttl.textContent = (it.title || '').trim() || e.heading; ttl.classList.toggle('none', !(it.title || '').trim());
      pv.textContent = notes || 'No notes yet'; pv.classList.toggle('empty', !notes);
      el.querySelector('.mk-n').classList.toggle('show', it.marks.length > 0);
      el.querySelector('.mk-n span').textContent = it.marks.length;
      el.classList.toggle('st-approved', it.status === 'approved');
      el.classList.toggle('st-rejected', it.status === 'rejected');
      el.querySelector('.stamp').textContent = it.status === 'approved' ? '✓ Approved' : it.status === 'rejected' ? '✕ Disapproved' : '';
      if (e.video) videoCardChanged(e.video);
    };
    el._apply = () => { el._refresh(); reviewSummary(); if (edIdx === el._idx) edStatus(); };
    el.addEventListener('click', ev => {
      if (ev.target.closest('.pick')) return;
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) { ev.preventDefault(); pickClick(el._idx, ev.shiftKey, true); return; }
      if (e.cmt) { showInVideo(e, true); return; } // video comments are edited in the player, not the modal
      openEd(el._idx);
    });
    el.querySelector('.pick').addEventListener('click', ev => { pickClick(el._idx, ev.shiftKey, true); }); // syncPick() sets .checked from the selection
    el._entry = e; e.el = el;
    el._paint(); el._refresh();
    return el;
  }
  function buildCards() {
    pages.innerHTML = '';
    document.querySelectorAll('.toc').forEach(x => x.remove());
    if (groups.length) {
      $('secPagesWrap').hidden = false;
      const toc = document.createElement('nav'); toc.className = 'toc';
      groups.forEach((g, k) => { const a = document.createElement('a'); a.href = '#sec-' + (k + 1); a.textContent = `${k + 1}. ${g.name}`; toc.appendChild(a); });
      pages.before(toc);
    }
    let lastG = -2;
    data.items.forEach((it, i) => {
      const g = typeof it.g === 'number' ? it.g : -1;
      if (g !== lastG && g >= 0) {
        const count = data.items.filter(x => x.g === g).length;
        const h = document.createElement('div'); h.className = 'sec-head'; h.id = 'sec-' + (g + 1);
        h.innerHTML = `<span class="sn">Section ${g + 1}</span><input placeholder="Section name"><span class="sc">${count} item${count > 1 ? 's' : ''}</span>`;
        const inp = h.querySelector('input'); inp.value = groups[g].name;
        inp.addEventListener('input', () => {
          groups[g].name = inp.value;
          const a = document.querySelector(`.toc a[href="#sec-${g + 1}"]`); if (a) a.textContent = `${g + 1}. ${inp.value || 'Untitled'}`;
          autosave();
        });
        pages.appendChild(h);
      }
      lastG = g;
      if (it.kind === 'video') { buildVideo(it, i); return; }
      pages.appendChild(makeCard({ it, num: `#${lab(it, i)}`, file: it.name, heading: it.name }));
    });
    reindex();
  }

  // ---------- multi-select (review only; nothing here can reorder images) ----------
  // range=true: select everything between the last clicked card and this one; toggle: flip this one
  function pickClick(i, range, toggle) {
    if (!R[i]) return;
    if (range && anchor !== null && R[anchor]) {
      const [lo, hi] = anchor < i ? [anchor, i] : [i, anchor];
      for (let k = lo; k <= hi; k++) picked.add(R[k].it); // Shift adds the whole range (Explorer/Finder style)
    } else if (toggle) {
      picked.has(R[i].it) ? picked.delete(R[i].it) : picked.add(R[i].it);
      anchor = i;
    }
    syncPick();
  }
  function syncPick() {
    for (const it of [...picked]) if (!entryOf(it)) picked.delete(it);
    R.forEach(e => { const on = picked.has(e.it); e.el.classList.toggle('picked', on); e.el.querySelector('.pick').checked = on; });
    $('selBar').classList.toggle('show', picked.size > 0);
    $('selN').textContent = `${picked.size} of ${R.length} selected`;
    $('selAllBtn').textContent = picked.size === R.length && R.length ? 'Deselect all' : 'Select all';
  }
  const clearPick = () => { picked.clear(); anchor = null; syncPick(); };
  const bulk = st => { picked.forEach(it => { it.status = st; const e = entryOf(it); if (e) e.el._apply(); }); autosave(); status(`${picked.size} item${picked.size > 1 ? 's' : ''} ${st === 'approved' ? 'approved' : st === 'rejected' ? 'disapproved' : 'cleared'} ✓`, true); };
  $('bulkAp').addEventListener('click', () => bulk('approved'));
  $('bulkDp').addEventListener('click', () => bulk('rejected'));
  $('bulkClr').addEventListener('click', () => bulk(''));
  $('selNone').addEventListener('click', clearPick);
  $('selAllBtn').addEventListener('click', () => { if (picked.size === R.length) clearPick(); else { R.forEach(e => picked.add(e.it)); syncPick(); } });
  document.addEventListener('keydown', e => {
    if (edOpen() || lbOpen()) return;
    if (e.target.closest && e.target.closest('input:not(.pick),textarea,select,[contenteditable]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); R.forEach(x => picked.add(x.it)); syncPick(); }
    else if (e.key === 'Escape' && picked.size) clearPick();
  });

  // ---------- list / grid view (remembered per browser) ----------
  const mainEl = document.querySelector('main');
  function setView(v) {
    v = [1, 2, 3, 4].includes(+v) ? +v : 1;
    mainEl.classList.toggle('grid', v > 1);
    ['c2', 'c3', 'c4'].forEach(c => mainEl.classList.remove(c)); if (v > 1) mainEl.classList.add('c' + v);
    mainEl.style.setProperty('--cols', v);
    document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('on', +b.dataset.v === v));
    try { localStorage.setItem('image-notes:view', String(v)); } catch (e) {}
  }
  document.querySelectorAll('#viewSeg button').forEach(b => b.addEventListener('click', () => setView(b.dataset.v)));
  let v0 = 1; try { v0 = localStorage.getItem('image-notes:view') || 1; } catch (e) {}
  setView(v0);
  function reviewSummary() {
    const a = R.filter(x => x.it.status === 'approved').length, d = R.filter(x => x.it.status === 'rejected').length;
    const p = R.length - a - d;
    $('review').innerHTML = (a || d) ? `<b class="a">${a} approved</b>·<b class="d">${d} disapproved</b>·<span>${p} to review</span>` : '';
  }
