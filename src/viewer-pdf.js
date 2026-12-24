// Review file: Export to PDF for photos and the shared page helpers. Video pages come from viewer-video.js.
    status('Building PDF…'); await new Promise(r => setTimeout(r, 30));
    try { buildPdf(); status('PDF exported ✓', true); }
    catch (e) { console.error(e); alert('PDF export failed: ' + e.message); }
  });

  function buildPdf() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: $('pageSize').value, orientation: $('orient').value });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    const M = 40, CW = W - M * 2, LH = 14.5, footer = 24;
    // PDF theme (header select): Light is the default because it prints better. Dark paints a page background on every
    // page and uses light text; images and the status colours are the same in both. PT is the palette, passed to pdfVideo.
    const dark = $('pdfTheme') && $('pdfTheme').value === 'dark';
    const PT = dark
      ? { dark: true, bg: [22, 25, 33], ink: [232, 235, 242], body: [214, 219, 228], muted: [160, 168, 184], foot: [140, 148, 165], label: [200, 206, 218], dim: [120, 128, 145], border: [70, 78, 95], cell: [90, 98, 115], accent: [122, 162, 255] }
      : { dark: false, bg: null, ink: [30, 30, 30], body: [60, 60, 60], muted: [120, 120, 120], foot: [150, 150, 150], label: [80, 80, 80], dim: [130, 130, 130], border: [220, 220, 220], cell: [200, 200, 200], accent: [47, 111, 237] };
    const paintBg = () => { if (!PT.bg) return; doc.setFillColor(...PT.bg); doc.rect(0, 0, W, H, 'F'); };
    { const rawAddPage = doc.addPage.bind(doc); doc.addPage = (...a) => { const r = rawAddPage(...a); paintBg(); return r; }; }
    paintBg();
    // the export moment is baked in: first-page header, every page footer, and the PDF's CreationDate
    const exportedAt = new Date();
    let stamp = exportedAt.toISOString().slice(0, 16).replace('T', ' ');
    try { stamp = exportedAt.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
    stamp = 'Exported ' + stamp;
    try { doc.setCreationDate(exportedAt); } catch (e) {}
    const title = (data.title || '').trim(), n = data.items.length;
    try { doc.setProperties({ title: title || 'Image Notes', subject: `${title ? title + ' · ' : ''}${stamp}`, creator: 'Image Notes' }); } catch (e) {}
    const groups = data.groups || [], secPages = groups.length && $('secPages').checked;
    const gName = it => (typeof it.g === 'number' && it.g >= 0 && groups[it.g]) ? (groups[it.g].name || `Section ${it.g + 1}`) : '';
    let curPos = 0;
    const foot = i => {
      const it = data.items[i];
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...PT.foot);
      if (gName(it)) doc.text(`Section ${it.g + 1}: ${gName(it)}`, M, H - M / 2);
      doc.text(`${it.kind === 'video' ? 'Video' : 'Image'} ${it.label || i + 1} · ${curPos + 1} of ${total}`, W - M, H - M / 2, { align: 'right' });
    };
    let first = true, lastG = -2;
    const skip = $('skipRejected').checked;
    const list = data.items.map((it, i) => ({ it, i })).filter(o => o.it.kind === 'video' ? videoHasPdfContent(o.it, skip) : !(skip && o.it.status === 'rejected'));
    if (!list.length) throw new Error('Nothing to export: every item is disapproved and "Skip disapproved" is on, or the videos have no comments yet.');
    const total = list.length;
    const newPage = () => { if (!first) doc.addPage(); first = false; };

    list.forEach(({ it, i }, pos) => {
      const g = typeof it.g === 'number' ? it.g : -1;
      if (secPages && g >= 0 && g !== lastG) {
        if (!first) doc.addPage();
        first = false;
        const cnt = list.filter(o => o.it.g === g).length;
        doc.setFillColor(...PT.accent); doc.rect(M, H * 0.38 - 30, 40, 4, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...PT.accent); doc.text(`SECTION ${g + 1}`, M, H * 0.38 - 8);
        doc.setFontSize(28); doc.setTextColor(...PT.ink);
        const tl = doc.splitTextToSize(gName(it), CW); doc.text(tl, M, H * 0.38 + 26);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...PT.muted);
        doc.text(`${cnt} item${cnt > 1 ? 's' : ''}${title ? '  ·  ' + title : ''}`, M, H * 0.38 + 26 + tl.length * 32);
      }
      lastG = g;
      curPos = pos;
      if (it.kind === 'video') { pdfVideo(doc, { W, H, M, CW, LH, footer, title, gName, newPage, foot: () => foot(i), skip, PT }, it, i); return; }
      if (!first) doc.addPage();
      first = false;
      let y = M;
      const eyebrow = [title, gName(it)].filter(Boolean).join('  ·  ');
      if (eyebrow) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...PT.muted); doc.text(doc.splitTextToSize(eyebrow, CW)[0], M, y); y += 16; }
      const heading = (it.title || '').trim() || `Image ${it.label || i + 1}`;
      let badgeW = 0;
      if (it.status === 'approved' || it.status === 'rejected') {
        const txt = it.status === 'approved' ? 'APPROVED' : 'DISAPPROVED';
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
        badgeW = doc.getTextWidth(txt) + 14;
        if (it.status === 'approved') doc.setFillColor(31, 157, 85); else doc.setFillColor(214, 69, 69);
        doc.roundedRect(W - M - badgeW, y - 2, badgeW, 16, 3, 3, 'F');
        doc.setTextColor(255); doc.text(txt, W - M - badgeW / 2, y + 9, { align: 'center' });
      }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(...(it.status === 'rejected' ? PT.dim : PT.ink));
      const hl = doc.splitTextToSize(heading, CW - badgeW - 10); doc.text(hl, M, y + 10); y += hl.length * 17 + 2;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...PT.muted); doc.text(it.name, M, y + 4); y += 18;

      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      const lines = (it.notes || '').trim() ? doc.splitTextToSize(it.notes.replace(/\r/g, ''), CW) : [];
      const notesNeed = lines.length ? Math.min(lines.length * LH + 30, (H - y - M - footer) * 0.45) : 0;
      const maxH = H - y - M - footer - notesNeed;
      const s = Math.min(CW / it.w, maxH / it.h), iw = it.w * s, ih = it.h * s, x = M + (CW - iw) / 2;
      // always flatten to JPEG: handles WebP/PNG sources and any markup
      doc.addImage(composite(it, it.status === 'rejected'), 'JPEG', x, y, iw, ih, undefined, 'FAST');
      doc.setDrawColor(...PT.border); doc.rect(x, y, iw, ih);
      y += ih + 18;

      if (lines.length) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...PT.label); doc.text('Notes', M, y); y += 15;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...PT.ink);
        for (const line of lines) {
          if (y > H - M - footer) {
            foot(i); doc.addPage(); y = M + 10;
            doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(...PT.muted); doc.text(`Notes continued — ${heading}`, M, y); y += 18;
            doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...PT.ink);
          }
          doc.text(line, M, y); y += LH;
        }
      }
      foot(i);
    });
    // export stamp on every page (footer, centred) and in the first page's header
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...PT.foot);
      doc.text(stamp, W / 2, H - M / 2, { align: 'center' });
      if (p === 1) doc.text(stamp, W - M, M - 14, { align: 'right' });
    }
    doc.save(fileBase() + (PT.dark ? '_dark' : '') + '.pdf');
  }
