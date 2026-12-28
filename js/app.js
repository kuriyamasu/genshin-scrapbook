let CHARACTERS = [];
let CURRENT_PAGE = 1;
const PER_PAGE = 24;

const ELEMENT_ICONS = {
  pyro: '🔥', hydro: '💧', anemo: '🍃', electro: '⚡',
  dendro: '🌿', cryo: '❄️', geo: '🪨'
};

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

/* ================= MODAL SYSTEM ================= */
const Modal = {
  overlay: null,
  content: null,

  init() {
    this.overlay = document.getElementById('modal-overlay');
    this.content = document.getElementById('modal-content');
    document.getElementById('modal-close')?.addEventListener('click', () => this.close());
    this.overlay?.addEventListener('click', e => {
      if (e.target === this.overlay) this.close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.overlay?.hidden) this.close();
    });
  },

  open(html) {
    if (!this.overlay) this.init();
    if (!this.overlay) return;
    this.content.innerHTML = html;
    this.overlay.hidden = false;
  },

  close() {
    if (this.overlay) this.overlay.hidden = true;
  },

  confirmClaim(character, onConfirm) {
    this.open(`
      <h3>Claim ${escapeHtml(character.name)}?</h3>
      <p>This will mark the character as owned in your collection.</p>
      <div class="modal-actions">
        <button class="modal-btn" data-action="cancel">Cancel</button>
        <button class="modal-btn primary" data-action="confirm">Claim</button>
      </div>
    `);
    this.content.querySelector('[data-action="cancel"]').onclick = () => this.close();
    this.content.querySelector('[data-action="confirm"]').onclick = () => onConfirm();
  },

  confirmUnclaim(character, onConfirm) {
    this.open(`
      <h3>Unclaim ${escapeHtml(character.name)}?</h3>
      <p>This will remove the character from your owned collection.</p>
      <div class="modal-actions">
        <button class="modal-btn" data-action="cancel">Cancel</button>
        <button class="modal-btn danger" data-action="confirm">Unclaim</button>
      </div>
    `);
    this.content.querySelector('[data-action="cancel"]').onclick = () => this.close();
    this.content.querySelector('[data-action="confirm"]').onclick = () => onConfirm();
  },

  confirmReset(onConfirm) {
    this.open(`
      <h3>Reset Collection?</h3>
      <p>This will remove <strong>all owned marks</strong> from your collection. This action cannot be undone.</p>
      <div class="modal-actions">
        <button class="modal-btn" data-action="cancel">Cancel</button>
        <button class="modal-btn danger" data-action="confirm">Reset</button>
      </div>
    `);
    this.content.querySelector('[data-action="cancel"]').onclick = () => this.close();
    this.content.querySelector('[data-action="confirm"]').onclick = () => onConfirm();
  },

  showClaimSuccess(character) {
    this.open(`
      <div class="completion-box">
        <div class="trophy">🎉</div>
        <h3>${escapeHtml(character.name)} Claimed!</h3>
        <p>${escapeHtml(character.name)} has been added to your collection.</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="modal-btn primary" data-action="close">Nice!</button>
        </div>
      </div>
    `);
    this.content.querySelector('[data-action="close"]').onclick = () => this.close();
  },

  showUnclaimSuccess(character) {
    this.open(`
      <div class="completion-box">
        <div class="trophy">🗑️</div>
        <h3>${escapeHtml(character.name)} Unclaimed</h3>
        <p>${escapeHtml(character.name)} has been removed from your collection.</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="modal-btn primary" data-action="close">OK</button>
        </div>
      </div>
    `);
    this.content.querySelector('[data-action="close"]').onclick = () => this.close();
  },

  showResetSuccess() {
    this.open(`
      <div class="completion-box">
        <div class="trophy">🧹</div>
        <h3>Collection Reset</h3>
        <p>All owned marks have been cleared.</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="modal-btn primary" data-action="close">OK</button>
        </div>
      </div>
    `);
    this.content.querySelector('[data-action="close"]').onclick = () => this.close();
  },

  showImportSuccess(count) {
    this.open(`
      <div class="completion-box">
        <div class="trophy">📥</div>
        <h3>Import Successful</h3>
        <p>Successfully imported <strong>${count}</strong> character(s) into your collection.</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="modal-btn primary" data-action="close">Great!</button>
        </div>
      </div>
    `);
    this.content.querySelector('[data-action="close"]').onclick = () => this.close();
  },

  showImportError(message) {
    this.open(`
      <div class="completion-box">
        <div class="trophy">⚠️</div>
        <h3>Import Failed</h3>
        <p>${escapeHtml(message)}</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="modal-btn primary" data-action="close">OK</button>
        </div>
      </div>
    `);
    this.content.querySelector('[data-action="close"]').onclick = () => this.close();
  },

  showCompletion(total) {
    this.open(`
      <div class="completion-box">
        <div class="trophy">🏆</div>
        <h3>100% Completion!</h3>
        <p>You have claimed all ${total} characters. The Scrapbook is complete!</p>
        <div class="modal-actions" style="justify-content:center">
          <button class="modal-btn primary" data-action="close">Awesome!</button>
        </div>
      </div>
    `);
    this.content.querySelector('[data-action="close"]').onclick = () => this.close();
    this.triggerConfetti();
  },

  triggerConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    canvas.hidden = false;
    const ctx = canvas.getContext('2d');
    const W = canvas.width = window.innerWidth;
    const H = canvas.height = window.innerHeight;
    const colors = ['#d4af37', '#ff6b4a', '#4cc9f0', '#b388ff', '#74c69d', '#ffd166'];
    const pieces = Array.from({ length: 140 }, () => ({
      x: Math.random() * W,
      y: Math.random() * -H,
      r: Math.random() * 6 + 3,
      c: colors[Math.floor(Math.random() * colors.length)],
      vy: Math.random() * 3 + 2,
      vx: Math.random() * 2 - 1,
      rot: Math.random() * Math.PI,
      vr: Math.random() * 0.1 - 0.05
    }));

    let frames = 0;
    const maxFrames = 240;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > H + 20) { p.y = -10; p.x = Math.random() * W; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        ctx.restore();
      });
      frames++;
      if (frames < maxFrames) requestAnimationFrame(draw);
      else {
        ctx.clearRect(0, 0, W, H);
        canvas.hidden = true;
      }
    };
    draw();
  }
};

