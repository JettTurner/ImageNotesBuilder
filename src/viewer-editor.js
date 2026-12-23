// Review file: the editor modal (caption, notes, status, markup, full-size preview) and its keys.
  // ---------- Editor modal: click a card to open; ←/→ (or the side buttons) step through the shots; Esc closes ----------
  const edCap = ed.querySelector('.ed-cap'), edNotes = ed.querySelector('.ed-notes'), edPanel = ed.querySelector('.ed-panel');
  const edAp = ed.querySelector('.ap'), edDp = ed.querySelector('.dp');
  let edIdx = -1;
  const edOpen = () => ed.classList.contains('open');
  const edItem = () => R[edIdx] ? R[edIdx].it : undefined;
  const edEntry = () => R[edIdx] || null;
  const edVid = ed.querySelector('.ed-vid');
  function edStatus() {
    const it = edItem(); if (!it) return;
    edAp.classList.toggle('on', it.status === 'approved');
    edDp.classList.toggle('on', it.status === 'rejected');
    ed.classList.toggle('rej', it.status === 'rejected');
  }
  function openEd(k) {
    if (!R.length) return;
    k = Math.max(0, Math.min(R.length - 1, k));
    const e = R[k], it = e.it; edIdx = k;
    mk.load(it);
    const general = !!(e.cmt && (e.cmt.type === 'video' || e.cmt.type === 'clip'));
    if (general) mk.setDrawing(false);
    edMkBtn.hidden = general; // general notes have no frame to draw on
    ed.querySelector('.ed-n').innerHTML = `${e.num.replace(/</g, '&lt;')} <span>· ${k + 1} / ${R.length}</span>`;
    ed.querySelector('.ed-file').textContent = e.cmt ? e.meta : it.name;
    edVid.hidden = !e.cmt;
    edCap.value = it.title || ''; edNotes.value = it.notes || '';
    edStatus();
    if (e.cmt) showInVideo(e, false);
    ed.querySelector('.ed-prev').disabled = photoIdx(k, -1) < 0;
    ed.querySelector('.ed-next').disabled = photoIdx(k, 1) < 0;
    const was = edOpen();
    ed.classList.add('open'); document.body.style.overflow = 'hidden';
    fitEd();
    if (!was || !ed.contains(document.activeElement) || document.activeElement === document.body) edPanel.focus({ preventScroll: true });
  }
  function closeEd() {
    const k = edIdx;
    mk.unload(); ed.classList.remove('open', 'rej'); document.body.style.overflow = '';
    edIdx = -1;
    if (k >= 0 && R[k]) R[k].el.scrollIntoView({ block: 'nearest' }); // land on the card you were editing
  }
  // ←/→ step through photos only; video comments are edited in the player
  const photoIdx = (from, d) => { for (let k = from + d; k >= 0 && k < R.length; k += d) if (!R[k].cmt) return k; return -1; };
  const edStep = d => { const k = photoIdx(edIdx, d); if (k >= 0) openEd(k); };
  edVid.querySelector('.ed-show').addEventListener('click', () => { const e = edEntry(); if (!e || !e.cmt) return; closeEd(); showInVideo(e, true); });
  edVid.querySelector('.ed-del').addEventListener('click', () => { const e = edEntry(); if (!e || !e.cmt) return; if (!confirm('Delete this comment?')) return; closeEd(); deleteComment(e.video, e.cmt); });
  ed.addEventListener('click', e => { if (e.target === ed) closeEd(); }); // click the dark backdrop to close
  ed.querySelector('.ed-close').addEventListener('click', closeEd);
  ed.querySelector('.ed-prev').addEventListener('click', () => edStep(-1));
  ed.querySelector('.ed-next').addEventListener('click', () => edStep(1));
  edCap.addEventListener('input', () => { const it = edItem(); if (!it) return; it.title = edCap.value; R[edIdx].el._refresh(); autosave(); });
  edNotes.addEventListener('input', () => { const it = edItem(); if (!it) return; it.notes = edNotes.value; R[edIdx].el._refresh(); autosave(); });
  edAp.addEventListener('click', () => { const it = edItem(); if (!it) return; it.status = it.status === 'approved' ? '' : 'approved'; R[edIdx].el._apply(); autosave(); });
  edDp.addEventListener('click', () => { const it = edItem(); if (!it) return; it.status = it.status === 'rejected' ? '' : 'rejected'; R[edIdx].el._apply(); autosave(); });
  // click the editor image (when not drawing) for a full-size view
  edImg.addEventListener('click', () => { if (!mk.drawing()) openLb(); });
  // swipe on touch screens (outside drawing mode)
  let sx = null;
  edImgBox.addEventListener('touchstart', e => { sx = mk.drawing() ? null : e.touches[0].clientX; }, { passive: true });
  edImgBox.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) edStep(dx < 0 ? 1 : -1); });

  // ---------- Full-size preview (from the editor) ----------
  const lb = $('lightbox'), lbImg = lb.querySelector('img');
  const lbOpen = () => lb.style.display === 'flex';
  function openLb() {
    const it = edItem(); if (!it) return;
    lbImg.src = it.marks.length ? composite(it) : it.src; lbImg.alt = it.name;
    lb.querySelector('.lb-info').textContent = `${R[edIdx].num} · ${edIdx + 1} / ${R.length}${it.title ? ' · ' + it.title : ''}`;
    lb.style.display = 'flex';
  }
  function closeLb() { lb.style.display = 'none'; lbImg.removeAttribute('src'); edPanel.focus({ preventScroll: true }); }
  lb.addEventListener('click', closeLb);

  document.addEventListener('keydown', e => {
    const k = e.key, typing = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
    if (lbOpen()) {
      if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeLb(); }
      else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); edStep(k === 'ArrowRight' ? 1 : -1); openLb(); }
      return;
    }
    if (!edOpen()) return;
    if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeEd(); return; }
    if (typing) return; // arrows move the caret while typing
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); e.stopImmediatePropagation(); edStep(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); e.stopImmediatePropagation(); edStep(-1); }
    else if (k === 'Home') { e.preventDefault(); const f = photoIdx(-1, 1); if (f >= 0) openEd(f); }
    else if (k === 'End') { e.preventDefault(); const l = photoIdx(R.length, -1); if (l >= 0) openEd(l); }
  }, true);
  titleEl.addEventListener('input', () => { data.title = titleEl.value; document.title = data.title || 'Image Notes'; autosave(); });
