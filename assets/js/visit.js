/* ═══════════════════════════════════════════════════════════════
   PLAN YOUR VISIT — /assets/js/visit.js
   Remembers which "getting on the server" steps a visitor ticked.
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';
    document.querySelectorAll('[data-checklist]').forEach(list => {
        const key = 'lol_checklist_' + list.dataset.checklist;
        const boxes = Array.from(list.querySelectorAll('input[type="checkbox"]'));
        let saved = [];
        try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { /* storage blocked */ }
        boxes.forEach((b, i) => { b.checked = !!saved[i]; });
        list.addEventListener('change', () => {
            try { localStorage.setItem(key, JSON.stringify(boxes.map(b => b.checked))); } catch (e) { /* ignore */ }
        });
    });
})();
