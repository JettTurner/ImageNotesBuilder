// Builder: templates, encoding, download, and the Generate HTML (review file) export.

  function viewerTemplate() { return decodeTemplate('viewer-template'); }
  function decodeTemplate(id) {
    const b = atob($(id).textContent.trim());
    const bytes = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  // ---------- shared by both exports: ordered images with their section + label, then encoding ----------
  function collect() {
    const L = labels();
    const groups = [], out = [];
    let g = -1;
    for (const it of items) {
      if (it.kind === 'sec') { groups.push({ name: it.name.trim() || `Section ${groups.length + 1}` }); g = groups.length - 1; continue; }
      out.push({ it, g, label: L.get(it.uid) });
    }
    // drop empty sections and re-index
    const used = [...new Set(out.map(o => o.g).filter(x => x >= 0))];
    const remap = new Map(used.map((x, k) => [x, k]));
    return { out, remap, groups: used.map(x => groups[x]) };
  }
  // Encodes every image with the current settings, showing the progress bar. Returns {enc, failed}.
  async function encodeAll(out, remap) {
    const prog = $('progress'); prog.classList.add('show');
    const total = out.length; progress('Processing files…', 0, total, out[0].it.name); await paint();
    const enc = [], failed = [], vparts = []; let vidN = 0;
    for (let k = 0; k < total; k++) {
      const o = out[k];
      try {
        if (o.it.kind === 'video') {
          progress(o.it.store === 'embed' ? 'Embedding video…' : 'Processing files…', k, total, o.it.name); await paint();
          const item = await encodeVideo(o, ++vidN, vparts); item.g = o.g >= 0 ? remap.get(o.g) : -1;
          enc.push(item);
        } else {
          const { img, url } = await decode(o.it.file);
          const r = encode(img, set.max, set.fmt, set.q);
          URL.revokeObjectURL(url);
          enc.push({ name: o.it.name, src: r.src, w: r.w, h: r.h, g: o.g >= 0 ? remap.get(o.g) : -1, label: o.label, title: '', notes: '' });
        }
      } catch (e) { console.error(e); failed.push(o.it.name); }
      progress('Processing files…', k + 1, total, o.it.name);
      await paint();
    }
    return { enc, failed, vparts };
  }
  const fileBase = title => ((title || 'image-notes').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'image-notes');
  function download(parts, name) {
    const blob = new Blob(Array.isArray(parts) ? parts : [parts], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    return blob.size;
  }
  function finish(enc, failed, name, size, note) {
    busy = false; if (enc.length) genSnap = snap(); lockUi();
    $('pfile').textContent = failed.length ? `Skipped ${failed.length} unreadable file(s): ${failed.join(', ')}` : `Done: ${name} is ${fmtMB(size)}.`;
    setTimeout(() => { if (!busy) $('progress').classList.remove('show'); }, 2500);
    status(`Generated ${name} (${fmtMB(size)}). ${note}`);
  }

  // ---------- generate (review HTML) ----------
  $('generate').addEventListener('click', async () => {
    readSettings();
    const title = $('docTitle').value.trim();
    const unconfirmed = nextUnconfirmed();
    if (unconfirmed) { status('Confirm the video settings first.'); openVid(unconfirmed, true); return; }
    const { out, remap, groups: finalGroups } = collect();
    busy = true; lockUi();
    const { enc, failed, vparts } = await encodeAll(out, remap);
    const data = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      title, savedAt: 0, numbering: set.numbering, groups: finalGroups, items: enc
    };
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    // assemble as parts (the embedded videos can be hundreds of MB; never build one giant string)
    // the file's id (keys its remembered theme in localStorage) and the builder's current theme as the file's default
    const [head0, rest] = viewerTemplate().split('__DOC_DATA__');
    const head = head0.replace('<html lang="en" data-theme-pref="system">', `<html lang="en" data-doc="${data.id}" data-theme-pref="${THEME.pref}">`);
    const vi = rest.indexOf('<!--VIDEOS-->');
    const parts = vi >= 0 ? [head, json, rest.slice(0, vi), ...vparts, rest.slice(vi)] : [head, json, rest];
    const name = fileBase(title) + '.html';
    finish(enc, failed, name, download(parts, name), 'Open it to add notes.');
  });
