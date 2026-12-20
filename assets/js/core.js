/* ═══════════════════════════════════════════════════════════════
   THE LEGEND OF LEGIONA — CORE SCRIPT (every page)
   /assets/js/core.js

   The nav, footer and overlays are rendered into the HTML at build
   time by Jekyll (see _includes/), so everything here can run as
   soon as the document is parsed — no partial fetching, no layout
   jump, and the site still navigates with JavaScript turned off.

   Exposes a tiny helper namespace for the page scripts:
     window.LoL.reducedMotion   → true if the visitor prefers less motion
     window.LoL.isDesktop       → fine pointer + hover available
     window.LoL.onScroll(fn)    → shared, rAF-throttled scroll listener
     window.LoL.toast(message)  → small confirmation toast
     window.LoL.lang            → page language, ISO 639-1 ("en" or "ms")
     window.LoL.t(en, ms)       → the string for the page language
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // Page language from <html lang>; Bahasa Malaysia pages live under /ms/.
    const lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    const t = (en, ms) => (lang === 'ms' && ms != null ? ms : en);

    // ── Shared scroll loop (one listener, one rAF per frame) ──────
    const scrollFns = [];
    let ticking = false;
    function runScroll() {
        ticking = false;
        const y = window.scrollY;
        scrollFns.forEach(fn => fn(y));
    }
    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(runScroll); }
    }, { passive: true });
    function onScroll(fn) { scrollFns.push(fn); fn(window.scrollY); }

    // ── Scroll progress bar ───────────────────────────────────────
    const progress = document.getElementById('scroll-progress');
    if (progress) {
        onScroll(y => {
            const h = document.documentElement.scrollHeight - window.innerHeight;
            progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
        });
    }

    // ── Network bar + sticky nav ──────────────────────────────────
    const sitenav = document.getElementById('sitenav');
    const netbar  = document.getElementById('netbar');
    const NETBAR_H = 32;
    onScroll(y => {
        if (sitenav) {
            sitenav.classList.toggle('scrolled', y > 60);
            sitenav.classList.toggle('nb-hidden', y > NETBAR_H);
        }
        if (netbar) netbar.classList.toggle('hidden', y > NETBAR_H);
    });

    // ── Mobile menu (accessible: aria-expanded, Esc, focus return) ─
    const hamburger  = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    function setMenu(open) {
        if (!hamburger || !mobileMenu) return;
        mobileMenu.hidden = !open;
        hamburger.setAttribute('aria-expanded', String(open));
        hamburger.setAttribute('aria-label', open ? t('Close menu', 'Tutup menu') : t('Open menu', 'Buka menu'));
        document.body.style.overflow = open ? 'hidden' : '';
        if (open) {
            const first = mobileMenu.querySelector('a');
            if (first) first.focus();
        }
    }
    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => setMenu(mobileMenu.hidden));
        mobileMenu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !mobileMenu.hidden) { setMenu(false); hamburger.focus(); }
        });
        // Close if the viewport grows back to desktop width.
        window.matchMedia('(min-width: 961px)').addEventListener('change', mq => { if (mq.matches) setMenu(false); });
    }

    // ── Reveal on scroll ──────────────────────────────────────────
    const reveals = document.querySelectorAll('.reveal');
    if (reduced() || !('IntersectionObserver' in window)) {
        reveals.forEach(el => el.classList.add('in'));
    } else {
        const io = new IntersectionObserver(entries => {
            entries.forEach((entry, i) => {
                if (!entry.isIntersecting) return;
                setTimeout(() => entry.target.classList.add('in'), i * 80);
                io.unobserve(entry.target);
            });
        }, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(el => io.observe(el));
    }
    function reduced() { return reducedMotion; }

    // ── 3D tilt on cards (desktop, full motion only) ──────────────
    if (isDesktop && !reducedMotion) {
        document.querySelectorAll('.tilt-card').forEach(card => {
            card.addEventListener('mousemove', e => {
                const r = card.getBoundingClientRect();
                const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
                const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
                card.style.transition = 'transform 0.05s linear, box-shadow 0.25s, background 0.25s';
                card.style.transform = `perspective(800px) rotateX(${-dy * 6}deg) rotateY(${dx * 6}deg) scale(1.015)`;
                card.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
                card.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
            });
            card.addEventListener('mouseleave', () => {
                card.style.transition = 'transform 0.5s cubic-bezier(0.25,0.46,0.45,0.94), box-shadow 0.3s, background 0.25s';
                card.style.transform = '';
            });
        });
    }

    // ── Founder avatars (Minecraft heads; initial stays on failure) ─
    document.querySelectorAll('.founder-init[data-username], .fb-init[data-username]').forEach(el => {
        const img = new Image();
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.onload  = () => img.classList.add('loaded');
        img.onerror = () => img.remove();
        img.src = `https://tabavatars.net/avatar/?username=${encodeURIComponent(el.dataset.username)}&size=96&type=helm`;
        el.appendChild(img);
    });

    // ── Photos: fall back to the styled placeholder if a host fails ─
    document.querySelectorAll('img[data-fallback]').forEach(img => {
        const fail = () => img.closest('[data-photo]')?.classList.add('no-photo');
        if (img.complete && img.naturalWidth === 0) fail();
        img.addEventListener('error', fail);
    });

    // ── Toast ─────────────────────────────────────────────────────
    function toast(message) {
        let wrap = document.querySelector('.toast-wrap');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.className = 'toast-wrap';
            wrap.setAttribute('role', 'status');
            wrap.setAttribute('aria-live', 'polite');
            document.body.appendChild(wrap);
        }
        const t = document.createElement('div');
        t.className = 'toast';
        t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
        t.appendChild(document.createTextNode(message));
        wrap.appendChild(t);
        setTimeout(() => {
            t.classList.add('removing');
            setTimeout(() => t.remove(), 300);
        }, 3500);
    }

    // ── Konami code easter egg (↑↑↓↓←→←→BA) ───────────────────────
    const overlay = document.getElementById('konami-overlay');
    const log     = document.getElementById('konami-log');
    if (overlay && log) {
        const SEQ = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
        const LINES = [
            '> KONAMI SEQUENCE DETECTED...',
            '> VERIFYING OPERATOR CREDENTIALS...',
            '> IDENTITY CONFIRMED: FAIZ4224',
            '> RANK: FIRST PRESIDENT // FOUNDING LEADER',
            '> CLEARANCE LEVEL: SIGMA (MAXIMUM)',
            '> ACCESSING CLASSIFIED NATIONAL RECORDS...',
            '> TLSRL STATUS: OPERATIONAL [3,066 OF 4,800+ BLOCKS]',
            '> TLCC TWIN TOWERS: SECURED',
            '> ISC THREAT MONITOR: NO ACTIVE THREATS',
            '> NATIONAL FARMS: ALL SYSTEMS NOMINAL',
            '> WELCOME BACK, PRESIDENT. THE LOL STANDS STRONG.'
        ];
        let pos = 0, lastFocus = null;
        const closeBtn = overlay.querySelector('[data-konami-close]');

        function open() {
            lastFocus = document.activeElement;
            log.textContent = '';
            LINES.forEach((line, i) => {
                const s = document.createElement('span');
                s.className = 'log-line';
                s.textContent = line;
                s.style.animationDelay = (i * 0.22) + 's';
                log.appendChild(s);
            });
            overlay.hidden = false;
            requestAnimationFrame(() => overlay.classList.add('active'));
            closeBtn?.focus();
        }
        function close() {
            overlay.classList.remove('active');
            setTimeout(() => { overlay.hidden = true; }, reducedMotion ? 0 : 400);
            lastFocus?.focus?.();
        }

        document.addEventListener('keydown', e => {
            if (!overlay.hidden) { if (e.key === 'Escape') close(); return; }
            if (e.target.closest('input, textarea, select, [contenteditable]')) return;
            const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            pos = key === SEQ[pos] ? pos + 1 : (key === SEQ[0] ? 1 : 0);
            if (pos === SEQ.length) { pos = 0; open(); }
        });
        closeBtn?.addEventListener('click', close);
        overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    }

    window.LoL = { reducedMotion, isDesktop, onScroll, toast, lang, t };
})();
