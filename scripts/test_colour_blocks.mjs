// Section colour picker (partials/colour-blocks.html): reads the built pages.
// Run `hugo --minify` first (PUBLIC_DIR overrides ./public).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const pub = process.env.PUBLIC_DIR || root + 'public';
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Thresholds from data/palettes.yaml (contrast.accent / contrast.text).
const yaml = readFileSync(root + 'data/palettes.yaml', 'utf8');
const palette = readFileSync(root + 'data/settings.yaml', 'utf8').match(/^palette: (\w+)/m)[1];
const top = yaml.match(new RegExp(`^  ${palette}:\\n    top: "(#\\w+)"`, 'm'))[1].toLowerCase();
const min = (k) => Number(yaml.match(new RegExp(`^  ${k}: ([\\d.]+)`, 'm'))[1]);

let pages = 0;
for (const f of readdirSync(pub, { recursive: true }).filter((f) => f.endsWith('index.html'))) {
  const html = readFileSync(`${pub}/${f}`, 'utf8');
  if (!/class="?[^">]*\bwada\b/.test(html)) continue;
  const style = html.match(/<style id="?colour-blocks"?>([\s\S]*?)<\/style>/);
  assert.ok(style, `${f}: colour-blocks style missing`);
  const rules = [...style[1].matchAll(/nth-child\((\d+)n\+(\d+) of \.wada\)\{([^}]*)\}/g)];
  assert.ok(rules.length > 0, `${f}: no colour rules`);
  assert.match(style[1], /nth-child\(1 of \.wada\)\{--wd-bg:var\(--main\)/, `${f}: top block not fixed`);
  assert.ok(style[1].includes('nth-child(n+2 of .wada){--wd-bg:var(--b-bg)'), `${f}: token mapping rule missing`);
  assert.equal(Number(rules[0][2]), 2, `${f}: cycle must start at block 2`);
  const cycle = rules.map(([, k, i, body]) => {
    assert.equal(Number(k), rules.length, `${f}: cycle length`);
    return Object.fromEntries([...body.matchAll(/--b-(\w+):(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  });
  const perBg = Object.values(Object.groupBy(cycle, (c) => c.bg)).map((g) => g.length);
  assert.ok(perBg.every((n) => n === perBg[0]), `${f}: backgrounds not equally likely: ${perBg}`);
  assert.notEqual(cycle[0].bg, top, `${f}: block 2 repeats the top background`);
  cycle.forEach((c, i) => {
    const next = cycle[(i + 1) % cycle.length];
    if (cycle.length > 1) assert.notEqual(c.bg, next.bg, `${f}: block ${i + 1} and the next share a background`);
    assert.ok(ratio(c.bg, c.ac) >= min('accent'), `${f}: accent contrast ${c.bg}/${c.ac}`);
    assert.ok(ratio(c.bg, c.fg) >= min('text'), `${f}: main text contrast ${c.bg}/${c.fg}`);
    assert.ok(ratio(c.bg, c.mu) >= min('text'), `${f}: secondary text contrast ${c.bg}/${c.mu}`);
    assert.ok(ratio(c.bg, c.edge) >= min('edge'), `${f}: edge contrast ${c.bg}/${c.edge}`);
    assert.ok(ratio(c.box, c.fg) >= min('text') && ratio(c.box, c.ac) >= min('accent'), `${f}: box ${c.box} too weak for text/accent`);
    assert.ok(ratio(c.ac, c.fg) >= min('distinct'), `${f}: accent ${c.ac} looks like the text ${c.fg}`);
    assert.ok(ratio(c.ac, c.acfg) >= min('text'), `${f}: button contrast ${c.ac}/${c.acfg}`);
  });
  pages++;
}
assert.ok(pages > 10, 'expected coloured pages');
console.log(`colour blocks OK on ${pages} pages`);
