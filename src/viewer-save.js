// Review file: unsaved-change tracking, saving notes into the HTML file, the Allow editing bar.
  // ---------- Autosave in this browser (localStorage) ----------
  let t;
  function saveLocal(quiet) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), title: data.title, groups: (data.groups || []).map(g => ({ name: g.name })), items: data.items.map(x => x.kind === 'video' ? { title: x.title, notes: x.notes, comments: x.comments || [] } : { title: x.title, notes: x.notes, marks: x.marks || [], status: x.status || '' }) }));
      if (!quiet) status('Saved in browser ✓', true);
    } catch (e) { if (!quiet) status('Browser storage full: use "Save notes into file"'); }
  }
  // ---------- Unsaved-changes tracking: warn before refresh/close if edits aren't in the file yet ----------
  let editSeq = 0, savedSeq = 0;
  const isDirty = () => editSeq !== savedSeq;
  function syncDirty() { $('dirty').hidden = !isDirty(); }
  if (window.__restoredUnsaved) { delete window.__restoredUnsaved; editSeq = 1; syncDirty(); } // edits from an earlier visit are in the browser but not the file
  function markClean(seq) { savedSeq = seq; syncDirty(); }
  window.addEventListener('beforeunload', e => {
    if (!isDirty()) return;
    e.preventDefault(); e.returnValue = ''; // the browser shows its own "Leave site? Changes may not be saved" dialog
    return '';
  });
  function autosave() { editSeq++; syncDirty(); clearTimeout(t); t = setTimeout(() => saveLocal(false), 400); }
  function status(s, ok) { const st = $('status'); st.textContent = s; st.className = ok ? 'ok' : ''; clearTimeout(status.t); status.t = setTimeout(() => st.textContent = '', 2500); }
  const fileBase = () => (data.title || 'image-notes').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'image-notes';

  // ---------- Save notes into file ----------
  // Chrome / Edge: the File System Access API lets the page write straight back to this HTML file.
  // The first save opens a Save dialog (pick this same file and confirm Replace); after that each save
  // overwrites it silently. The chosen file is remembered in this browser (IndexedDB), so after reopening
  // only a one-click permission prompt is needed. Other browsers: falls back to downloading a copy.
  const CAN_WRITE = typeof window.showSaveFilePicker === 'function';
  const SAVE_LABEL = 'Save notes into file';
  let fileHandle = null;
  const idb = (mode, fn) => new Promise((res, rej) => {
    const r = indexedDB.open('image-notes-files', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('h');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => { const tx = r.result.transaction('h', mode), q = fn(tx.objectStore('h')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); };
  });
  const getStored = () => idb('readonly', st => st.get(data.id)).catch(() => null);
  const putStored = h => idb('readwrite', st => st.put(h, data.id)).catch(() => {});
  function buildHtml() {
    data.savedAt = Date.now();
    const clone = document.documentElement.cloneNode(true);
    // the theme chosen here becomes the file's default; the resolved mode and the storage key are set again on open
    clone.removeAttribute('data-theme'); clone.removeAttribute('data-theme-key');
    clone.querySelectorAll('.theme-seg button').forEach(b => { b.classList.remove('on'); b.removeAttribute('aria-pressed'); });
    clone.querySelector('#pages').innerHTML = '';
    clone.querySelectorAll('.toc').forEach(x => x.remove()); // rebuilt on open
    const cm = clone.querySelector('main'); cm.className = ''; cm.removeAttribute('style');
    clone.querySelector('#selBar').classList.remove('show');
    clone.querySelectorAll('#viewSeg button').forEach(b => b.classList.remove('on'));
    clone.querySelector('#sub').textContent = '';
    clone.querySelector('#status').textContent = '';
    clone.querySelector('#dirty').setAttribute('hidden', '');
    clone.querySelector('#saveHtml').textContent = SAVE_LABEL;
    clone.querySelector('#saveCopy').setAttribute('hidden', '');
    clone.querySelector('#allowBar').classList.remove('show');
    clone.querySelector('#lightbox img').removeAttribute('src');
    clone.querySelector('#lightbox').removeAttribute('style');
    const ce = clone.querySelector('#editor'); ce.classList.remove('open', 'rej'); // editor closed, no leftover state
    ce.querySelector('.stage').classList.remove('drawing'); ce.querySelector('.mk-bar').className = 'mk-bar'; ce.querySelector('.mk-bar').innerHTML = '';
    ce.querySelector('.mk-btn').className = 'mk-btn'; ce.querySelector('.mk-btn').innerHTML = '';
    const ci = ce.querySelector('.ed-img img'); ci.removeAttribute('src'); ci.removeAttribute('alt'); ci.removeAttribute('style');
    const cc = ce.querySelector('canvas'); cc.removeAttribute('width'); cc.removeAttribute('height');
    ce.querySelectorAll('.ed-n,.ed-file').forEach(x => x.textContent = '');
    ce.querySelectorAll('.ed-prev,.ed-next').forEach(x => x.removeAttribute('disabled'));
    ce.querySelectorAll('.rv button').forEach(x => x.classList.remove('on'));
    clone.querySelector('body').removeAttribute('style');
    clone.querySelector('#docTitle').removeAttribute('value');
    clone.querySelector('title').textContent = data.title || 'Image Notes';
    clone.querySelector('#doc-data').textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    // The embedded videos were taken out of the live DOM on load (videoParts keeps their base64 text), so the clone is small;
    // the output is a list of parts rather than one giant string.
    const html = '<!DOCTYPE html>\n' + clone.outerHTML;
    const k = html.indexOf('<!--VIDEOS-->');
    if (k < 0) return [html];
    return [html.slice(0, k), '<!--VIDEOS-->\n', ...videoParts(), html.slice(k + '<!--VIDEOS-->'.length)];
  }
  const thisFileName = () => { try { const n = decodeURIComponent(location.pathname.split('/').pop() || ''); if (/\.html?$/i.test(n)) return n; } catch (e) {} return fileBase() + '.html'; };
  async function writeTo(h, parts) { const w = await h.createWritable(); await w.write(new Blob(parts, { type: 'text/html' })); await w.close(); }
  function pick(name) {
    return window.showSaveFilePicker({ suggestedName: name, id: 'image-notes', types: [{ description: 'HTML file', accept: { 'text/html': ['.html', '.htm'] } }] });
  }
  function showLinked(h) {
    fileHandle = h;
    $('saveHtml').textContent = 'Save'; $('saveHtml').title = `Save into ${h.name} (Ctrl/⌘+S)`;
    $('saveCopy').hidden = false;
  }
  let saving = false;
  async function saveFile(asCopy) {
    if (saving) return; saving = true;
    clearTimeout(t); saveLocal(true); // flush the browser autosave now, quietly, so the file-save message stays visible
    const seq = editSeq; // edits made while the save is running stay marked as unsaved
    try {
      const html = buildHtml();
      if (!CAN_WRITE) { download(new Blob(html, { type: 'text/html' }), fileBase() + '.html'); markClean(seq); status('Updated copy downloaded ✓', true); return; }
      let h = asCopy ? null : (fileHandle || await getStored());
      if (h) {
        let perm = await h.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') perm = await h.requestPermission({ mode: 'readwrite' });
        if (perm !== 'granted') h = null;
      }
      if (!h) {
        if (!asCopy) status('Choose this same file and click Replace');
        h = await pick(asCopy ? fileBase() + '_copy.html' : thisFileName());
      }
      await writeTo(h, html);
      if (asCopy) status(`Copy saved as ${h.name} ✓`, true);
      else { showLinked(h); putStored(h); markClean(seq); status(`Saved to ${h.name} ✓`, true); }
    } catch (e) {
      if (e && e.name === 'AbortError') status('Save cancelled');
      else { console.error(e); download(new Blob(buildHtml(), { type: 'text/html' }), fileBase() + '.html'); markClean(seq); status('Could not write the file, so a copy was downloaded'); }
    } finally { saving = false; }
  }
  $('saveHtml').addEventListener('click', () => saveFile(false));
  $('saveCopy').addEventListener('click', () => saveFile(true));
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); saveFile(false); } });
  if (!CAN_WRITE) $('saveHtml').title = 'This browser cannot write to files directly, so this downloads an updated copy (Chrome or Edge can save over the file itself)';
  // ---------- On open: ask once for permission to save into this file ----------
  // Browsers only show a permission prompt after a click, so a bar appears on open with an "Allow editing"
  // button. If this file was linked before, the click shows Chrome/Edge's prompt with "Allow on every visit";
  // once that is chosen, later opens need nothing and the bar stays hidden.
  const bar = $('allowBar'), msg = $('allowMsg');
  const hideBar = () => bar.classList.remove('show');
  function showBar(h) {
    msg.innerHTML = h
      ? `To save notes straight into <b></b>, click <b>Allow editing</b>, then choose <b>Allow on every visit</b> so you aren't asked again.`
      : `To let <b>Save</b> write straight into this file, click <b>Allow editing</b>, pick this same file (<b></b>) and click <b>Replace</b>. This is needed once.`;
    msg.querySelectorAll('b')[h ? 0 : 2].textContent = h ? h.name : thisFileName();
    bar.classList.add('show');
  }
  $('allowX').addEventListener('click', hideBar);
  $('allowBtn').addEventListener('click', async () => {
    clearTimeout(t); saveLocal(true);
    const seq = editSeq;
    try {
      let h = fileHandle || await getStored();
      if (h) {
        const perm = await h.requestPermission({ mode: 'readwrite' });
        if (perm !== 'granted') { status('Editing not allowed: Save will ask again'); return; }
      } else {
        h = await pick(thisFileName());
        await writeTo(h, buildHtml()); // links the file and saves the current notes into it
        putStored(h); markClean(seq);
      }
      showLinked(h); hideBar(); status(`Saving into ${h.name} is on ✓`, true);
    } catch (e) {
      if (e && e.name === 'AbortError') status('Cancelled'); else { console.error(e); status('Could not get access to the file'); }
    }
  });
  if (CAN_WRITE) getStored().then(async h => {
    if (h) {
      showLinked(h);
      let perm = 'prompt'; try { perm = await h.queryPermission({ mode: 'readwrite' }); } catch (e) {}
      if (perm === 'granted') { status(`Saving into ${h.name} ✓`, true); return; }
    }
    showBar(h);
  });

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  $('exportPdf').addEventListener('click', async () => {
