/* ═══════════════════════════════════════════════════════════════
   HOMEPAGE — /assets/js/home.js
   Hero typewriter + scramble · animated facts · magnetic CTA ·
   interactive era timeline (data rendered from _data/history.yml)
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';
    const { reducedMotion, isDesktop } = window.LoL || {};

    // ── Hero eyebrow typewriter (text is already in the HTML for
    //    no-JS / screen readers; we just animate it in) ────────────
    const eyebrow = document.getElementById('heroEyebrow');
    if (eyebrow && !reducedMotion) {
        const text = eyebrow.dataset.text || eyebrow.textContent;
        eyebrow.setAttribute('aria-label', text);
        eyebrow.textContent = '';
        let i = 0;
        (function type() {
            if (i > text.length) return;
            eyebrow.textContent = text.slice(0, i++);
            setTimeout(type, i === 1 ? 600 : 28);
        })();
    }

    // ── "Legend" scramble ─────────────────────────────────────────
    const scrambleEl = document.getElementById('scrambleTarget');
    if (scrambleEl && !reducedMotion) {
        const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$&';
        const FINAL = scrambleEl.textContent;
        let running = false;
        const scramble = (duration) => {
            if (running) return;
            running = true;
            const start = performance.now();
            (function tick(now) {
                const p = Math.min((now - start) / duration, 1);
                const shown = Math.floor(p * FINAL.length);
                let out = '';
                for (let k = 0; k < FINAL.length; k++) {
                    out += k < shown ? FINAL[k] : CHARS[Math.floor(Math.random() * CHARS.length)];
                }
                scrambleEl.textContent = p < 1 ? out : FINAL;
                if (p < 1) requestAnimationFrame(tick); else running = false;
            })(start);
        };
        setTimeout(() => scramble(900), 1400);
        scrambleEl.addEventListener('mouseenter', () => scramble(600));
    }

    // ── Animated quick facts ──────────────────────────────────────
    const strip = document.getElementById('statsStrip');
    if (strip && !reducedMotion && 'IntersectionObserver' in window) {
        const animate = (el) => {
            const target = parseInt(el.dataset.target, 10);
            const from = parseInt(el.dataset.from || '0', 10);
            const prefix = el.dataset.prefix || '', suffix = el.dataset.suffix || '';
            const useSep = target >= 10000 || (target >= 1000 && target !== 2021);
            const duration = Math.abs(target - from) > 100 ? 1800 : 1200;
            const start = performance.now();
            const ease = t => 1 - Math.pow(1 - t, 3);
            (function tick(now) {
                const p = Math.min((now - start) / duration, 1);
                const v = Math.round(from + (target - from) * ease(p));
                el.textContent = prefix + (useSep ? v.toLocaleString('en-US') : v) + suffix;
                if (p < 1) requestAnimationFrame(tick);
            })(start);
        };
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                e.target.querySelectorAll('.num[data-target]').forEach(animate);
                io.unobserve(e.target);
            });
        }, { threshold: 0.3 });
        io.observe(strip);
    }

    // ── Magnetic primary CTA ──────────────────────────────────────
    const cta = document.getElementById('ctaBtn');
    if (cta && isDesktop && !reducedMotion) {
        cta.addEventListener('mousemove', e => {
            const r = cta.getBoundingClientRect();
            const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
            const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
            cta.style.transform = `translate(${dx * 6}px, ${dy * 6 - 2}px)`;
            cta.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
            cta.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
        });
        cta.addEventListener('mouseleave', () => { cta.style.transform = ''; });
    }

    // ── Interactive era timeline ──────────────────────────────────
    const dataEl = document.getElementById('eraData');
    const panel = document.getElementById('itlPanel');
    if (!dataEl || !panel) return;

    // Each era may carry its Bahasa Malaysia text in `ms` (see _data/history.yml);
    // on a BM page those fields replace the English ones.
    const lang = document.documentElement.lang;
    const ERAS = JSON.parse(dataEl.textContent).map(e => Object.assign({}, e, (e[lang] && typeof e[lang] === 'object') ? e[lang] : {}));
    const $ = id => document.getElementById(id);
    const fill = $('itlFill'), content = $('itlContent'), dateEl = $('itlDate'),
          badgeEl = $('itlBadge'), titleEl = $('itlTitle'), descEl = $('itlDesc'),
          ghostEl = $('itlGhost'), counter = $('itlCounter'), prevBtn = $('itlPrev'),
          nextBtn = $('itlNext');
    const nodes = Array.from(document.querySelectorAll('.itl-node'));
    const pad = n => String(n).padStart(2, '0');
    const total = ERAS.length;
    let current = 0, busy = false;

    function paint(i) {
        const era = ERAS[i];
        dateEl.textContent = era.date;
        badgeEl.textContent = era.badge;
        titleEl.textContent = era.home_title;
        descEl.textContent = era.summary;
        ghostEl.textContent = pad(i + 1);
        counter.textContent = `${pad(i + 1)} / ${pad(total)}`;
        panel.className = 'itl-panel' + (era.tone !== 'green' ? ' accent-' + era.tone : '');
        nodes.forEach((n, k) => {
            n.classList.toggle('active', k === i);
            n.setAttribute('aria-selected', String(k === i));
            n.tabIndex = k === i ? 0 : -1;
        });
        fill.style.width = total > 1 ? (i / (total - 1)) * 100 + '%' : '0%';
        prevBtn.disabled = i === 0;
        nextBtn.disabled = i === total - 1;
    }

    function goTo(index) {
        if (busy || index === current || index < 0 || index >= total) return;
        const dir = index > current ? 1 : -1;
        current = index;
        if (reducedMotion) { paint(index); return; }
        busy = true;
        content.style.setProperty('--itl-exit-y', dir > 0 ? '-8px' : '8px');
        content.classList.add('is-exiting');
        setTimeout(() => {
            paint(index);
            content.style.setProperty('--itl-enter-y', dir > 0 ? '8px' : '-8px');
            content.classList.remove('is-exiting');
            content.classList.add('is-entering');
            requestAnimationFrame(() => requestAnimationFrame(() => {
                content.classList.remove('is-entering');
                setTimeout(() => { busy = false; }, 300);
            }));
        }, 280);
    }

    nodes.forEach((n, i) => n.addEventListener('click', () => goTo(i)));
    prevBtn.addEventListener('click', () => goTo(current - 1));
    nextBtn.addEventListener('click', () => goTo(current + 1));

    // Arrow keys while the timeline is on screen (and not typing).
    const section = document.getElementById('history');
    document.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        if (e.target.closest('input, textarea, select, [contenteditable]')) return;
        const r = section.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.8 || r.bottom < window.innerHeight * 0.2) return;
        e.preventDefault();
        goTo(current + (e.key === 'ArrowLeft' ? -1 : 1));
        if (nodes.includes(document.activeElement)) nodes[current].focus();
    });

    // Swipe on touch screens.
    let startX = 0;
    panel.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    panel.addEventListener('touchend', e => {
        const d = startX - e.changedTouches[0].clientX;
        if (Math.abs(d) > 48) goTo(current + (d > 0 ? 1 : -1));
    }, { passive: true });

    paint(0);
})();