/* ================= URL STATE ================= */
function getStateFromURL() {
  const p = new URLSearchParams(location.search);
  return {
    page: Math.max(1, Number(p.get('page')) || 1),
    q: p.get('q') || '',
    element: p.get('element') || '',
    rarity: p.get('rarity') || '',
    region: p.get('region') || '',
    weapon: p.get('weapon') || '',
    sort: p.get('sort') || 'order',
    owned: p.get('owned') === '1',
    archon: p.get('archon') === '1'
  };
}

function setStateToURL() {
  const p = new URLSearchParams();
  if (CURRENT_PAGE > 1) p.set('page', CURRENT_PAGE);
  const q = document.getElementById('search')?.value.trim();
  const el = document.getElementById('filter-element')?.value;
  const rar = document.getElementById('filter-rarity')?.value;
  const reg = document.getElementById('filter-region')?.value;
  const wpn = document.getElementById('filter-weapon')?.value;
  const sort = document.getElementById('filter-sort')?.value;
  if (q) p.set('q', q);
  if (el) p.set('element', el);
  if (rar) p.set('rarity', rar);
  if (reg) p.set('region', reg);
  if (wpn) p.set('weapon', wpn);
  if (sort && sort !== 'order') p.set('sort', sort);
  if (document.getElementById('filter-owned')?.checked) p.set('owned', '1');
  if (document.getElementById('filter-archon')?.checked) p.set('archon', '1');
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

function applyStateToInputs(s) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('search', s.q);
  set('filter-element', s.element);
  set('filter-rarity', s.rarity);
  set('filter-region', s.region);
  set('filter-weapon', s.weapon);
  set('filter-sort', s.sort);
  const owned = document.getElementById('filter-owned'); if (owned) owned.checked = s.owned;
  const archon = document.getElementById('filter-archon'); if (archon) archon.checked = s.archon;
}

/* ================= DATA LOAD ================= */
async function loadCharacters() {
  const paths = ['data/genshin.json', 'data/characters.json', 'genshin.json'];
  let raw = null;
  for (const path of paths) {
    try {
      const res = await fetch(path);
      if (res.ok) { raw = await res.json(); break; }
    } catch {}
  }
  if (!raw) {
    const grid = document.getElementById('grid');
    if (grid) {
      grid.innerHTML = `<div class="empty-state"><div class="big">⚠️</div><p>Failed to load JSON data. Make sure <code>data/genshin.json</code> exists and is served via a local server.</p></div>`;
    }
    return;
  }
  CHARACTERS = raw.map(c => ({
    id: String(c.id),
    slug: c.slug,
    name: c.name,
    gender: c.gender,
    rarity: c.quality,
    element: c.element,
    weapon: c.weapon,
    region: c.region,
    archon: c.archon,
    birthday: c.birthday,
    version: c.version,
    releaseDate: c.releaseDate,
    image: `assets/characters/${c.slug}.webp`,
    orderVersion: c.orderVersion || 0
  }));

  const regionSelect = document.getElementById('filter-region');
  if (regionSelect) {
    const regions = [...new Set(CHARACTERS.map(c => c.region).filter(Boolean))].sort();
    regions.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = capitalize(r);
      regionSelect.appendChild(opt);
    });
  }
}

