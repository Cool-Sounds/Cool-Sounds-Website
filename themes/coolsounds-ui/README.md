# CoolSounds UI: local Hugo module

Imported from `hugo.toml` as `coolsounds-ui`. This module owns the **client UI**:

- `assets/css/`: one stylesheet per component, bundled in `layouts/partials/styles.html`

  | File | Contents |
  | --- | --- |
  | `fonts.css`, `tokens.css`, `base.css` | Fonts, colour/typography tokens (Sanzo Wada), base elements, buttons |
  | `header.css`, `footer.css`, `sections.css` | Site chrome and shared section headings |
  | `home.css`, `inner-pages.css` | Home page blocks, inner page heroes |
  | `cards.css`, `band.css`, `genres.css` | Artist cards and grids, band profile, genre chips and filter |
  | `timetable.css` | Stage timetable and live dashboard |
  | `logo.css`, `ice-hero.css` | Logo (`static/images/brand/coolsounds-logo-festival.svg` / `-verein.svg`) and its ice effects |
  | `news.css`, `about.css`, `legal.css`, `sponsors.css` | News, Über uns, Impressum, sponsor strip |
  | `colour-sets.css` | Per-section colour sets by role (`wada wada-main|bright|mid`), loaded last |

- `assets/js/`: ES modules, bundled from `main.js` with `js.Build` (`layouts/partials/scripts.html`)

  | Folder | Contents |
  | --- | --- |
  | `lib/` | Pure logic, unit-tested: text/HTML escaping, genres, catalog, time, schedule, `.ics` |
  | `ui/` | Widgets: navigation, artist cards/year tiles, genre filter |
  | `pages/` | Setup per `<main data-page>`: home, band directory, lineups, band profile |
  | `timetable/` | Timetable controller, board markup, live panel |

  `package.json` there only marks the folder as ES modules for the Node tests.
- `layouts/partials/genre-filter.html`: genre-filter host element
- `layouts/partials/timetable-section.html`: timetable markup

The site continues to own the Pages CMS configuration, artist/year content, settings, pages, and catalog JSON partial. Hugo merges the module's component directories automatically. The module is checked into `themes/`; Hugo can build it without a network download, separate Git repository, or npm install.

For Hugo production builds, the site uses Hugo Pipes' `minify` and `fingerprint` so CSS/JS automatically get content-hashed URLs and subresource integrity (SRI).

**Keeping custom code:** The timeline uses a vertical multi-stage proportional timetable and muted-but-visible filtering; generic calendar modules would alter that UX. The timezone clock uses built-in `Intl`, and `.ics` export is a small built-in browser feature. Do not add a large dependency solely to replace them.

## Colour palettes

Components only use role tokens (`--main`, `--bright`, `--mid`, `--ink`, `--white`, `--main-light`, `--bright-light`, header/CTA/footer and stage tokens).
`tokens.css` defines two palettes; `data/settings.yaml` → `palette` (CMS: Website-Einstellungen → Farbpalette) sets `<html data-palette>`:

| Role | `lyons` (Wada 247) | `indigo` (Wada 139, 155, 211) |
| --- | --- | --- |
| main (dark grounds, buttons) | Deep Lyons Blue `#1c4286` | Deep Indigo `#051230` |
| bright | Apricot Yellow `#ffdd00` | Apricot Orange `#f68c50` |
| mid | Benzol Green `#00978d` | Benzol Green `#00978d` |
| ink (text) | Black `#111314` | Deep Indigo `#051230` |
| main-light / bright-light (surfaces) | blue / yellow tints | Salvia Blue `#97acc8` / Neutral Gray `#b6bfc1` |

Backgrounds never use black or white. To add a palette, copy the `:root[data-palette="indigo"]` block and add the option in `.pages.yml`.
