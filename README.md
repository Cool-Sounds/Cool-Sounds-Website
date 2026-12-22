# CoolSounds · Hugo Festival Website

The official website of the CoolSounds Festival in Weisenheim am Berg. Includes an artist archive, an upcoming-event page, a **live stage timetable with automatic Berlin-local clock and Now Playing status**, and a **visual CMS for non-developers**.

## For everyday editors (no code)

See **[REDAKTION.md](REDAKTION.md)** for the German-language step-by-step guide.

This project includes **`.pages.yml`**, a [Pages CMS](https://pagescms.org/) editor configuration. Once connected to a GitHub repository, editors use web forms to:

1. Create a band with **name, photo upload, short description, full biography and external links**.
2. Create a **festival year**, choose the bands that played (or are announced).
3. Add any number of **stages** to the year; add performances inside each stage by **selecting an existing band and entering start/end times**.
4. Change **Website Settings → Featured year** to make the new year the upcoming festival.

One band can belong to multiple years while sharing its photo/profile. Year pages and artist backlinks are derived automatically. Stages own their timetable slots; editors never need stage IDs or JSON.

### One-time setup for an administrator

1. Push the contents of this directory to a **GitHub repository** under the desired organization/account. Ensure the default branch is named `main`.
2. Visit [app.pagescms.org](https://app.pagescms.org/) and sign in with GitHub. Install/authorize its GitHub App for that repository. The app reads `.pages.yml` and automatically exposes the editorial forms. Add content editors as GitHub collaborators with sufficient access.
3. Hosting is a **Cloudflare Worker with static assets** (Workers Builds, connected to this GitHub repository): Cloudflare builds and deploys every push to `main`, including Pages CMS commits. `wrangler.jsonc` defines the Worker (`cool-sounds-website`) and serves `public/`. Build settings in the Cloudflare dashboard:
   - Production branch: `main`
   - Build command: `bash scripts/cloudflare_build.sh`
   - Deploy command: `npx wrangler deploy`
   - Build variable: `HUGO_VERSION` = `0.172.1`

   The build script runs the content validator and JS tests first; if any fail, the deployment fails and the previous version stays live (see the build log in Cloudflare).
4. Worker → **Settings → Domains & Routes → Add → Custom domain**: add `coolsounds.de` (the site's `baseURL`) and `www.coolsounds.de`, then redirect `www` to the apex with a Cloudflare Redirect Rule. Verify desktop and mobile before announcing.

## Live timetable and rehearsal mode

The event timetable runs in the browser without a paid service or live backend. It displays a clock in `Europe/Berlin`, lists bands currently on stage, shows upcoming acts between sets, marks the time precisely on a proportionally scaled schedule, and updates automatically. All information comes from the ordinary band/stage/time fields managed via Pages CMS.

**Rehearsal mode (switch):** off by default. Set `live_demo: true` in `data/settings.yaml` (CMS: *Website-Einstellungen → Live-Demo (Testmodus) erlauben*), rebuild, then `/?liveDemo=19:35` simulates 19:35 on the **current year's** timetable, clearly marked as a simulation. With the switch off the parameter is ignored.

The festival page (`/`) only ever shows the current year. Past editions live in the archive: `/archiv/` has a year switch that shows each past edition's timetable (if stages and times were recorded) and its lineup.

**"Who's playing?" on `/`:** one grid row of random acts from the current year's lineup, no genre filter. When the lineup is longer than one row, a button links to the full lineup on `/years/<year>/`.

Real festival time is based on the **visitor device clock**, interpreted in `Europe/Berlin`. This is a *planned* timetable, not a live feed from stage managers. Revisions to the actual running order need to be saved in the CMS and deployed. Cross-midnight slots such as `23:40`-`00:20` are supported.

## Hugo site

Hugo Extended v0.172.1 (as configured via `HUGO_VERSION` in Cloudflare Pages), Git, and Go 1.23+ are recommended. The UI module is included locally; no external module download or npm install is needed.

```sh
hugo server
hugo --minify
```

Fonts (Saira, Saira Extra Condensed, Russo One) are self-hosted in `static/fonts/` under the SIL Open Font License; the site makes no external requests.

Primary routes:

| Route | Purpose |
| --- | --- |
| `/` | Upcoming festival: details, one row of its lineup, timetable (`/event/` redirects here via `static/_redirects`) |
| `/bands/` | All artists, searchable |
| `/bands/<slug>/` | Artist profile |
| `/archiv/` | Past editions: timetable + lineup per year, band directory |
| `/news/` | News posts, newest first (CMS collection `content/news/`) |
| `/faq/` | FAQ, grouped questions as accordions (CMS file `content/faq/_index.md`) |
| `/ueber-uns/` | About page (CMS file `content/ueber-uns/_index.md`) |
| `/impressum/` | Legal notice, linked from the footer (CMS file `content/impressum/_index.md`) |
| `/datenschutz/` | Privacy policy with file downloads, linked from the footer (CMS file `content/datenschutz/_index.md`) |
| `/years/2026/` | Actual 2026 lineup with 5-stage timetable |
| `/years/2027/` | Upcoming edition, currently with unpublished lineup |

### Editorial file structure

```text
.pages.yml                   # Visual CMS configuration, not edited by editors
content/bands/j31.md         # A band profile: text, links, photo path
content/bands/…              # One Markdown file per band
content/years/2026.md        # A festival edition, lineup and all stages/sets
content/years/2027.md        # Upcoming edition
content/_index.md            # Editable texts for the festival (home) page
content/news/                # One Markdown file per news post (YYYY-MM-DD-slug.md)
content/ueber-uns/_index.md  # About page: intro, photo, text, facts, team, contact
content/faq/_index.md        # FAQ: question groups, answers, outro
content/impressum/_index.md  # Impressum: one free-text body
content/datenschutz/_index.md # Datenschutz: free-text body + downloads list
data/settings.yaml           # Featured year, location, hero text, live_demo switch
data/sponsors.yaml           # Sponsor logo strip above the footer (hidden when empty)
static/images/bands/         # Uploaded photos
static/images/festival/      # Other festival photos
static/images/news/          # News images
static/images/sponsors/      # Sponsor logos
static/files/                # Downloads such as the Beitrittsformular (CMS media "Dokumente")
layouts/                     # Hugo theme templates
themes/coolsounds-ui/        # Local Hugo UI module (templates + assets)
  assets/css/*.css          # One stylesheet per component, bundled in partials/styles.html
  assets/js/main.js         # JS entry; lib/ (pure logic), ui/, pages/, timetable/
scripts/validate_content.py  # Checks editorial references and time collisions
scripts/test_*.mjs           # JS behaviour tests (test_live_logic needs a Hugo build first)
scripts/build_snowflake.py   # Draws the snowflake from PARAMS into logo, favicon, touch icon, share image
scripts/optimize_svg.py      # Shrinks SVGs under static/images (runs in CI before the build)
```

### Example data (simplified)

**Band** (`content/bands/j31.md`):

```yaml
---
title: J31
photo: /images/bands/j31.webp
genre: Akustik · Pop
short: Ein Satz zur Band.
links:
  website: https://example.org
  instagram: ''
  spotify: ''
featured: true
---

Eine längere Biografie in Markdown.
```

**Edition** (`content/years/2028.md`):

```yaml
---
title: CoolSounds 2028
year: 2028
status: upcoming
event_date: '2028-02-19'
date_label: 19. Februar 2028
start_time: '18:00'   # optional: when the day countdown switches to JETZT LIVE (default: first set, else 18:00)
lineup: [j31]
stages:
  - name: Bürgerhaus
    color: '#dcff66'
    slots:
      - band: j31
        start: '19:00'
        end: '19:30'
draft: false
---
```

The image is optional. An uploaded image displays throughout the site, otherwise the band receives the colorful typographic fallback card. The CMS's **reference picker** writes band IDs; normally editors don't see these IDs.

## Built-in quality checks

```sh
pip install pyyaml
python scripts/validate_content.py
```

The validator checks known band references, year filenames, time formatting, stage overlaps, and the featured year. The Cloudflare build (`scripts/cloudflare_build.sh`) runs the check before each deployment.

JavaScript tests (Node.js 18+). They import the real ES modules from `themes/coolsounds-ui/assets/js/`. `test_live_logic.mjs` reads the catalog from the built `public/index.html`, so build first:

```sh
node scripts/test_module_structure.cjs
node scripts/test_genre_logic.mjs
node scripts/test_filter_logic.mjs
node scripts/test_section_logic.mjs
hugo --minify && node scripts/test_live_logic.mjs
```

The site works without any JavaScript framework or database. Favorites remain local to the browser using `localStorage`, not user accounts. Calendar export uses `.ics` events for saved sets in the displayed edition.

## Genre tags

The existing `genre` CMS field in each band profile controls small genre chips throughout the artist cards, stage timetable and Now Playing tiles. Editors can enter a single value (`Jazz`) or a comma-separated set (`Indie, Pop, Rock`). Older values separated by `·` continue to work. No year- or timetable-level duplication is needed. Empty genres show no chips. Timetable chips show up to two genres with `+N` for any remainder. The timetable's text filter also searches genres.

### Genre-Filters (visitor-facing)

The lineup on `/years/<year>/`, the `/bands/` directory,
and the archive all have multi-select genre controls. Options are derived from
band profile `genre` fields, separated by commas. No new CMS fields are needed.
An active genre selection matches **any** selected genre and combines with text
search using **AND**. `ALLE` clears genre selections.

The timetable preserves **every stage lane and every performance slot** when
filtering by genre, text, stage or saved acts. Nonmatching slots become muted
rather than removed, keeping the time scale and stage context intact. The
matched/total counter and a live status note clarify the filtered view.


## Modular UI architecture (refactor)

The website now imports **`themes/coolsounds-ui/` as a local Hugo Module**.
Festival UI assets and two reusable view partials live inside it, while artist/year
content, CMS configuration, and top-level page layouts stay in the site. The module
is versioned together with the project and needs no external network access.

Hugo Pipes bundles the module's assets, called from `layouts/_default/baseof.html`:

- **CSS** (`partials/styles.html`): the component files in `assets/css/` are
  concatenated in a fixed order (the order matters for the cascade), minified and
  fingerprinted. New component? Add the file and list it there, before `colour-sets`.
- **JS** (`partials/scripts.html`): `assets/js/main.js` and its imports are bundled
  by Hugo's built-in esbuild (`js.Build`) into one minified, fingerprinted script.
  No npm or Node.js is needed to build the site.

Both get cache-safe hashed URLs and subresource-integrity attributes.

**Development:** edit `themes/coolsounds-ui/assets/` instead of `static/`;
check with `hugo server`, then run `node scripts/test_module_structure.cjs`
and the existing content/JS tests.

**Why not add a generic calendar library?** Existing behavior includes a proportional
vertical multi-stage layout, non-destructive filters, future-vs-archive rehearsal
mode, cross-midnight slots, and browser-local saved performances. A generic
calendar would require redesign and could hide festival-critical information.
The custom event logic is deliberately retained inside the reusable UI module.
See `MODULE_AUDIT.md` for a detailed make/buy analysis.
