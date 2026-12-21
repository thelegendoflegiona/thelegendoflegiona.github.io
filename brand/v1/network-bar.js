---
# Built by Jekyll so the links come from _data/navigation.yml (netbar).
# Edit the links there, never here.
layout: null
---
/* ═══════════════════════════════════════════════════════════════
   THE LEGEND OF LEGIONA — NETWORK BAR + FOOTER STRIP, VERSION 1
   https://thelegendoflegiona.github.io/brand/v1/network-bar.js

   Usage (every site, Paiz Corp included):

     <link rel="stylesheet" href="https://thelegendoflegiona.github.io/brand/v1/lol.css">
     ...
     <body>
       <script src="https://thelegendoflegiona.github.io/brand/v1/network-bar.js"></script>

   Put the script tag first inside <body>, without defer, so the bar
   is drawn before the page paints (no jump). Options on the tag:
     data-fixed       keep the bar pinned to the top of the window (adds
                      .lol-has-fixed-netbar to <html>, which pads <body>)
     data-site="gov"  force which site is highlighted (normally automatic)

   Search: the bar ends with a Search link. It opens network-wide search
   (/brand/v1/search.js, loaded only when first used) as a dialog; Ctrl+K
   or ⌘K opens it too. Without JavaScript it goes to /search/. Add
   data-lol-search to any other link or button to make it open search.

   Footer strip: put <div data-lol-footer></div> where it should go.
   Or put <div data-lol-netbar></div> to choose where the bar goes.

   Language: on a page with <html lang="ms"> the bar and strip are in
   Bahasa Malaysia and link to the BM editions (navigation.yml `ms:`).
   ═══════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var HOME = '{{ site.url }}';
    // ISO 639-1 code of the page ("ms" = Bahasa Malaysia); anything else is English.
    var BM = (document.documentElement.getAttribute('lang') || '').slice(0, 2).toLowerCase() === 'ms';
    var SITES = [
        {%- for l in site.data.navigation.netbar %}
        {%- assign bm = l.ms | default: l %}
        { id: {{ l.id | jsonify }}, label: BM ? {{ bm.label | default: l.label | jsonify }} : {{ l.label | jsonify }}, url: BM ? {{ bm.url | default: l.url | absolute_url | jsonify }} : {{ l.url | absolute_url | jsonify }}, match: {{ l.match | jsonify }} }{% unless forloop.last %},{% endunless %}
        {%- endfor %}
    ];
    var FOOTER_LINKS = BM ? [
        { label: 'Kerajaan',          url: HOME + '/gov/ms/' },
        { label: 'Arkib Perundangan', url: HOME + '/gov/ms/systems/archives/' },
        { label: 'Discord',           url: {{ site.discord | jsonify }} },
        { label: 'Privasi',           url: HOME + '/legal/privacy/#ms' },
        { label: 'Terma',             url: HOME + '/legal/terms/#ms' },
        { label: 'Lapor',             url: HOME + '/legal/#lapor' }
    ] : [
        { label: 'Government',    url: HOME + '/gov/' },
        { label: 'Legal Archive', url: HOME + '/gov/systems/archives/' },
        { label: 'Discord',       url: {{ site.discord | jsonify }} },
        { label: 'Privacy',       url: HOME + '/legal/privacy/' },
        { label: 'Terms',         url: HOME + '/legal/terms/' },
        { label: 'Report',        url: HOME + '/legal/#report' }
    ];
    // One line every site shows under its footer (Malaysian law review, Dec 2026):
    // the network is roleplay, not a real government, and not Minecraft.
    var NOTICE = BM
        ? 'Negara rekaan dalam sebuah komuniti Minecraft. Bukan kerajaan sebenar; ' +
          'tiada kaitan dengan Kerajaan Malaysia, Mojang atau Microsoft. ' +
          'Gelaran, dokumen dan wang dalam permainan tiada kesan atau nilai di dunia sebenar.'
        : 'A fictional nation in a Minecraft community. Not a real government; ' +
          'not affiliated with the Government of Malaysia, Mojang or Microsoft. ' +
          'In-game titles, documents and money have no real-world effect or value.';

    var script = document.currentScript;

    function currentSiteId() {
        var forced = script && script.getAttribute('data-site');
        if (forced) return forced;
        var here = location.host + location.pathname;
        var best = null, bestLen = -1;
        for (var i = 0; i < SITES.length; i++) {
            var m = SITES[i].match;
            if (m && here.indexOf(m) === 0 && m.length > bestLen) { best = SITES[i].id; bestLen = m.length; }
        }
        return best;
    }

    function el(tag, attrs, text) {
        var n = document.createElement(tag);
        for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
        if (text) n.textContent = text;
        return n;
    }

    function buildBar() {
        var active = currentSiteId();
        // A <div role="navigation">, not a <nav>: sites often style every <nav>
        // (position, padding, display), and those rules must not reach this bar.
        var nav = el('div', { 'class': 'lol-netbar', role: 'navigation', 'aria-label': BM ? 'Rangkaian The Legend of Legiona' : 'The Legend of Legiona network' });
        if (script && script.hasAttribute('data-fixed')) {
            nav.setAttribute('data-fixed', '');
            document.documentElement.classList.add('lol-has-fixed-netbar');
        }
        var ul = el('ul', { 'class': 'lol-netbar-inner' });
        for (var i = 0; i < SITES.length; i++) {
            var s = SITES[i];
            var a = el('a', { href: s.url }, s.label);
            if (s.id === 'home') a.className = 'lol-netbar-home';
            if (s.id === active) a.setAttribute('aria-current', 'true');
            if (s.url.indexOf(HOME) !== 0) a.setAttribute('rel', 'noopener');
            var li = el('li');
            li.appendChild(a);
            ul.appendChild(li);
        }
        nav.appendChild(ul);
        nav.appendChild(buildSearchLink());
        return nav;
    }

    // ── Search: a real link to /search/, upgraded to a dialog ──
    var SEARCH_ICON = '<svg aria-hidden="true" focusable="false" width="13" height="13" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.4 10.4 15 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    function buildSearchLink() {
        var a = el('a', {
            'class': 'lol-netbar-search', href: HOME + '/search/', 'data-lol-search': '',
            'aria-haspopup': 'dialog', 'aria-keyshortcuts': 'Control+K Meta+K'
        });
        a.innerHTML = SEARCH_ICON; // fixed markup, no user data
        a.appendChild(el('span', {}, BM ? 'Cari' : 'Search'));
        return a;
    }

    var searchLoading = false;
    function openSearch(trigger) {
        if (window.LoLSearch) { window.LoLSearch.open({ returnFocus: trigger }); return; }
        if (searchLoading) return;
        searchLoading = true;
        var s = document.createElement('script');
        s.src = HOME + '/brand/v1/search.js';
        s.onload = function () {
            searchLoading = false;
            if (window.LoLSearch) window.LoLSearch.open({ returnFocus: trigger });
        };
        s.onerror = function () { searchLoading = false; location.assign(HOME + '/search/'); };
        document.head.appendChild(s);
    }

    function bindSearch() {
        if (window.__lolSearchBound) return;
        window.__lolSearchBound = true;
        document.addEventListener('click', function (e) {
            var t = e.target.closest && e.target.closest('[data-lol-search]');
            if (!t || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            openSearch(t);
        });
        document.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
                e.preventDefault();
                openSearch(document.activeElement);
            }
        });
    }

    function buildFooter() {
        var wrap = el('div', { 'class': 'lol-footer-strip' });
        var id = el('a', { 'class': 'lol-footer-strip-id', href: HOME + '/' });
        id.appendChild(el('img', { src: HOME + '/assets/images/favicon-32.png', alt: '', width: '22', height: '22' }));
        id.appendChild(document.createTextNode('The Legend of Legiona'));
        wrap.appendChild(id);
        var nav = el('div', { 'class': 'lol-footer-strip-links', role: 'navigation', 'aria-label': 'The Legend of Legiona' });
        for (var i = 0; i < FOOTER_LINKS.length; i++) {
            var a = el('a', { href: FOOTER_LINKS[i].url }, FOOTER_LINKS[i].label);
            if (FOOTER_LINKS[i].url.indexOf(HOME) !== 0) a.setAttribute('rel', 'noopener');
            nav.appendChild(a);
        }
        wrap.appendChild(nav);
        wrap.appendChild(el('span', {}, '\u00A9 ' + new Date().getFullYear() + ' The Legend of Legiona'));
        var notice = el('p', { 'class': 'lol-footer-strip-notice' });
        notice.appendChild(document.createTextNode(NOTICE + ' '));
        notice.appendChild(BM ? el('a', { href: HOME + '/legal/#penafian' }, 'Undang-undang & Keselamatan')
                              : el('a', { href: HOME + '/legal/' }, 'Legal & Safety'));
        wrap.appendChild(notice);
        return wrap;
    }

    function drawBar() {
        if (document.querySelector('.lol-netbar')) return;
        var slot = document.querySelector('[data-lol-netbar]');
        var bar = buildBar();
        if (slot) slot.appendChild(bar);
        else document.body.insertBefore(bar, document.body.firstChild);
    }

    function drawFooters() {
        var slots = document.querySelectorAll('[data-lol-footer]');
        for (var i = 0; i < slots.length; i++) {
            if (!slots[i].firstChild) slots[i].appendChild(buildFooter());
        }
    }

    // Draw the bar now if <body> exists (script placed at the top of body),
    // otherwise as soon as the document is parsed.
    bindSearch();
    if (document.body) drawBar();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { drawBar(); drawFooters(); });
    } else {
        drawBar(); drawFooters();
    }
})();
