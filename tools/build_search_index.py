#!/usr/bin/env python3
"""
Build the network-wide search index: /data/search.json

The LoL is several GitHub Pages sites (this root site, /gov/, /isc/,
/gallery/ and Paiz Corp on faizzzlol.github.io), built from different
repos. No single Jekyll build can see all of them, so this script reads
the LIVE network the way a visitor's browser would:

  1. starts from every site in _data/navigation.yml (netbar) and the
     root sitemap.xml,
  2. follows links that stay inside those sites,
  3. keeps the title, description, headings and main text of each page,
  4. adds every official document from /data/documents.json,
  5. writes data/search.json (only if something changed).

New pages are picked up on their own: link a page from anywhere in the
network (or list it in sitemap.xml) and the next run indexes it.

A page is LEFT OUT when it:
  - has <meta name="robots" content="noindex"> (admin, login, intel, 404…),
  - is a redirect (meta refresh), or blocked by robots.txt,
  - is under an EXCLUDE prefix below.
To hide one part of a page, put data-nosearch on its element.

Runs in GitHub Actions (.github/workflows/search-index.yml) every hour,
after every root Pages build, and on demand. Needs Python 3.9+ and PyYAML.

Local test against a local copy of the sites:
  python3 tools/build_search_index.py \
      --map https://thelegendoflegiona.github.io=http://127.0.0.1:8001 \
      --map https://faizzzlol.github.io=http://127.0.0.1:8002
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import urllib.robotparser
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME = 'https://thelegendoflegiona.github.io'
OUT = os.path.join(ROOT, 'data', 'search.json')
USER_AGENT = 'LoL-search-indexer/1 (+https://thelegendoflegiona.github.io/)'

# Never index these, even when linked. Old /main/ URLs are redirects; the
# brand kit is a developer page.
EXCLUDE = [
    HOME + '/main/',
    HOME + '/brand/',
    HOME + '/gov/assets/',
    HOME + '/isc/assets/',
]
SKIP_EXT = re.compile(r'\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|mcpack|mcaddon|json|xml|txt|js|css|mp3|mp4|webm|woff2?|ttf)$', re.I)

MAX_PAGES = 1500          # safety net, the network is ~60 pages today
MAX_TEXT = 10000          # characters of body text kept per page
MAX_HEADINGS = 40
DOC_URL = 'https://docs.google.com/document/d/{}/view'

# Elements whose text is never indexed (chrome, scripts, hidden things).
SKIP_TAGS = {'script', 'style', 'noscript', 'svg', 'template', 'iframe', 'canvas',
             'nav', 'footer', 'select', 'option', 'button', 'dialog', 'form'}
SKIP_CLASSES = {'lol-netbar', 'lol-footer-strip', 'netbar', 'sitenav', 'mobile-menu',
                'skip-link', 'topbar', 'site-footer', 'footer'}
SKIP_IDS = {'topbar', 'netbar', 'mobileMenu', 'mobile-menu', 'scroll-progress'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
        'param', 'source', 'track', 'wbr'}
BLOCK = {'p', 'div', 'section', 'article', 'li', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5',
         'h6', 'td', 'th', 'tr', 'table', 'br', 'hr', 'header', 'main', 'aside', 'dd',
         'dt', 'blockquote', 'figcaption', 'pre', 'summary', 'details', 'span', 'a', 'label'}


def norm_space(s):
    return re.sub(r'\s+', ' ', s or '').strip()


class Page(HTMLParser):
    """Pulls what the index needs out of one HTML page (stdlib only)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = ''
        self.title = ''
        self.og_title = ''
        self.description = ''
        self.robots = ''
        self.canonical = ''
        self.refresh = ''
        self.links = []
        self.headings = []          # [text, anchor]
        self.text_all = []
        self.text_main = []
        self.stack = []             # [tag, skip, id, in_main]
        self._in_title = False
        self._heading = None        # [level, parts, anchor]
        self.has_main = False

    # -- helpers --
    def _skipping(self):
        return any(e[1] for e in self.stack)

    def _in_main(self):
        return any(e[3] for e in self.stack)

    def _anchor(self):
        for e in reversed(self.stack):
            if e[2]:
                return e[2]
        return ''

    def _emit(self, s):
        if self._skipping():
            return
        if self._heading is not None:
            self._heading[1].append(s)
        self.text_all.append(s)
        if self._in_main():
            self.text_main.append(s)

    # -- parser hooks --
    def handle_starttag(self, tag, attrs):
        a = {k: (v or '') for k, v in attrs}
        if tag == 'html':
            self.lang = a.get('lang', '').strip().lower()
        elif tag == 'title':
            self._in_title = True
        elif tag == 'meta':
            name = (a.get('name') or a.get('property') or a.get('http-equiv') or '').lower()
            content = a.get('content', '')
            if name == 'description':
                self.description = content
            elif name == 'og:title':
                self.og_title = content
            elif name == 'robots':
                self.robots = content.lower()
            elif name == 'refresh':
                self.refresh = content
        elif tag == 'link' and 'canonical' in a.get('rel', '').lower().split():
            self.canonical = a.get('href', '')
        if tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        if tag in VOID:
            if tag in BLOCK or tag in ('br', 'hr', 'img'):
                self._emit(' ')
            return

        classes = set(a.get('class', '').split())
        skip = (tag in SKIP_TAGS
                or 'hidden' in a
                or 'data-nosearch' in a
                or a.get('aria-hidden') == 'true'
                or a.get('role') in ('navigation', 'dialog', 'alertdialog')
                or a.get('id', '') in SKIP_IDS
                or bool(classes & SKIP_CLASSES))
        is_main = tag == 'main' or a.get('role') == 'main'
        if is_main:
            self.has_main = True
        self.stack.append([tag, skip, a.get('id', ''), is_main])

        if re.fullmatch(r'h[1-3]', tag) and not self._skipping():
            anchor = self._anchor()
            if anchor in ('main', 'main-content', 'top', 'content'):
                anchor = ''
            self._heading = [int(tag[1]), [], anchor]
        if tag in BLOCK:
            self._emit(' ')

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag == 'title':
            self._in_title = False
            return
        if tag in VOID:
            return
        if self._heading and tag == 'h%d' % self._heading[0]:
            text = norm_space(''.join(self._heading[1]))
            if text and len(self.headings) < MAX_HEADINGS:
                self.headings.append([text, self._heading[2]])
            self._heading = None
        # Pop to the matching tag; ignore stray end tags.
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
        if tag in BLOCK:
            self._emit(' ')

    def handle_data(self, data):
        if self._in_title:
            self.title += data
            return
        self._emit(data)


