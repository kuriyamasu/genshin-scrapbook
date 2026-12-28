const STORAGE_KEY = 'genshin_scrapbook_collection_v1';

const Storage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
      return {};
    }
  },
  save(collection) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
    } catch (e) {
      if (typeof Modal !== 'undefined') {
        Modal.showImportError('Failed to save to localStorage (possibly full or blocked).');
      } else {
        alert('Failed to save to localStorage (possibly full or blocked).');
      }
    }
  },
  isOwned(id) {
    return !!this.load()[id];
  },
  toggle(id, owned) {
    const c = this.load();
    if (owned) c[id] = true;
    else delete c[id];
    this.save(c);
  },
  reset() {
    localStorage.removeItem(STORAGE_KEY);
  },
  importCollection(obj) {
    if (!obj || typeof obj !== 'object') return false;
    const ids = Object.keys(obj);
    if (!ids.length) return false;
    this.save(obj);
    return true;
  },
  mergeCollection(obj) {
    if (!obj || typeof obj !== 'object') return false;
    const current = this.load();
    Object.keys(obj).forEach(id => { if (obj[id]) current[id] = true; });
    this.save(current);
    return true;
  }
};
