  // ======================================================================
  // Downres / compress before processing. Runs in the browser with WebCodecs
  // (VideoDecoder -> scale on a canvas -> VideoEncoder H.264) and writes an
  // MP4 with mp4-muxer. MP4 input is demuxed with mp4box.js so every frame
  // keeps its own timestamp; other input (WebM, or an MP4 the demuxer or
  // decoder refuses) is stepped frame by frame through a <video> element at
  // the estimated frame rate. Either way the output has the same number of
  // frames as the source, so frame numbers and timecodes keep matching.
  // Audio: AAC is passed through untouched; anything else is decoded with
  // decodeAudioData and re-encoded (AAC if the browser can, else Opus); if
  // that fails the audio is dropped and the user is told.
  // Everything else (fps estimate, cuts, thumbnails, embedding) runs on the
  // compressed file afterwards.
  // ======================================================================
  const CKEY = 'image-notes-builder-compress';
  const RES = [['orig', 'Original'], ['1080', '1080p'], ['720', '720p'], ['540', '540p'], ['360', '360p']];
  const QUAL = { high: ['High', 'looks like the original', 1.6], medium: ['Medium', 'fine for review', 1], small: ['Small', 'smallest file, soft detail', 0.6] };
  const cmp = { ok: null, reason: '', profile: '', last: { res: '720', q: 'medium' }, run: null, told: false };
  try { Object.assign(cmp.last, JSON.parse(localStorage.getItem(CKEY)) || {}); } catch (e) {}
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const stopped = ctl => ctl && (ctl.error || (ctl.cancelled ? new Error('cancelled') : null));
  const until = async (cond, ctl) => { while (!cond()) { const e = stopped(ctl); if (e) throw e; await sleep(4); } };
  // Watchdog: every stage bumps a counter in ctl.stats and calls ctl.tick(); if nothing moves for STALL_MS the run is
  // aborted (codecs closed, so any pending flush rejects) with diagnostics in the console instead of hanging forever.
  const STALL_MS = 10000;
  function armWatchdog(ctl, file) {
    ctl.stats = { phase: 'start', bytesRead: 0, demuxedVideo: 0, demuxedAudio: 0, decoded: 0, fed: 0, encoded: 0, muxedAudio: 0, audioEncoded: 0 };
    ctl.closers = []; ctl.last = Date.now();
    ctl.tick = () => { ctl.last = Date.now(); };
    ctl.abort = () => { for (const c of ctl.closers.splice(0)) { try { c(); } catch (e) {} } };
    ctl.fail = err => { if (ctl.error) return; ctl.error = err; ctl.abort(); };
    ctl.timer = setInterval(() => {
      if (ctl.error || ctl.cancelled) return;
      if (Date.now() - ctl.last < STALL_MS) return;
      const d = Object.assign({ file: file.name, size: file.size, stalledFor: Math.round((Date.now() - ctl.last) / 1000) + ' s' }, ctl.stats, ctl.probe ? ctl.probe() : {});
      console.error('compress: stalled, aborting. Diagnostics:', d);
      ctl.fail(new Error(`no progress for ${Math.round(STALL_MS / 1000)} s while ${ctl.stats.phase}; details are in the browser console`));
    }, 1000);
  }
  const disarmWatchdog = ctl => { clearInterval(ctl.timer); ctl.abort(); };

  // ---- capability check (async, at load) ----
  (async () => {
    const no = r => { cmp.ok = false; cmp.reason = r; };
    if (!('VideoEncoder' in window) || !('VideoDecoder' in window) || typeof Mp4Muxer === 'undefined') return no("This browser can't compress video; use Chrome or Edge, or compress it beforehand.");
    for (const p of ['6400', '4d00', '42e0']) {
      try { const r = await VideoEncoder.isConfigSupported({ codec: 'avc1.' + p + '1f', width: 1280, height: 720, bitrate: 3e6, framerate: 30, avc: { format: 'avc' } }); if (r && r.supported) { cmp.ok = true; cmp.profile = p; break; } } catch (e) {}
    }
    if (!cmp.ok) no("This browser can't encode H.264 video; use Chrome or Edge, or compress it beforehand.");
    if ($('vCompress')) { $('vCompress').disabled = !cmp.ok; if (!cmp.ok) $('vCmpInfo').textContent = cmp.reason; }
  })();
  const waitSupport = async () => { while (cmp.ok === null) await sleep(20); return cmp.ok; };

  // ---- presets ----
  const outSize = (w, h, res) => { const s = res === 'orig' ? 1 : Math.min(1, +res / Math.min(w, h)); return [Math.max(2, Math.floor(w * s / 2) * 2), Math.max(2, Math.floor(h * s / 2) * 2)]; };
  // H.264 bitrate: scaled from 5 Mbit/s for 1080p30 (Medium), more for high frame rates
  const vBitrate = (W, H, fps, q) => Math.round(Math.min(20e6, Math.max(250e3, 5e6 * (W * H) / (1920 * 1080) * (fps > 40 ? 1.5 : 1) * QUAL[q][2])));
  const estBytes = (w, h, dur, fps, res, q) => { const [W, H] = outSize(w, h, res); return (vBitrate(W, H, fps || 30, q) + 128e3) / 8 * dur; };
  const levelFor = (W, H, fps) => { const mb = Math.ceil(W / 16) * Math.ceil(H / 16), mbs = mb * fps; return mb <= 3600 && mbs <= 108000 ? '1f' : mb <= 8192 && mbs <= 245760 ? '28' : mb <= 8704 && mbs <= 522240 ? '2a' : mb <= 36864 && mbs <= 983040 ? '33' : '34'; };
  const resLabel = res => res === 'orig' ? 'original size' : res + 'p';
  const outName = (name, res) => name.replace(/\.[^.]+$/, '') + (res === 'orig' ? '_compressed' : '_' + res + 'p') + '.mp4';

  // ---- dialog ----
  const cmpModal = $('cmpModal');
  const cq = { resolve: null, meta: null, file: null };
  function cmpEst() {
    const m = cq.meta; if (!m) return;
    const res = cmpModal.querySelector('input[name=cmRes]:checked').value, q = cmpModal.querySelector('input[name=cmQ]:checked').value;
    const [W, H] = outSize(m.w, m.h, res);
    const est = estBytes(m.w, m.h, m.duration, m.fps, res, q);
    $('cmEst').textContent = `${fmtMB(cq.file.size)} now → about ${fmtMB(est)} at ${W}×${H}` + (est > EMBED_MAX ? ' (still over the 300 MB embed limit: it would stay a sidecar file)' : est > cq.file.size * 0.9 ? ' (not smaller than the original: pick Small, or keep the original)' : '') + '.';
    $('cmGo').textContent = res === 'orig' ? 'Compress (keep size)' : `Downres to ${res}p and compress`;
  }
  function fillChoices(m) {
    const big = cq.file.size > EMBED_MAX;
    $('cmRes').innerHTML = RES.map(([v, l]) => { const dis = v !== 'orig' && +v >= Math.min(m.w, m.h); return `<label${dis ? ' class="dis"' : ''}><input type="radio" name="cmRes" value="${v}"${dis ? ' disabled' : ''}> ${l}${dis ? ' (not larger than the source)' : ''}</label>`; }).join('');
    $('cmQ').innerHTML = Object.entries(QUAL).map(([k, v]) => `<label><input type="radio" name="cmQ" value="${k}"> ${v[0]} <span class="note">– ${v[1]}</span></label>`).join('');
    let res = big ? '720' : cmp.last.res; if (res !== 'orig' && +res >= Math.min(m.w, m.h)) res = 'orig';
    const r = cmpModal.querySelector(`input[name=cmRes][value="${res}"]`); (r && !r.disabled ? r : cmpModal.querySelector('input[name=cmRes][value=orig]')).checked = true;
    (cmpModal.querySelector(`input[name=cmQ][value="${cmp.last.q}"]`) || cmpModal.querySelector('input[name=cmQ]')).checked = true;
    cmpModal.querySelectorAll('input[type=radio]').forEach(i => i.addEventListener('change', cmpEst));
    const b = $('cmBig'); b.hidden = !big;
    if (big) b.textContent = `${fmtMB(cq.file.size)} is over the 300 MB limit for embedding. Compressing (720p Medium is about ${fmtMB(estBytes(m.w, m.h, m.duration, m.fps, '720', 'medium'))}) would let the video travel inside the review file instead of as a separate sidecar file.`;
    cmpEst();
  }
  function cmpProgress(p, phase) {
    const run = cmp.run; if (!run) return;
    const el = Date.now() - run.t0, rem = p > 0.02 ? el / p * (1 - p) : null;
    $('cmProgFill').style.width = Math.round(p * 100) + '%';
    $('cmProgTxt').textContent = `${phase}… ${Math.round(p * 100)}% · ${fmtDur(el / 1000)} elapsed` + (rem != null && p < 1 ? ` · about ${fmtDur(rem / 1000)} left` : '');
  }
  function cmpMode(mode) { // 'ask' | 'busy' | 'fail'
    $('cmProg').classList.toggle('show', mode === 'busy');
    $('cmGo').hidden = mode !== 'ask'; $('cmClose').hidden = mode === 'busy';
    $('cmKeep').textContent = mode === 'busy' ? 'Cancel (keep original)' : 'Keep original';
    cmpModal.querySelectorAll('input').forEach(i => { i.disabled = mode === 'busy' || i.closest('label').classList.contains('dis'); });
  }
  // Opens the dialog for a file and resolves with {file, info} or null (keep original).
  async function offerCompress(file, name) {
    if (!await waitSupport()) { if (!cmp.told) { cmp.told = true; status(cmp.reason); } return null; }
    let meta; try { meta = await videoMeta(file); } catch (e) { return null; } // not playable: the probe will say so
    cq.file = file; cq.meta = meta;
    $('cmSub').textContent = `${name || file.name} · ${meta.w}×${meta.h} · ${fmtDur(meta.duration)} · ${fmtMB(file.size)}`;
    $('cmMsg').textContent = ''; $('cmMsg').className = 'note';
    fillChoices(meta); cmpMode('ask');
    cmpModal.classList.add('open'); $('cmGo').focus();
    return new Promise(resolve => { cq.resolve = resolve; });
  }
  async function cmpGo() {
    const res = cmpModal.querySelector('input[name=cmRes]:checked').value, q = cmpModal.querySelector('input[name=cmQ]:checked').value;
    cmp.last = { res, q }; try { localStorage.setItem(CKEY, JSON.stringify(cmp.last)); } catch (e) {}
    cmp.run = { cancelled: false, t0: Date.now() }; cmpMode('busy'); cmpProgress(0, 'Starting');
    try {
      const r = await compressVideo(cq.file, { res, q, meta: cq.meta }, cmp.run, cmpProgress);
      cmp.run = null; cmpModal.classList.remove('open');
      const done = cq.resolve; cq.resolve = null; done(r);
    } catch (e) {
      const cancelled = e.message === 'cancelled' || (cmp.run && cmp.run.cancelled); cmp.run = null;
      if (cancelled) { cmpModal.classList.remove('open'); const done = cq.resolve; cq.resolve = null; done(null); return; }
      console.error(e); cmpMode('fail');
      $('cmMsg').textContent = `Compression failed (${e.message}). The original file is kept.`; $('cmMsg').className = 'warn';
    }
  }
  $('cmGo').addEventListener('click', cmpGo);
  const cmpKeep = () => { if (cmp.run) { cmp.run.cancelled = true; $('cmProgTxt').textContent = 'Cancelling…'; if (cmp.run.abort) cmp.run.abort(); return; } cmpModal.classList.remove('open'); const done = cq.resolve; cq.resolve = null; if (done) done(null); };
  $('cmKeep').addEventListener('click', cmpKeep); $('cmClose').addEventListener('click', cmpKeep);
  document.addEventListener('keydown', e => { if (!cmpModal.classList.contains('open')) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); cmpKeep(); } }, true);

  // width, height, duration and a quick frame-rate estimate (needed for the size estimate and the frame-step path)
  async function videoMeta(file) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    const url = URL.createObjectURL(file); v.src = url;
    try {
      await once(v, 'loadeddata', 20000);
      if (!v.videoWidth || !isFinite(v.duration) || v.duration <= 0) throw new Error('bad');
      const est = await estimateFps(v);
      return { w: v.videoWidth, h: v.videoHeight, duration: v.duration, fps: est.fps, fpsUnknown: !!est.unknown };
    } finally { URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); }
  }

  // ---- the pipeline ----
  // Returns {file, info:{res, w, h, size, origSize, origName, frames, audio}}.
  async function compressVideo(file, opt, ctl, onProgress) {
    const m = opt.meta, [W, H] = outSize(m.w, m.h, opt.res);
    armWatchdog(ctl, file); const st = ctl.stats;
    try { return await compressVideoRun(file, opt, ctl, onProgress, m, W, H, st); }
    catch (e) { throw ctl.error || (ctl.cancelled ? new Error('cancelled') : e); }
    finally { disarmWatchdog(ctl); }
  }
  async function compressVideoRun(file, opt, ctl, onProgress, m, W, H, st) {
    const isMp4 = /\.(mp4|m4v|mov)$/i.test(file.name) || /mp4|quicktime/.test(file.type || '');
    let src = null; // {fps, frames, pull(sink), audio:{kind:'aac', cfg, desc, samples?} | null}
    if (isMp4) { try { src = await openMp4(file, ctl); } catch (e) { console.warn('mp4 demux failed, stepping frames instead:', e.message); src = null; } }
    if (!src) src = await openStepped(file, m, ctl);
    const fps = src.fps, bitrate = vBitrate(W, H, fps, opt.q);
    const codec = 'avc1.' + cmp.profile + levelFor(W, H, fps);
    const vcfg = { codec, width: W, height: H, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality', bitrateMode: 'variable', hardwareAcceleration: 'no-preference' };
    const sup = await VideoEncoder.isConfigSupported(vcfg); if (!sup.supported) throw new Error(`${W}×${H} H.264 is not supported by this browser's encoder`);

    // audio plan
    let audio = null, audioNote = 'no audio track';
    if (src.audio && src.audio.kind === 'aac') { audio = { codec: 'aac', numberOfChannels: src.audio.channels, sampleRate: src.audio.sampleRate }; audioNote = 'kept (AAC passed through)'; }
    else if (src.audio !== null || !isMp4) {
      const a = await planAudioReencode(file, ctl);
      if (a) { audio = a.muxCfg; audioNote = a.note; src.reencode = a; } else audioNote = src.audio ? "dropped (this browser can't re-encode it to AAC)" : 'none kept (no audio track, or this browser could not read it)';
    }

    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({ target, video: { codec: 'avc', width: W, height: H }, audio: audio || undefined, fastStart: 'in-memory', firstTimestampBehavior: 'cross-track-offset' });
    let failed = null; const fail = e => { if (!failed) failed = e instanceof Error ? e : new Error(String(e)); };
    let encoded = 0, fed = 0;
    const enc = new VideoEncoder({ output: (chunk, meta) => { try { muxer.addVideoChunk(chunk, meta); encoded++; st.encoded = encoded; ctl.tick(); } catch (e) { fail(e); } }, error: fail });
    enc.configure(vcfg); ctl.closers.push(() => enc.close());
    ctl.probe = () => ({ encodeQueueSize: enc.state === 'configured' ? enc.encodeQueueSize : enc.state, framesExpected: src.frames, ...(src.probe ? src.probe() : {}) });
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { alpha: false });
    const gop = Math.max(1, Math.round(fps * 2));
    const sink = {
      // source frame (VideoFrame or <video>) with its timestamp/duration in µs
      async frame(img, ts, dur) {
        if (failed) throw failed;
        await until(() => enc.state !== 'configured' || enc.encodeQueueSize < 6, ctl);
        if (enc.state !== 'configured') throw stopped(ctl) || new Error('encoder closed'); // aborted by Cancel or the watchdog
        ctx.drawImage(img, 0, 0, W, H);
        const f = new VideoFrame(cv, { timestamp: Math.max(0, Math.round(ts)), duration: Math.max(0, Math.round(dur || 1e6 / fps)) });
        try { enc.encode(f, { keyFrame: fed % gop === 0 }); } finally { f.close(); }
        fed++; st.fed = fed; ctl.tick(); if ((fed & 7) === 0 || fed >= src.frames) onProgress(Math.min(1, fed / src.frames), `Compressing frame ${fed} of ${src.frames}`);
      },
      audio(data, type, ts, dur, meta) { if (audio) try { muxer.addAudioChunkRaw(data, type, Math.max(0, ts), dur, meta); st.muxedAudio++; ctl.tick(); } catch (e) { fail(e); } },
    };
    try {
      st.phase = 'reading and decoding';
      await src.pull(sink, ctl); // flushes the demuxer and the decoder before it returns
      // every source frame is in: finish the encoder, then the audio, then the container
      onProgress(1, 'Finishing'); st.phase = 'flushing the video encoder'; ctl.tick();
      await enc.flush().catch(e => { throw stopped(ctl) || failed || e; });
      if (failed) throw failed;
      if (src.reencode) { st.phase = 'encoding audio'; ctl.tick(); onProgress(1, 'Finishing (encoding audio)'); await src.reencode.run((chunk, meta) => { try { muxer.addAudioChunk(chunk, meta); st.audioEncoded++; ctl.tick(); } catch (e) { fail(e); } }, ctl); if (failed) throw failed; }
      st.phase = 'writing the file'; ctl.tick(); onProgress(1, 'Finishing (writing file)');
      muxer.finalize();
    } finally {
      try { enc.close(); } catch (e) {}
      if (src.close) src.close();
    }
    if (ctl.cancelled) throw new Error('cancelled');
    if (encoded !== src.frames) console.warn(`compress: ${src.frames} frames in, ${encoded} out`);
    const blob = new File([target.buffer], outName(file.name, opt.res), { type: 'video/mp4' });
    onProgress(1, 'Done');
    return { file: blob, info: { res: opt.res, q: opt.q, w: W, h: H, size: blob.size, origSize: file.size, origName: file.name, frames: encoded, framesIn: src.frames, audio: audioNote } };
  }

  // MP4: demux with mp4box.js, decode with VideoDecoder. Streams the file in 4 MB slices with backpressure.
  async function openMp4(file, ctl) {
    if (typeof MP4Box === 'undefined') throw new Error('no demuxer');
    const mp4 = MP4Box.createFile(false);
    const CH = 4 * 1024 * 1024;
    const readSlice = (off, len) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const b = r.result; b.fileStart = off; res(b); }; r.onerror = () => rej(r.error); r.readAsArrayBuffer(file.slice(off, Math.min(file.size, off + len))); });
    let info = null, readyErr = null;
    mp4.onError = e => { readyErr = new Error(String(e)); };
    mp4.onReady = i => { info = i; };
    // find moov: feed until onReady (mp4box skips the mdat payload, so a moov at the end is reached quickly)
    let pos = 0;
    while (!info && !readyErr && pos < file.size) { const se = stopped(ctl); if (se) throw se; const b = await readSlice(pos, CH); const nx = mp4.appendBuffer(b); pos = typeof nx === 'number' && nx > pos ? nx : pos + b.byteLength; ctl.stats.bytesRead = pos; ctl.tick(); }
    if (readyErr) throw readyErr; if (!info) throw new Error('no moov');
    const vt = (info.videoTracks || [])[0]; if (!vt) throw new Error('no video track');
    const at = (info.audioTracks || [])[0];
    const trak = mp4.getTrackById(vt.id), entry = trak.mdia.minf.stbl.stsd.entries[0];
    let description; const box = entry.avcC || entry.hvcC;
    if (box) { const ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN); box.write(ds); description = new Uint8Array(ds.buffer, 8); }
    // edit lists: ffmpeg writes one to hide the B-frame reorder delay (video) and the encoder priming (audio);
    // mp4box reports raw composition times, so shift each track so its presentation starts at 0, as a player would
    const editOff = t => { const e = t && t.edits && t.edits[0]; return e && e.media_time > 0 ? e.media_time : 0; };
    const vOff = editOff(vt), aOff = editOff(at);
    const dcfg = { codec: vt.codec, codedWidth: vt.video.width, codedHeight: vt.video.height, hardwareAcceleration: 'no-preference' }; if (description) dcfg.description = description;
    const ds = await VideoDecoder.isConfigSupported(dcfg).catch(() => ({ supported: false })); if (!ds.supported) throw new Error(`decoder does not support ${vt.codec}`);
    const frames = vt.nb_samples, dur = vt.duration / vt.timescale || (info.duration / info.timescale);
    const fpsRaw = frames / dur; let fps = fpsRaw, best = Infinity; for (const p of FPS_PRESETS) { const d = Math.abs(p - fpsRaw); if (d / p < 0.01 && d < best) { best = d; fps = p; } }
    // audio: AAC passes through; anything else is re-encoded later from decodeAudioData
    let audio = null;
    if (at) {
      const ae = mp4.getTrackById(at.id).mdia.minf.stbl.stsd.entries[0];
      let asc = null; try { const d0 = ae.esds.esd.descs[0]; asc = d0 && d0.descs && d0.descs[0] && d0.descs[0].data || null; } catch (e) {}
      audio = /^mp4a\.40\.(2|5|29)$/.test(at.codec) && asc ? { kind: 'aac', codec: at.codec, channels: at.audio.channel_count, sampleRate: at.audio.sample_rate, asc, id: at.id } : { kind: 'other', codec: at.codec };
    }
    // first timestamps of both tracks, so A/V stays aligned when the muxer rebases to zero
    const q = []; let fedAll = false, delivered = 0, adelivered = 0;
    mp4.setExtractionOptions(vt.id, 'v', { nbSamples: 60 });
    if (audio && audio.kind === 'aac') mp4.setExtractionOptions(audio.id, 'a', { nbSamples: 120 });
    // keep our own reference to the bytes; releaseUsedSamples lets mp4box drop its copy and the read buffers behind it
    mp4.onSamples = (id, user, samples) => { for (const s of samples) q.push({ user, s: { data: s.data, cts: s.cts, duration: s.duration, timescale: s.timescale, is_sync: s.is_sync } }); if (user === 'a') ctl.stats.demuxedAudio += samples.length; else ctl.stats.demuxedVideo += samples.length; ctl.tick(); mp4.releaseUsedSamples(id, samples[samples.length - 1].number + 1); };
    mp4.start();
    const sk = mp4.seek(0, true); pos = sk && typeof sk.offset === 'number' ? sk.offset : 0;
    let dec = null, pend = [];
    return {
      fps, frames, audio,
      probe: () => ({ bytesRead: pos, fileSize: file.size, fedAll, queued: q.length, pendingDecoded: pend.length, decodeQueueSize: dec ? (dec.state === 'configured' ? dec.decodeQueueSize : dec.state) : 'none', delivered, adelivered }),
      async pull(sink, ctl) {
        let decErr = null;
        dec = new VideoDecoder({ output: f => { pend.push(f); ctl.stats.decoded++; ctl.tick(); }, error: e => { decErr = e; } });
        dec.configure(dcfg); ctl.closers.push(() => dec.close());
        let audioMeta = { decoderConfig: { codec: audio && audio.codec, sampleRate: audio && audio.sampleRate, numberOfChannels: audio && audio.channels, description: audio && audio.asc } };
        const drain = async () => { while (pend.length) { const f = pend.shift(); try { await sink.frame(f, f.timestamp, f.duration); } finally { f.close(); } delivered++; } };
        const feeder = (async () => {
          while (pos < file.size) {
            await until(() => q.length < 400, ctl);
            const b = await readSlice(pos, CH); const nx = mp4.appendBuffer(b); pos = typeof nx === 'number' && nx > pos ? nx : pos + b.byteLength; ctl.stats.bytesRead = pos; ctl.tick();
          }
          mp4.flush(); fedAll = true; // delivers the last partial sample batches
        })();
        let feederErr = null; feeder.catch(e => { feederErr = e; });
        try {
        while (true) {
          { const se = stopped(ctl); if (se) throw se; }
          if (decErr) throw decErr; if (feederErr) throw feederErr;
          if (!q.length) { await drain(); if (fedAll) break; await sleep(4); continue; }
          const { user, s } = q.shift();
          if (user === 'a') { const ats = (s.cts - aOff) * 1e6 / s.timescale; if (ats < 0) continue; /* priming sample before the start */ sink.audio(s.data, s.is_sync ? 'key' : 'delta', ats, s.duration * 1e6 / s.timescale, audioMeta); audioMeta = undefined; adelivered++; continue; }
          // Gate on the decoder queue, but keep draining its output while waiting: hardware decoders stop producing
          // once the caller holds a handful of unclosed frames, so holding them while waiting would deadlock.
          while (dec.state === 'configured' && dec.decodeQueueSize >= 10) { await until(() => dec.state !== 'configured' || dec.decodeQueueSize < 10 || pend.length, ctl); await drain(); }
          if (dec.state !== 'configured') throw stopped(ctl) || decErr || new Error('decoder closed');
          dec.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: Math.max(0, (s.cts - vOff) * 1e6 / s.timescale), duration: s.duration * 1e6 / s.timescale, data: s.data }));
          await drain();
        }
        // end of stream: flush the decoder, draining its output the whole time (the reorder delay and anything still
        // queued come out here; with a small output pool the flush itself cannot complete unless frames are closed)
        let flushed = false;
        dec.flush().then(() => { flushed = true; }, e => { flushed = true; if (!decErr) decErr = e; });
        while (!flushed) { await drain(); { const se = stopped(ctl); if (se) throw se; } await sleep(4); }
        await drain(); if (decErr && !ctl.cancelled && !ctl.error) throw decErr; { const se = stopped(ctl); if (se) throw se; }
        } finally { for (const f of pend) { try { f.close(); } catch (e) {} } pend.length = 0; try { dec.close(); } catch (e) {} }
        if (delivered !== frames) console.warn(`decoded ${delivered} of ${frames} frames`);
        this.frames = Math.max(1, delivered);
      },
      close() { try { mp4.stop(); } catch (e) {} },
    };
  }

  // WebM and anything the demuxer can't handle: seek a <video> to the middle of every frame at the estimated frame rate.
  async function openStepped(file, m, ctl) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    const url = URL.createObjectURL(file); v.src = url;
    try { await once(v, 'loadeddata', 20000); } catch (e) { URL.revokeObjectURL(url); throw new Error("this browser can't decode the video"); }
    const fps = m.fps || 25, frames = Math.max(1, Math.round(v.duration * fps));
    return {
      fps, frames, audio: undefined, // unknown: try to re-encode, drop if it fails
      async pull(sink, ctl) {
        for (let f = 0; f < frames; f++) {
          { const se = stopped(ctl); if (se) throw se; }
          await seekTo(v, timeOfFrame(f, fps)); ctl.tick();
          await sink.frame(v, f * 1e6 / fps, 1e6 / fps);
        }
      },
      close() { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); },
    };
  }

  // Decodes the whole audio track with decodeAudioData and prepares an AudioEncoder (AAC, else Opus). null = not possible.
  async function planAudioReencode(file, ctl) {
    if (!('AudioEncoder' in window) || typeof OfflineAudioContext === 'undefined' || file.size > 600 * 1024 * 1024) return null;
    let buf;
    try { const ab = await file.arrayBuffer(); buf = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(ab); } catch (e) { return null; }
    if (!buf || !buf.length) return null;
    const ch = Math.min(2, buf.numberOfChannels), sr = buf.sampleRate;
    let cfg = null, muxCfg = null, note = '';
    for (const c of [{ codec: 'mp4a.40.2', bitrate: 128000, name: 'aac' }, { codec: 'opus', bitrate: 96000, name: 'opus' }]) {
      const t = { codec: c.codec, sampleRate: sr, numberOfChannels: ch, bitrate: c.bitrate };
      try { const r = await AudioEncoder.isConfigSupported(t); if (r.supported) { cfg = t; muxCfg = { codec: c.name, numberOfChannels: ch, sampleRate: sr }; note = c.name === 'aac' ? 're-encoded to AAC' : 're-encoded to Opus (this browser has no AAC encoder; plays in Chrome, Edge and Firefox)'; break; } } catch (e) {}
    }
    if (!cfg) return null;
    return {
      muxCfg, note,
      async run(out, ctl) {
        let err = null; const enc = new AudioEncoder({ output: out, error: e => { err = e; } }); enc.configure(cfg); ctl.closers.push(() => enc.close());
        const N = 4096, planes = []; for (let c = 0; c < ch; c++) planes.push(buf.getChannelData(c));
        for (let i = 0; i < buf.length; i += N) {
          { const se = stopped(ctl); if (se) throw se; } if (err) throw err;
          const n = Math.min(N, buf.length - i), data = new Float32Array(n * ch);
          for (let c = 0; c < ch; c++) data.set(planes[c].subarray(i, i + n), c * n);
          const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(i / sr * 1e6), data });
          await until(() => enc.state !== 'configured' || enc.encodeQueueSize < 8, ctl);
          if (enc.state !== 'configured') { ad.close(); throw stopped(ctl) || err || new Error('audio encoder closed'); }
          try { enc.encode(ad); } finally { ad.close(); }
        }
        await enc.flush().catch(e => { throw stopped(ctl) || err || e; }); if (err) throw err; try { enc.close(); } catch (e) {}
      },
    };
  }

  // ---- applying a result to an item (shared by add-time and Video-settings-time compression) ----
  const cmpLine = it => it.compressed ? `Compressed: ${resLabel(it.compressed.res)} · ${fmtMB(it.compressed.size)} (was ${fmtMB(it.compressed.origSize)})` : '';
  function downloadCompressed(it) {
    if (!it || !it.compressed) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(it.file); a.download = it.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  // Re-probes an existing item with a new file (compressed or the original again), resetting the scan.
  async function swapVideoFile(it, file, compressed) {
    const p = await probeVideo(file);
    if (it.url) URL.revokeObjectURL(it.url);
    const wasForced = it.file.size > EMBED_MAX; // sidecar only because of the size: go back to embedding if it now fits
    Object.assign(it, { name: file.name, file, url: p.url, w: p.w, h: p.h, duration: p.duration, poster: p.poster, thumb: p.thumb, fps: p.fpsEst, fpsEst: p.fpsEst, fpsSnapped: p.fpsSnapped, fpsUnknown: !hasRVFC,
      store: file.size > EMBED_MAX ? 'sidecar' : (wasForced ? 'embed' : it.store),
      compressed, clips: [{ t: 0, name: '', thumb: null }], strip: null, scanned: false, confirmed: false });
  }
  // From the Video settings dialog: compress (always from the original), then reopen the dialog on the new file.
  async function compressFromDialog(it) {
    if (!it || vm.scanning || busy) return;
    const orig = it.orig || { file: it.file, name: it.name };
    closeVid(); busy = true; lockUi(); render();
    try {
      const r = await offerCompress(orig.file, orig.name);
      if (r) { it.orig = orig; await swapVideoFile(it, r.file, r.info); }
    } catch (e) { console.error(e); status(`${orig.name}: ${e.message}`); }
    busy = false; lockUi(); render(); estimate();
    openVid(it, false);
  }
  async function revertFromDialog(it) {
    if (!it || !it.orig || vm.scanning || busy) return;
    const orig = it.orig; closeVid(); busy = true; lockUi(); render();
    try { await swapVideoFile(it, orig.file, null); it.orig = null; } catch (e) { console.error(e); status(`${orig.name}: ${e.message}`); }
    busy = false; lockUi(); render(); estimate();
    openVid(it, false);
  }
  $('vCompress').addEventListener('click', () => compressFromDialog(vm.it));
  $('vCmpDl').addEventListener('click', () => downloadCompressed(vm.it));
  $('vCmpRevert').addEventListener('click', () => revertFromDialog(vm.it));
  // fills the Size section of the Video settings dialog
  function vCmpSection(it) {
    const c = it.compressed;
    $('vCompress').disabled = !cmp.ok; $('vCompress').textContent = c ? 'Compress again…' : 'Downres / compress…';
    $('vCmpInfo').textContent = !cmp.ok ? cmp.reason : c ? `${cmpLine(it)} · ${c.w}×${c.h} · ${c.frames} frames · audio ${c.audio}.` : `${fmtMB(it.file.size)}, not compressed. Compressing happens before the frame-rate estimate and cut detection, keeps every frame, and resets the clips below.`;
    $('vCmpDl').hidden = !c; $('vCmpRevert').hidden = !it.orig;
  }
