const ASSET_EXT = { characters:'webp', elements:'svg', weapons:'webp', regions:'webp' };
let allCharacters = [];
let favorites = JSON.parse(localStorage.getItem('genshinFavorites')) || [];
let collected = JSON.parse(localStorage.getItem('genshinCollected')) || [];
let currentPage = 1;
const itemsPerPage = 12;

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

async function loadData(){
    const grid = document.getElementById('scrapbook-grid');
    grid.className = 'skeleton-grid';
    grid.innerHTML = Array(12).fill('<div class="sk-card"></div>').join('');
    try{
        const r = await fetch('data/genshin.json');
        const raw = await r.json();
        allCharacters = raw.map(item=>{const c={};for(const k in item){let v=item[k];if(typeof v==='string')v=v.trim();c[k.trim()]=v;}return c;});
        populateFilters();
        renderCharacters();
        showToast('Archive data loaded successfully', 'success');
    }catch(e){console.error('Failed to load JSON:',e); showToast('Error loading data', 'error');}
}

function populateFilters(){
    const add=(id,arr)=>{const s=document.getElementById(id);[...new Set(arr)].sort().forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v.toUpperCase();s.appendChild(o);});};
    add('filter-element',allCharacters.map(c=>c.element));
    add('filter-weapon',allCharacters.map(c=>c.weapon));
    add('filter-region',allCharacters.map(c=>c.region));
}

function renderCharacters(){
    const grid=document.getElementById('scrapbook-grid');
    grid.className = 'grid';
    grid.innerHTML='';
    const q=document.getElementById('search').value.toLowerCase();
    const el=document.getElementById('filter-element').value;
    const wp=document.getElementById('filter-weapon').value;
    const rg=document.getElementById('filter-region').value;
    const quality=document.getElementById('filter-quality').value;
    const sort=document.getElementById('sort-by').value;
    const favOnly=document.getElementById('show-favorites').checked;
    const colOnly=document.getElementById('show-collected').checked;
    const archonOnly=document.getElementById('show-archon').checked;

    let list=allCharacters.filter(c=> c.name.toLowerCase().includes(q) && (el==='all'||c.element===el) && (wp==='all'||c.weapon===wp) && (rg==='all'||c.region===rg) && (quality==='all'||c.quality==quality) && (favOnly?favorites.includes(c.id):true) && (colOnly?collected.includes(c.id):true) && (archonOnly?c.archon===true:true));

    list.sort((a,b)=>{
        if(sort==='name')return a.name.localeCompare(b.name);
        if(sort==='quality')return b.quality-a.quality;
        if(sort==='archon')return (b.archon-a.archon)||a.orderVersion-b.orderVersion;
        return a.orderVersion-b.orderVersion;
    });

    const totalPages = Math.ceil(list.length / itemsPerPage);
    if (currentPage > totalPages) currentPage = 1;
    if (currentPage < 1) currentPage = 1;
    const start = (currentPage - 1) * itemsPerPage;
    const paginatedList = list.slice(start, start + itemsPerPage);

    paginatedList.forEach(c=>{
        const isFav=favorites.includes(c.id), isCol=collected.includes(c.id);
        const card=document.createElement('div');card.className='card';
        card.onclick=(e)=>{if(!e.target.classList.contains('fav-btn') && !e.target.classList.contains('col-btn')) window.location.href = `detail.html?id=${c.id}`;};
        const fav=document.createElement('button');fav.className=`fav-btn ${isFav?'active':''}`;fav.innerHTML='♥';fav.onclick=(e)=>{e.stopPropagation();toggleFav(c.id);};card.appendChild(fav);
        const col=document.createElement('button');col.className=`col-btn ${isCol?'active':''}`;col.innerHTML='✓';col.onclick=(e)=>{e.stopPropagation();toggleCollected(c.id);};card.appendChild(col);
        const img=document.createElement('img');img.src=`assets/characters/${c.slug}.${ASSET_EXT.characters}`;img.className='char-img';img.onerror=function(){this.style.display='none';};card.appendChild(img);
        const h=document.createElement('h3');h.textContent=c.name.toUpperCase();card.appendChild(h);
        const meta=document.createElement('div');meta.className='meta';
        const ei=document.createElement('img');ei.src=`assets/elements/${c.element}.${ASSET_EXT.elements}`;meta.appendChild(ei);
        const wi=document.createElement('img');wi.src=`assets/weapons/${c.weapon}.${ASSET_EXT.weapons}`;meta.appendChild(wi);
        const st=document.createElement('span');st.className='stars';st.textContent='★'.repeat(c.quality);meta.appendChild(st);
        if(c.region!=='none'){const ri=document.createElement('img');ri.src=`assets/regions/${c.region}.${ASSET_EXT.regions}`;meta.appendChild(ri);}
        card.appendChild(meta);grid.appendChild(card);
    });
    renderPaginationControls(totalPages);
    updateDashboard();
}

