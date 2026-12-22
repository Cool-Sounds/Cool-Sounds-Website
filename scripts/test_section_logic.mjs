// Which section the URL names while scrolling (lib/sections.js).
import assert from 'node:assert/strict';
import { activeSection } from '../themes/coolsounds-ui/assets/js/lib/sections.js';

// Page of 3000px in an 800px window with a 92px header: a, b, and two short sections at the end.
const page = [['a', 700], ['b', 1500], ['c', 2500], ['d', 2800]];
const at = (scrollY) => activeSection(
  page.map(([id, top]) => ({ id, top: top - scrollY })),
  { header: 92, height: 800, scrollY, maxScroll: 2200 },
);
assert.equal(at(0), '', 'no section at the top of the page');
assert.equal(at(700 - 92), 'a', 'section directly below the header');
assert.equal(at(1300), 'a', 'still in a while b is only partly visible');
assert.equal(at(1500 - 92), 'b');
assert.equal(at(2200), 'd', 'last section at the end of the page');
const seen = new Set(Array.from({ length: 2201 }, (_, y) => at(y)));
assert.deepEqual([...seen], ['', 'a', 'b', 'c', 'd'], 'every section gets its turn, in order');
console.log('PASS: section shown in the URL.');
