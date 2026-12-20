/* /search/: full results page. The engine is /brand/v1/search.js (loaded by the layout). */
(function () {
    'use strict';
    var root = document.getElementById('site-search');
    if (root && window.LoLSearch) window.LoLSearch.mountPage(root);
})();