function renderPaginationControls(totalPages) {
    const container = document.getElementById('pagination-controls');
    container.innerHTML = '';
    if (totalPages <= 1) return;
    const prevBtn = document.createElement('button');
    prevBtn.className = 'page-btn'; prevBtn.textContent = '← PREV'; prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => { currentPage--; renderCharacters(); window.scrollTo({top: 0, behavior: 'smooth'}); };
    container.appendChild(prevBtn);
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);
    if (currentPage <= 3) endPage = Math.min(5, totalPages);
    if (currentPage >= totalPages - 2) startPage = Math.max(1, totalPages - 4);
    if (startPage > 1) {
        const firstBtn = document.createElement('button'); firstBtn.className = 'page-btn'; firstBtn.textContent = '1';
        firstBtn.onclick = () => { currentPage = 1; renderCharacters(); window.scrollTo({top: 0, behavior: 'smooth'}); };
        container.appendChild(firstBtn);
        if (startPage > 2) { const dots = document.createElement('span'); dots.textContent = '...'; dots.style.color = 'var(--text-muted)'; container.appendChild(dots); }
    }
    for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button'); btn.className = `page-btn ${i === currentPage ? 'active' : ''}`; btn.textContent = i;
        btn.onclick = () => { currentPage = i; renderCharacters(); window.scrollTo({top: 0, behavior: 'smooth'}); };
        container.appendChild(btn);
    }
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) { const dots = document.createElement('span'); dots.textContent = '...'; dots.style.color = 'var(--text-muted)'; container.appendChild(dots); }
        const lastBtn = document.createElement('button'); lastBtn.className = 'page-btn'; lastBtn.textContent = totalPages;
        lastBtn.onclick = () => { currentPage = totalPages; renderCharacters(); window.scrollTo({top: 0, behavior: 'smooth'}); };
        container.appendChild(lastBtn);
    }
    const nextBtn = document.createElement('button'); nextBtn.className = 'page-btn'; nextBtn.textContent = 'NEXT →'; nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => { currentPage++; renderCharacters(); window.scrollTo({top: 0, behavior: 'smooth'}); };
    container.appendChild(nextBtn);
}

function toggleFav(id){ favorites=favorites.includes(id)?favorites.filter(f=>f!==id):[...favorites,id]; localStorage.setItem('genshinFavorites',JSON.stringify(favorites)); renderCharacters(); showToast(favorites.includes(id) ? 'Added to Favorites' : 'Removed from Favorites', 'success'); }
function toggleCollected(id){ collected=collected.includes(id)?collected.filter(c=>c!==id):[...collected,id]; localStorage.setItem('genshinCollected',JSON.stringify(collected)); renderCharacters(); showToast(collected.includes(id) ? 'Added to Collection' : 'Removed from Collection', 'success'); }

