/* ═══════════════════════════════════════════════════════════════
   HISTORY — /assets/js/about.js
   Chapter tracking: header progress, side indicator, live line.
   Chapter count/names come from the HTML (built from history.yml).
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';
    const chapters  = Array.from(document.querySelectorAll('.event[id^="ch-"]'));
    if (!chapters.length) return;
    const dots      = Array.from(document.querySelectorAll('.ci-dot'));
    const indicator = document.getElementById('chapter-indicator');
    const header    = document.querySelector('.page-header');
    const fill      = document.getElementById('trackFill');
    const label     = document.getElementById('chapterLabel');
    const nameEl    = document.getElementById('chapterName');
    const liveLine  = document.getElementById('timelineLiveLine');
    const timeline  = document.getElementById('timeline');
    const pad = n => String(n).padStart(2, '0');
    const total = chapters.length;
    let current = -1;

    // Timeline entries slide in as they enter the viewport.
    if ('IntersectionObserver' in window && !(window.LoL && window.LoL.reducedMotion)) {
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
        }, { threshold: 0.1 });
        chapters.forEach(c => io.observe(c));
    } else {
        chapters.forEach(c => c.classList.add('in'));
    }

    function update(y) {
        if (indicator && header) indicator.classList.toggle('visible', y > header.offsetHeight * 0.5);

        let active = -1;
        const line = window.innerHeight * 0.45;
        chapters.forEach((el, i) => { if (el.getBoundingClientRect().top <= line) active = i; });
        if (active === current) return;
        current = active;

        const shown = Math.max(active, 0);
        fill.style.width = ((active + 1) / total) * 100 + '%';
        label.textContent = `${window.LoL ? window.LoL.t('CHAPTER', 'BAB') : 'CHAPTER'} ${pad(shown + 1)} / ${pad(total)}`;
        nameEl.textContent = chapters[shown].dataset.chapterName || '';
        dots.forEach((d, i) => {
            d.classList.toggle('active', i === shown);
            if (i === shown) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
        });
        chapters.forEach((el, i) => el.classList.toggle('in-view', i <= active));

        if (active >= 0) {
            const dot = chapters[active].querySelector('.event-dot');
            const top = timeline.getBoundingClientRect().top;
            const h = active === total - 1
                ? timeline.offsetHeight - 16
                : dot.getBoundingClientRect().top - top + 7;
            liveLine.style.height = Math.max(0, h) + 'px';
        } else {
            liveLine.style.height = '0px';
        }
    }

    if (window.LoL) window.LoL.onScroll(update);
    else { window.addEventListener('scroll', () => update(window.scrollY), { passive: true }); update(window.scrollY); }
    window.addEventListener('resize', () => { current = -2; update(window.scrollY); });
})();
