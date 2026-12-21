---
# Built by Jekyll only to fill in the site URL below.
layout: null
---
/* ═══════════════════════════════════════════════════════════════
   THE LEGEND OF LEGIONA — NETWORK SEARCH, VERSION 1
   https://thelegendoflegiona.github.io/brand/v1/search.js

   Searches every site in the network (The LoL, Government, ISC,
   Gallery, TL Railways, Paiz Corp) and the official documents, using
   one static index: /data/search.json. That file is rebuilt by
   tools/build_search_index.py (GitHub Actions, hourly), so new pages
   show up on their own.

   You normally don't load this file yourself: network-bar.js draws a
   "Search" link and loads this script the first time someone opens
   search. Any link or button with data-lol-search opens it too, and so
   does Ctrl+K (⌘K on Mac). Without JavaScript the link goes to the full
   results page, /search/.

   The full results page calls LoLSearch.mountPage(element).

   Safety: results are built with textContent and DOM nodes only (never
   innerHTML), and only links to the network's own hosts are shown.
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';
    if (window.LoLSearch) return;

    var HOME = '{{ site.url }}';
    var INDEX_URL = HOME + '/data/search.json';
    var PAGE_URL = HOME + '/search/';
    var SAFE_HOSTS = ['thelegendoflegiona.github.io', 'faizzzlol.github.io', 'docs.google.com', 'drive.google.com'];
    var DIALOG_LIMIT = 8;
    var WEIGHTS = { t: 12, r: 12, h: 5, d: 3, x: 1 };
    var UI_LANG = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();

    // Words shown to the visitor. 'ms' is used on pages with lang="ms".
    var TEXT = {
        en: {
            title: 'Search The Legend of Legiona',
            label: 'Search all LoL sites',
            placeholder: 'Pages, places, laws, companies…',
            close: 'Close search',
            loading: 'Loading search…',
            failed: 'Search could not load. Check your connection and try again.',
            hint: 'Type to search every site in the network.',
            none: 'No results for “{q}”.',
            one: '1 result for “{q}”.',
            many: '{n} results for “{q}”.',
            seeAll: 'See all {n} results',
            keys: '↑ ↓ to choose · Enter to open · Esc to close',
            results: 'Search results',
            doc: 'Document',
            bm: 'BM'
        },
        ms: {
            title: 'Cari The Legend of Legiona',
            label: 'Cari semua laman LoL',
            placeholder: 'Halaman, tempat, undang-undang, syarikat…',
            close: 'Tutup carian',
            loading: 'Memuatkan carian…',
            failed: 'Carian tidak dapat dimuatkan. Semak sambungan anda dan cuba lagi.',
            hint: 'Taip untuk mencari di semua laman rangkaian.',
            none: 'Tiada hasil untuk “{q}”.',
            one: '1 hasil untuk “{q}”.',
            many: '{n} hasil untuk “{q}”.',
            seeAll: 'Lihat semua {n} hasil',
            keys: '↑ ↓ untuk memilih · Enter untuk membuka · Esc untuk menutup',
            results: 'Hasil carian',
            doc: 'Dokumen',
            bm: 'BM'
        }
    };
    var T = TEXT[UI_LANG] || TEXT.en;
    function say(key, vars) {
        return T[key].replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] != null ? vars[k] : ''; });
    }

    // ── Index ────────────────────────────────────────────────────
    var indexPromise = null;
    var SITES = {};

    function fold(s) {
        // Lower case, accents off, punctuation to spaces: "TL$ Act — 2026" -> "tl act 2026"
        s = String(s || '');
        if (s.normalize) s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
        return ' ' + s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    }

    function safeUrl(u) {
        try {
            var url = new URL(u, HOME);
            if (url.protocol !== 'https:' && url.hostname !== location.hostname) return null;
            if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
            if (SAFE_HOSTS.indexOf(url.hostname) === -1 && url.hostname !== location.hostname) return null;
            return url.href;
        } catch (e) { return null; }
    }

    function loadIndex() {
        if (indexPromise) return indexPromise;
        indexPromise = fetch(INDEX_URL, { cache: 'no-cache', credentials: 'omit' })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(function (data) {
                (data.sites || []).forEach(function (s) { SITES[s.id] = s; });
                var docs = [];
                (data.pages || []).forEach(function (p) {
                    var url = safeUrl(p.u);
                    if (!url || !p.t) return;
                    var heads = (p.h || []).filter(function (h) { return h && h[0]; });
                    docs.push({
                        url: url, site: p.s, title: String(p.t), desc: String(p.d || ''),
                        lang: p.l || 'en', heads: heads, text: String(p.x || ''), ref: String(p.r || ''),
                        f: {
                            t: fold(p.t), r: fold(p.r), d: fold(p.d),
                            h: fold(heads.map(function (h) { return h[0]; }).join(' | ')),
                            x: fold(p.x)
                        },
                        fh: heads.map(function (h) { return fold(h[0]); })
                    });
                });
                return docs;
            })
            .catch(function (e) { indexPromise = null; throw e; });
        return indexPromise;
    }

    // ── Ranking ──────────────────────────────────────────────────
    function terms(q) {
        var f = fold(q).trim();
        if (!f) return [];
        var seen = {}, out = [];
        f.split(' ').forEach(function (t) { if (t && !seen[t]) { seen[t] = 1; out.push(t); } });
        return out.slice(0, 12);
    }

    function fieldScore(field, t) {
        if (field.indexOf(' ' + t + ' ') !== -1) return 3;     // whole word
        if (field.indexOf(' ' + t) !== -1) return 2;           // start of a word
        if (t.length >= 3 && field.indexOf(t) !== -1) return 0.5; // inside a word
        return 0;
    }

    function search(docs, q) {
        var ts = terms(q);
        if (!ts.length) return [];
        var phrase = ' ' + ts.join(' ');
        var out = [];
        for (var i = 0; i < docs.length; i++) {
            var d = docs[i], total = 0, ok = true;
            for (var j = 0; j < ts.length && ok; j++) {
                var best = 0;
                for (var k in WEIGHTS) {
                    var s = fieldScore(d.f[k], ts[j]) * WEIGHTS[k];
                    if (s > best) best = s;
                }
                if (!best) ok = false;
                total += best;
            }
            if (!ok) continue;
            if (d.f.t.indexOf(phrase) === 0) total += 30;          // title starts with the query
            else if (d.f.t.indexOf(phrase) !== -1) total += 18;    // title has the phrase
            if (d.f.r.indexOf(phrase) !== -1) total += 30;         // document reference
            if (ts.length > 1 && d.f.x.indexOf(phrase + ' ') !== -1) total += 6;
            if (d.lang === UI_LANG) total += 2;
            out.push({ doc: d, score: total, terms: ts, head: bestHeading(d, ts) });
        }
        out.sort(function (a, b) { return b.score - a.score || a.doc.title.length - b.doc.title.length; });
        return out;
    }

    // The section heading that matches best, to link straight to it.
    function bestHeading(d, ts) {
        var best = null, bestN = 0;
        for (var i = 0; i < d.fh.length; i++) {
            var n = 0;
            for (var j = 0; j < ts.length; j++) if (d.fh[i].indexOf(' ' + ts[j]) !== -1) n++;
            if (n > bestN) { bestN = n; best = d.heads[i]; }
        }
        return bestN && best ? best : null;
    }

    function resultUrl(r) {
        var a = r.head && r.head[1];
        if (a && a !== 'main' && a !== 'main-content' && /^[A-Za-z][\w:.-]*$/.test(a) && r.doc.url.indexOf('#') === -1) {
            return r.doc.url + '#' + encodeURIComponent(a);
        }
        return r.doc.url;
    }

    // ── Text with highlights (DOM only, never innerHTML) ─────────
    function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

    function highlight(parent, text, ts) {
        if (!ts.length) { parent.appendChild(document.createTextNode(text)); return; }
        var re = new RegExp('(' + ts.map(escRe).sort(function (a, b) { return b.length - a.length; }).join('|') + ')', 'gi');
        var last = 0, m;
        while ((m = re.exec(text)) !== null) {
            if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
            var mark = document.createElement('mark');
            mark.textContent = m[0];
            parent.appendChild(mark);
            last = m.index + m[0].length;
            if (!m[0].length) re.lastIndex++;
        }
        if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
    }

    function snippet(d, ts, len) {
        len = len || 170;
        var src = d.text, low = src.toLowerCase(), pos = -1;
        for (var i = 0; i < ts.length; i++) {
            var p = low.indexOf(ts[i]);
            if (p !== -1 && (pos === -1 || p < pos)) pos = p;
        }
        if (pos === -1) return d.desc || src.slice(0, len);
        var start = Math.max(0, pos - 50);
        if (start > 0) { var sp = src.indexOf(' ', start); if (sp !== -1 && sp < pos) start = sp + 1; }
        var end = Math.min(src.length, start + len);
        if (end < src.length) { var sp2 = src.lastIndexOf(' ', end); if (sp2 > pos) end = sp2; }
        return (start > 0 ? '… ' : '') + src.slice(start, end) + (end < src.length ? ' …' : '');
    }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    function siteLabel(d) {
        if (d.site === 'docs') return T.doc;
        return (SITES[d.site] && SITES[d.site].label) || d.site || '';
    }

    // One result's content (used by the dialog and the full page).
    function fillResult(box, r, full) {
        var d = r.doc;
        var meta = el('span', 'lol-sr-meta');
        meta.appendChild(el('span', 'lol-sr-site', siteLabel(d)));
        if (d.lang === 'ms' && UI_LANG !== 'ms') meta.appendChild(el('span', 'lol-sr-lang', T.bm));
        if (d.lang === 'en' && UI_LANG === 'ms') meta.appendChild(el('span', 'lol-sr-lang', 'EN'));
        if (d.ref) meta.appendChild(el('span', 'lol-sr-ref', d.ref));
        box.appendChild(meta);
        var title = el('span', 'lol-sr-title');
        highlight(title, d.title, r.terms);
        box.appendChild(title);
        if (r.head && r.head[0] !== d.title) {
            var crumb = el('span', 'lol-sr-crumb');
            crumb.appendChild(document.createTextNode('› '));
            highlight(crumb, r.head[0], r.terms);
            box.appendChild(crumb);
        }
        var snip = el('span', 'lol-sr-snippet');
        highlight(snip, d.site === 'docs' ? d.desc : snippet(d, r.terms, full ? 260 : 150), r.terms);
        box.appendChild(snip);
    }

    function countText(n, q) {
        return n === 0 ? say('none', { q: q }) : n === 1 ? say('one', { q: q }) : say('many', { n: n, q: q });
    }

    // ── Styles (self-contained, so any page can host the dialog) ─
    var CSS = [
        '.lol-search{box-sizing:border-box;width:min(680px,calc(100vw - 24px));max-height:min(640px,calc(100vh - 48px));margin:min(10vh,80px) auto auto;padding:0;border:1px solid rgba(200,150,42,.35);border-radius:8px;background:#0f110e;color:#f5f2eb;font-family:"Outfit",system-ui,-apple-system,"Segoe UI",sans-serif;font-size:16px;line-height:1.5;box-shadow:0 24px 80px rgba(0,0,0,.6);overflow:hidden;text-align:left}',
        '.lol-search[open]{display:flex;flex-direction:column}',
        '.lol-search::backdrop{background:rgba(5,5,8,.72)}',
        '.lol-search *,.lol-search-page *{box-sizing:border-box}',
        '.lol-search-head{display:flex;flex-direction:column;gap:6px;padding:16px 16px 12px;border-bottom:1px solid rgba(255,255,255,.08)}',
        '.lol-search-label{font-family:"DM Mono",ui-monospace,Menlo,monospace;font-size:.72rem;letter-spacing:1.5px;text-transform:uppercase;color:#e0b045}',
        '.lol-search-row{display:flex;gap:8px;align-items:center}',
        '.lol-search-input{flex:1;min-width:0;margin:0;padding:12px 14px;border:1px solid rgba(255,255,255,.22);border-radius:6px;background:#08080d;color:#fff;font:inherit;font-size:1.05rem;outline:none;-webkit-appearance:none;appearance:none}',
        '.lol-search-input::placeholder{color:rgba(255,255,255,.6);opacity:1}',
        '.lol-search-input:focus{border-color:#e0b045;box-shadow:0 0 0 2px rgba(224,176,69,.35)}',
        '.lol-search-close{flex:none;margin:0;padding:10px 12px;min-width:44px;min-height:44px;border:1px solid rgba(255,255,255,.22);border-radius:6px;background:transparent;color:#f5f2eb;font:inherit;font-size:.8rem;cursor:pointer}',
        '.lol-search-close:hover{border-color:#e0b045;color:#e0b045}',
        '.lol-search-close:focus-visible,.lol-search a:focus-visible,.lol-search-page a:focus-visible{outline:2px solid #e0b045;outline-offset:2px}',
        '.lol-search-status{padding:10px 16px 0;font-size:.85rem;color:rgba(255,255,255,.75)}',
        '.lol-search-list{list-style:none;margin:0;padding:8px;overflow-y:auto;flex:1}',
        '.lol-search-list [role=option]{display:flex;flex-direction:column;gap:2px;margin:0 0 4px;padding:10px 12px;border:1px solid transparent;border-radius:6px;cursor:pointer;list-style:none}',
        '.lol-search-list [role=option]:hover{background:rgba(255,255,255,.04)}',
        '.lol-search-list [role=option][aria-selected=true]{background:rgba(200,150,42,.12);border-color:rgba(224,176,69,.6)}',
        '.lol-sr-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-family:"DM Mono",ui-monospace,Menlo,monospace;font-size:.68rem;letter-spacing:1.2px;text-transform:uppercase}',
        '.lol-sr-site{color:#e0b045}',
        '.lol-sr-lang,.lol-sr-ref{padding:0 6px;border:1px solid rgba(255,255,255,.3);border-radius:3px;color:rgba(255,255,255,.85)}',
        '.lol-sr-title{font-weight:600;font-size:1rem;color:#fff}',
        '.lol-sr-crumb{font-size:.85rem;color:rgba(255,255,255,.8)}',
        '.lol-sr-snippet{font-size:.85rem;color:rgba(255,255,255,.72);overflow-wrap:anywhere}',
        '.lol-search mark,.lol-search-page mark{background:rgba(224,176,69,.25);color:#fff;border-radius:2px;padding:0 1px}',
        '.lol-search-foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:10px 16px;border-top:1px solid rgba(255,255,255,.08);font-size:.78rem;color:rgba(255,255,255,.7)}',
        '.lol-search-foot a{color:#e0b045;text-decoration:underline;text-underline-offset:2px}',
        '.lol-search-foot a[hidden]{display:none}',
        '.lol-search-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}',
        '.lol-search-page .lol-search-results{list-style:none;margin:16px 0 0;padding:0}',
        '.lol-search-page .lol-search-results li{margin:0 0 12px;padding:0;list-style:none}',
        '.lol-search-page .lol-search-results a{display:flex;flex-direction:column;gap:3px;padding:14px 16px;border:1px solid rgba(255,255,255,.1);border-radius:6px;background:rgba(255,255,255,.02);color:inherit;text-decoration:none}',
        '.lol-search-page .lol-search-results a:hover{border-color:rgba(224,176,69,.6)}',
        '.lol-search-page .lol-sr-title{font-size:1.1rem;text-decoration:underline;text-decoration-color:rgba(224,176,69,.5);text-underline-offset:3px}',
        '@media (max-width:540px){.lol-search{margin-top:12px;max-height:calc(100vh - 24px)}.lol-search-keys{display:none}}',
        '@media (forced-colors:active){.lol-search-list [role=option][aria-selected=true]{outline:2px solid Highlight}}'
    ].join('\n');

    function addStyles() {
        if (document.getElementById('lol-search-css')) return;
        var s = document.createElement('style');
        s.id = 'lol-search-css';
        s.textContent = CSS;
        (document.head || document.documentElement).appendChild(s);
    }

    // ── Dialog ───────────────────────────────────────────────────
    var ui = null, results = [], active = -1, returnTo = null, statusTimer = null, docsCache = null;

    function buildDialog() {
        addStyles();
        var dlg = el('dialog', 'lol-search');
        dlg.setAttribute('aria-labelledby', 'lol-search-title');
        dlg.setAttribute('lang', UI_LANG === 'ms' ? 'ms' : 'en');

        var form = el('form', 'lol-search-head');
        form.setAttribute('role', 'search');
        form.setAttribute('action', PAGE_URL);
        form.setAttribute('method', 'get');
        var h = el('h2', 'lol-search-sr', T.title);
        h.id = 'lol-search-title';
        form.appendChild(h);
        var label = el('label', 'lol-search-label', T.label);
        label.setAttribute('for', 'lol-search-input');
        form.appendChild(label);
        var row = el('div', 'lol-search-row');
        var input = el('input', 'lol-search-input');
        var attrs = {
            id: 'lol-search-input', type: 'search', name: 'q', role: 'combobox',
            'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': 'lol-search-list',
            'aria-describedby': 'lol-search-keys', autocomplete: 'off', autocapitalize: 'off',
            spellcheck: 'false', enterkeyhint: 'search', placeholder: T.placeholder, maxlength: '120'
        };
        for (var k in attrs) input.setAttribute(k, attrs[k]);
        row.appendChild(input);
        var close = el('button', 'lol-search-close', 'Esc');
        close.type = 'button';
        close.setAttribute('aria-label', 'Esc: ' + T.close);
        row.appendChild(close);
        form.appendChild(row);
        dlg.appendChild(form);

        var status = el('div', 'lol-search-status');
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        status.setAttribute('aria-atomic', 'true');
        dlg.appendChild(status);

        var list = el('ul', 'lol-search-list');
        list.id = 'lol-search-list';
        list.setAttribute('role', 'listbox');
        list.setAttribute('aria-label', T.results);
        dlg.appendChild(list);

        var foot = el('div', 'lol-search-foot');
        var keys = el('span', 'lol-search-keys', T.keys);
        keys.id = 'lol-search-keys';
        foot.appendChild(keys);
        var all = el('a');
        all.hidden = true;
        foot.appendChild(all);
        dlg.appendChild(foot);

        input.addEventListener('input', function () { run(input.value); });
        input.addEventListener('keydown', onKey);
        form.addEventListener('submit', function (e) {
            if (active >= 0 && results[active]) { e.preventDefault(); go(results[active], e); }
            else if (!input.value.trim()) e.preventDefault();
        });
        close.addEventListener('click', function () { closeDialog(); });
        dlg.addEventListener('close', afterClose);
        // Click on the dimmed backdrop closes (the click lands on <dialog> itself).
        dlg.addEventListener('click', function (e) {
            if (e.target !== dlg) return;
            var r = dlg.getBoundingClientRect();
            if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog();
        });
        list.addEventListener('click', function (e) {
            var li = e.target.closest && e.target.closest('[role=option]');
            if (li) go(results[+li.getAttribute('data-i')], e);
        });
        list.addEventListener('auxclick', function (e) {
            var li = e.target.closest && e.target.closest('[role=option]');
            if (li && e.button === 1) { e.preventDefault(); window.open(resultUrl(results[+li.getAttribute('data-i')]), '_blank', 'noopener'); }
        });

        document.body.appendChild(dlg);
        ui = { dlg: dlg, input: input, list: list, status: status, all: all };
    }

    function go(r, e) {
        if (!r) return;
        var url = resultUrl(r);
        if (e && (e.ctrlKey || e.metaKey || e.shiftKey)) { window.open(url, '_blank', 'noopener'); return; }
        // Same page, other section: close first so the jump is visible.
        if (url.split('#')[0] === location.href.split('#')[0]) closeDialog();
        location.assign(url);
    }

    function setActive(i, scroll) {
        var opts = ui.list.children;
        if (active >= 0 && opts[active]) opts[active].setAttribute('aria-selected', 'false');
        active = i;
        if (i >= 0 && opts[i]) {
            opts[i].setAttribute('aria-selected', 'true');
            ui.input.setAttribute('aria-activedescendant', opts[i].id);
            if (scroll !== false && opts[i].scrollIntoView) opts[i].scrollIntoView({ block: 'nearest' });
        } else {
            ui.input.removeAttribute('aria-activedescendant');
        }
    }

    function onKey(e) {
        var n = ui.list.children.length;
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); setActive((active + 1) % n); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); setActive(active <= 0 ? n - 1 : active - 1); }
        else if ((e.key === 'Home' || e.key === 'End') && e.ctrlKey && n) { e.preventDefault(); setActive(e.key === 'Home' ? 0 : n - 1); }
        else if (e.key === 'Escape' && ui.input.value) {
            // First Esc clears the box, second Esc closes.
            e.preventDefault(); e.stopPropagation();
            ui.input.value = ''; run('');
        }
    }

    function announce(text) {
        clearTimeout(statusTimer);
        // Wait for a pause in typing so screen readers aren't flooded.
        statusTimer = setTimeout(function () { ui.status.textContent = text; }, 450);
    }

    function render(q) {
        var shown = results.slice(0, DIALOG_LIMIT);
        ui.list.textContent = '';
        active = -1;
        ui.input.removeAttribute('aria-activedescendant');
        shown.forEach(function (r, i) {
            var li = el('li');
            li.id = 'lol-search-opt-' + i;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', 'false');
            li.setAttribute('data-i', i);
            fillResult(li, r, false);
            ui.list.appendChild(li);
        });
        results = shown.length ? results : [];
        ui.input.setAttribute('aria-expanded', shown.length ? 'true' : 'false');
        if (shown.length) setActive(0, false);
        if (q.trim()) {
            var total = results.length;
            ui.status.textContent = '';
            announce(countText(total, q.trim()));
            if (total > DIALOG_LIMIT) {
                ui.all.hidden = false;
                ui.all.textContent = say('seeAll', { n: total });
                ui.all.href = PAGE_URL + '?q=' + encodeURIComponent(q.trim());
            } else ui.all.hidden = true;
        } else {
            clearTimeout(statusTimer);
            ui.status.textContent = T.hint;
            ui.all.hidden = true;
        }
    }

    function run(q) {
        if (!docsCache) {
            ui.status.textContent = T.loading;
            loadIndex().then(function (docs) { docsCache = docs; run(ui.input.value); }, function () {
                ui.status.textContent = T.failed;
            });
            return;
        }
        results = search(docsCache, q);
        render(q);
    }

    function open(opts) {
        opts = opts || {};
        if (!document.body) return;
        if (!ui) buildDialog();
        if (typeof ui.dlg.showModal !== 'function') {
            // Very old browser: use the full page instead.
            location.assign(PAGE_URL + (opts.q ? '?q=' + encodeURIComponent(opts.q) : ''));
            return;
        }
        if (ui.dlg.open) { ui.input.focus(); return; }
        returnTo = opts.returnFocus || document.activeElement;
        if (opts.q != null) ui.input.value = opts.q;
        ui.dlg.showModal();
        ui.input.focus();
        ui.input.select();
        run(ui.input.value);
    }

    function closeDialog() { if (ui && ui.dlg.open) ui.dlg.close(); }

    function afterClose() {
        clearTimeout(statusTimer);
        if (returnTo && returnTo.focus && document.contains(returnTo)) {
            try { returnTo.focus({ preventScroll: true }); } catch (e) { returnTo.focus(); }
        }
        returnTo = null;
    }

    // ── Full results page (/search/) ─────────────────────────────
    function mountPage(root) {
        addStyles();
        root.classList.add('lol-search-page');
        var form = root.querySelector('form');
        var input = root.querySelector('input[name=q]');
        var status = root.querySelector('[role=status]');
        var list = root.querySelector('.lol-search-results');
        var params = new URLSearchParams(location.search);
        input.value = params.get('q') || '';

        function show() {
            var q = input.value.trim();
            list.textContent = '';
            if (!q) { status.textContent = T.hint; return; }
            status.textContent = T.loading;
            loadIndex().then(function (docs) {
                var rs = search(docs, q);
                status.textContent = countText(rs.length, q);
                rs.slice(0, 100).forEach(function (r) {
                    var li = el('li');
                    var a = el('a');
                    a.href = resultUrl(r);
                    if (r.doc.url.indexOf(HOME) !== 0) a.rel = 'noopener';
                    fillResult(a, r, true);
                    li.appendChild(a);
                    list.appendChild(li);
                });
            }, function () { status.textContent = T.failed; });
        }
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var q = input.value.trim();
            history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname);
            show();
        });
        show();
    }

    // ── Triggers: [data-lol-search] links/buttons and Ctrl+K / ⌘K ─
    function bind() {
        if (window.__lolSearchBound) return;
        window.__lolSearchBound = true;
        document.addEventListener('click', function (e) {
            var t = e.target.closest && e.target.closest('[data-lol-search]');
            if (!t || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            open({ returnFocus: t });
        });
        document.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
                e.preventDefault();
                open();
            }
        });
    }

    window.LoLSearch = { open: open, close: closeDialog, mountPage: mountPage, search: function (q) {
        return loadIndex().then(function (docs) { return search(docs, q); });
    } };
    bind();
})();
