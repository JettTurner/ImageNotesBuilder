// Review file: shared state. Loads the document data, restores autosaved edits, sets the header.
  const $ = id => document.getElementById(id);
  const data = JSON.parse($('doc-data').textContent);
  const KEY = 'image-notes:' + data.id;

  // Restore unsaved edits made in this browser (autosave), if newer than the file's own content
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.savedAt > (data.savedAt || 0)) {
      window.__restoredUnsaved = true;
      data.title = saved.title;
      if (Array.isArray(saved.groups) && data.groups) saved.groups.forEach((g, k) => { if (data.groups[k] && g && typeof g.name === 'string') data.groups[k].name = g.name; });
      saved.items.forEach((s, i) => { const d = data.items[i]; if (!d) return; d.title = s.title; d.notes = s.notes; if (typeof s.status === 'string') d.status = s.status; if (Array.isArray(s.marks)) d.marks = s.marks; if (d.kind === 'video' && Array.isArray(s.comments)) d.comments = s.comments; });
    }
  } catch (e) {}

  const titleEl = $('docTitle');
  titleEl.value = data.title || '';
  document.title = data.title || 'Image Notes';
  const nImg = data.items.filter(x => x.kind !== 'video').length, nVid = data.items.length - nImg;
  $('sub').textContent = `${[nImg ? `${nImg} image${nImg === 1 ? '' : 's'}` : '', nVid ? `${nVid} video${nVid === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ')}${(data.groups || []).length ? ` in ${data.groups.length} section${data.groups.length > 1 ? 's' : ''}` : ''} · notes and markup auto-save in this browser · click a card to add a caption, notes, markup and a review status · click “Save notes into file” (Ctrl/⌘+S) to write them into the HTML`;

  function init() { buildCards(); }