function updateDashboard(){
    const valid=id=>allCharacters.some(c=>c.id===id);
    const owned=collected.filter(valid).length; const favs=favorites.filter(valid).length; const total=allCharacters.length;
    const archons=allCharacters.filter(c=>c.archon&&collected.includes(c.id)).length; const pct=total?Math.round(owned/total*100):0;
    document.getElementById('stat-owned').textContent=owned; document.getElementById('stat-total').textContent=total;
    document.getElementById('stat-favs').textContent=favs; document.getElementById('stat-archons').textContent=archons;
    document.getElementById('progress-pct').textContent=pct+'%'; document.getElementById('progress-fill').style.width=pct+'%';
    const wrap=document.getElementById('element-progress');wrap.innerHTML='';
    const elems=[...new Set(allCharacters.map(c=>c.element))].sort();
    elems.forEach(el=>{
        const tot=allCharacters.filter(c=>c.element===el).length; const own=allCharacters.filter(c=>c.element===el&&collected.includes(c.id)).length;
        const p=tot?Math.round(own/tot*100):0; const d=document.createElement('div');d.className='el-item';
        d.innerHTML=`<img src="assets/elements/${el}.${ASSET_EXT.elements}"><span>${el.toUpperCase()}</span><div class="el-bar"><span style="width:${p}%"></span></div><span>${own}/${tot}</span>`;
        wrap.appendChild(d);
    });
}

function loadOwner(){ const name=localStorage.getItem('genshinOwner')||''; document.getElementById('owner-name').value=name; document.getElementById('owner-display').textContent=name?name.toUpperCase():'TRAVELER'; }
document.getElementById('owner-name').addEventListener('input',e=>{ const v=e.target.value.trim(); localStorage.setItem('genshinOwner',v); document.getElementById('owner-display').textContent=v?v.toUpperCase():'TRAVELER'; });

['search','filter-element','filter-weapon','filter-region','filter-quality','sort-by','show-favorites','show-collected','show-archon'].forEach(id=>{
    document.getElementById(id).addEventListener('input', () => { currentPage = 1; renderCharacters(); });
    document.getElementById(id).addEventListener('change', () => { currentPage = 1; renderCharacters(); });
});

// Custom Modal Logic
const modalOverlay = document.getElementById('custom-modal-overlay');
const modalTitle = document.getElementById('custom-modal-title');
const modalMessage = document.getElementById('custom-modal-message');
const cancelBtn = document.getElementById('modal-cancel-btn');
const confirmBtn = document.getElementById('modal-confirm-btn');
let pendingAction = null;
function showCustomModal(title, message, actionCallback) { modalTitle.textContent = title; modalMessage.textContent = message; pendingAction = actionCallback; modalOverlay.classList.add('active'); }
function closeModal() { modalOverlay.classList.remove('active'); pendingAction = null; }
cancelBtn.addEventListener('click', closeModal);
confirmBtn.addEventListener('click', () => { if (pendingAction) pendingAction(); closeModal(); });
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

document.getElementById('reset-filters').addEventListener('click', () => {
    document.getElementById('search').value = ''; document.getElementById('filter-element').value = 'all';
    document.getElementById('filter-weapon').value = 'all'; document.getElementById('filter-region').value = 'all';
    document.getElementById('filter-quality').value = 'all'; document.getElementById('sort-by').value = 'orderVersion';
    document.getElementById('show-favorites').checked = false; document.getElementById('show-collected').checked = false; document.getElementById('show-archon').checked = false;
    currentPage = 1; renderCharacters(); showToast('Filters and search cleared', 'info');
});

document.getElementById('reset-collection').addEventListener('click', () => {
    showCustomModal('⚠ SYSTEM WARNING', 'This will permanently delete all your Favorites, Collected characters, and Journal Notes. This action cannot be undone.', () => {
        favorites = []; collected = [];
        localStorage.removeItem('genshinFavorites'); localStorage.removeItem('genshinCollected'); localStorage.removeItem('genshinNotes');
        currentPage = 1; renderCharacters(); showToast('Collection and notes wiped successfully', 'success');
    });
});

