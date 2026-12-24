// Review file: videos. Player with a frame/timecode overlay, clip list, timeline with sprite preview, comment markers,
// in/out range, keyboard control, frame/range/clip/video comments (cards shared with photos), and the video PDF pages.
  // ---------- sources: embedded base64 (taken out of the DOM on load) or a sidecar file next to this HTML ----------
  const vidText = new Map(); // embed id -> {mime, text}; the text is kept only to write it back on save
  document.querySelectorAll('script[type="text/plain"][id^="vid-"]').forEach(s => { vidText.set(s.id, { mime: s.getAttribute('data-mime') || 'video/mp4', text: s.textContent }); s.remove(); });
  function videoParts() {
    const out = [];
    vidText.forEach((v, id) => { out.push(`<script id="${id}" type="text/plain" data-mime="${v.mime}">`, v.text, '</scr' + 'ipt>\n'); });
    return out;
  }
  // base64 -> Blob in 1 MB slices, yielding to the page now and then so a large video doesn't freeze it
  async function b64ToBlob(text, mime) {
    const CH = 1 << 20, parts = [];
    for (let i = 0, n = 0; i < text.length; i += CH, n++) {
      const bin = atob(text.slice(i, i + CH)), u = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
      parts.push(u);
      if (n % 16 === 15) await new Promise(r => setTimeout(r, 0));
    }
    return new Blob(parts, { type: mime });
  }

  // ---------- timecode helpers (non-drop; tcStart is in frames) ----------
  const pad2 = n => String(n).padStart(2, '0');
  function tcOf(it, f) {
    const r = Math.max(1, Math.round(it.fps)), t = Math.max(0, (it.tcStart || 0) + f);
    const ff = t % r, s = Math.floor(t / r);
    return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}:${pad2(ff)}`;
  }
  const frameAt = (it, t) => Math.max(0, Math.min(it.frames - 1, Math.floor(t * it.fps + 1e-3)));
  const timeOf = (it, f) => (f + 0.5) / it.fps;
  const clipIndex = (it, f) => { let c = 0; (it.clips || []).forEach((cl, k) => { if (f >= cl.f) c = k; }); return c; };
  const clipName = (it, k) => (it.clips && it.clips[k] && it.clips[k].name) || `Clip ${k + 1}`;
  const clipRange = (it, k) => [it.clips[k].f, it.clips[k + 1] ? it.clips[k + 1].f - 1 : it.frames - 1];
  const cmtLabel = c => c.type === 'frame' ? `Frame ${c.f}` : c.type === 'range' ? `Frames ${c.f}–${c.f2}` : c.type === 'clip' ? 'Clip note' : 'Video note';
  const VPL = new Map(); // video item -> player state
  let activeVideo = null;

  // ---------- one video block: header, clip list, player, timeline, controls ----------
  function buildVideo(it, i) {
    it.comments = Array.isArray(it.comments) ? it.comments : [];
    it.comments.forEach(c => { c.marks = Array.isArray(c.marks) ? c.marks : []; });
    const el = document.createElement('section');
    el.className = 'vblock'; el.id = 'video-' + (i + 1);
    el.innerHTML = `
      <div class="vhead"><span class="num">#${lab(it, i)}</span><span class="fname"></span><span class="vmeta"></span><span class="vcount"></span></div>
      <div class="vmain">
        <div class="vclips"><div class="vclips-in"></div></div>
        <div class="vright">
          <div class="vstage"><video playsinline preload="auto" draggable="false"></video><canvas class="vmkcv" draggable="false"></canvas><div class="vdraw-hint">Draw mode · strokes go to the comment at this frame</div><div class="vov">Loading video…</div>
            <div class="vmiss" hidden><div class="vmiss-t"></div><button type="button" class="vpick">Choose video file</button><input type="file" accept="video/*" hidden></div></div>
          <div class="vtl"><canvas draggable="false"></canvas><div class="vio" hidden></div><div class="vph"></div>
            <div class="vhover" hidden><div class="hc"><img alt="" draggable="false"><canvas draggable="false"></canvas></div><div class="ht"></div><div class="hn"></div></div></div>
          <div class="vctl">
            <div class="grp"><button data-a="play" title="Play / pause (Space)">Play</button></div>
            <div class="grp"><button data-a="f-1" title="Back one frame (Left, ,)">−1 f</button><button data-a="f+1" title="Forward one frame (Right, .)">+1 f</button><button data-a="s-1" title="Back one second (Shift+Left, J)">−1 s</button><button data-a="s+1" title="Forward one second (Shift+Right)">+1 s</button></div>
            <div class="grp"><button data-a="c-1" title="Previous comment ([)">Prev comment</button><button data-a="c+1" title="Next comment (])">Next comment</button></div>
            <div class="grp"><button data-a="k-1" title="Previous cut (Up)">Prev cut</button><button data-a="k+1" title="Next cut (Down)">Next cut</button></div>
            <div class="grp"><button data-a="in" title="Set In point (I)">In</button><button data-a="out" title="Set Out point (O)">Out</button><button data-a="clear" title="Clear In/Out (Esc)">Clear</button></div>
            <button type="button" class="mk-btn" data-a="draw" title="Draw over the video on this frame (D)">${ICON.pencil}<span class="t">Draw</span></button>
            <span class="spacer"></span>
            <label class="vshow" title="While playing, show each comment's markup briefly on its frame"><input type="checkbox" checked> Show markup while playing</label>
          </div>
          <div class="mk-bar vmk-bar"></div>
          <div class="vkeys"><kbd>Space</kbd> play · <kbd>←</kbd><kbd>→</kbd> frame · <kbd>Shift</kbd>+<kbd>←</kbd><kbd>→</kbd> 1 s · <kbd>J</kbd><kbd>K</kbd><kbd>L</kbd> · <kbd>[</kbd><kbd>]</kbd> comments · <kbd>↑</kbd><kbd>↓</kbd> cuts · <kbd>I</kbd><kbd>O</kbd> in/out · <kbd>C</kbd> frame comment · <kbd>D</kbd> draw · <kbd>Esc</kbd> close the comment editor / stop drawing / clear in/out</div>
        </div>
        <div class="vpanel"><div class="vp-in">
          <div class="vp-head">Comments<span class="vp-n"></span></div>
          <div class="vp-add">
            <button data-a="frame" class="primary" title="Comment on this frame (C)">Frame comment</button>
            <button data-a="range" title="Comment on the In–Out range">Range comment</button>
            <button data-a="clip" title="General note for the current clip">Clip note</button>
            <button data-a="video" title="General note for the whole video">Video note</button>
          </div>
          <div class="vp-list"></div>
        </div></div>
      </div>`;
    el.querySelector('.fname').textContent = it.name;
    el.querySelector('.vmeta').textContent = `${it.w}×${it.h} · ${(+it.fps).toFixed(it.fps % 1 ? 2 : 0)} fps · ${it.frames} frames · ${tcOf(it, it.frames - 1)} last frame${it.sidecar ? ' · sidecar file' : ''}`;
    pages.appendChild(el);
    const v = el.querySelector('video'), ov = el.querySelector('.vov'), tl = el.querySelector('.vtl'), tcv = tl.querySelector('canvas');
    const P = { it, i, el, v, cur: 0, inF: null, outF: null, ready: false, markers: [], hoverCmt: null, lastDraw: -1, sel: null, editing: null, drawing: false, showPlaying: true, hold: null };
    VPL.set(it, P);
    if (!activeVideo) activeVideo = P;
    el.addEventListener('pointerdown', () => { activeVideo = P; document.querySelectorAll('.vblock.active').forEach(x => x.classList.remove('active')); el.classList.add('active'); }, true);

    // -- source
    const miss = el.querySelector('.vmiss');
    const useUrl = url => { miss.hidden = true; miss.classList.remove('soft'); const f = P.cur; v.src = url; v.load(); if (f) v.currentTime = timeOf(it, f); };
    v.addEventListener('error', () => {
      if (!it.sidecar) { ov.textContent = 'This browser cannot play this video'; return; }
      miss.querySelector('.vmiss-t').textContent = `Video file not found next to this HTML: ${it.sidecar}`;
      miss.hidden = false; ov.textContent = 'No video';
    });
    miss.querySelector('.vpick').addEventListener('click', () => miss.querySelector('input').click());
    miss.querySelector('input').addEventListener('change', e => { const f = e.target.files[0]; if (f) useUrl(URL.createObjectURL(f)); e.target.value = ''; });
    if (it.embed) {
      const src = vidText.get(it.embed);
      if (!src) { ov.textContent = 'Embedded video data is missing'; }
      else b64ToBlob(src.text, src.mime).then(b => useUrl(URL.createObjectURL(b))).catch(() => { ov.textContent = 'Could not decode the embedded video'; });
    } else if (it.sidecar) useUrl(encodeURI(it.sidecar));
    v.poster = it.poster || '';

    // -- overlay: timecode · frame · clip, refreshed per presented frame when the browser supports it
    const setFrame = f => { P.cur = f; paintOverlay(); paintPlayhead(); syncClips(); P.paintMarkup(); P.syncAt(); };
    // While a keyboard seek is pending, frames and 'seeked' events from older seeks must not move the counter
    // backwards (holding the arrow key fires seeks faster than the decoder lands them).
    P.pending = null;
    const fromMedia = t => { if (P.pending !== null) { if (Math.abs(t - P.pending) > 0.5 / it.fps) return; P.pending = null; } setFrame(frameAt(it, t)); };
    function paintOverlay() {
      const f = P.cur;
      ov.innerHTML = `<b>${tcOf(it, f)}</b> · frame ${f} · ${clipName(it, clipIndex(it, f))}${P.inF !== null || P.outF !== null ? ` · in ${P.inF === null ? '–' : P.inF} out ${P.outF === null ? '–' : P.outF}` : ''}`;
    }
    if (v.requestVideoFrameCallback) {
      const loop = (now, md) => { fromMedia(md.mediaTime); v.requestVideoFrameCallback(loop); };
      v.requestVideoFrameCallback(loop);
    } else {
      let raf = 0; const tick = () => { fromMedia(v.currentTime); if (!v.paused && !v.ended) raf = requestAnimationFrame(tick); };
      v.addEventListener('play', () => { cancelAnimationFrame(raf); tick(); });
    }
    v.addEventListener('seeked', () => fromMedia(v.currentTime));
    v.addEventListener('pause', () => { fromMedia(v.currentTime); syncPlayBtn(); });
    v.addEventListener('play', () => { P.pending = null; P.setDrawing(false); syncPlayBtn(); }); v.addEventListener('ended', syncPlayBtn);
    v.addEventListener('loadeddata', () => {
      P.ready = true; setFrame(frameAt(it, v.currentTime)); layoutCv();
      v.removeAttribute('poster'); // the poster is only a placeholder while loading; from here on show the real current frame
      // A sidecar file opened from disk plays, but browsers refuse to read its pixels (tainted canvas), so frame stills
      // cannot be captured until the same file is chosen through the picker (that gives a readable blob URL).
      P.tainted = false;
      try { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(v, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); } catch (e) { P.tainted = true; }
      if (P.tainted) { miss.classList.add('soft'); miss.querySelector('.vmiss-t').textContent = 'This video is a separate file. To capture frames for comments, choose the file once:'; miss.hidden = false; }
    });
    function syncPlayBtn() { el.querySelector('[data-a=play]').textContent = v.paused || v.ended ? 'Play' : 'Pause'; }

    // -- transport
    P.seek = f => { f = Math.max(0, Math.min(it.frames - 1, Math.round(f))); if (!v.paused) v.pause(); v.playbackRate = 1; P.pending = timeOf(it, f); v.currentTime = P.pending; P.cur = f; paintOverlay(); paintPlayhead(); syncClips(); P.paintMarkup(); P.syncAt(); };
    P.toggle = () => { if (v.paused || v.ended) { P.pending = null; v.playbackRate = 1; v.play().catch(() => {}); } else v.pause(); };
    P.faster = () => { if (v.paused || v.ended) { P.pending = null; v.playbackRate = 1; v.play().catch(() => {}); } else v.playbackRate = Math.min(8, v.playbackRate * 2); };
    const fr = () => it.comments.filter(c => c.type === 'frame' || c.type === 'range').sort((a, b) => a.f - b.f);
    P.nextCmt = d => { const l = fr(); const c = d > 0 ? l.find(x => x.f > P.cur) : [...l].reverse().find(x => x.f < P.cur); if (c) P.seek(c.f); };
    P.nextCut = d => { const cs = it.clips.map(c => c.f); const f = d > 0 ? cs.find(x => x > P.cur) : [...cs].reverse().find(x => x < P.cur); if (f !== undefined) P.seek(f); else if (d > 0) P.seek(it.frames - 1); };
    P.setIn = () => { P.inF = P.cur; if (P.outF !== null && P.outF < P.inF) P.outF = null; paintIO(); paintOverlay(); };
    P.setOut = () => { P.outF = P.cur; if (P.inF !== null && P.inF > P.outF) P.inF = null; paintIO(); paintOverlay(); };
    P.clearIO = () => { P.inF = P.outF = null; paintIO(); paintOverlay(); };
    const io = tl.querySelector('.vio');
    function paintIO() {
      if (P.inF === null && P.outF === null) { io.hidden = true; return; }
      const a = P.inF === null ? 0 : P.inF, b = P.outF === null ? it.frames - 1 : P.outF;
      io.hidden = false; io.style.left = (a / it.frames * 100) + '%'; io.style.width = (Math.max(1, b - a + 1) / it.frames * 100) + '%';
    }
    const onCtl = e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'play') P.toggle(); else if (a === 'draw') P.setDrawing(!P.drawing); else if (a === 'f-1') P.seek(P.cur - 1); else if (a === 'f+1') P.seek(P.cur + 1);
      else if (a === 's-1') P.seek(P.cur - Math.round(it.fps)); else if (a === 's+1') P.seek(P.cur + Math.round(it.fps));
      else if (a === 'c-1') P.nextCmt(-1); else if (a === 'c+1') P.nextCmt(1); else if (a === 'k-1') P.nextCut(-1); else if (a === 'k+1') P.nextCut(1);
      else if (a === 'in') P.setIn(); else if (a === 'out') P.setOut(); else if (a === 'clear') P.clearIO();
      else if (a === 'frame') addComment(P, 'frame'); else if (a === 'range') addComment(P, 'range'); else if (a === 'clip') addComment(P, 'clip'); else if (a === 'video') addComment(P, 'video');
    };
    el.querySelector('.vctl').addEventListener('click', onCtl);
    el.querySelector('.vp-add').addEventListener('click', onCtl);
    el.querySelector('.vshow input').addEventListener('change', e => { P.showPlaying = e.target.checked; P.hold = null; P.paintMarkup(); });

    // -- timeline: sprite strip, cut lines, playhead, markers, hover preview, pointer scrubbing
    const ph = tl.querySelector('.vph');
    const paintPlayhead = () => { ph.style.left = `calc(${(P.cur + 0.5) / it.frames * 100}% - 1px)`; };
    const strip = new Image(); strip.draggable = false; if (it.strip && it.strip.src) strip.src = it.strip.src;
    // One strip segment per clip (cut to cut), clipped to its x-range so no tile crosses a cut. Tiles come from inside the
    // clip's own time range (skipping ~2 frames after the cut); clips shorter than the sprite step use the clip thumbnail.
    const thumbImgs = new Map();
    const thumbImg = src => { if (!src) return null; let im = thumbImgs.get(src); if (!im) { im = new Image(); im.draggable = false; im.onload = drawStrip; im.src = src; thumbImgs.set(src, im); } return im.complete && im.naturalWidth ? im : null; };
    function drawStrip() {
      const w = tl.clientWidth, h = tl.clientHeight; if (!w) return;
      const dpr = window.devicePixelRatio || 1; tcv.width = Math.round(w * dpr); tcv.height = Math.round(h * dpr);
      const ctx = tcv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = THEME.cssVar('--track', '#dfe3ea'); ctx.fillRect(0, 0, w, h);
      const s = it.strip; if (!s || !strip.complete || !strip.naturalWidth) return;
      const natW = Math.max(24, h * s.tw / s.th), mg = 0.2, fps = +it.fps || 30, clips = (it.clips && it.clips.length) ? it.clips : [{ f: 0, thumb: null }];
      clips.forEach((c, gi) => {
        const f1 = gi + 1 < clips.length ? clips[gi + 1].f : it.frames, x0 = c.f / it.frames * w, x1 = f1 / it.frames * w, t0 = c.f / fps, t1 = f1 / fps, sw = x1 - x0;
        if (sw <= 0) return;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, sw, h); ctx.clip();
        const n = Math.max(1, Math.round(sw / natW)), tileW = sw / n;
        const kLo = Math.ceil((t0 + 2 / fps) / s.step - 1e-6), kHi = Math.min(s.n - 1, Math.floor((t1 - mg) / s.step));
        const useThumb = kLo > kHi || kLo >= s.n, th = useThumb ? thumbImg(c.thumb) : null;
        for (let i = 0; i < n; i++) {
          const x = x0 + i * tileW;
          if (useThumb) { if (th) ctx.drawImage(th, 0, 0, th.naturalWidth, th.naturalHeight, x, 0, tileW, h); else { ctx.fillStyle = THEME.cssVar('--placeholder', '#9aa3b2'); ctx.fillRect(x, 0, tileW, h); } }
          else { const tc = t0 + (i + 0.5) * (t1 - t0) / n, k = Math.max(kLo, Math.min(kHi, Math.round(tc / s.step))); ctx.drawImage(strip, (k % s.cols) * s.tw, Math.floor(k / s.cols) * s.th, s.tw, s.th, x, 0, tileW, h); }
        }
        ctx.restore();
        if (gi) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x0 - 1, 0, 1, h); }
      });
    }
    strip.onload = drawStrip;
    THEME.onChange(() => { if (document.body.contains(tl)) drawStrip(); });
    if (window.ResizeObserver) new ResizeObserver(drawStrip).observe(tl); else window.addEventListener('resize', drawStrip);
    it.clips.slice(1).forEach(c => { const d = document.createElement('div'); d.className = 'vcut'; d.style.left = `calc(${c.f / it.frames * 100}% - 1px)`; tl.appendChild(d); });
    const frameAtX = x => Math.max(0, Math.min(it.frames - 1, Math.floor((x - tl.getBoundingClientRect().left) / tl.clientWidth * it.frames)));
    const hover = tl.querySelector('.vhover'), hImg = hover.querySelector('img'), hCv = hover.querySelector('canvas'), hT = hover.querySelector('.ht'), hN = hover.querySelector('.hn');
    function showHover(x, cmt) {
      const f = cmt ? cmt.f : frameAtX(x);
      hover.hidden = false; hover.style.left = Math.max(100, Math.min(tl.clientWidth - 100, x - tl.getBoundingClientRect().left)) + 'px';
      const hctx = hCv.getContext('2d'); hCv.width = 180; hCv.height = 102; hctx.clearRect(0, 0, 180, 102);
      if (cmt && imgCache.get(cmt)) {
        hImg.hidden = true;
        const im = imgCache.get(cmt), s = Math.min(180 / cmt.w, 102 / cmt.h), dw = cmt.w * s, dh = cmt.h * s, ox = (180 - dw) / 2, oy = (102 - dh) / 2;
        hctx.drawImage(im, ox, oy, dw, dh); hctx.save(); hctx.translate(ox, oy); hctx.scale(s, s); cmt.marks.forEach(m => drawMark(hctx, m)); hctx.restore();
        hT.textContent = cmt.type === 'range' ? `${tcOf(it, cmt.f)} – ${tcOf(it, cmt.f2)}` : `${tcOf(it, f)} · frame ${f}`;
        hN.textContent = (cmt.title || cmt.notes || '').split('\n')[0] || cmtLabel(cmt); hN.hidden = false;
      } else {
        const s = it.strip;
        if (s && strip.naturalWidth) { const idx = Math.min(s.n - 1, Math.floor((f / it.fps) / s.step)); const sc = Math.min(180 / s.tw, 102 / s.th), dw = s.tw * sc, dh = s.th * sc; hctx.drawImage(strip, (idx % s.cols) * s.tw, Math.floor(idx / s.cols) * s.th, s.tw, s.th, (180 - dw) / 2, (102 - dh) / 2, dw, dh); }
        hImg.hidden = true;
        hT.textContent = `${tcOf(it, f)} · frame ${f}`; hN.hidden = true;
      }
    }
    let scrubbing = false;
    tl.addEventListener('pointerdown', e => { if (e.button !== 0) return; const m = e.target.closest('.vmk'); if (m) return; scrubbing = true; tl.setPointerCapture(e.pointerId); P.seek(frameAtX(e.clientX)); showHover(e.clientX, null); });
    tl.addEventListener('pointermove', e => {
      if (scrubbing) { const f = frameAtX(e.clientX); if (f !== P.cur) P.seek(f); showHover(e.clientX, null); return; }
      const m = e.target.closest('.vmk'); showHover(e.clientX, m ? m._cmt : null);
    });
    tl.addEventListener('pointerup', e => { scrubbing = false; try { tl.releasePointerCapture(e.pointerId); } catch (x) {} });
    tl.addEventListener('pointercancel', () => { scrubbing = false; });
    tl.addEventListener('pointerleave', () => { if (!scrubbing) hover.hidden = true; });
    P.paintMarkers = () => {
      tl.querySelectorAll('.vmk,.vrg').forEach(x => x.remove());
      fr().forEach(c => {
        const cls = c.status === 'approved' ? ' ap' : c.status === 'rejected' ? ' dp' : '';
        if (c.type === 'range') { const r = document.createElement('div'); r.className = 'vrg' + cls; r.style.left = (c.f / it.frames * 100) + '%'; r.style.width = (Math.max(1, c.f2 - c.f + 1) / it.frames * 100) + '%'; tl.appendChild(r); }
        const m = document.createElement('div'); m.className = 'vmk' + cls; m.style.left = ((c.f + 0.5) / it.frames * 100) + '%'; m.title = `${tcOf(it, c.f)} · ${cmtLabel(c)}`; m._cmt = c;
        m.addEventListener('click', ev => { ev.stopPropagation(); P.seek(c.f); P.select(c); });
        tl.appendChild(m);
      });
    };

    // -- clip list
    const clipsEl = el.querySelector('.vclips-in');
    P.paintClips = () => {
      clipsEl.innerHTML = '';
      it.clips.forEach((c, k) => {
        const [a, b] = clipRange(it, k), n = it.comments.filter(x => x.clip === k && x.type !== 'video').length;
        const d = document.createElement('div'); d.className = 'vclip'; d.dataset.k = k;
        d.innerHTML = `<img alt="" draggable="false"><div style="min-width:0"><div class="cn"></div><div class="ct"></div><div class="cc"></div></div>`;
        if (c.thumb) d.querySelector('img').src = c.thumb;
        d.querySelector('.cn').textContent = clipName(it, k);
        d.querySelector('.ct').textContent = `${tcOf(it, a)} – ${tcOf(it, b)} · ${b - a + 1} f`;
        d.querySelector('.cc').textContent = n ? `${n} comment${n > 1 ? '' : ''}${n > 1 ? 's' : ''}` : '';
        d.addEventListener('click', () => P.seek(a));
        clipsEl.appendChild(d);
      });
      syncClips();
    };
    function syncClips() { const k = clipIndex(it, P.cur); clipsEl.querySelectorAll('.vclip').forEach(d => d.classList.toggle('cur', +d.dataset.k === k)); }
    P.paintCount = () => { const n = it.comments.length; el.querySelector('.vcount').textContent = n ? `${n} comment${n > 1 ? 's' : ''}` : 'No comments yet'; el.querySelector('.vp-n').textContent = n ? `${n}` : ''; };

    // -- markup over the video: the comments at the current frame (or whose range contains it) are drawn on a canvas
    //    laid exactly over the letterboxed picture. Marks are stored in still-pixel coordinates (c.w × c.h), so they
    //    line up at any player size.
    const stage = el.querySelector('.vstage'), mkcv = el.querySelector('.vmkcv'), mctx = mkcv.getContext('2d');
    const atFrame = f => it.comments.filter(c => (c.type === 'frame' && c.f === f) || (c.type === 'range' && f >= c.f && f <= c.f2));
    const stillDims = () => { const s = Math.min(1, 1600 / it.w); return { w: Math.round(it.w * s), h: Math.round(it.h * s) }; };
    function pictureRect() { // the picture inside the video element (object-fit: contain), relative to the stage
      const sr = stage.getBoundingClientRect(), vr = v.getBoundingClientRect();
      const s = Math.min(vr.width / it.w, vr.height / it.h), pw = it.w * s, ph2 = it.h * s;
      return { x: vr.left - sr.left + (vr.width - pw) / 2, y: vr.top - sr.top + (vr.height - ph2) / 2, w: pw, h: ph2 };
    }
    function layoutCv() {
      const r = pictureRect(); if (!(r.w > 0) || !(r.h > 0)) return;
      const dpr = window.devicePixelRatio || 1;
      mkcv.style.left = r.x + 'px'; mkcv.style.top = r.y + 'px'; mkcv.style.width = r.w + 'px'; mkcv.style.height = r.h + 'px';
      mkcv.width = Math.round(r.w * dpr); mkcv.height = Math.round(r.h * dpr);
      P.paintMarkup();
    }
    if (window.ResizeObserver) new ResizeObserver(layoutCv).observe(v); else window.addEventListener('resize', layoutCv);
    let cur = null, redo = [], redoFor = null; const pendingStrokes = []; // stroke in progress; strokes waiting for their comment to be created
    P.shown = () => { // comments whose markup is visible right now
      if (v.paused || v.ended) return atFrame(P.cur);
      if (!P.showPlaying) return [];
      const now = performance.now(), a = atFrame(P.cur);
      if (a.length) P.hold = { list: a, until: now + 500 };
      return P.hold && P.hold.until > now ? P.hold.list : [];
    };
    P.paintMarkup = () => {
      const dpr = window.devicePixelRatio || 1, W = mkcv.width / dpr; if (!W) return;
      mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mkcv.width, mkcv.height);
      const draw = (marks, w) => { const k = W / (w || it.w); mctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); marks.forEach(m => drawMark(mctx, m)); };
      P.shown().forEach(c => draw(c.marks, c.w));
      if (pendingStrokes.length) draw(pendingStrokes, stillDims().w);
      if (cur) draw([cur], cur._w);
    };
    // drawing: strokes go to the selected comment when it is at this frame, else to the frame comment at this frame,
    // else a new frame comment (or range comment when In/Out are set) is created first
    const bar = el.querySelector('.vmk-bar'), mkBtn = el.querySelector('.mk-btn');
    bar.innerHTML = mkBarHtml('Strokes are saved to the comment at this frame · D or Stop drawing to stop');
    const targetAt = () => (P.sel && atFrame(P.cur).includes(P.sel)) ? P.sel : (it.comments.find(c => c.type === 'frame' && c.f === P.cur) || null);
    let creating = null;
    const ensureTarget = () => {
      const t0 = targetAt(); if (t0) return Promise.resolve(t0);
      if (!creating) creating = addComment(P, (P.inF !== null || P.outF !== null) ? 'range' : 'frame', true).finally(() => { creating = null; });
      return creating;
    };
    P.syncBar = () => {
      const t0 = targetAt(); if (t0 !== redoFor) { redo = []; redoFor = t0; }
      mkBarSync(bar, t0 ? t0.marks.length : 0, redo.length);
      mkBtn.classList.toggle('on', P.drawing);
      mkBtn.innerHTML = P.drawing ? `${ICON.pencil}<span class="t">Stop drawing</span>` : `${ICON.pencil}<span class="t">Draw</span>`;
    };
    P.setDrawing = on => {
      on = !!on; if (on === P.drawing) return;
      if (on && !v.paused && !v.ended) v.pause();
      P.drawing = on; stage.classList.toggle('drawing', on); bar.classList.toggle('show', on); P.syncBar();
      rows.forEach(d => d._refresh());
    };
    const changed = c => { autosave(); const e = entryOf(c); if (e) { e.el._paint(); e.el._refresh(); } P.paintMarkup(); P.syncBar(); };
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      mkBarPick(b);
      const t0 = targetAt();
      if (t0 && b.dataset.act === 'undo' && t0.marks.length) { redo.push(t0.marks.pop()); changed(t0); }
      if (t0 && b.dataset.act === 'redo' && redo.length) { t0.marks.push(redo.pop()); changed(t0); }
      if (t0 && b.dataset.act === 'clear' && t0.marks.length && confirm('Clear all markup on this comment?')) { t0.marks.length = 0; redo.length = 0; changed(t0); }
      P.syncBar();
    });
    mkcv.addEventListener('pointerdown', e => {
      if (!P.drawing || e.button > 0 || cur) return;
      if (!P.ready) return;
      if (P.tainted) { status('To draw, choose the video file first (button under the video)'); return; }
      e.preventDefault(); mkcv.setPointerCapture(e.pointerId);
      const t0 = targetAt(), dims = t0 ? { w: t0.w, h: t0.h } : stillDims();
      const r = mkcv.getBoundingClientRect(), k = dims.w / r.width; // screen px -> still px
      const pt = ev => [r1((ev.clientX - r.left) * k), r1((ev.clientY - r.top) * k)];
      const [x, y] = pt(e);
      cur = { t: tool.t, c: tool.c, w: r1(SIZES[tool.s] * (tool.t === 'hl' ? 3.5 : 1) * k), p: (tool.t === 'pen' || tool.t === 'hl') ? [x, y] : [x, y, x, y] };
      Object.defineProperties(cur, { _pt: { value: pt }, _w: { value: dims.w }, _k: { value: k } }); // non-enumerable: not saved
      ensureTarget().catch(() => {}); // capture the still now so the comment is ready when the stroke ends
      P.paintMarkup();
    });
    mkcv.addEventListener('pointermove', e => {
      if (!cur) return;
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e], minD = cur._k * 1.5;
      for (const ev of evs) {
        const [x, y] = cur._pt(ev);
        if (cur.t === 'pen' || cur.t === 'hl') { const n = cur.p.length; if (Math.hypot(x - cur.p[n - 2], y - cur.p[n - 1]) >= minD) cur.p.push(x, y); }
        else { cur.p[2] = x; cur.p[3] = y; }
      }
      P.paintMarkup();
    });
    const endStroke = async () => {
      if (!cur) return;
      const m = cur; cur = null;
      const p = m.p, tiny = (m.t === 'arrow' || m.t === 'box') && Math.hypot(p[2] - p[0], p[3] - p[1]) < 4;
      if (tiny) { P.paintMarkup(); return; }
      const stroke = { t: m.t, c: m.c, w: m.w, p: m.p }, drawnW = m._w;
      pendingStrokes.push(stroke); P.paintMarkup();
      let t0 = null; try { t0 = await ensureTarget(); } catch (x) { t0 = null; }
      pendingStrokes.splice(pendingStrokes.indexOf(stroke), 1);
      if (!t0) { P.paintMarkup(); return; }
      if (t0.w && t0.w !== drawnW) { const q = t0.w / drawnW; stroke.p = stroke.p.map(n => r1(n * q)); stroke.w = r1(stroke.w * q); }
      t0.marks.push(stroke); if (redoFor === t0) redo.length = 0;
      changed(t0);
    };
    mkcv.addEventListener('pointerup', endStroke);
    mkcv.addEventListener('pointercancel', endStroke);
    mkcv.addEventListener('dragstart', e => e.preventDefault());

    // -- comment panel: one row per comment. Click a row: it is selected and shows its note read-only (caption, notes,
    //    status) with an Edit button; Edit opens the form (caption, notes, Approve/Disapprove, Draw, Delete) with Done.
    //    One comment is in edit mode at a time; a new comment opens in edit mode.
    const plist = el.querySelector('.vp-list'), rows = new Map(); // comment -> row element
    const panelSort = () => [...it.comments].sort((a, b) => {
      const ka = a.type === 'video' ? -1 : a.f, kb = b.type === 'video' ? -1 : b.f; if (ka !== kb) return ka - kb;
      const o = x => x.type === 'clip' ? 0 : x.type === 'range' ? 1 : 2; return o(a) - o(b);
    });
    const goTo = c => { if (c.type === 'frame' || c.type === 'range') P.seek(c.f); else if (c.type === 'clip') P.seek(clipRange(it, c.clip)[0]); };
    const rowFor = c => {
      const d = document.createElement('div'); d.className = 'vp-c';
      d.innerHTML = `<div class="vp-row"><span class="dot"></span><span class="vp-tc"></span><span class="vp-kind"></span><span class="vp-mk" title="Markup strokes">${ICON.pencil}<span></span></span></div><div class="vp-line"></div>
        <div class="vp-view"><div class="vp-vcap"></div><div class="vp-vnotes"></div><div class="vp-vst"></div>
          <div class="vp-vbtns"><button type="button" class="vp-ed primary" title="Edit this comment">Edit</button><button type="button" class="vp-go">Go to frame</button></div></div>
        <div class="vp-edit"><input class="vp-cap" placeholder="Caption"><textarea class="vp-notes" placeholder="Notes"></textarea>
          <div class="vp-btns"><span class="rv"><button type="button" class="ap" title="Approve">Approve</button><button type="button" class="dp" title="Disapprove (greys it out)">Disapprove</button></span><button type="button" class="vp-draw" title="Draw over the video on this frame (D)">Draw</button><button type="button" class="vp-del" title="Delete this comment">Delete</button><button type="button" class="vp-done primary" title="Close the editor (Esc)">Done</button></div>
          <div class="vp-hint"></div></div>`;
      const cap = d.querySelector('.vp-cap'), notes = d.querySelector('.vp-notes');
      d._refresh = () => {
        d.querySelector('.vp-tc').textContent = c.type === 'frame' ? tcOf(it, c.f) : c.type === 'range' ? `${tcOf(it, c.f)} – ${tcOf(it, c.f2)}` : c.type === 'clip' ? clipName(it, c.clip) : 'Whole video';
        d.querySelector('.vp-kind').textContent = c.type === 'frame' ? `frame ${c.f}` : c.type === 'range' ? `frames ${c.f}–${c.f2}` : c.type === 'clip' ? 'clip note' : 'video note';
        const line = (c.title || '').trim() || (c.notes || '').trim().split('\n')[0] || '';
        d.querySelector('.vp-line').textContent = line || 'No notes yet'; d.querySelector('.vp-line').classList.toggle('empty', !line);
        d.querySelector('.vp-mk').classList.toggle('show', c.marks.length > 0); d.querySelector('.vp-mk span').textContent = c.marks.length;
        d.classList.toggle('st-approved', c.status === 'approved'); d.classList.toggle('st-rejected', c.status === 'rejected');
        // read-only view
        const vc = d.querySelector('.vp-vcap'), vn = d.querySelector('.vp-vnotes');
        vc.textContent = (c.title || '').trim() || 'No caption'; vc.classList.toggle('empty', !(c.title || '').trim());
        vn.textContent = (c.notes || '').trim() || 'No notes'; vn.classList.toggle('empty', !(c.notes || '').trim());
        d.querySelector('.vp-vst').textContent = c.status === 'approved' ? 'Approved' : c.status === 'rejected' ? 'Disapproved' : 'No status';
        d.querySelector('.vp-go').hidden = c.type === 'video';
        d.querySelector('.vp-go').textContent = c.type === 'clip' ? 'Go to clip' : c.type === 'range' ? 'Go to In frame' : 'Go to frame';
        // editor
        d.querySelector('.ap').classList.toggle('on', c.status === 'approved'); d.querySelector('.dp').classList.toggle('on', c.status === 'rejected');
        if (document.activeElement !== cap) cap.value = c.title || '';
        if (document.activeElement !== notes) notes.value = c.notes || '';
        const drawable = c.type === 'frame' || c.type === 'range';
        d.querySelector('.vp-draw').hidden = !drawable;
        d.querySelector('.vp-draw').classList.toggle('on', drawable && P.drawing && P.editing === c);
        d.querySelector('.vp-hint').textContent = drawable ? `Draw (D) on this ${c.type === 'range' ? 'range' : 'frame'} to add markup · ${c.marks.length ? `${c.marks.length} stroke${c.marks.length > 1 ? 's' : ''}` : 'no markup yet'} · Done or Esc closes the editor` : 'Done or Esc closes the editor';
      };
      d.addEventListener('click', ev => {
        if (ev.target.closest('.vp-edit') || ev.target.closest('button')) return;
        goTo(c);
        P.select(c, false);
      });
      d.querySelector('.vp-ed').addEventListener('click', () => { goTo(c); P.edit(c, true); });
      d.querySelector('.vp-go').addEventListener('click', () => goTo(c));
      d.querySelector('.vp-done').addEventListener('click', () => P.doneEdit());
      const card = () => entryOf(c);
      cap.addEventListener('input', () => { c.title = cap.value; const e = card(); if (e) e.el._refresh(); d._refresh(); autosave(); });
      notes.addEventListener('input', () => { c.notes = notes.value; const e = card(); if (e) e.el._refresh(); d._refresh(); autosave(); });
      // Esc inside a field: leave the field and close the editor
      [cap, notes].forEach(f => f.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); f.blur(); P.doneEdit(); } }));
      d.querySelector('.ap').addEventListener('click', () => { c.status = c.status === 'approved' ? '' : 'approved'; const e = card(); if (e) e.el._apply(); else d._refresh(); autosave(); });
      d.querySelector('.dp').addEventListener('click', () => { c.status = c.status === 'rejected' ? '' : 'rejected'; const e = card(); if (e) e.el._apply(); else d._refresh(); autosave(); });
      d.querySelector('.vp-draw').addEventListener('click', () => { if (!P.drawing) { if (!(c.type === 'range' && P.cur >= c.f && P.cur <= c.f2)) goTo(c); P.setDrawing(true); } else P.setDrawing(false); });
      d.querySelector('.vp-del').addEventListener('click', () => { if (confirm('Delete this comment?')) { if (P.sel === c) P.sel = null; if (P.editing === c) P.editing = null; deleteComment(it, c); } });
      d._refresh();
      return d;
    };
    P.paintPanel = () => {
      plist.innerHTML = ''; rows.clear();
      const list = panelSort();
      if (!list.length) { const em = document.createElement('div'); em.className = 'vp-empty'; em.textContent = 'No comments yet. Pause on a frame and click Frame comment (C), or click Draw (D) and doodle over the video.'; plist.appendChild(em); }
      list.forEach(c => { const d = rowFor(c); rows.set(c, d); plist.appendChild(d); });
      if (P.sel && !rows.has(P.sel)) P.sel = null;
      if (P.editing && !rows.has(P.editing)) P.editing = null;
      P.syncSel(); P.syncAt(); P.syncBar();
    };
    P.syncRows = () => { rows.forEach(d => d._refresh()); P.syncBar(); };
    P.syncSel = () => { rows.forEach((d, c) => { d.classList.toggle('sel', c === P.sel); d.classList.toggle('edit', c === P.editing); }); };
    P.syncAt = () => { const a = atFrame(P.cur); rows.forEach((d, c) => d.classList.toggle('at', a.includes(c))); };
    // select: read-only view (closes any open editor); edit: the form; doneEdit: back to the read-only view
    P.select = (c, focus) => {
      P.sel = c || null; if (P.editing !== P.sel) P.editing = null;
      P.syncSel(); P.syncBar();
      const d = c ? rows.get(c) : null; if (!d) return;
      d.scrollIntoView({ block: 'nearest' });
      if (focus) d.querySelector('.vp-ed').focus({ preventScroll: true });
    };
    P.edit = (c, focus) => {
      if (!c || !rows.has(c)) return;
      P.sel = c; P.editing = c; P.syncSel(); P.syncBar(); rows.forEach(d => d._refresh());
      const d = rows.get(c); d.scrollIntoView({ block: 'nearest' });
      if (focus) d.querySelector('.vp-cap').focus({ preventScroll: true });
    };
    P.doneEdit = () => {
      if (!P.editing) return false;
      const d = rows.get(P.editing); P.editing = null;
      if (P.drawing) P.setDrawing(false);
      P.syncSel(); P.syncBar(); rows.forEach(x => x._refresh());
      if (d) { if (d.contains(document.activeElement)) document.activeElement.blur(); d.scrollIntoView({ block: 'nearest' }); }
      return true;
    };

    P.paintClips(); P.paintCount(); paintPlayhead(); paintOverlay(); P.syncBar();
    renderComments(P);
  }

  // ---------- comment cards: inserted after the video block under sub-headings (whole video, then each clip) ----------
  const sortCmts = it => [...it.comments].sort((a, b) => {
    const ka = a.type === 'video' ? -1 : a.clip, kb = b.type === 'video' ? -1 : b.clip; if (ka !== kb) return ka - kb;
    const ta = a.type === 'clip' ? -1 : a.f, tb = b.type === 'clip' ? -1 : b.f; return ta - tb;
  });
  function cmtEntry(it, i, c) {
    const cn = clipName(it, c.clip || 0), tc = tcOf(it, c.f || 0);
    const num = c.type === 'frame' ? tc : c.type === 'range' ? `${tc} – ${tcOf(it, c.f2)}` : c.type === 'clip' ? cn : 'Whole video';
    const meta = c.type === 'frame' ? `${it.name} · ${cn} · ${tc} · frame ${c.f}` : c.type === 'range' ? `${it.name} · ${cn} · ${tc} – ${tcOf(it, c.f2)} · frames ${c.f}–${c.f2}` : c.type === 'clip' ? `${it.name} · ${cn} · clip note` : `${it.name} · video note`;
    return { it: c, cmt: c, video: it, num, file: c.type === 'video' ? it.name : `${it.name} · ${cn}`, heading: cmtLabel(c), meta };
  }
  function renderComments(P) {
    const it = P.it, i = P.i;
    document.querySelectorAll('.page.cmt,.sec-sub').forEach(x => { if (x._vid === it) x.remove(); });
    let after = P.el, lastKey = null;
    sortCmts(it).forEach(c => {
      const key = c.type === 'video' ? -1 : c.clip;
      if (key !== lastKey) {
        const h = document.createElement('div'); h.className = 'sec-sub'; h._vid = it;
        if (key < 0) h.innerHTML = `<b>#${lab(it, i)}</b> Whole video`;
        else { const [a, b] = clipRange(it, key); h.innerHTML = `<img alt="" draggable="false"><b>#${lab(it, i)}</b> <span></span>`; if (it.clips[key] && it.clips[key].thumb) h.querySelector('img').src = it.clips[key].thumb; h.querySelector('span').textContent = `${clipName(it, key)} · ${tcOf(it, a)} – ${tcOf(it, b)}`; }
        after.after(h); after = h; lastKey = key;
      }
      const card = makeCard(cmtEntry(it, i, c)); card._vid = it;
      after.after(card); after = card;
    });
    P.paintMarkers(); P.paintClips(); P.paintCount(); P.paintPanel(); P.paintMarkup();
  }
  // called from a card's refresh (status/notes changed): markers, counts and panel rows follow
  function videoCardChanged(it) { const P = VPL.get(it); if (P) { P.paintMarkers(); P.paintCount(); P.syncRows(); P.paintMarkup(); } }
  function showInVideo(e, scrollAndFocus) {
    const P = VPL.get(e.video); if (!P || !e.cmt) return;
    const c = e.cmt;
    if (c.type === 'frame' || c.type === 'range') P.seek(c.f); else if (c.type === 'clip') P.seek(clipRange(e.video, c.clip)[0]);
    activeVideo = P;
    P.select(c, false);
    if (scrollAndFocus) P.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function deleteComment(it, c) {
    it.comments = it.comments.filter(x => x !== c); picked.delete(c);
    const P = VPL.get(it); if (P) renderComments(P);
    reindex(); autosave();
  }
  // grab the current frame as a JPEG still (no markup baked in; markup stays editable)
  async function captureStill(P) {
    const it = P.it, v = P.v;
    if (!P.ready) throw new Error('The video has not loaded yet');
    if (P.tainted) throw new Error('choose the video file first (button under the video)');
    v.pause();
    const want = timeOf(it, P.cur);
    if (v.seeking || Math.abs(v.currentTime - want) > 1e-4) { // land exactly on the frame, then wait for the seek to finish
      await new Promise(r => { const d = () => { v.removeEventListener('seeked', d); r(); }; v.addEventListener('seeked', d); v.currentTime = want; setTimeout(d, 2000); });
    }
    await new Promise(r => requestAnimationFrame(() => r()));
    const s = Math.min(1, 1600 / it.w), w = Math.round(it.w * s), h = Math.round(it.h * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h);
    return { src: c.toDataURL('image/jpeg', 0.82), w, h };
  }
  const imgDims = src => new Promise(res => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth || 320, h: im.naturalHeight || 180 }); im.onerror = () => res({ w: 320, h: 180 }); im.src = src; });
  // Adds a comment at the current frame (or In–Out range / clip / whole video), opens it in the panel editor and, unless
  // it was created by drawing (fromDraw), focuses its caption. Returns the comment, or null if nothing was added.
  let addingCmt = false;
  async function addComment(P, type, fromDraw) {
    if (addingCmt) return null; addingCmt = true;
    const it = P.it;
    try {
      const c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, f: P.cur, clip: clipIndex(it, P.cur), marks: [], title: '', notes: '', status: '' };
      if (type === 'range') {
        if (P.inF === null && P.outF === null) { status('Set In and Out first (I and O keys)'); return null; }
        c.f = P.inF === null ? 0 : P.inF; c.f2 = P.outF === null ? it.frames - 1 : P.outF; if (c.f2 < c.f) [c.f, c.f2] = [c.f2, c.f];
        c.clip = clipIndex(it, c.f);
        if (!(fromDraw && P.cur >= c.f && P.cur <= c.f2)) P.seek(c.f); // when drawing inside the range, the still is the frame being drawn on
      }
      if (type === 'frame' || type === 'range') { status('Capturing frame...'); Object.assign(c, await captureStill(P)); }
      else if (type === 'clip') { c.f = clipRange(it, c.clip)[0]; const src = (it.clips[c.clip] && it.clips[c.clip].thumb) || it.poster; Object.assign(c, { src }, await imgDims(src)); }
      else { c.f = 0; c.clip = 0; const src = it.poster; Object.assign(c, { src }, await imgDims(src)); }
      it.comments.push(c);
      renderComments(P); reindex(); autosave();
      P.edit(c, !fromDraw); // a new comment opens in edit mode
      status('Comment added', true);
      return c;
    } catch (e) { console.error(e); status('Could not add the comment: ' + e.message); return null; }
    finally { addingCmt = false; }
  }

  // ---------- keys (when no modal is open and nothing is being typed) ----------
  document.addEventListener('keydown', e => {
    const P = activeVideo; if (!P || edOpen() || lbOpen()) return;
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (e.target.closest && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return; // let the focused button act
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, it = P.it, fps = Math.round(it.fps);
    let done = true;
    if (k === ' ') P.toggle();
    else if (k === 'ArrowRight' || k === '.') P.seek(P.cur + (e.shiftKey && k === 'ArrowRight' ? fps : 1));
    else if (k === 'ArrowLeft' || k === ',') P.seek(P.cur - (e.shiftKey && k === 'ArrowLeft' ? fps : 1));
    else if (k === 'j' || k === 'J') P.seek(P.cur - fps);
    else if (k === 'k' || k === 'K') P.v.pause();
    else if (k === 'l' || k === 'L') P.faster();
    else if (k === '[') P.nextCmt(-1); else if (k === ']') P.nextCmt(1);
    else if (k === 'ArrowUp') P.nextCut(-1); else if (k === 'ArrowDown') P.nextCut(1);
    else if (k === 'i' || k === 'I') P.setIn(); else if (k === 'o' || k === 'O') P.setOut();
    else if (k === 'c' || k === 'C') addComment(P, 'frame');
    else if (k === 'd' || k === 'D') P.setDrawing(!P.drawing);
    else if (k === 'Escape') { if (P.editing) P.doneEdit(); else if (P.drawing) P.setDrawing(false); else if (P.inF === null && P.outF === null) done = false; else P.clearIO(); }
    else done = false;
    if (done) e.preventDefault();
  });

  // ---------- PDF pages for one video ----------
  function videoHasPdfContent(it, skip) { return (it.comments || []).some(c => !(skip && c.status === 'rejected')); }
  function pdfVideo(doc, ctx, it, i) {
    const { W, H, M, CW, LH, footer, title, gName, newPage, foot, skip, PT } = ctx;
    const cmts = sortCmts(it).filter(c => !(skip && c.status === 'rejected'));
    const eyebrow = [title, gName(it)].filter(Boolean).join('  ·  ');
    const vlabel = `Video ${it.label || i + 1}`;
    const badge = (c, y) => {
      if (c.status !== 'approved' && c.status !== 'rejected') return 0;
      const txt = c.status === 'approved' ? 'APPROVED' : 'DISAPPROVED';
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); const bw = doc.getTextWidth(txt) + 14;
      if (c.status === 'approved') doc.setFillColor(31, 157, 85); else doc.setFillColor(214, 69, 69);
      doc.roundedRect(W - M - bw, y - 2, bw, 16, 3, 3, 'F'); doc.setTextColor(255); doc.text(txt, W - M - bw / 2, y + 9, { align: 'center' });
      return bw;
    };
    const head = (heading, sub, c) => { // returns y after the header
      let y = M;
      if (eyebrow) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...PT.muted); doc.text(doc.splitTextToSize(eyebrow, CW)[0], M, y); y += 16; }
      const bw = c ? badge(c, y) : 0;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(...(c && c.status === 'rejected' ? PT.dim : PT.ink));
      const hl = doc.splitTextToSize(heading, CW - bw - 10); doc.text(hl, M, y + 10); y += hl.length * 17 + 2;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...PT.muted); doc.text(doc.splitTextToSize(sub, CW)[0], M, y + 4); y += 18;
      return y;
    };
    const notesBlock = (y, c, heading) => {
      const lines = (c.notes || '').trim() ? doc.splitTextToSize(c.notes.replace(/\r/g, ''), CW) : [];
      if (!lines.length) return y;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...PT.label); doc.text('Notes', M, y); y += 15;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...PT.ink);
      for (const line of lines) {
        if (y > H - M - footer) {
          foot(); doc.addPage(); y = M + 10;
          doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(...PT.muted); doc.text(`Notes continued — ${heading}`, M, y); y += 18;
          doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...PT.ink);
        }
        doc.text(line, M, y); y += LH;
      }
      return y;
    };
    // 1. contact sheet: every comment of the video in one continuous run, in frame order (video notes first, each clip's
    //    note at the start of its clip), flowing to the next page only when a row no longer fits. Each cell: clip label,
    //    TC/frame or range, the still with its markup and a status border, the note text.
    const cols = W > H ? 4 : 3, gap = 12, cw = (CW - gap * (cols - 1)) / cols, th = cw * it.h / it.w, NL = 9.5, MAXL = 10;
    const cellOf = c => {
      const still = (c.type === 'video' || c.type === 'clip') && c.w && c.h ? { h: cw * c.h / c.w } : { h: th };
      const label = c.type === 'video' ? 'Whole video' : clipName(it, c.clip);
      const when = c.type === 'frame' ? `${tcOf(it, c.f)} · f ${c.f}` : c.type === 'range' ? `${tcOf(it, c.f)} – ${tcOf(it, c.f2)}` : c.type === 'clip' ? `Clip note · ${tcOf(it, clipRange(it, c.clip)[0])} – ${tcOf(it, clipRange(it, c.clip)[1])}` : 'Video note';
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
      const capL = (c.title || '').trim() ? doc.splitTextToSize(c.title.trim(), cw) : [];
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
      let noteL = (c.notes || '').trim() ? doc.splitTextToSize(c.notes.replace(/\r/g, ''), cw) : [];
      const room = Math.max(1, MAXL - capL.length);
      if (noteL.length > room) { noteL = noteL.slice(0, room); noteL[room - 1] = noteL[room - 1].replace(/\s*\S*$/, '') + ' …'; }
      const hgt = 11 + 11 + still.h + 6 + capL.length * NL + noteL.length * NL + (capL.length + noteL.length ? 4 : 0);
      return { c, label, when, capL, noteL, ih: still.h, h: hgt };
    };
    const drawCell = (cell, x, y) => {
      const { c } = cell, grey = c.status === 'rejected';
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...PT.muted); doc.text(doc.splitTextToSize(cell.label, cw)[0], x, y + 8);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...(grey ? PT.dim : PT.ink)); doc.text(doc.splitTextToSize(cell.when, cw)[0], x, y + 19);
      const iy = y + 24;
      doc.addImage(composite(c, grey), 'JPEG', x, iy, cw, cell.ih, undefined, 'FAST');
      if (c.status === 'approved') doc.setDrawColor(31, 157, 85); else if (grey) doc.setDrawColor(214, 69, 69); else doc.setDrawColor(...PT.cell);
      doc.setLineWidth(c.status ? 2 : 0.5); doc.rect(x, iy, cw, cell.ih); doc.setLineWidth(0.2);
      let ty = iy + cell.ih + 6 + 8;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(...(grey ? PT.dim : PT.ink));
      cell.capL.forEach(l => { doc.text(l, x, ty); ty += NL; });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...(grey ? PT.dim : PT.body));
      cell.noteL.forEach(l => { doc.text(l, x, ty); ty += NL; });
    };
    if (cmts.length) {
      newPage();
      const sub = `${it.name} · ${it.frames} frames · ${(+it.fps).toFixed(2)} fps · ${it.clips.length} clip${it.clips.length > 1 ? 's' : ''} · ${cmts.length} comment${cmts.length > 1 ? 's' : ''}`;
      let y = head(`${vlabel} · all comments`, sub, null) + 6;
      const cells = cmts.map(cellOf);
      for (let n = 0; n < cells.length; n += cols) {
        const row = cells.slice(n, n + cols), rh = Math.max(...row.map(x => x.h));
        if (n > 0 && y + rh > H - M - footer) { foot(); doc.addPage(); y = head(`${vlabel} · all comments (continued)`, sub, null) + 6; }
        row.forEach((cell, k) => drawCell(cell, M + k * (cw + gap), y));
        y += rh + gap;
      }
      foot();
    }
    // 2. one page per comment: the still large, the full notes
    cmts.forEach(c => {
      newPage();
      const heading = (c.title || '').trim() || cmtLabel(c);
      const sub2 = c.type === 'range' ? `${it.name} · ${clipName(it, c.clip)} · ${tcOf(it, c.f)} – ${tcOf(it, c.f2)} · frames ${c.f}–${c.f2}` : c.type === 'frame' ? `${it.name} · ${clipName(it, c.clip)} · ${tcOf(it, c.f)} · frame ${c.f}` : c.type === 'clip' ? `${it.name} · ${clipName(it, c.clip)} · ${tcOf(it, clipRange(it, c.clip)[0])} – ${tcOf(it, clipRange(it, c.clip)[1])} · clip note` : `${it.name} · video note`;
      let y = head(heading, sub2, c);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      const lines = (c.notes || '').trim() ? doc.splitTextToSize(c.notes.replace(/\r/g, ''), CW) : [];
      const notesNeed = lines.length ? Math.min(lines.length * LH + 30, (H - y - M - footer) * 0.45) : 0;
      const maxH = H - y - M - footer - notesNeed;
      const cwid = c.w || 16, chgt = c.h || 9;
      const s = Math.min(CW / cwid, maxH / chgt), iw = cwid * s, ih = chgt * s, x = M + (CW - iw) / 2;
      doc.addImage(composite(c, c.status === 'rejected'), 'JPEG', x, y, iw, ih, undefined, 'FAST');
      doc.setDrawColor(...PT.border); doc.rect(x, y, iw, ih);
      y += ih + 18;
      notesBlock(y, c, heading);
      foot();
    });
  }
