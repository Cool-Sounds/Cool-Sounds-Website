'use strict';
// Structural smoke test for the local Hugo UI module. This does NOT replace
// a real Hugo build, which CI runs separately.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const file = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));
const moduleDir = 'themes/coolsounds-ui/';

assert.match(file('hugo.toml'), /\[\[module\.imports\]\]\s*path\s*=\s*'coolsounds-ui'/);
assert.ok(exists(moduleDir + 'hugo.toml'));

// Assets are bundled by partials in the module, included from baseof.
const html = file('layouts/_default/baseof.html');
assert.match(html, /\{\{ partial "styles\.html" \. \}\}/);
assert.match(html, /\{\{ partial "scripts\.html" \. \}\}/);
const styles = file(moduleDir + 'layouts/partials/styles.html');
assert.match(styles, /resources\.Concat "css\/site\.css" \| minify \| fingerprint "sha256"/);
const scripts = file(moduleDir + 'layouts/partials/scripts.html');
assert.match(scripts, /resources\.Get "js\/main\.js" \| js\.Build \$opts \| fingerprint "sha256"/);

// Every CSS file listed in the bundle exists, and every CSS file is listed.
const listed = [...styles.match(/\$files := slice([\s\S]*?)-\}\}/)[1].matchAll(/"([\w-]+)"/g)].map((m) => m[1]);
const onDisk = fs.readdirSync(path.join(root, moduleDir, 'assets/css')).filter((f) => f.endsWith('.css')).map((f) => f.replace(/\.css$/, ''));
assert.deepEqual([...listed].sort(), [...onDisk].sort(), 'styles.html must list exactly the files in assets/css');
assert.equal(listed.at(-1), 'colour-sets', 'colour sets must load last');

// UI components and JS entry points.
for (const p of ['assets/js/main.js', 'assets/js/timetable/timetable.js', 'layouts/partials/genre-filter.html', 'layouts/partials/timetable-section.html']) {
  assert.ok(exists(moduleDir + p), `Missing module file: ${p}`);
}
for (const p of ['partials/timetable-section.html', 'partials/genre-filter.html']) {
  assert.ok(!exists('layouts/' + p), `Duplicate site partial: ${p}`);
}
assert.ok(!exists('static/js/site.js') && !exists('static/css/site.css'), 'assets must go through Hugo Pipes');
assert.ok(file(moduleDir + 'layouts/partials/timetable-section.html').includes('id="schedule-grid"'));
assert.match(html, /class="nav-cta"[^>]*data-countdown[\s\S]*?class="nav-cta-label"/, 'header countdown hooks missing');
assert.ok(exists(moduleDir + 'assets/js/ui/countdown.js') && exists(moduleDir + 'assets/js/ui/map-menu.js'));
assert.match(file('layouts/event/list.html'), /<span>WANN<\/span>[\s\S]*?data-countdown-days[\s\S]*?partial "map-link\.html"/, 'WANN countdown badge or WO map link missing');
console.log('PASS: local Hugo module import, CSS/JS bundles, UI components.');
