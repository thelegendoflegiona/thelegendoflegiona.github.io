/* ═══════════════════════════════════════════════════════════════
   RESOURCE PACK — /assets/js/pack.js
   Accessible version tabs (click + arrow keys, deep-linkable with
   #alpha / #stable), download toast.
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';
    const tabs = Array.from(document.querySelectorAll('.v-tab'));
    if (!tabs.length) return;

    function select(id, focus) {
        tabs.forEach(t => {
            const on = t.dataset.version === id;
            t.classList.toggle('active', on);
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            const panel = document.getElementById('panel-' + t.dataset.version);
            if (panel) panel.hidden = !on;
            if (on && focus) t.focus();
        });
        if (history.replaceState) history.replaceState(null, '', '#' + id);
    }

    tabs.forEach((t, i) => {
        t.addEventListener('click', () => select(t.dataset.version));
        t.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
            select(next.dataset.version, true);
        });
    });

    document.querySelectorAll('[data-switch]').forEach(b => b.addEventListener('click', () => {
        select(b.dataset.switch, true);
        document.querySelector('.version-switcher')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));

    function fromHash() {
        const id = location.hash.slice(1);
        if (id && tabs.some(t => t.dataset.version === id)) select(id);
    }
    fromHash();
    window.addEventListener('hashchange', fromHash);

    document.querySelectorAll('[data-download]').forEach(a => a.addEventListener('click', () => {
        if (window.LoL) window.LoL.toast(window.LoL.t('Downloading ', 'Memuat turun ') + a.dataset.download + '…');
    }));
})();
