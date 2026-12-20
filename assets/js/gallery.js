/* ═══════════════════════════════════════════════════════════════
   GALLERY — /assets/js/gallery.js
   Draws the photos from _data/gallery.yml (window.GALLERY_DATA, set
   by gallery/index.html). Moved from the old gallery repo; the nav,
   scroll progress and mobile menu are handled by core.js.
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const GALLERY_DATA = (window.GALLERY_DATA || []).slice();
// Interface text follows the page language (/ms/gallery/ is Bahasa Malaysia).
// Photo titles and captions are only written in English, so on a BM page
// they are marked lang="en" for screen readers.
const BM = document.documentElement.lang === 'ms';
const t = (en, ms) => BM ? ms : en;
const EN_ATTR = BM ? ' lang="en"' : '';

const ERA_CONFIG = BM ? [
    { era:0, label:"Pra-Era",              tag:"SEBELUM THE SUS",          date:"2020 – AWAL 2022"         },
    { era:1, label:"The Sus",              tag:"ERA ASAL USUL",            date:"2022 – AWAL 2023"         },
    { era:2, label:"Era Kegemilangan",     tag:"NAMA BAHARU & PERLUASAN",  date:"2023"                     },
    { era:3, label:"Pilihan Raya Pertama", tag:"PENCAPAIAN DEMOKRASI",     date:"6 MEI 2023"               },
    { era:4, label:"Era Huru-hara",        tag:"KONFLIK & KRISIS",         date:"2023"                     },
    { era:5, label:"Pemulihan",            tag:"FAIZ4224 KEMBALI",         date:"AKHIR 2023"               },
    { era:6, label:"Membina Semula",       tag:"PEMULIHAN & ISC",          date:"AKHIR 2023 – PERTENGAHAN 2024" },
    { era:7, label:"Era Aktif Terakhir",   tag:"TEMPOH PELAYAN TERAKHIR",  date:"2024 — HINGGA 24 OGO"     },
] : [
    { era:0, label:"Pre-Era",          tag:"BEFORE THE SUS",      date:"2020 – EARLY 2022"    },
    { era:1, label:"The Sus",          tag:"ORIGIN ERA",           date:"2022 – EARLY 2023"    },
    { era:2, label:"Golden Era",       tag:"RENAMING & EXPANSION", date:"2023"                 },
    { era:3, label:"First Election",   tag:"DEMOCRATIC MILESTONE", date:"MAY 6, 2023"          },
    { era:4, label:"Chaos Era",        tag:"CONFLICT & CRISIS",    date:"2023"                 },
    { era:5, label:"Restoration",      tag:"FAIZ4224 RETURNS",     date:"LATE 2023"            },
    { era:6, label:"Rebuilding",       tag:"RECOVERY & ISC",       date:"LATE 2023 – MID 2024" },
    { era:7, label:"Final Active Era", tag:"LAST SERVER PERIOD",   date:"2024 — TO AUG 24"     },
];

GALLERY_DATA.sort((a,b) => (a.rawDate||'').localeCompare(b.rawDate||''));

let activeEra='all', activeBy='all', searchTerm='';
let lbPool=[], lbIdx=0;

// Counts
ERA_CONFIG.forEach(ec => {
    const c = GALLERY_DATA.filter(p=>p.era===ec.era).length;
    const el = document.getElementById('cnt-'+ec.era);
    if(el) el.textContent = c ? `(${c})` : '';
});
document.getElementById('cnt-all').textContent = `(${GALLERY_DATA.length})`;
document.getElementById('totalCount').textContent = GALLERY_DATA.length;

// Build contributor buttons dynamically
(function(){
    const names = [...new Set(GALLERY_DATA.map(p=>p.by).filter(Boolean))].sort();
    const row = document.getElementById('byFilterRow');
    names.forEach(name => {
        const btn = document.createElement('button');
        btn.className='filt'; btn.dataset.by=name;
        const c = GALLERY_DATA.filter(p=>p.by===name).length;
        btn.innerHTML = `${name.toUpperCase()} <span class="fc">(${c})</span>`;
        row.appendChild(btn);
    });
    row.querySelectorAll('.filt').forEach(btn => btn.addEventListener('click', ()=>{
        row.querySelectorAll('.filt').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active'); activeBy=btn.dataset.by; renderGallery();
    }));
})();

function getFiltered(){
    return GALLERY_DATA.filter(p=>{
        const eOk = activeEra==='all' || p.era===parseInt(activeEra);
        const bOk = activeBy==='all'  || p.by===activeBy;
        const q   = searchTerm.toLowerCase();
        const sOk = !q || [p.title,p.desc,p.date,p.by].some(s=>s&&s.toLowerCase().includes(q));
        return eOk && bOk && sOk;
    });
}

function renderGallery(){
    const wrap = document.getElementById('galleryWrap');
    wrap.innerHTML = '';
    const filtered = getFiltered();
    document.getElementById('visibleCount').textContent = filtered.length;
    document.getElementById('noResults').classList.toggle('show', filtered.length===0);
    const erasToShow = activeEra==='all' ? ERA_CONFIG.map(e=>e.era) : [parseInt(activeEra)];

    erasToShow.forEach(eIdx => {
        const ec = ERA_CONFIG[eIdx];
        const photos = filtered.filter(p=>p.era===eIdx);
        if(photos.length===0 && activeEra!=='all') return;

        const section = document.createElement('div');
        section.className='era-section reveal'; section.dataset.era=eIdx;
        section.innerHTML = `
            <div class="era-header">
                <div class="era-num">${String(eIdx).padStart(2,'0')}</div>
                <div class="era-meta">
                    <div class="era-tag">${ec.tag}</div>
                    <div class="era-title">${ec.label}</div>
                    <div class="era-date">${ec.date}</div>
                </div>
                <div class="era-photo-count">${photos.length} ${t('PHOTOS','FOTO')}</div>
            </div>
            <div class="photo-grid"></div>`;

        const grid = section.querySelector('.photo-grid');
        if(photos.length===0){
            grid.innerHTML='<div class="era-empty"><div class="eei">📷</div><p>'+t('NO PHOTOS YET','BELUM ADA FOTO')+'</p></div>';
        } else {
            photos.forEach(photo => {
                const card = document.createElement('div');
                card.className='photo-card'+(photo.span===2?' span-2':'');
                card.dataset.gidx = GALLERY_DATA.indexOf(photo);
                card.setAttribute('role','button');
                card.setAttribute('tabindex','0');
                card.setAttribute('aria-label',(photo.title||t('Photo','Foto'))+(photo.date?', '+photo.date:''));
                const safeTitle = (photo.src||'').split('/').pop();
                card.innerHTML = `
                    <img src="${photo.src}" alt="${photo.title||''}" loading="lazy"
                        onerror="var c=this.closest('.photo-card');c.classList.add('ph-card');c.setAttribute('aria-label','${t('Image unavailable','Imej tidak tersedia')} ${safeTitle}');c.innerHTML='<div class=phi aria-hidden=true>🖼</div><span>${t('Image unavailable','Imej tidak tersedia')}<br><small>${safeTitle}</small></span>';">
                    <div class="card-ov">
                        <div class="ov-title"${EN_ATTR}>${photo.title||''}</div>
                        <div class="ov-meta">${photo.date||''}${photo.by?' · '+photo.by:''}</div>
                    </div>
                    ${photo.by?`<div class="card-by">${photo.by}</div>`:''}
                    <div class="card-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
                            <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                        </svg>
                    </div>`;
                card.addEventListener('click', ()=>openLightbox(parseInt(card.dataset.gidx), card));
                card.addEventListener('keydown', e=>{
                    if(e.key==='Enter' || e.key===' '){ e.preventDefault(); openLightbox(parseInt(card.dataset.gidx), card); }
                });
                grid.appendChild(card);
            });
        }
        wrap.appendChild(section);
    });

    wrap.querySelectorAll('.era-section').forEach((s,i)=>{ if(i>0) s.style.marginTop='4rem'; });

    const ro = new IntersectionObserver(entries=>{
        entries.forEach((e,i)=>{ if(e.isIntersecting){setTimeout(()=>e.target.classList.add('in'),i*55);ro.unobserve(e.target);} });
    },{threshold:0.04});
    wrap.querySelectorAll('.reveal').forEach(el=>ro.observe(el));
    lbPool = filtered;
}

// Era filter
document.querySelectorAll('#eraFilterRow .filt').forEach(btn=>{
    btn.addEventListener('click',()=>{
        document.querySelectorAll('#eraFilterRow .filt').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active'); activeEra=btn.dataset.era; renderGallery();
        window.scrollTo({top:document.getElementById('filterBar').offsetTop-10,behavior:'smooth'});
    });
});

// Search
const si=document.getElementById('searchInput'), sc=document.getElementById('searchClear');
let st;
si.addEventListener('input',()=>{
    searchTerm=si.value.trim(); sc.classList.toggle('visible',searchTerm.length>0);
    clearTimeout(st); st=setTimeout(renderGallery,220);
});
sc.addEventListener('click',()=>{ si.value=''; searchTerm=''; sc.classList.remove('visible'); renderGallery(); });

// Lightbox
let lbLastFocused=null;
function openLightbox(gidx, triggerEl){
    const photo=GALLERY_DATA[gidx];
    lbIdx=lbPool.indexOf(photo);
    if(lbIdx<0){lbPool=[...GALLERY_DATA];lbIdx=gidx;}
    lbLastFocused = triggerEl || document.activeElement;
    showPhoto();
    document.getElementById('lightbox').classList.add('open');
    document.body.style.overflow='hidden';
    document.getElementById('lbClose').focus();
}
function showPhoto(){
    const p=lbPool[lbIdx]; if(!p) return;
    const ec=ERA_CONFIG[p.era];
    const img=document.getElementById('lbImg');
    img.classList.add('fading');
    setTimeout(()=>{ img.src=p.src; img.alt=p.title||''; img.onload=img.onerror=()=>img.classList.remove('fading'); },180);
    document.getElementById('lbEraTag').textContent = ec?ec.tag:'';
    document.getElementById('lbTitle').textContent  = p.title||'';
    document.getElementById('lbDate').textContent   = p.date||'';
    document.getElementById('lbDesc').textContent   = p.desc||'';
    document.getElementById('lbBy').textContent     = p.by?t('PHOTO BY ','FOTO OLEH ')+p.by.toUpperCase():'';
    document.getElementById('lbCounter').textContent= `${lbIdx+1} / ${lbPool.length}`;
    document.getElementById('lbChapter').textContent= ec?ec.label.toUpperCase():'';
    document.getElementById('lbPrev').disabled = lbIdx===0;
    document.getElementById('lbNext').disabled = lbIdx===lbPool.length-1;
}
function closeLB(){
    document.getElementById('lightbox').classList.remove('open');
    document.body.style.overflow='';
    if(lbLastFocused && typeof lbLastFocused.focus==='function') lbLastFocused.focus();
}
document.getElementById('lbClose').addEventListener('click',closeLB);
document.getElementById('lightbox').addEventListener('click',e=>{ if(e.target===document.getElementById('lightbox')) closeLB(); });
document.getElementById('lbPrev').addEventListener('click',()=>{ if(lbIdx>0){lbIdx--;showPhoto();} });
document.getElementById('lbNext').addEventListener('click',()=>{ if(lbIdx<lbPool.length-1){lbIdx++;showPhoto();} });
document.addEventListener('keydown',e=>{
    const lb=document.getElementById('lightbox');
    if(!lb.classList.contains('open')) return;
    if(e.key==='Escape') closeLB();
    if(e.key==='ArrowLeft'&&lbIdx>0){lbIdx--;showPhoto();}
    if(e.key==='ArrowRight'&&lbIdx<lbPool.length-1){lbIdx++;showPhoto();}
    if(e.key==='Tab'){
        const focusable=lb.querySelectorAll('button:not([disabled])');
        if(focusable.length===0) return;
        const first=focusable[0], last=focusable[focusable.length-1];
        if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
});
let lbTx=0;
document.getElementById('lightbox').addEventListener('touchstart',e=>{lbTx=e.touches[0].clientX;},{passive:true});
document.getElementById('lightbox').addEventListener('touchend',e=>{
    const d=lbTx-e.changedTouches[0].clientX;
    if(Math.abs(d)>48){if(d>0&&lbIdx<lbPool.length-1){lbIdx++;showPhoto();}if(d<0&&lbIdx>0){lbIdx--;showPhoto();}}
},{passive:true});

// Filter bar follows the site nav when the network bar scrolls away (core.js)
const fb = document.getElementById('filterBar');
window.addEventListener('scroll', () => { fb.classList.toggle('nb-hidden', window.scrollY > 32); }, { passive: true });

renderGallery();
})();