document.getElementById('export-pdf').addEventListener('click', () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    const owner = localStorage.getItem('genshinOwner') || 'TRAVELER';
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    // --- ELEMENTAL COLORS (RGB for jsPDF) ---
    const elemColors = {
        pyro: [236, 73, 35], hydro: [76, 194, 241], electro: [176, 143, 194],
        cryo: [159, 214, 227], anemo: [116, 194, 168], geo: [250, 182, 50], dendro: [165, 200, 59]
    };

    // --- PAGE 1: COVER & ANALYTICS ---
    doc.setFillColor(5, 5, 10); doc.rect(0, 0, 210, 297, 'F');
    doc.setTextColor(89, 175, 255); doc.setFontSize(44); doc.setFont('helvetica', 'bold');
    doc.text('GENSHIN ARCHIVE', 105, 70, { align: 'center' });
    doc.setTextColor(255, 255, 255); doc.setFontSize(16); doc.setFont('helvetica', 'normal');
    doc.text(`Owner: ${owner.toUpperCase()}`, 105, 90, { align: 'center' });
    doc.text(`Generated: ${date}`, 105, 100, { align: 'center' });
    doc.setDrawColor(255, 217, 102); doc.setLineWidth(0.8); doc.line(60, 110, 150, 110);

    const total = allCharacters.length; const owned = collected.length;
    const favs = favorites.length; const archons = allCharacters.filter(c => c.archon && collected.includes(c.id)).length;
    const pct = total ? Math.round(owned/total*100) : 0;

    doc.setFontSize(22); doc.setTextColor(255, 217, 102); doc.text('COLLECTION STATUS', 105, 130, { align: 'center' });
    doc.setTextColor(255, 255, 255); doc.setFontSize(14);
    doc.text(`Total Characters: ${total}`, 105, 145, { align: 'center' });
    doc.text(`Collected: ${owned} (${pct}%)`, 105, 155, { align: 'center' });
    doc.text(`Favorites: ${favs}`, 105, 165, { align: 'center' });
    doc.text(`Archons Claimed: ${archons} / 7`, 105, 175, { align: 'center' });

    // Analytics Section
    doc.setFontSize(18); doc.setTextColor(89, 175, 255); doc.text('COLLECTION ANALYTICS', 105, 200, { align: 'center' });
    doc.setFontSize(11); doc.setTextColor(200, 200, 200); doc.setFont('helvetica', 'normal');

    const getDist = (key) => {
        const dist = {};
        collected.forEach(id => { const c = allCharacters.find(x => x.id === id); if(c) { const val = c[key] || 'UNKNOWN'; dist[val] = (dist[val]||0)+1; }});
        return Object.entries(dist).sort((a,b) => b[1]-a[1]);
    };

    let yAnalytics = 215;
    doc.setFont('helvetica', 'bold'); doc.setTextColor(255, 217, 102); doc.text('BY ELEMENT:', 30, yAnalytics);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(226, 232, 240);
    getDist('element').forEach(([k, v], i) => { doc.text(`${k.toUpperCase()}: ${v}`, 30, yAnalytics + 8 + (i*6)); });

    doc.setFont('helvetica', 'bold'); doc.setTextColor(255, 217, 102); doc.text('BY REGION:', 110, yAnalytics);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(226, 232, 240);
    getDist('region').forEach(([k, v], i) => { doc.text(`${k.toUpperCase()}: ${v}`, 110, yAnalytics + 8 + (i*6)); });

    // --- TABLE DRAWING HELPER ---
    const drawTable = (title, charList) => {
        doc.addPage(); doc.setFillColor(5, 5, 10); doc.rect(0, 0, 210, 297, 'F');
        doc.setTextColor(89, 175, 255); doc.setFontSize(22); doc.setFont('helvetica', 'bold');
        doc.text(title, 15, 20);

        // Header
        doc.setFillColor(10, 15, 30); doc.rect(15, 28, 180, 10, 'F');
        doc.setTextColor(255, 217, 102); doc.setFontSize(10); doc.setFont('helvetica', 'bold');
        doc.text('NAME', 15, 34);
        doc.text('RARITY', 65, 34, { align: 'center' });
        doc.text('ELEMENT', 90, 34, { align: 'center' });
        doc.text('WEAPON', 115, 34, { align: 'center' });
        doc.text('REGION', 140, 34);
        doc.text('VERSION', 182, 34, { align: 'center' });

        doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
        let y = 44; let pageNum = 1;

        charList.forEach((c, index) => {
            if (y > 275) {
                doc.addPage(); doc.setFillColor(5, 5, 10); doc.rect(0, 0, 210, 297, 'F');
                doc.setFillColor(10, 15, 30); doc.rect(15, 15, 180, 10, 'F');
                doc.setTextColor(255, 217, 102); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
                doc.text('NAME', 15, 21);
                doc.text('RARITY', 65, 21, { align: 'center' });
                doc.text('ELEMENT', 90, 21, { align: 'center' });
                doc.text('WEAPON', 115, 21, { align: 'center' });
                doc.text('REGION', 140, 21);
                doc.text('VERSION', 182, 21, { align: 'center' });
                y = 31; pageNum++;
            }

            if (index % 2 === 0) { doc.setFillColor(8, 12, 22); doc.rect(15, y - 4, 180, 8, 'F'); }

            // NAME
            doc.setTextColor(226, 232, 240); doc.setFont('helvetica', 'normal');
            doc.text(c.name.toUpperCase(), 15, y);

            // RARITY (Latin-1 safe text instead of Unicode stars)
            doc.setTextColor(255, 217, 102);
            doc.text(`${c.quality}-STAR`, 65, y, { align: 'center' });

            // ELEMENT (colored)
            const eColor = elemColors[c.element] || [255,255,255];
            doc.setTextColor(eColor[0], eColor[1], eColor[2]);
            doc.text(c.element.toUpperCase(), 90, y, { align: 'center' });

            // WEAPON
            doc.setTextColor(226, 232, 240);
            doc.text(c.weapon.toUpperCase(), 115, y, { align: 'center' });

            // REGION
            doc.text(c.region === 'none' ? 'UNKNOWN' : c.region.toUpperCase(), 140, y);

            // VERSION
            doc.text(c.version.toUpperCase(), 182, y, { align: 'center' });

            y += 9;
        });

        // Footer (simple, Latin-1 safe)
        doc.setFontSize(8); doc.setTextColor(100, 100, 100);
        doc.text(`Page ${pageNum} - Genshin Archive - ${owner.toUpperCase()}`, 105, 290, { align: 'center' });
    };

    const collectedChars = allCharacters.filter(c => collected.includes(c.id)).sort((a,b) => a.orderVersion - b.orderVersion);
    const favoriteChars = allCharacters.filter(c => favorites.includes(c.id)).sort((a,b) => a.orderVersion - b.orderVersion);

    if (collectedChars.length > 0) drawTable('COLLECTED CHARACTERS', collectedChars);
    if (favoriteChars.length > 0) drawTable('FAVORITE CHARACTERS', favoriteChars);
    if (collectedChars.length === 0 && favoriteChars.length === 0) {
        doc.addPage(); doc.setFillColor(5, 5, 10); doc.rect(0, 0, 210, 297, 'F');
        doc.setTextColor(255, 255, 255); doc.setFontSize(16); doc.text('No characters claimed yet.', 105, 150, { align: 'center' });
    }

    doc.save(`Genshin_Archive_${owner}.pdf`);
    showToast('PDF Exported Successfully!', 'success');
});

