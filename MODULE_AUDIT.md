# CoolSounds | Module-replacement audit

This audit reflects the uploaded CoolSounds Hugo project. The goal is fewer
maintenance surfaces while keeping the festival timetable behavior intact.

| Area | Existing approach | Decision | Reason |
|---|---|---|---|
| CSS/JS publishing | Static files at fixed URLs | **Replaced with Hugo Pipes** | Built-in minification, content hashing and SRI. |
| Festival UI packaging | Site-local templates and JS/CSS | **Moved to a local Hugo Module** | Isolates reusable components; no runtime CDN or npm dependencies. |
| Multi-stage timetable | Custom time-scaled lanes | **Keep in module** | FullCalendar's premium resource view or other generic calendars would change the stage/time layout; preserving all faded slots is a requirement. |
| Genre multi-select | Custom filters over CMS genre field | **Keep in module** | 66 bands, dynamically scoped by selected festival edition; browser-side filtering is small and CMS-compatible. |
| Berlin live status | Native `Intl.DateTimeFormat` | **Keep** | Browser API already handles IANA timezone without a heavy date library. |
| Favorites | `localStorage` | **Keep** | No accounts or backend needed; persists on same browser/device. |
| ICS export | Small custom serializer | **Keep for now** | Supports all selected sets and TZID; third-party calendar buttons add more runtime code and UI changes. Validate generated ICS before accepting public launch. |
| CMS | Pages CMS + `.pages.yml` | **Keep existing platform** | Already avoids creating a custom admin application. |
| Offline preview | Python preview builder | **Removed** | Duplicated Hugo rendering. Hugo (`hugo server` / `hugo --minify`) is now the only renderer. |
| Band search | Custom substring search | **Keep for current scale** | Full-text indexers such as Pagefind are useful for large catalogs, but add build complexity with ~66 artist entries. |

## Applied changes

- Import `coolsounds-ui` as a Hugo Module through `hugo.toml`; UI templates are componentized under `themes/coolsounds-ui/layouts/partials`.
- Serve UI assets with Hugo Pipes (`partials/styles.html`: concatenated component CSS; `partials/scripts.html`: ES modules bundled with `js.Build`).
- Remove the Python offline preview; tests read the Hugo build output instead.
- Add a module smoke test and run all three JavaScript behavior tests in GitHub Actions.

## Build verification

`hugo --minify` builds locally (Hugo 0.170) and the Python content validation and
Node.js tests pass against it. CI pins Hugo 0.147.0. Do not describe this
migration as production-verified until the CI build and a mobile browser smoke
test pass.

## Next candidate, if requirements change

If the project grows to many independent events and thousands of artists,
evaluate Pagefind search or a dedicated event CMS. At the current size, the
extra build/runtime dependencies are not justified.
