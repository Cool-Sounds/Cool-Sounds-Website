/** String helpers for building HTML safely. */

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for use in HTML text or a quoted attribute. */
export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => HTML_ENTITIES[c]);

/** Only allow http(s) and site-relative URLs; everything else becomes "#". */
export const safeUrl = (url) => {
  const s = String(url || '').trim();
  return /^(https?:\/\/|\/)/i.test(s) ? s : '#';
};

/** Normalise a band reference ("bands/j31.md", "J31") to its slug ("j31"). */
export const norm = (value) =>
  String(value || '').replace(/\.md$/, '').replace(/^.*\//, '').toLowerCase();

/** German locale-aware comparison for sorting by name. */
export const byName = (a, b) => a.name.localeCompare(b.name, 'de');
