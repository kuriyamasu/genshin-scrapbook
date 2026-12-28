const Exporter = {
  _cap(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  },

  _getOwnedCharacters() {
    const list = (typeof CHARACTERS !== 'undefined' && Array.isArray(CHARACTERS))
      ? CHARACTERS
      : [];
    const collection = Storage.load();
    return list.filter(c => collection[c.id]);
  },

  _notify(title, message, icon = 'ℹ️') {
    if (typeof Modal !== 'undefined') {
      Modal.open(`
        <div class="completion-box">
          <div class="trophy">${icon}</div>
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(message)}</p>
          <div class="modal-actions" style="justify-content:center">
            <button class="modal-btn primary" data-action="close">OK</button>
          </div>
        </div>
      `);
      Modal.content.querySelector('[data-action="close"]').onclick = () => Modal.close();
    } else {
      alert(message);
    }
  },

  confirmExportJSON(onConfirm) {
    if (typeof Modal === 'undefined') { onConfirm(); return; }
    Modal.open(`
      <h3>Export JSON?</h3>
      <p>This will export only characters marked as owned into a JSON file.</p>
      <div class="modal-actions">
        <button class="modal-btn" data-action="cancel">Cancel</button>
        <button class="modal-btn primary" data-action="confirm">Export</button>
      </div>
    `);
    Modal.content.querySelector('[data-action="cancel"]').onclick = () => Modal.close();
    Modal.content.querySelector('[data-action="confirm"]').onclick = () => onConfirm();
  },

  confirmExportPDF(onConfirm) {
    if (typeof Modal === 'undefined') { onConfirm(); return; }
    Modal.open(`
      <h3>Export PDF?</h3>
      <p>This will open a print-ready page containing only owned characters.</p>
      <div class="modal-actions">
        <button class="modal-btn" data-action="cancel">Cancel</button>
        <button class="modal-btn primary" data-action="confirm">Export</button>
      </div>
    `);
    Modal.content.querySelector('[data-action="cancel"]').onclick = () => Modal.close();
    Modal.content.querySelector('[data-action="confirm"]').onclick = () => onConfirm();
  },

  toJSON() {
    const owned = this._getOwnedCharacters();
    if (owned.length === 0) {
      this._notify('Nothing to Export', 'No characters marked as owned yet.', '⚠️');
      return;
    }
    const payload = {
      exportedAt: new Date().toISOString(),
      totalOwned: owned.length,
      characters: owned.map(c => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        quality: c.rarity,
        element: this._cap(c.element),
        weapon: this._cap(c.weapon),
        region: this._cap(c.region),
        archon: c.archon,
        birthday: c.birthday,
        version: c.version,
        releaseDate: c.releaseDate
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    this._download(blob, 'genshin-owned-collection.json');
    Modal.close();
  },

  toPDF() {
    const owned = this._getOwnedCharacters();
    if (owned.length === 0) {
      this._notify('Nothing to Export', 'No characters marked as owned yet.', '⚠️');
      return;
    }
    const win = window.open('', '_blank');
    if (!win) {
      this._notify('Popup Blocked', 'Please allow popups to export PDF.', '⚠️');
      return;
    }
    const counts = {};
    owned.forEach(c => { counts[c.element] = (counts[c.element] || 0) + 1; });
    const summary = Object.entries(counts)
      .map(([el, n]) => `${this._cap(el)}: ${n}`)
      .join(' · ');

    const rows = owned.map((c, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${c.name}</td>
        <td>${c.rarity}★</td>
        <td>${this._cap(c.element)}</td>
        <td>${this._cap(c.weapon)}</td>
        <td>${this._cap(c.region)}</td>
        <td>${c.version}</td>
      </tr>
    `).join('');

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Genshin Scrapbook - Owned Collection</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 32px; color: #111; }
          h1 { margin: 0 0 4px; font-size: 22px; }
          p.meta { color: #666; font-size: 13px; margin: 0 0 4px; }
          p.summary { color: #444; font-size: 12px; margin: 0 0 20px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; }
          th { background: #f5f5f5; }
          tr:nth-child(even) td { background: #fafafa; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <h1>Genshin Scrapbook — Owned Collection</h1>
        <p class="meta">Total: ${owned.length} characters · Exported: ${new Date().toLocaleString('en-US')}</p>
        <p class="summary">Element summary: ${summary}</p>
        <table>
          <thead>
            <tr><th>#</th><th>Name</th><th>Rarity</th><th>Element</th><th>Weapon</th><th>Region</th><th>Version</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <script>window.onload = () => { window.print(); };<\/script>
      </body>
      </html>
    `);
    win.document.close();
    Modal.close();
  },

  _download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
};