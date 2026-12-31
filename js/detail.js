const ASSET_EXT = { characters:'webp', elements:'svg', weapons:'webp', regions:'webp' };
let allCharacters = [];   // cached after first load
let favorites = JSON.parse(localStorage.getItem('genshinFavorites')) || [];
let collected = JSON.parse(localStorage.getItem('genshinCollected')) || [];
let currentId = null;

function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, m => ({
        '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[m]));
}

function showToast(msg, type='info') {
    const c = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
}

function formatBirthday(s){const[m,d]=s.split('-').map(Number);return new Date(2000,m-1,d).toLocaleDateString('en-US',{month:'long',day:'numeric'});}
function formatReleaseDate(s){const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});}

// Canonical browse order: release timeline, then id as tiebreaker
function getOrderedRoster(){
    return [...allCharacters].sort((a,b)=> (a.orderVersion-b.orderVersion) || (a.id-b.id));
}

async function loadDetail() {
    const params = new URLSearchParams(window.location.search);
    currentId = parseInt(params.get('id'));
    if (!currentId) {
        document.getElementById('detail-content').innerHTML = '<h2 style="color:var(--accent-danger);">Character Not Found</h2>';
        return;
    }

    try {
        // Fetch only once; reuse cache for instant prev/next
        if (allCharacters.length === 0) {
            const r = await fetch('data/genshin.json');
            const raw = await r.json();
            allCharacters = raw.map(item=>{const c={};for(const k in item){let v=item[k];if(typeof v==='string')v=v.trim();c[k.trim()]=v;}return c;});
        }

        const c = allCharacters.find(x => x.id === currentId);
        if (!c) {
            document.getElementById('detail-content').innerHTML = '<h2 style="color:var(--accent-danger);">Character Not Found</h2>';
            return;
        }

        const isFav = favorites.includes(c.id);
        const isCol = collected.includes(c.id);
        const notes = (JSON.parse(localStorage.getItem('genshinNotes') || '{}'))[c.id] || '';

        // --- Compute prev / next in canonical order ---
        const ordered = getOrderedRoster();
        const idx = ordered.findIndex(x => x.id === c.id);
        const prev = idx > 0 ? ordered[idx - 1] : null;
        const next = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null;

        const html = `
            <div class="detail-img-col">
                <img src="assets/characters/${c.slug}.${ASSET_EXT.characters}" alt="${escapeHtml(c.name)}">
                <div class="detail-badges">
                    <img src="assets/elements/${c.element}.${ASSET_EXT.elements}" style="width:36px;height:36px;" title="${c.element.toUpperCase()}">
                    <img src="assets/weapons/${c.weapon}.${ASSET_EXT.weapons}" style="width:36px;height:36px;" title="${c.weapon.toUpperCase()}">
                    <span class="stars">${'★'.repeat(c.quality)}</span>
                </div>
                <div class="detail-badges">
                    ${isFav ? '<span class="status-badge fav">♥ FAVORITE</span>' : ''}
                    ${isCol ? '<span class="status-badge col">✓ COLLECTED</span>' : ''}
                </div>
            </div>
            <div class="detail-info-col">
                <h2>${escapeHtml(c.name)}</h2>

                <h3 class="section-title">// ATTRIBUTES</h3>
                <div class="detail-row"><span class="label">ELEMENT</span> <span>${c.element.toUpperCase()}</span></div>
                <div class="detail-row"><span class="label">WEAPON</span> <span>${c.weapon.toUpperCase()}</span></div>
                <div class="detail-row"><span class="label">RARITY</span> <span>${c.quality}-STAR</span></div>
                <div class="detail-row"><span class="label">GENDER</span> <span>${c.gender.toUpperCase()}</span></div>

                <h3 class="section-title">// ORIGIN & DATA</h3>
                <div class="detail-row"><span class="label">REGION</span> <span>${c.region === 'none' ? 'UNKNOWN' : c.region.toUpperCase()}</span></div>
                <div class="detail-row"><span class="label">BIRTHDAY</span> <span>${formatBirthday(c.birthday)}</span></div>
                <div class="detail-row"><span class="label">RELEASE DATE</span> <span>${formatReleaseDate(c.releaseDate)}</span></div>
                <div class="detail-row"><span class="label">VERSION</span> <span>${escapeHtml(c.version)}</span></div>

                <div class="detail-journal">
                    <h3>// FIELD NOTES</h3>
                    <textarea id="detail-notes" placeholder="Input personal data / memories...">${escapeHtml(notes)}</textarea>
                </div>
                <div class="detail-actions">
                    <button id="btn-fav">${isFav ? '♥ REMOVE FAVORITE' : '♥ ADD FAVORITE'}</button>
                    <button id="btn-col">${isCol ? '✓ REMOVE FROM COLLECTION' : '✓ ADD TO COLLECTION'}</button>
                </div>

                <!-- NEW: Sequential navigation -->
                <div class="detail-nav">
                    <button id="btn-prev" class="nav-btn" ${prev ? '' : 'disabled'}>← ${prev ? escapeHtml(prev.name.toUpperCase()) : 'START'}</button>
                    <button id="btn-next" class="nav-btn" ${next ? '' : 'disabled'}>${next ? escapeHtml(next.name.toUpperCase()) : 'END'} →</button>
                </div>
            </div>`;

        document.getElementById('detail-content').innerHTML = html;

        // --- Navigation handlers (no full reload) ---
        const prevBtn = document.getElementById('btn-prev');
        const nextBtn = document.getElementById('btn-next');
        if (prev) prevBtn.onclick = () => {
            history.pushState({}, '', 'detail.html?id=' + prev.id);
            loadDetail();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        if (next) nextBtn.onclick = () => {
            history.pushState({}, '', 'detail.html?id=' + next.id);
            loadDetail();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        // Journal autosave
        document.getElementById('detail-notes').addEventListener('input', (e) => {
            const n = JSON.parse(localStorage.getItem('genshinNotes') || '{}');
            n[currentId] = e.target.value;
            localStorage.setItem('genshinNotes', JSON.stringify(n));
        });

        // Toggle Favorite
        document.getElementById('btn-fav').onclick = () => {
            if (favorites.includes(currentId)) favorites = favorites.filter(f => f !== currentId);
            else favorites.push(currentId);
            localStorage.setItem('genshinFavorites', JSON.stringify(favorites));
            showToast(favorites.includes(currentId) ? 'Added to Favorites' : 'Removed from Favorites', 'success');
            loadDetail();
        };

        // Toggle Collected
        document.getElementById('btn-col').onclick = () => {
            if (collected.includes(currentId)) collected = collected.filter(x => x !== currentId);
            else collected.push(currentId);
            localStorage.setItem('genshinCollected', JSON.stringify(collected));
            showToast(collected.includes(currentId) ? 'Added to Collection' : 'Removed from Collection', 'success');
            loadDetail();
        };

    } catch (e) {
        console.error(e);
        showToast('Error loading character data', 'error');
    }
}

// Support browser Back / Forward buttons
window.addEventListener('popstate', loadDetail);

loadDetail();