document.getElementById('export-json').addEventListener('click',()=>{ const notes=JSON.parse(localStorage.getItem('genshinNotes')||'{}'); const owner=localStorage.getItem('genshinOwner')||''; const data={owner,favorites,collected,notes}; const url="data:text/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(data,null,2)); const a=document.createElement('a');a.href=url;a.download='genshin_archive_data.json'; document.body.appendChild(a);a.click();a.remove(); showToast('Data Saved to JSON', 'success'); });
document.getElementById('import-json').addEventListener('click',()=>document.getElementById('file-input').click());
document.getElementById('file-input').addEventListener('change',e=>{ const f=e.target.files[0];if(!f)return; const rd=new FileReader(); rd.onload=ev=>{try{const d=JSON.parse(ev.target.result); if(d.owner){localStorage.setItem('genshinOwner',d.owner);document.getElementById('owner-name').value=d.owner;document.getElementById('owner-display').textContent=d.owner.toUpperCase()||'TRAVELER';} if(d.favorites){favorites=d.favorites;localStorage.setItem('genshinFavorites',JSON.stringify(favorites));} if(d.collected){collected=d.collected;localStorage.setItem('genshinCollected',JSON.stringify(collected));} if(d.notes)localStorage.setItem('genshinNotes',JSON.stringify(d.notes)); renderCharacters();showToast('Data Loaded Successfully!', 'success');}catch(err){showToast('Invalid JSON File', 'error');}}; rd.readAsText(f); });

loadOwner(); loadData();
