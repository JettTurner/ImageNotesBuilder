// Review file: draw-over markup. Shapes, rendering, composite stills, and the markup tool used in the editor.
  // ---------- Markup (draw over image) ----------
  const ICON = {
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17c3-6 6 2 9-4s5-6 9-2"/></svg>',
    hl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5"/><path d="M9 5h10v10"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="6" width="16" height="12" rx="1.5"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>'
  };
  const COLORS = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#111111', '#ffffff'];
  const COLOR_NAMES = ['Red', 'Yellow', 'Green', 'Blue', 'Black', 'White'];
  const SIZES = [3, 6, 12]; // on-screen px
  const tool = { t: 'pen', c: COLORS[0], s: 1 }; // tool choice is shared across images
  const imgCache = new Map();

  function drawMark(ctx, m) {
    ctx.save();
    ctx.strokeStyle = m.c; ctx.lineWidth = m.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (m.t === 'hl') { ctx.globalAlpha = 0.4; ctx.lineCap = 'butt'; }
    const p = m.p;
    if (m.t === 'pen' || m.t === 'hl') {
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      if (p.length === 2) ctx.lineTo(p[0] + 0.01, p[1]);
      for (let k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]);
      ctx.stroke();
    } else if (m.t === 'box') {
      ctx.strokeRect(Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.abs(p[2] - p[0]), Math.abs(p[3] - p[1]));
    } else if (m.t === 'arrow') {
      const [x1, y1, x2, y2] = p, a = Math.atan2(y2 - y1, x2 - x1);
      const len = Math.hypot(x2 - x1, y2 - y1), head = Math.min(Math.max(m.w * 4, 10), len * 0.6);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * head * 0.5, y2 - Math.sin(a) * head * 0.5); ctx.stroke();
      ctx.fillStyle = m.c; ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
      ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Flatten image + markup into one JPEG (used for the PDF and the full-size view)
  function composite(it, grey) {
    const c = document.createElement('canvas'); c.width = it.w; c.height = it.h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, it.w, it.h);
    ctx.drawImage(imgCache.get(it), 0, 0, it.w, it.h);
    (it.marks || []).forEach(m => drawMark(ctx, m));
    if (grey) { // match the on-screen greyed-out look
      const d = ctx.getImageData(0, 0, it.w, it.h), p = d.data;
      for (let k = 0; k < p.length; k += 4) { const l = 0.299 * p[k] + 0.587 * p[k + 1] + 0.114 * p[k + 2]; const v = 255 - (255 - l) * 0.35; p[k] = p[k + 1] = p[k + 2] = v; }
      ctx.putImageData(d, 0, 0);
    }
    return c.toDataURL('image/jpeg', 0.9);
  }

  // ---------- Markup toolbar (shared by the photo editor and the video player) ----------
  const mkBarHtml = hint => `
      <div class="grp">${[['pen','Pen'],['hl','Highlighter'],['arrow','Arrow'],['box','Box']].map(([k,l]) => `<button type="button" data-tool="${k}" title="${l}">${ICON[k]}<span>${l}</span></button>`).join('')}</div>
      <div class="grp">${COLORS.map((c, k) => `<button type="button" class="sw" data-color="${c}" style="background:${c}" title="${COLOR_NAMES[k]}"></button>`).join('')}</div>
      <div class="grp">${SIZES.map((z, k) => `<button type="button" class="sz" data-size="${k}" title="${['Thin','Medium','Thick'][k]}"><i style="width:${z + 3}px;height:${z + 3}px"></i></button>`).join('')}</div>
      <div class="grp"><button type="button" data-act="undo" title="Undo">${ICON.undo}</button><button type="button" data-act="redo" title="Redo">${ICON.redo}</button><button type="button" data-act="clear" title="Clear all markup">${ICON.trash}<span>Clear</span></button></div>
      <span class="mk-hint">${hint}</span>`;
  // reflects the shared tool choice plus undo/redo/clear availability on one toolbar
  const mkBarSync = (bar, n, nRedo) => {
    bar.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('sel', b.dataset.tool === tool.t));
    bar.querySelectorAll('[data-color]').forEach(b => b.classList.toggle('sel', b.dataset.color === tool.c));
    bar.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('sel', +b.dataset.size === tool.s));
    bar.querySelector('[data-act=undo]').disabled = !n;
    bar.querySelector('[data-act=redo]').disabled = !nRedo;
    bar.querySelector('[data-act=clear]').disabled = !n;
  };
  // the pen/colour/size buttons of a toolbar change the shared tool; returns true when one of them was clicked
  const mkBarPick = b => {
    if (b.dataset.tool) tool.t = b.dataset.tool; else if (b.dataset.color) tool.c = b.dataset.color; else if (b.dataset.size) tool.s = +b.dataset.size; else return false;
    return true;
  };
  const r1 = v => Math.round(v * 10) / 10;

  // ---------- Markup tool (lives in the editor modal; one image at a time) ----------
  const ed = $('editor'), edStage = ed.querySelector('.stage'), edImg = edStage.querySelector('img'), edCv = edStage.querySelector('canvas');
  const edBar = ed.querySelector('.mk-bar'), edMkBtn = ed.querySelector('.mk-btn');
  const mk = (() => {
    let it = null, redo = [], cur = null;
    const ctx = edCv.getContext('2d');
    const paint = () => { ctx.clearRect(0, 0, edCv.width, edCv.height); if (!it) return; it.marks.forEach(m => drawMark(ctx, m)); if (cur) drawMark(ctx, cur); };
    const changed = () => { autosave(); const e = entryOf(it); if (e) { e.el._paint(); e.el._refresh(); } };
    edBar.innerHTML = mkBarHtml('Draw on the image · click Done when finished');
    const sync = () => {
      const n = it ? it.marks.length : 0;
      mkBarSync(edBar, n, redo.length);
      const on = edStage.classList.contains('drawing');
      edMkBtn.classList.toggle('on', on);
      edMkBtn.innerHTML = on ? `${ICON.pencil}<span class="t">Done</span>` : `${ICON.pencil}<span class="t">Mark up</span>${n ? ` <span class="badge">${n}</span>` : ''}`;
    };
    const setDrawing = on => { edStage.classList.toggle('drawing', on); edBar.classList.toggle('show', on); sync(); };
    edMkBtn.addEventListener('click', () => setDrawing(!edStage.classList.contains('drawing')));
    edBar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !it) return;
      mkBarPick(b);
      if (b.dataset.act === 'undo' && it.marks.length) { redo.push(it.marks.pop()); paint(); changed(); }
      if (b.dataset.act === 'redo' && redo.length) { it.marks.push(redo.pop()); paint(); changed(); }
      if (b.dataset.act === 'clear' && it.marks.length && confirm('Clear all markup on this image?')) { it.marks.length = 0; redo.length = 0; paint(); changed(); }
      sync();
    });
    const pt = e => { const r = edCv.getBoundingClientRect(); return [r1((e.clientX - r.left) * it.w / r.width), r1((e.clientY - r.top) * it.h / r.height)]; };
    edCv.addEventListener('pointerdown', e => {
      if (!it || !edStage.classList.contains('drawing') || e.button > 0) return;
      e.preventDefault(); edCv.setPointerCapture(e.pointerId);
      const k = it.w / edCv.getBoundingClientRect().width; // screen px -> image px
      const [x, y] = pt(e);
      const w = r1(SIZES[tool.s] * (tool.t === 'hl' ? 3.5 : 1) * k);
      cur = { t: tool.t, c: tool.c, w, p: (tool.t === 'pen' || tool.t === 'hl') ? [x, y] : [x, y, x, y] };
      paint();
    });
    edCv.addEventListener('pointermove', e => {
      if (!cur) return;
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
      const minD = it.w / edCv.getBoundingClientRect().width * 1.5;
      for (const ev of evs) {
        const [x, y] = pt(ev);
        if (cur.t === 'pen' || cur.t === 'hl') {
          const n = cur.p.length; if (Math.hypot(x - cur.p[n - 2], y - cur.p[n - 1]) >= minD) cur.p.push(x, y);
        } else { cur.p[2] = x; cur.p[3] = y; }
      }
      paint();
    });
    const end = () => {
      if (!cur) return;
      const p = cur.p, tiny = (cur.t === 'arrow' || cur.t === 'box') && Math.hypot(p[2] - p[0], p[3] - p[1]) < 4;
      if (!tiny) { it.marks.push(cur); redo.length = 0; }
      cur = null; paint(); if (!tiny) changed(); sync();
    };
    edCv.addEventListener('pointerup', end);
    edCv.addEventListener('pointercancel', end);
    edCv.addEventListener('dragstart', e => e.preventDefault());
    // load(item): show this image in the editor stage; the drawing mode and tool choice carry over
    const load = x => { it = x; it.marks = Array.isArray(it.marks) ? it.marks : []; redo = []; cur = null; edImg.src = it.src; edImg.alt = it.name; edCv.width = it.w; edCv.height = it.h; paint(); sync(); };
    const unload = () => { it = null; cur = null; redo = []; setDrawing(false); edImg.removeAttribute('src'); ctx.clearRect(0, 0, edCv.width, edCv.height); };
    return { load, unload, sync, setDrawing, drawing: () => edStage.classList.contains('drawing'), busy: () => !!cur };
  })();
  // keep the editor image inside its pane (the pane height changes when the markup bar shows)
  const edImgBox = ed.querySelector('.ed-img');
  const fitEd = () => { edImg.style.maxHeight = Math.max(80, edImgBox.clientHeight - 28) + 'px'; };
  if (window.ResizeObserver) new ResizeObserver(fitEd).observe(edImgBox); else window.addEventListener('resize', fitEd);