class Crawler:
    def __init__(self, url_map):
        self.url_map = url_map      # [(public prefix, local prefix)]
        self.robots = {}

    def to_fetch(self, url):
        for pub, loc in self.url_map:
            if url.startswith(pub):
                return loc + url[len(pub):]
        return url

    def to_public(self, url):
        for pub, loc in self.url_map:
            if url.startswith(loc):
                return pub + url[len(loc):]
        return url

    def get(self, url, tries=3):
        real = self.to_fetch(url)
        for attempt in range(tries):
            try:
                req = urllib.request.Request(real, headers={'User-Agent': USER_AGENT})
                with urllib.request.urlopen(req, timeout=25) as r:
                    ctype = r.headers.get('Content-Type', '')
                    body = r.read(3_000_000)
                    return self.to_public(r.geturl()), ctype, body
            except urllib.error.HTTPError as e:
                if e.code in (404, 410, 403):
                    return None, None, None
                err = e
            except Exception as e:  # network hiccup: retry
                err = e
            time.sleep(1.5 * (attempt + 1))
        print('  ! giving up on %s (%s)' % (url, err), file=sys.stderr)
        return None, None, None

    def allowed(self, url):
        p = urlsplit(url)
        origin = '%s://%s' % (p.scheme, p.netloc)
        if origin not in self.robots:
            rp = urllib.robotparser.RobotFileParser()
            _, _, body = self.get(origin + '/robots.txt', tries=2)
            rp.parse((body or b'').decode('utf-8', 'replace').splitlines())
            self.robots[origin] = rp
        return self.robots[origin].can_fetch(USER_AGENT, url)


def clean_url(url):
    """Absolute https URL without query/fragment; /x/index.html -> /x/."""
    p = urlsplit(url)
    if p.scheme not in ('http', 'https'):
        return None
    path = p.path or '/'
    path = re.sub(r'/index\.html?$', '/', path)
    return urlunsplit(('https', p.netloc.lower(), path, '', ''))


GENERIC_TITLES = {'the legend of legiona', 'the lol'}


def clean_title(page):
    t = norm_space(page.og_title or page.title)
    # "Explore — The Legend of Legiona" -> "Explore". Keep the site name
    # on pages whose whole title is the site name.
    # "The Legend of Legiona — Government" -> "Government".
    parts = [x for x in re.split(r'\s+[|—–·]\s+', t) if x]
    if len(parts) > 1:
        named = [x for x in parts if x.lower() not in GENERIC_TITLES]
        t = (named or parts)[0]
    return t


def load_sites():
    with open(os.path.join(ROOT, '_data', 'navigation.yml'), encoding='utf-8') as f:
        nav = yaml.safe_load(f)
    sites = []
    for s in nav['netbar']:
        url = s['url'] if s['url'].startswith('http') else HOME + s['url']
        sites.append({'id': s['id'], 'label': s['label'], 'url': url, 'prefix': 'https://' + s['match']})
    return sites


def site_for(url, sites):
    if any(url.startswith(x) for x in EXCLUDE):
        return None
    # Longest prefix wins (TL Railways sits inside Paiz Corp).
    for s in sorted(sites, key=lambda s: -len(s['prefix'])):
        if url.startswith(s['prefix']):
            return s['id']
    return None