function getFilteredCharacters() {
  const q = (document.getElementById('search')?.value || '').toLowerCase();
  const el = (document.getElementById('filter-element')?.value || '').toLowerCase();
  const rar = document.getElementById('filter-rarity')?.value || '';
  const reg = (document.getElementById('filter-region')?.value || '').toLowerCase();
  const wpn = (document.getElementById('filter-weapon')?.value || '').toLowerCase();
  const sort = document.getElementById('filter-sort')?.value || 'order';
  const ownedOnly = document.getElementById('filter-owned')?.checked || false;
  const archonOnly = document.getElementById('filter-archon')?.checked || false;
  const collection = Storage.load();

  let list = CHARACTERS.filter(c => {
    if (q && !(`${c.name} ${c.slug} ${c.region}`.toLowerCase().includes(q))) return false;
    if (el && c.element !== el) return false;
    if (rar && String(c.rarity) !== rar) return false;
    if (reg && c.region !== reg) return false;
    if (wpn && c.weapon !== wpn) return false;
    if (ownedOnly && !collection[c.id]) return false;
    if (archonOnly && !c.archon) return false;
    return true;
  });

  const cmp = {
    'name-asc': (a, b) => a.name.localeCompare(b.name),
    'name-desc': (a, b) => b.name.localeCompare(a.name),
    'rarity-desc': (a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name),
    'version-desc': (a, b) => (b.orderVersion || 0) - (a.orderVersion || 0),
    'release-desc': (a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''),
    'order': () => 0
  }[sort];

  if (cmp) list = [...list].sort(cmp);
  return list;
}

/* ================= STATS & COMPLETION ================= */
function renderStats() {
  const bar = document.getElementById('stats-bar');
  if (!bar) return;
  const collection = Storage.load();
  const ownedList = CHARACTERS.filter(c => collection[c.id]);
  const owned = ownedList.length;
  const total = CHARACTERS.length;
  const pct = total ? Math.round((owned / total) * 100) : 0;
  const fiveStar = ownedList.filter(c => c.rarity === 5).length;
  const fourStar = ownedList.filter(c => c.rarity === 4).length;

  bar.innerHTML = `
    <div class="progress-wrap">
      <div class="stat-pill"><strong>${owned}/${total}</strong> (${pct}%)</div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>
    <div class="stat-pill">5★: <strong>${fiveStar}</strong></div>
    <div class="stat-pill">4★: <strong>${fourStar}</strong></div>
  `;
}

function checkCompletionAfterChange() {
  const collection = Storage.load();
  const ownedCount = CHARACTERS.filter(c => collection[c.id]).length;
  if (CHARACTERS.length > 0 && ownedCount === CHARACTERS.length) {
    Modal.showCompletion(CHARACTERS.length);
    return true;
  }
  return false;
}

/* ================= PAGINATION ================= */
function renderPagination(totalPages) {
  const pag = document.getElementById('pagination');
  if (!pag) return;
  if (totalPages <= 1) { pag.innerHTML = ''; return; }

  const parts = [];
  const pushBtn = (p, label = p, active = false, disabled = false) => {
    parts.push(`<button data-page="${p}" class="${active ? 'active' : ''}" ${disabled ? 'disabled' : ''}>${label}</button>`);
  };
  pushBtn(CURRENT_PAGE - 1, '←', false, CURRENT_PAGE === 1);
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= CURRENT_PAGE - 1 && i <= CURRENT_PAGE + 1)) {
      pushBtn(i, i, i === CURRENT_PAGE);
    } else if (i === CURRENT_PAGE - 2 || i === CURRENT_PAGE + 2) {
      parts.push('<span class="ellipsis">…</span>');
    }
  }
  pushBtn(CURRENT_PAGE + 1, '→', false, CURRENT_PAGE === totalPages);
  pag.innerHTML = parts.join('');

  pag.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = Number(btn.dataset.page);
      if (!p || p === CURRENT_PAGE || p < 1 || p > totalPages) return;
      CURRENT_PAGE = p;
      renderGrid();
      setStateToURL();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

