  // ======================================================================
  // Video support: probing, frame-rate estimate, Video settings dialog,
  // clip (cut) detection, timeline sprite, chunked base64 embedding.
  // ======================================================================
  const isVideoFile = f => (f.type || '').startsWith('video/') || /\.(mp4|m4v|webm|mov|mkv|ogv)$/i.test(f.name);
  const EMBED_MAX = 300 * 1024 * 1024;
  const FPS_PRESETS = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
  // The work element lives in the document (tiny, off to the side, never display:none): a detached video element has no
  // rendering pipeline, so after a seek its 'seeked' fires before the new frame is presented and drawImage can copy the
  // frame from the *previous* seek. That is what made every clip thumbnail show the previous clip with hardware decoding.
  const vel = (() => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.style.cssText = 'position:fixed;left:-9999px;top:0;width:4px;height:4px;pointer-events:none;';
    (document.body || document.documentElement).appendChild(v); return v;
  })();
  const hasRVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  const pad2 = n => String(n).padStart(2, '0');
  const tcFmt = (frames, fps) => {
    const r = Math.max(1, Math.round(fps)); frames = Math.max(0, Math.round(frames));
    const f = frames % r, s = Math.floor(frames / r);
    return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}:${pad2(f)}`;
  };
  const tcParse = (str, fps) => {
    const m = /^\s*(\d{1,2}):(\d{1,2}):(\d{1,2})[:;.](\d{1,2})\s*$/.exec(str || ''); if (!m) return null;
    const r = Math.max(1, Math.round(fps)), [h, mi, s, f] = m.slice(1).map(Number);
    if (mi > 59 || s > 59 || f >= r) return null;
    return ((h * 60 + mi) * 60 + s) * r + f;
  };
  const frameOf = (t, fps) => Math.max(0, Math.floor(t * fps + 0.01));
  const timeOfFrame = (f, fps) => (f + 0.5) / fps;
  const fmtDur = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
  const once = (el, ev, ms) => new Promise((res, rej) => {
    let t; const ok = () => { clearTimeout(t); el.removeEventListener(ev, ok); el.removeEventListener('error', bad); res(); };
    const bad = () => { clearTimeout(t); el.removeEventListener(ev, ok); el.removeEventListener('error', bad); rej(new Error('media error')); };
    el.addEventListener(ev, ok); el.addEventListener('error', bad);
    if (ms) t = setTimeout(bad, ms);
  });
  // Seeks and resolves only once the frame at t has actually been presented (requestVideoFrameCallback), so a following
  // drawImage gets that frame and not a stale one. `fps` sets how far a presented frame may sit from t before it counts
  // as stale (the previous position); without rVFC, or if no frame shows up in time, it falls back to 'seeked' alone.
  const nextFrame = (v, ms) => new Promise(res => {
    let h = 0; const to = setTimeout(() => { if (h) v.cancelVideoFrameCallback(h); res(null); }, ms);
    h = v.requestVideoFrameCallback((now, meta) => { clearTimeout(to); res(meta); });
  });
  let rvfcMisses = 0; // browsers that never report presented frames for the hidden element: stop waiting after a few misses
  async function seekTo(v, t, fps) {
    t = Math.max(0, Math.min(t, (v.duration || t) - 0.0005));
    if (Math.abs(v.currentTime - t) < 1e-4 && v.readyState >= 2) return;
    const fr = 1 / (fps > 0 ? fps : 25);
    const presented = hasRVFC && rvfcMisses < 4 ? nextFrame(v, 800) : null;
    v.currentTime = t; await once(v, 'seeked', 8000);
    if (!presented) return;
    // the frame shown for time t starts at most one frame before t; anything earlier (or later) is a leftover
    const fresh = m => m && m.mediaTime > t - 1.25 * fr && m.mediaTime < t + 0.75 * fr;
    let m = await presented;
    if (!m) { rvfcMisses++; return; } rvfcMisses = 0;
    for (let i = 0; m && !fresh(m) && i < 3; i++) m = await nextFrame(v, 400);
  }
  function grab(v, w, h, fmt, q) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    return fmt ? c.toDataURL(fmt, q) : c;
  }
  const UNPLAYABLE = "can't play in this browser (e.g. MOV/ProRes, most HEVC); export as MP4 (H.264) or WebM";

  // Loads the video, checks it decodes, grabs a poster and a tile thumbnail, and estimates the frame rate.
  async function probeVideo(file) {
    const url = URL.createObjectURL(file), v = vel;
    v.src = url;
    try {
      await once(v, 'loadeddata', 20000);
      if (!v.videoWidth || !v.videoHeight || !isFinite(v.duration) || v.duration <= 0) throw new Error('bad');
      const dur = v.duration;
      await seekTo(v, Math.min(0.5, dur / 10));
      const pw = Math.min(1280, v.videoWidth), ph = Math.round(pw * v.videoHeight / v.videoWidth);
      const poster = grab(v, pw, ph, 'image/jpeg', 0.8);
      // a blank black frame is also what a broken decoder gives us: make sure something was drawn
      const px = grab(v, 16, 9).getContext('2d').getImageData(0, 0, 16, 9).data;
      let nz = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 0) nz++;
      if (!nz) { await seekTo(v, Math.min(2, dur / 2)); const p2 = grab(v, 16, 9).getContext('2d').getImageData(0, 0, 16, 9).data; for (let i = 0; i < p2.length; i += 4) if (p2[i] + p2[i + 1] + p2[i + 2] > 0) nz++; if (!nz) throw new Error('bad'); }
      const thumb = grab(v, 360, Math.round(360 * v.videoHeight / v.videoWidth), 'image/jpeg', 0.8);
      const est = await estimateFps(v);
      return { url, w: v.videoWidth, h: v.videoHeight, duration: dur, poster, thumb, fpsEst: est.fps, fpsSnapped: est.snapped };
    } catch (e) {
      URL.revokeObjectURL(url); v.removeAttribute('src'); v.load();
      throw new Error(`${file.name}: ${UNPLAYABLE}`);
    }
  }
  // Plays ~1.2 s muted and measures presentation-time gaps between frames; the lower-quartile gap gives the frame interval.
  async function estimateFps(v) {
    if (!hasRVFC) return { fps: 25, snapped: false, unknown: true };
    await seekTo(v, 0);
    const times = [];
    await new Promise(resolve => {
      let done = false; const stop = () => { if (done) return; done = true; v.pause(); resolve(); };
      const tick = (now, meta) => { if (done) return; times.push(meta.mediaTime); if (times.length >= 48 || meta.mediaTime > 1.4) stop(); else v.requestVideoFrameCallback(tick); };
      v.requestVideoFrameCallback(tick);
      v.play().catch(() => stop());
      setTimeout(stop, 3000);
    });
    const gaps = []; for (let i = 1; i < times.length; i++) { const d = times[i] - times[i - 1]; if (d > 0.002) gaps.push(d); }
    if (gaps.length < 4) return { fps: 25, snapped: false, unknown: true };
    gaps.sort((a, b) => a - b);
    const g = gaps[Math.floor(gaps.length * 0.25)];
    const raw = 1 / g;
    let best = null; for (const p of FPS_PRESETS) if (Math.abs(p - raw) / p < 0.03 && (!best || Math.abs(p - raw) < Math.abs(best - raw))) best = p;
    return { fps: best || Math.round(raw * 1000) / 1000, snapped: !!best, raw };
  }

  // ---- cut detection + timeline sprite ----
  function frameSig(v) {
    const d = grab(v, 64, 36).getContext('2d').getImageData(0, 0, 64, 36).data;
    const hist = new Float32Array(512); let luma = 0;
    for (let i = 0; i < d.length; i += 4) {
      hist[((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5)]++;
      luma += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }
    const n = d.length / 4; for (let i = 0; i < 512; i++) hist[i] /= n;
    return { hist, luma: luma / n };
  }
  function sigDiff(a, b) {
    let s = 0; for (let i = 0; i < 512; i++) s += Math.abs(a.hist[i] - b.hist[i]);
    return s / 2 + Math.abs(a.luma - b.luma) / 255;
  }
  // Returns {cuts:[frame...], strip:{src,n,cols,tw,th,step}}. Pass 1 samples every ~fps/6 frames and builds the sprite;
  // pass 2 binary-searches each candidate down to the first frame of the new shot and drops gradual changes.
  async function scanVideo(it, onProgress, detect) {
    const v = vel; if (v.src !== it.url) { v.src = it.url; await once(v, 'loadeddata', 20000); }
    v.pause();
    const fps = it.fps, dur = it.duration, total = Math.max(1, Math.round(dur * fps));
    const step = Math.max(1, Math.round(fps / 6));
    const n = Math.min(240, Math.max(1, Math.ceil(dur / 0.5)));
    const th = 72, tw = Math.max(40, Math.round(th * it.w / it.h)), cols = Math.max(1, Math.floor(2048 / tw)), rows = Math.ceil(n / cols);
    const sc = document.createElement('canvas'); sc.width = cols * tw; sc.height = rows * th; const sctx = sc.getContext('2d');
    sctx.fillStyle = '#000'; sctx.fillRect(0, 0, sc.width, sc.height);
    const sstep = dur / n; let nextS = 0, sidx = 0;
    const samples = []; const cand = []; const recent = [];
    let prev = null; let k = 0;
    for (let f = 0; f < total; f += step) {
      await seekTo(v, timeOfFrame(f, fps), fps);
      while (sidx < n && timeOfFrame(f, fps) >= nextS - 1e-6) { sctx.drawImage(v, (sidx % cols) * tw, Math.floor(sidx / cols) * th, tw, th); sidx++; nextS = sidx * sstep; }
      if (detect) {
        const sig = frameSig(v);
        if (prev) {
          const d = sigDiff(prev.sig, sig);
          const med = recent.length ? [...recent].sort((a, b) => a - b)[Math.floor(recent.length / 2)] : 0;
          if (d > 0.28 && d > Math.max(0.06, med) * 3) cand.push({ a: prev.f, b: f, d });
          recent.push(d); if (recent.length > 12) recent.shift();
        }
        prev = { f, sig };
      }
      if ((k++ & 3) === 0) onProgress(f / total * (detect ? 0.75 : 1), 'Scanning frames');
    }
    while (sidx < n) { sctx.drawImage(v, (sidx % cols) * tw, Math.floor(sidx / cols) * th, tw, th); sidx++; }
    const strip = { src: sc.toDataURL('image/jpeg', 0.7), n, cols, tw, th, step: sstep };
    const cuts = [];
    if (detect) {
      const sigAt = async f => { await seekTo(v, timeOfFrame(f, fps), fps); return frameSig(v); };
      for (let c = 0; c < cand.length; c++) {
        onProgress(0.75 + 0.25 * c / cand.length, 'Locating cuts');
        let { a, b } = cand[c];
        const sa = await sigAt(a); const ref = cand[c].d;
        let lo = a, hi = b, slo = sa;
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1, sm = await sigAt(mid);
          if (sigDiff(slo, sm) > ref * 0.5) hi = mid; else { lo = mid; slo = sm; }
        }
        const shi = await sigAt(hi);
        // a hard cut puts (nearly) all of the change between two neighbouring frames
        if (sigDiff(slo, shi) >= ref * 0.6) cuts.push(hi);
      }
    }
    const out = []; for (const f of cuts.sort((x, y) => x - y)) { if (f <= 0) continue; if (!out.length || f - out[out.length - 1] >= 0.3 * fps) out.push(f); }
    onProgress(1, 'Done');
    return { cuts: out.map(f => f / fps), strip };
  }
  // Thumbnail for the clip starting at t: 3 frames in (past any fade/flash on the cut), but never past the clip's last frame.
  async function clipThumb(it, t, tEnd) {
    const v = vel; if (v.src !== it.url) { v.src = it.url; await once(v, 'loadeddata', 20000); }
    const fps = it.fps, f0 = frameOf(t, fps), fLast = Math.max(f0, Math.ceil((tEnd != null ? tEnd : it.duration) * fps - 0.01) - 1);
    await seekTo(v, Math.min(it.duration - 0.02, timeOfFrame(Math.min(f0 + 3, fLast), fps)), fps);
    return grab(v, 160, Math.round(160 * it.h / it.w), 'image/jpeg', 0.75);
  }
  // clips are stored as times; names/thumbs ride along
  async function setCuts(it, times) {
    const old = new Map(it.clips.map(c => [c.t.toFixed(3), c]));
    const list = [0, ...times.filter(t => t > 0.0001)].sort((a, b) => a - b);
    const clips = [];
    for (const t of list) { if (clips.length && t - clips[clips.length - 1].t < 1e-3) continue; const o = old.get(t.toFixed(3)); clips.push(o || { t, name: '', thumb: null }); }
    it.clips = clips;
    for (let i = 0; i < clips.length; i++) if (!clips[i].thumb) clips[i].thumb = await clipThumb(it, clips[i].t, i + 1 < clips.length ? clips[i + 1].t : it.duration);
  }

  // ---- Video settings dialog ----
  const vm = { it: null, queue: false, scanning: false, raf: 0 };
  const vidModal = $('vidModal'), vPrev = $('vPrev');
  const vmFps = () => { const s = $('vFps').value; const f = s === 'custom' ? parseFloat($('vFpsCustom').value) : parseFloat(s); return f > 0 && f < 1000 ? f : null; };
  const curFrame = () => frameOf(vm.mt != null ? vm.mt : vPrev.currentTime, vmFps() || vm.it.fps);
  function vOverlay() {
    if (!vm.it) return;
    const fps = vmFps() || vm.it.fps, f = curFrame(), tc0 = tcParse($('vTc').value, fps) || 0;
    $('vOv').textContent = `${tcFmt(f + tc0, fps)} · frame ${f}`;
    $('vPh').style.left = (vPrev.duration ? vPrev.currentTime / vPrev.duration * 100 : 0) + '%';
    const t = vPrev.currentTime; let cur = 0; vm.it.clips.forEach((c, i) => { if (t >= c.t - 1e-3) cur = i; });
    $('vClips').querySelectorAll('.clip').forEach((el, i) => el.classList.toggle('cur', i === cur));
  }
  if (hasRVFC) { const loop = (now, meta) => { vm.mt = meta.mediaTime; vOverlay(); vPrev.requestVideoFrameCallback(loop); }; vPrev.requestVideoFrameCallback(loop); }
  vPrev.addEventListener('timeupdate', () => { if (!hasRVFC) vOverlay(); });
  vPrev.addEventListener('seeked', () => { vm.mt = null; vOverlay(); });
  vPrev.addEventListener('play', () => { $('vPlay').textContent = '❚❚ Pause'; });
  vPrev.addEventListener('pause', () => { $('vPlay').textContent = '▶ Play'; vm.mt = null; vOverlay(); });
  const lastFrame = () => Math.max(0, Math.round(vm.it.duration * (vmFps() || vm.it.fps)) - 1);
  const vGoFrame = f => { const fps = vmFps() || vm.it.fps; vPrev.pause(); vm.mt = null; vPrev.currentTime = timeOfFrame(Math.max(0, Math.min(lastFrame(), f)), fps); };
  const vStep = d => { if (vm.it) vGoFrame(curFrame() + d); };
  const cutFrames = () => { const fps = vmFps() || vm.it.fps; return vm.it.clips.map(c => frameOf(c.t, fps)); };
  // previous / next cut (frame 0 counts as the first one)
  const vCutJump = dir => {
    if (!vm.it) return; const f = curFrame(), cuts = cutFrames();
    const target = dir < 0 ? [...cuts].reverse().find(c => c < f) : cuts.find(c => c > f);
    if (target != null) vGoFrame(target); else if (dir < 0) vGoFrame(0);
  };
  $('vPlay').addEventListener('click', () => { if (vPrev.paused) vPrev.play().catch(() => {}); else vPrev.pause(); });
  $('vStepB').addEventListener('click', () => vStep(-1));
  $('vStepF').addEventListener('click', () => vStep(1));
  $('vSecB').addEventListener('click', () => vStep(-Math.round(vmFps() || vm.it.fps)));
  $('vSecF').addEventListener('click', () => vStep(Math.round(vmFps() || vm.it.fps)));
  $('vCutB').addEventListener('click', () => vCutJump(-1));
  $('vCutF').addEventListener('click', () => vCutJump(1));
  // scrub bar: pointer down/move seeks live, release snaps to the exact frame (pointer events only, no drag-and-drop)
  const vScrub = $('vScrub'), vHover = $('vHover'); let scrubbing = false;
  const scrubFrac = e => { const r = vScrub.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))); };
  const scrubAt = (e, snap) => {
    const it = vm.it; if (!it) return; const fps = vmFps() || it.fps, x = scrubFrac(e);
    vPrev.pause(); vm.mt = null;
    const f = Math.min(lastFrame(), Math.floor(x * it.duration * fps));
    vPrev.currentTime = snap ? timeOfFrame(f, fps) : Math.max(0, Math.min(it.duration - 0.001, x * it.duration));
    showScrubHover(e);
  };
  const showScrubHover = e => {
    const it = vm.it; if (!it) return; const fps = vmFps() || it.fps, x = scrubFrac(e), f = Math.min(lastFrame(), Math.floor(x * it.duration * fps)), tc0 = tcParse($('vTc').value, fps) || 0;
    vHover.textContent = `${tcFmt(f + tc0, fps)} · frame ${f}`; vHover.style.left = (x * 100) + '%'; vHover.classList.add('show');
  };
  vScrub.addEventListener('pointerdown', e => { if (e.target.closest('.cut')) return; scrubbing = true; vScrub.setPointerCapture(e.pointerId); scrubAt(e, false); });
  vScrub.addEventListener('pointermove', e => { if (scrubbing) scrubAt(e, false); else showScrubHover(e); });
  ['pointerup', 'pointercancel'].forEach(ev => vScrub.addEventListener(ev, e => { if (!scrubbing) return; scrubbing = false; if (ev === 'pointerup') scrubAt(e, true); }));
  vScrub.addEventListener('pointerleave', () => { if (!scrubbing) vHover.classList.remove('show'); });
  // Draws the sprite strip per clip segment (cut to cut), clipped to the segment, so no tile crosses a cut line.
  // segs: [{x0,x1,t0,t1,thumb}] in CSS px / seconds. Tiles inside a segment are sampled from that clip's own time range
  // (skipping the first ~2 frames after the cut); clips shorter than the sprite step use the clip thumbnail instead.
  const thumbImgs = new Map();
  function thumbImg(src, redraw) {
    if (!src) return null; let im = thumbImgs.get(src);
    if (!im) { im = new Image(); im.onload = redraw; im.src = src; thumbImgs.set(src, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  function drawSegments(ctx, H, s, img, segs, fps, redraw) {
    const natW = Math.max(12, H * s.tw / s.th), mg = 0.2;
    segs.forEach((g, gi) => {
      const w = g.x1 - g.x0; if (w <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(g.x0, 0, w, H); ctx.clip();
      const n = Math.max(1, Math.round(w / natW)), tileW = w / n;
      const kLo = Math.ceil((g.t0 + 2 / fps) / s.step - 1e-6), kHi = Math.min(s.n - 1, Math.floor((g.t1 - mg) / s.step));
      const useThumb = kLo > kHi || kLo >= s.n, th = useThumb ? thumbImg(g.thumb, redraw) : null;
      for (let i = 0; i < n; i++) {
        const x = g.x0 + i * tileW;
        if (useThumb) {
          if (th) ctx.drawImage(th, 0, 0, th.naturalWidth, th.naturalHeight, x, 0, tileW, H);
          else { ctx.fillStyle = THEME.cssVar('--placeholder', '#9aa3b2'); ctx.fillRect(x, 0, tileW, H); }
        } else {
          const tc = g.t0 + (i + 0.5) * (g.t1 - g.t0) / n, k = Math.max(kLo, Math.min(kHi, Math.round(tc / s.step)));
          ctx.drawImage(img, (k % s.cols) * s.tw, Math.floor(k / s.cols) * s.th, s.tw, s.th, x, 0, tileW, H);
        }
      }
      ctx.restore();
      if (gi) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(g.x0 - 1, 0, 1, H); }
    });
  }
  function drawScrub() {
    const cv = $('vScrubCv'), it = vm.it; if (!it) return;
    const W = vScrub.clientWidth || 600, H = vScrub.clientHeight || 58; cv.width = W * (devicePixelRatio || 1); cv.height = H * (devicePixelRatio || 1);
    const ctx = cv.getContext('2d'); ctx.scale(devicePixelRatio || 1, devicePixelRatio || 1);
    ctx.fillStyle = THEME.cssVar('--track', '#e8ebf0'); ctx.fillRect(0, 0, W, H);
    const s = it.strip; if (!s) return;
    const img = vm.stripImg; if (!img || img.dataset.src !== s.src) { const im = new Image(); im.onload = drawScrub; im.src = s.src; im.dataset.src = s.src; vm.stripImg = im; return; }
    if (!img.complete) return;
    const fps = vmFps() || it.fps, clips = it.clips.length ? it.clips : [{ t: 0, thumb: null }];
    const segs = clips.map((c, i) => { const t1 = i + 1 < clips.length ? clips[i + 1].t : it.duration; return { x0: c.t / it.duration * W, x1: t1 / it.duration * W, t0: c.t, t1, thumb: c.thumb }; });
    drawSegments(ctx, H, s, img, segs, fps, drawScrub);
    drawCutLines();
  }
  // white cut lines on the scrub bar; clicking one jumps to that cut
  function drawCutLines() {
    const it = vm.it; if (!it) return; const fps = vmFps() || it.fps;
    vScrub.querySelectorAll('.cut').forEach(x => x.remove());
    it.clips.forEach((c, i) => {
      if (!i) return;
      const d = document.createElement('div'); d.className = 'cut'; d.style.left = (c.t / it.duration * 100) + '%'; d.title = `Cut: clip ${i + 1} starts here (click to jump)`;
      const s = document.createElement('span'); s.textContent = c.name.trim() || `Clip ${i + 1}`; d.appendChild(s);
      d.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); vGoFrame(frameOf(c.t, fps)); });
      vScrub.appendChild(d);
    });
  }
  window.addEventListener('resize', () => { if (vidModal.classList.contains('open')) drawScrub(); });
  THEME.onChange(() => { if (vidModal.classList.contains('open')) drawScrub(); });
  function renderClips() {
    const it = vm.it, fps = vmFps() || it.fps, tc0 = tcParse($('vTc').value, fps) || 0, box = $('vClips');
    box.innerHTML = '';
    it.clips.forEach((c, i) => {
      const next = it.clips[i + 1], fIn = frameOf(c.t, fps), fOut = next ? frameOf(next.t, fps) - 1 : Math.round(it.duration * fps) - 1;
      const el = document.createElement('div'); el.className = 'clip';
      el.innerHTML = `<img alt="" draggable="false"><div class="ci"><input placeholder="Clip ${i + 1}" spellcheck="false"><span></span></div><button data-a="go" title="Go to the first frame">Go</button>${i ? '<button data-a="rm" class="del" title="Remove this cut (joins with the previous clip)">✕</button>' : ''}`;
      if (c.thumb) el.querySelector('img').src = c.thumb;
      const inp = el.querySelector('input'); inp.value = c.name; inp.addEventListener('input', () => { c.name = inp.value; syncDirty(); drawCutLines(); });
      el.querySelector('span').textContent = `${tcFmt(fIn + tc0, fps)} – ${tcFmt(fOut + tc0, fps)} · ${fOut - fIn + 1} frames`;
      el.querySelector('[data-a=go]').addEventListener('click', () => { vPrev.pause(); vm.mt = null; vPrev.currentTime = timeOfFrame(fIn, fps); });
      const rm = el.querySelector('[data-a=rm]'); if (rm) rm.addEventListener('click', async () => { await setCuts(it, it.clips.filter(x => x !== c).map(x => x.t)); renderClips(); drawScrub(); syncDirty(); });
      box.appendChild(el);
    });
    $('vClipN').textContent = `(${it.clips.length})`;
    vOverlay();
  }
  $('vAddCut').addEventListener('click', async () => {
    const it = vm.it; if (!it || vm.scanning) return;
    const fps = vmFps() || it.fps, f = curFrame(); if (f <= 0) return;
    await setCuts(it, [...it.clips.map(c => c.t), f / fps]);
    renderClips(); drawScrub(); syncDirty();
  });
  function vProgress(p, txt) { $('vProg').classList.toggle('show', p < 1); $('vProgFill').style.width = Math.round(p * 100) + '%'; $('vProgTxt').textContent = `${txt}... ${Math.round(p * 100)}%`; }
  async function runScan() {
    const it = vm.it; if (!it || vm.scanning) return;
    const fps = vmFps(); if (fps) it.fps = fps;
    vm.scanning = true; $('vidOk').disabled = true; $('vRescan').disabled = true; $('vAddCut').disabled = true; vPrev.pause();
    try {
      const detect = $('vDetect').checked;
      const r = await scanVideo(it, vProgress, detect);
      it.strip = r.strip; it.scanFps = it.fps; it.scanned = true;
      await setCuts(it, detect ? r.cuts : []);
    } catch (e) { console.error(e); $('vInfo').textContent = 'Scanning failed: ' + e.message; }
    vm.scanning = false; $('vidOk').disabled = false; $('vRescan').disabled = false; $('vAddCut').disabled = false; $('vFpsWarn').hidden = true;
    vProgress(1, 'Done'); if (vm.it === it) { renderClips(); drawScrub(); }
    syncDirty();
  }
  $('vRescan').addEventListener('click', runScan);
  $('vDetect').addEventListener('change', () => { if (!$('vDetect').checked && vm.it) { setCuts(vm.it, []).then(() => { renderClips(); drawScrub(); }); } else runScan(); });
  function fpsChanged() {
    const it = vm.it, f = vmFps(); $('vFpsCustom').hidden = $('vFps').value !== 'custom';
    if (!f) return; it.fps = f;
    $('vFpsWarn').hidden = !(it.scanned && Math.abs(it.scanFps - f) > 1e-6);
    $('vTc').dispatchEvent(new Event('input')); renderClips();
  }
  $('vFps').addEventListener('change', fpsChanged); $('vFpsCustom').addEventListener('input', fpsChanged);
  $('vTc').addEventListener('input', () => { const ok = tcParse($('vTc').value, vmFps() || vm.it.fps) !== null; $('vTcWarn').hidden = ok; $('vidOk').disabled = !ok || vm.scanning; if (ok) { renderClips(); } });
  const storeNote = () => { const it = vm.it; const big = it.file.size > EMBED_MAX, side = big || $('vSidecar').checked;
    const where = it.compressed ? `the compressed file ${it.name}: download it with the button under Size and put it next to the HTML file.` : `${it.name}. Keep the video next to the HTML file.`;
    $('vStoreNote').textContent = big ? `${fmtMB(it.file.size)} is over the 300 MB limit for embedding${it.compressed ? '' : ' (Downres / compress under Size can bring it under)'}, so the review file will reference ${where}` :
      (side ? `The review file will reference ${where}` : `${fmtMB(it.file.size)} on disk, about ${fmtMB(it.file.size * 1.34)} inside the review file.`); };
  [$('vEmbed'), $('vSidecar')].forEach(r => r.addEventListener('change', storeNote));

  function openVid(it, fromQueue) {
    vm.it = it; vm.queue = !!fromQueue; vm.mt = null;
    $('vmSub').textContent = `${it.name} · ${it.w}×${it.h} · ${fmtDur(it.duration)} · ${fmtMB(it.file.size)}`;
    const sel = $('vFps'); const preset = FPS_PRESETS.find(p => Math.abs(p - it.fps) < 1e-6);
    sel.value = preset ? String(preset) : 'custom'; $('vFpsCustom').hidden = !!preset; if (!preset) $('vFpsCustom').value = String(it.fps);
    $('vFpsEst').textContent = it.fpsUnknown ? 'Could not estimate (no frame timing in this browser): check the source.' : `Estimated ${it.fpsEst}${it.fpsSnapped ? '' : ' (not a standard rate)'} fps`;
    $('vTc').value = tcFmt(it.tcStart || 0, it.fps); $('vTcWarn').hidden = true; $('vFpsWarn').hidden = true;
    const big = it.file.size > EMBED_MAX; $('vEmbed').disabled = big; if (big) it.store = 'sidecar';
    $('vEmbed').checked = it.store === 'embed'; $('vSidecar').checked = it.store !== 'embed'; vCmpSection(it); storeNote();
    $('vDetect').checked = it.detect !== false;
    $('vInfo').textContent = hasRVFC ? '' : 'This browser cannot report exact frame times; frame numbers may be off by one during playback.';
    $('vFoot').textContent = it.confirmed ? '' : 'Confirm the frame rate before generating the review file.';
    $('vidOk').disabled = false;
    vPrev.src = it.url; vPrev.currentTime = 0; vPrev.style.aspectRatio = `${it.w} / ${it.h}`; vHover.classList.remove('show');
    vidModal.classList.add('open');
    renderClips(); drawScrub(); vOverlay();
    requestAnimationFrame(drawScrub);
    if (!it.scanned) runScan();
  }
  function closeVid() { vPrev.pause(); vidModal.classList.remove('open'); vm.it = null; }
  const nextUnconfirmed = () => items.find(x => x.kind === 'video' && !x.confirmed);
  $('vidOk').addEventListener('click', () => {
    const it = vm.it; if (!it || vm.scanning) return;
    const fps = vmFps(); if (!fps) return;
    const tc = tcParse($('vTc').value, fps); if (tc === null) { $('vTcWarn').hidden = false; return; }
    it.fps = fps; it.tcStart = tc; it.store = $('vSidecar').checked || it.file.size > EMBED_MAX ? 'sidecar' : 'embed'; it.detect = $('vDetect').checked; it.confirmed = true;
    const q = vm.queue; closeVid(); render(); estimate();
    const nx = q && nextUnconfirmed(); if (nx) openVid(nx, true);
  });
  const vidCancelFn = () => { if (vm.scanning) return; closeVid(); render(); estimate(); };
  $('vidCancel').addEventListener('click', vidCancelFn); $('vidClose').addEventListener('click', vidCancelFn);
  document.addEventListener('keydown', e => {
    if (!vidModal.classList.contains('open')) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); vidCancelFn(); return; }
    if (e.target.closest('input,textarea,select')) return;
    const k = e.key;
    if (k === ' ') { e.preventDefault(); $('vPlay').click(); }
    else if (k === 'ArrowLeft' || k === ',') { e.preventDefault(); vStep(e.shiftKey ? -Math.round(vm.it.fps) : -1); }
    else if (k === 'ArrowRight' || k === '.') { e.preventDefault(); vStep(e.shiftKey ? Math.round(vm.it.fps) : 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); vCutJump(-1); }
    else if (k === 'ArrowDown') { e.preventDefault(); vCutJump(1); }
  }, true);

  // ---- adding videos ----
  // Offers Downres / compress first (the probe, fps estimate, cuts and embedding then all use the compressed file).
  async function loadVideo(file) {
    const c = await offerCompress(file, file.name);
    const orig = c ? { file, name: file.name } : null; if (c) file = c.file;
    const p = await probeVideo(file);
    return { kind: 'video', uid: ++uidSeq, name: file.name, file, orig, compressed: c ? c.info : null, url: p.url, w: p.w, h: p.h, duration: p.duration, poster: p.poster, thumb: p.thumb,
      fps: p.fpsEst, fpsEst: p.fpsEst, fpsSnapped: p.fpsSnapped, fpsUnknown: !hasRVFC, tcStart: 0, store: file.size > EMBED_MAX ? 'sidecar' : 'embed',
      detect: true, clips: [{ t: 0, name: '', thumb: null }], strip: null, scanned: false, confirmed: false };
  }

  // ---- output ----
  // Reads the file in 3 MB slices (a multiple of 3 bytes, so the base64 pieces concatenate cleanly) and returns them as parts.
  async function fileToBase64Parts(file, onProgress) {
    const CH = 3 * 1024 * 1024, parts = [];
    for (let off = 0; off < file.size; off += CH) {
      const s = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file.slice(off, Math.min(file.size, off + CH))); });
      parts.push(s.slice(s.indexOf(',') + 1));
      onProgress(Math.min(1, (off + CH) / file.size));
    }
    return parts;
  }
  async function encodeVideo(o, vidIndex, vparts) {
    const it = o.it, fps = it.fps, frames = Math.max(1, Math.round(it.duration * fps));
    const clips = it.clips.map((c, i) => ({ f: i ? frameOf(c.t, fps) : 0, name: c.name.trim() || `Clip ${i + 1}`, thumb: c.thumb }));
    const item = { kind: 'video', name: it.name, mime: it.file.type || (/\.webm$/i.test(it.name) ? 'video/webm' : 'video/mp4'), w: it.w, h: it.h, duration: it.duration, fps, frames, tcStart: it.tcStart || 0,
      poster: it.poster, clips, strip: it.strip, g: o.g, label: o.label, title: '', notes: '', comments: [] };
    if (it.store === 'embed') {
      const id = 'vid-' + vidIndex; item.embed = id;
      vparts.push(`<script id="${id}" type="text/plain" data-mime="${item.mime}">`);
      const parts = await fileToBase64Parts(it.file, p => { $('ppct').textContent = Math.round(p * 100) + '%'; $('pfill').style.width = Math.round(p * 100) + '%'; });
      vparts.push(...parts, '</scr' + 'ipt>\n');
    } else item.sidecar = it.name;
    return item;
  }