def crawl(crawler, sites, verbose=False):
    seeds = [s['url'] for s in sites]
    _, _, sm = crawler.get(HOME + '/sitemap.xml', tries=2)
    if sm:
        seeds += re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', sm.decode('utf-8', 'replace'))

    queue, seen, pages, by_url = [], set(), [], {}
    for u in seeds:
        u = clean_url(u)
        if u and u not in seen:
            seen.add(u)
            queue.append(u)

    while queue and len(seen) <= MAX_PAGES:
        url = queue.pop(0)
        if SKIP_EXT.search(urlsplit(url).path) or not site_for(url, sites):
            continue
        if not crawler.allowed(url):
            if verbose:
                print('  robots.txt: skip', url)
            continue
        final, ctype, body = crawler.get(url)
        if not body or 'html' not in (ctype or ''):
            continue
        final = clean_url(final) or url
        page = Page()
        try:
            page.feed(body.decode('utf-8', 'replace'))
            page.close()
        except Exception as e:  # malformed HTML: index what we got
            print('  ! parse error on %s: %s' % (url, e), file=sys.stderr)

        follow = 'nofollow' not in page.robots
        targets = list(page.links)
        if page.refresh:
            m = re.search(r'url\s*=\s*[\'"]?([^\'";]+)', page.refresh, re.I)
            if m:
                targets.append(m.group(1))
        if follow or page.refresh:
            for href in targets:
                nxt = clean_url(urljoin(final, href.strip()))
                if nxt and nxt not in seen and site_for(nxt, sites):
                    seen.add(nxt)
                    queue.append(nxt)

        if page.refresh or 'noindex' in page.robots:
            if verbose:
                print('  not indexed (%s):' % ('redirect' if page.refresh else 'noindex'), final)
            continue
        if page.canonical:
            canon = clean_url(urljoin(final, page.canonical))
            if canon and site_for(canon, sites):
                final = canon
        site = site_for(final, sites)
        # GitHub Pages serves /x.html at /x too: index it once, as /x.html.
        key = re.sub(r'\.html$', '', final)
        if not site or key in by_url:
            if site and final.endswith('.html'):
                by_url[key]['u'] = final
            continue

        text = norm_space(''.join(page.text_main if page.has_main and page.text_main else page.text_all))
        title = clean_title(page) or final
        entry = {
            'u': final,
            's': site,
            't': title,
            'd': norm_space(page.description)[:300],
            'l': (page.lang or 'en').split('-')[0],
            'h': [h for h in page.headings if h[0] != title][:MAX_HEADINGS],
            'x': text[:MAX_TEXT],
        }
        by_url[key] = entry
        pages.append(entry)
        if verbose:
            print('  indexed [%s] %s  (%d chars)' % (site, final, len(text)))
        time.sleep(0.05)
    return pages


def documents(crawler):
    _, _, body = crawler.get(HOME + '/data/documents.json', tries=2)
    if not body:
        return []
    out = []
    for d in json.loads(body.decode('utf-8')):
        if not d.get('doc') or not re.fullmatch(r'[A-Za-z0-9_-]{10,}', d['doc']):
            continue
        meta = ' · '.join(str(x) for x in (d.get('ref'), d.get('type'), d.get('issuer'), d.get('date'), d.get('status')) if x)
        extra = ' '.join(str(x) for x in (d.get('former_ref'),) if x)
        out.append({
            'u': DOC_URL.format(d['doc']),
            's': 'docs',
            't': d.get('title') or d.get('ref'),
            'd': meta,
            'l': 'en',
            'h': [],
            'x': norm_space('%s %s' % (meta, extra)),
            'r': d.get('ref') or '',
        })
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--map', action='append', default=[], metavar='PUBLIC=LOCAL',
                    help='fetch PUBLIC prefix from LOCAL prefix instead (for testing)')
    ap.add_argument('--out', default=OUT)
    ap.add_argument('-v', '--verbose', action='store_true')
    args = ap.parse_args()
    url_map = [tuple(m.split('=', 1)) for m in args.map]

    crawler = Crawler(url_map)
    sites = load_sites()
    pages = crawl(crawler, sites, args.verbose)
    if len(pages) < 5:
        sys.exit('Only %d pages found: the network looks down. Keeping the old index.' % len(pages))
    pages.sort(key=lambda p: p['u'])
    docs = documents(crawler)

    site_list = [{'id': s['id'], 'label': s['label'], 'url': s['url']} for s in sites]
    site_list.append({'id': 'docs', 'label': 'Documents', 'url': HOME + '/gov/systems/archives/'})
    index = {
        'version': 1,
        'about': 'Search index for The Legend of Legiona network. Built by tools/build_search_index.py; do not edit.',
        'sites': site_list,
        'pages': pages + docs,
    }

    old = None
    if os.path.exists(args.out):
        try:
            with open(args.out, encoding='utf-8') as f:
                old = json.load(f)
        except ValueError:
            pass
    if old and {k: v for k, v in old.items() if k != 'generated'} == index:
        print('No change (%d pages, %d documents).' % (len(pages), len(docs)))
        return
    index['generated'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(index, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('Wrote %s: %d pages, %d documents, %d KB.' % (args.out, len(pages), len(docs), os.path.getsize(args.out) // 1024))


if __name__ == '__main__':
    main()