/* ================= GRID ================= */
function renderGrid() {
  const grid = document.getElementById('grid');
  if (!grid) return;
  const collection = Storage.load();
  const filtered = getFilteredCharacters();
  const totalPages = Math.ceil(filtered.length / PER_PAGE) || 1;
  if (CURRENT_PAGE > totalPages) CURRENT_PAGE = totalPages;
  const start = (CURRENT_PAGE - 1) * PER_PAGE;
  const pageItems = filtered.slice(start, start + PER_PAGE);

  if (pageItems.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="big">🔍</div>
        <p>No characters match the current filters.</p>
      </div>`;
    renderPagination(1);
    renderStats();
    return;
  }

  grid.innerHTML = pageItems.map(c => {
    const owned = !!collection[c.id];
    return `
    <div class="card ${owned ? 'owned' : ''}" data-id="${c.id}">
      ${owned ? '<span class="owned-mark">✓</span>' : ''}
      <span class="badge">${c.rarity}★</span>
      <img src="${c.image}" alt="${escapeHtml(c.name)}" loading="lazy"
           onerror="this.onerror=null;this.src='https://placehold.co/300x400/141821/d4af37?text=${encodeURIComponent(c.name)}'" />
      <div class="meta">
        <span class="name">${escapeHtml(c.name)}</span>
        <span class="sub">${ELEMENT_ICONS[c.element] || ''} ${capitalize(c.element)} · ${capitalize(c.weapon)}</span>
        <button class="card-claim-btn ${owned ? 'owned' : ''}" data-claim="${c.id}">
          ${owned ? '✓ Owned' : '+ Claim'}
        </button>
      </div>
    </div>
  `;
  }).join('');

  grid.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.card-claim-btn')) return;
      location.href = `detail.html?id=${card.dataset.id}`;
    });
  });

  grid.querySelectorAll('.card-claim-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const id = btn.dataset.claim;
      const c = CHARACTERS.find(x => x.id === id);
      if (!c) return;
      const owned = Storage.isOwned(id);

      if (owned) {
        Modal.confirmUnclaim(c, () => {
          Storage.toggle(id, false);
          renderGrid();
          Modal.showUnclaimSuccess(c);
        });
      } else {
        Modal.confirmClaim(c, () => {
          Storage.toggle(id, true);
          renderGrid();
          const isComplete = checkCompletionAfterChange();
          if (!isComplete) {
            Modal.showClaimSuccess(c);
          }
        });
      }
    });
  });

  renderPagination(totalPages);
  renderStats();
}

/* ================= DETAIL ================= */
function renderDetail() {
  const container = document.getElementById('detail');
  if (!container) return;
  const id = new URLSearchParams(location.search).get('id');
  const idx = CHARACTERS.findIndex(x => x.id === id);
  const c = CHARACTERS[idx];
  if (!c) {
    container.innerHTML = '<p>Character not found.</p>';
    return;
  }

  const titleEl = document.getElementById('detail-title');
  if (titleEl) titleEl.textContent = `${c.name} — Genshin Scrapbook`;
  document.title = `${c.name} — Genshin Scrapbook`;

  const owned = Storage.isOwned(c.id);
  container.setAttribute('data-element', c.element);

  container.innerHTML = `
    <div class="detail-image-wrap">
      <img id="detail-img" src="${c.image}" alt="${escapeHtml(c.name)}"
           onerror="this.onerror=null;this.src='https://placehold.co/400x520/141821/d4af37?text=${encodeURIComponent(c.name)}'" />
    </div>
    <div class="detail-info">
      <div class="detail-header">
        <h2>${escapeHtml(c.name)}</h2>
        <span class="rarity-stars">${'★'.repeat(c.rarity)}</span>
        ${c.archon ? '<span class="archon-badge">Archon</span>' : ''}
      </div>
      <div class="stats-grid">
        <div class="stat-item"><span>Element</span><strong>${ELEMENT_ICONS[c.element] || ''} ${capitalize(c.element)}</strong></div>
        <div class="stat-item"><span>Weapon</span><strong>${capitalize(c.weapon)}</strong></div>
        <div class="stat-item"><span>Region</span><strong>${capitalize(c.region)}</strong></div>
        <div class="stat-item"><span>Gender</span><strong>${capitalize(c.gender)}</strong></div>
        <div class="stat-item"><span>Birthday</span><strong>${c.birthday}</strong></div>
        <div class="stat-item"><span>Release Version</span><strong>${c.version}</strong></div>
        <div class="stat-item"><span>Release Date</span><strong>${c.releaseDate}</strong></div>
        <div class="stat-item"><span>Slug</span><strong>${escapeHtml(c.slug)}</strong></div>
      </div>
      <button id="owned-toggle" class="owned-btn ${owned ? 'owned' : ''}">
        ${owned ? '✓ Owned' : '+ Mark as Owned'}
      </button>
      <button id="copy-slug" class="owned-btn">Copy Slug</button>
    </div>
  `;

  document.getElementById('detail-img')?.addEventListener('click', e => {
    e.target.classList.toggle('zoomed');
  });

  document.getElementById('copy-slug')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(c.slug);
  });

  const btn = document.getElementById('owned-toggle');
  btn?.addEventListener('click', () => {
    const nowOwned = Storage.isOwned(c.id);
    if (nowOwned) {
      Modal.confirmUnclaim(c, () => {
        Storage.toggle(c.id, false);
        btn.classList.remove('owned');
        btn.textContent = '+ Mark as Owned';
        Modal.showUnclaimSuccess(c);
      });
    } else {
      Modal.confirmClaim(c, () => {
        Storage.toggle(c.id, true);
        btn.classList.add('owned');
        btn.textContent = '✓ Owned';
        const isComplete = checkCompletionAfterChange();
        if (!isComplete) {
          Modal.showClaimSuccess(c);
        }
      });
    }
  });

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  if (btnPrev) {
    btnPrev.disabled = idx <= 0;
    btnPrev.onclick = () => { if (idx > 0) location.href = `detail.html?id=${CHARACTERS[idx - 1].id}`; };
  }
  if (btnNext) {
    btnNext.disabled = idx >= CHARACTERS.length - 1;
    btnNext.onclick = () => { if (idx < CHARACTERS.length - 1) location.href = `detail.html?id=${CHARACTERS[idx + 1].id}`; };
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' && idx > 0) location.href = `detail.html?id=${CHARACTERS[idx - 1].id}`;
    if (e.key === 'ArrowRight' && idx < CHARACTERS.length - 1) location.href = `detail.html?id=${CHARACTERS[idx + 1].id}`;
  });
}

/* ================= IMPORT / RESET ================= */
function bindImportReset() {
  const fileInput = document.getElementById('import-file');
  document.getElementById('btn-import-json')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      let rawImported = {};

      if (Array.isArray(data)) {
        data.forEach(c => { if (c.id) rawImported[String(c.id)] = true; });
      } else if (Array.isArray(data.characters)) {
        data.characters.forEach(c => { if (c.id) rawImported[String(c.id)] = true; });
      } else if (data && typeof data === 'object') {
        rawImported = data;
      }

      const validIds = new Set(CHARACTERS.map(c => c.id));
      const imported = {};
      let skipped = 0;
      Object.keys(rawImported).forEach(id => {
        if (validIds.has(id)) imported[id] = true;
        else skipped++;
      });

      const count = Object.keys(imported).length;

      if (count === 0) {
        Modal.showImportError('No valid character IDs found in the file.');
      } else if (Storage.importCollection(imported)) {
        renderGrid();
        const isComplete = checkCompletionAfterChange();
        if (!isComplete) {
          Modal.showImportSuccess(count);
          if (skipped > 0) console.warn(`Skipped ${skipped} unknown IDs.`);
        }
      } else {
        Modal.showImportError('Unrecognized file format. Please use a valid export JSON.');
      }
    } catch {
      Modal.showImportError('Failed to read or parse the JSON file.');
    }
    fileInput.value = '';
  });

  document.getElementById('btn-reset')?.addEventListener('click', () => {
    Modal.confirmReset(() => {
      Storage.reset();
      renderGrid();
      Modal.showResetSuccess();
    });
  });
}

/* ================= INIT ================= */
async function init() {
  Modal.init();
  await loadCharacters();

  if (document.getElementById('grid')) {
    const s = getStateFromURL();
    CURRENT_PAGE = s.page;
    applyStateToInputs(s);

    ['search', 'filter-element', 'filter-rarity', 'filter-region', 'filter-weapon', 'filter-sort', 'filter-owned', 'filter-archon']
      .forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => {
          CURRENT_PAGE = 1;
          renderGrid();
          setStateToURL();
        });
      });

    document.getElementById('btn-export-json')
      ?.addEventListener('click', () => Exporter.confirmExportJSON(() => Exporter.toJSON()));
    document.getElementById('btn-export-pdf')
      ?.addEventListener('click', () => Exporter.confirmExportPDF(() => Exporter.toPDF()));

    bindImportReset();

    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement?.id !== 'search') {
        e.preventDefault();
        document.getElementById('search')?.focus();
      }
    });

    renderGrid();
  }

  if (document.getElementById('detail')) {
    renderDetail();
  }
}

init();