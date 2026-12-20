# thelegendoflegiona.github.io

The front door of **The Legend of Legiona (The LoL)** — the official visitor /
tourism guide at <https://thelegendoflegiona.github.io/>. Visitors land here
first; citizens and officials continue to the Government Portal (`/gov/`).

This repo replaces the old hub at `thelegendoflegiona/main` (served at `/main/`).
Old `/main/...` links redirect here automatically.

## Pages

| URL         | File                 | What it is                                              |
|-------------|----------------------|---------------------------------------------------------|
| `/`         | `index.html`         | Visitor home: destinations, getting here, things to do, story, founders, "become a citizen" gateway, network directory |
| `/explore/` | `explore/index.html` | Every destination in detail + the territory map         |
| `/visit/`   | `visit/index.html`   | How to join, TLSRL route map, essentials (TL$, pack), FAQ |
| `/about/`   | `about/index.html`   | Full national history, chapter by chapter               |
| `/pack/`    | `pack/index.html`    | Resource pack downloads                                 |
| any 404     | `404.html`           | Domain-wide 404 (also rescues old `/main/...` deep links) |

The other sites (`/gov/`, `/isc/`, `/gallery/`) are separate
repos and are served under this domain automatically by GitHub Pages.

## How it's built

GitHub Pages runs **Jekyll** on every push — there is no build step to run and
nothing to install to publish. Jekyll lets every page share one layout, so the
nav, footer and `<head>` are written once and baked into the HTML (no
client-side partial loading, no layout jump, works without JavaScript).

```
_config.yml          site settings (URL, Discord link, plugins)
_layouts/default.html   the page shell: head, nav, footer, scripts
_layouts/redirect.html  used for the old /main/... URLs (keeps #anchors)
_includes/           head, netbar, sitenav, footer, konami, founder-avatar
_data/               ← CONTENT lives here (edit these, not the HTML)
  navigation.yml       top bar, nav, mobile menu, footer links
  destinations.yml     /explore/ + homepage destination cards
  history.yml          homepage timeline + /about/ chapters
  founders.yml         founders on home + /about/
  network.yml          homepage network directory
  pack.yml             resource pack releases
  tlsrl.yml            TLSRL stations on /visit/
  lines.yml            TL Railways lines on /visit/
  places.yml           names on the territory map
assets/css/base.css  shared styles (tokens, nav, footer, cards, buttons)
assets/css/<page>.css  one file per page
assets/js/core.js    shared behaviour (nav, menu, reveal, tilt, konami, toast)
assets/js/<page>.js  one file per page
main/assets/images/logo.png  legacy copy for sites that hotlink the old path
```

### Common edits

- **Add a history chapter** → add an entry to `_data/history.yml`. The homepage
  timeline, the `/about/` page, chapter counters and the side indicator all update.
- **Add a destination** → add an entry to `_data/destinations.yml`
  (`featured: true` also shows it on the homepage).
- **Release a new pack version** → upload the `.mcpack` to `faizzzlol/thelolpack`,
  add an entry at the top of `_data/pack.yml`.
- **Change a nav or footer link** → `_data/navigation.yml`.

Pages pick their extra CSS/JS in front matter: `styles: [home]`, `scripts: [home]`.
CSS/JS URLs get `?v=<build time>` so visitors never see a stale cached file.

## Network search

Every LoL site has a **Search** link at the end of the network bar (and
Ctrl+K / ⌘K). It searches all sites — this one, `/gov/`, `/isc/`,
`/gallery/`, TL Railways, Paiz Corp — plus every document in
`_data/documents.yml`.

```
brand/v1/search.js             the search dialog + ranking (loaded on first use)
search/index.html              full results page, /search/?q=… (also the no-JS fallback)
data/search.json               the index — GENERATED, don't edit by hand
tools/build_search_index.py    builds the index by crawling the live sites
.github/workflows/search-index.yml   runs it hourly, after each Pages build, and on demand
```

New pages in **any** repo are indexed automatically within the hour, as long
as some page links to them (or they're in `sitemap.xml`). Pages with
`<meta name="robots" content="noindex">` (admin, login, ISC intel, 404) are
never indexed; add `data-nosearch` to an element to leave just that part
out. To refresh now: Actions tab → **Search index** → *Run workflow*.
Pages in Bahasa Melayu (`<html lang="ms">`) get a **BM** tag in results, and
the search box speaks BM on BM pages.

## Preview locally (optional)

```bash
bundle install
bundle exec jekyll serve      # → http://localhost:4000
```

The `/gov/` analytics script and other project sites aren't in this repo, so
those requests 404 locally; that's expected.

## Notes

- Analytics + announcement banner come from `/gov/assets/js/stats.js` (gov repo).
- Photos are archive shots hotlinked from `i.ibb.co`, the same host the gallery
  uses. If a photo fails to load, a styled placeholder is shown instead.

## Shared design kit and facts (used by every site)

- **`/brand/v1/lol.css`**: colours, type, buttons, cards, breadcrumbs. Classes start with `lol-`, variables with `--lol-`.
- **`/brand/v1/network-bar.js`**: draws the network bar and the footer strip on any site. Its links come from `netbar` in `_data/navigation.yml`.
- **`/brand/`**: the design kit page with usage instructions.
- **`/data/*.json`**: facts, documents, history, founders, network and TLSRL, built from `_data/*.yml`. Change a fact in `_data/`, never in a page.

`v1` is frozen once sites use it. A change that could break a page goes in `/brand/v2/`.

## Gallery (`/gallery/`)

The photo gallery moved here from the old `gallery` repo. Photos are listed in `_data/gallery.yml`, the page is `gallery/index.html`, and the code is `assets/js/gallery.js` and `assets/css/gallery.css`.

While GitHub Pages is still switched on for the old `thelegendoflegiona/gallery` repo, that repo keeps serving `/gallery/`. Turn Pages off there (Settings → Pages) and this version takes over at the same address.
