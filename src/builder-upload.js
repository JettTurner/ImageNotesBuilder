// Builder: the uploader. Drop zone and file input, image decoding and resizing, adding photos and videos.
  // ---------- file input ----------
  drop.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => { addFiles(e.target.files); fileInput.value = ''; });
  const isFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  ['dragenter','dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); if (isFiles(e)) drop.classList.add('over'); }));
  ['dragleave','drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { if (isFiles(e)) addFiles(e.dataTransfer.files); });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => { e.preventDefault(); if (isFiles(e) && !drop.contains(e.target)) addFiles(e.dataTransfer.files); });

  function decode(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Unreadable: ' + file.name)); };
      img.src = url;
    });
  }
  function encode(img, max, fmt, q) {
    let w = img.naturalWidth, h = img.naturalHeight;
    const s = max ? Math.min(1, max / Math.max(w, h)) : 1; w = Math.round(w * s); h = Math.round(h * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (fmt !== 'image/png') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); } // JPEG has no transparency
    ctx.drawImage(img, 0, 0, w, h);
    return { src: c.toDataURL(fmt, q / 100), w, h };
  }
  // On load, keep the original file plus a small preview; the real encoding happens at Generate with the chosen settings
  async function loadImage(file) {
    const { img, url } = await decode(file);
    const t = encode(img, 360, 'image/jpeg', 80);
    URL.revokeObjectURL(url);
    return { thumb: t.src, w: img.naturalWidth, h: img.naturalHeight };
  }

  const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  function progress(label, n, total, name) {
    const pct = total ? Math.round(n / total * 100) : 0;
    $('plabel').textContent = label; $('pcount').textContent = `${n} / ${total}`; $('ppct').textContent = pct + '%';
    $('pfill').style.width = pct + '%'; if (name !== undefined) $('pfile').textContent = name;
    status(`${label} ${n} / ${total}`);
  }

  async function addFiles(list) {
    const files = [...list].filter(f => f.type.startsWith('image/') || isVideoFile(f));
    if (!files.length || busy) return;
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    let done = 0; const failed = [], total = files.length, prog = $('progress');
    busy = true; lockUi(); prog.classList.add('show'); progress('Loading files…', 0, total, files[0].name);
    await paint();
    for (const f of files) {
      $('pfile').textContent = f.name;
      try {
        if (isVideoFile(f)) { $('pfile').textContent = f.name + ' (checking the video and estimating its frame rate…)'; await paint(); items.push(await loadVideo(f)); }
        else items.push({ kind: 'img', uid: ++uidSeq, name: f.name, file: f, ...(await loadImage(f)) });
      } catch (e) { failed.push(isVideoFile(f) ? e.message : f.name); }
      progress('Loading files…', ++done, total, f.name);
      render(); await paint();
    }
    busy = false;
    $('pfile').textContent = failed.length ? `Done. Skipped ${failed.length} file(s): ${failed.join('; ')}` : `Done, ${total} file${total > 1 ? 's' : ''} loaded.`;
    status(failed.length ? `Skipped ${failed.length} file(s): ${failed.join('; ')}` : '');
    render(); estimate();
    setTimeout(() => { if (!busy) prog.classList.remove('show'); }, failed.length ? 12000 : 1500);
    const nx = nextUnconfirmed(); if (nx) openVid(nx, true);
  }
