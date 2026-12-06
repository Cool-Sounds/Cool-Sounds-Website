/**
 * Multi-select genre filter. Options are generated from the bands' genre
 * fields; several selected tags are combined with OR. Collapsed, the filter
 * shows one row of buttons plus a "+N MEHR" expander.
 */
import { qs } from '../lib/dom.js';
import { escape } from '../lib/text.js';
import { genreChoices } from '../lib/genres.js';

const NOOP_FILTER = (selected) => ({ selected, render: () => {}, reset: () => selected.clear() });

export function setupGenreFilter(selector, getBands, onUpdate) {
  const el = qs(selector);
  const selected = new Set();
  let expanded = false;
  if (!el) return NOOP_FILTER(selected);

  function buttonsHtml(choices) {
    const all = `<button type="button" class="genre-filter-button genre-filter-all ${!selected.size ? 'active' : ''}" data-genre-all aria-pressed="${!selected.size}">ALLE <span>${getBands().length}</span></button>`;
    const options = choices.map(([key, item]) =>
      `<button type="button" class="genre-filter-button ${selected.has(key) ? 'active' : ''}" data-genre="${escape(key)}" aria-pressed="${selected.has(key)}">${escape(item.label)} <span>${item.count}</span></button>`,
    ).join('');
    return `<div class="genre-filter-heading"><span>✳ GENRE FILTER</span><small>MEHRERE AUSWÄHLBAR</small></div>`
      + `<div class="genre-filter-options" role="group" aria-label="Nach Musikrichtung filtern">${all}${options}</div>`;
  }

  function render() {
    const choices = genreChoices(getBands());
    // Drop selections that no longer exist (e.g. after switching the year).
    const available = new Set(choices.map(([key]) => key));
    [...selected].forEach((key) => { if (!available.has(key)) selected.delete(key); });

    el.hidden = !choices.length;
    if (!choices.length) { el.innerHTML = ''; return; }
    el.innerHTML = buttonsHtml(choices);

    const row = el.querySelector('.genre-filter-options');
    const first = row.firstElementChild;
    const genreButtons = [...row.querySelectorAll('[data-genre]')];
    const fitsOneRow = () => [...row.children].every((b) => b.style.display === 'none' || b.offsetTop === first.offsetTop);
    if (!expanded && fitsOneRow()) return;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'genre-filter-button genre-filter-more';
    toggle.dataset.genreMore = '';
    toggle.setAttribute('aria-expanded', String(expanded));
    row.append(toggle);
    if (expanded) { toggle.textContent = 'WENIGER −'; return; }

    // Collapsed: keep only what fits in the first row next to ALLE and the expander,
    // at the current width. Selected genres stay visible so an active filter never disappears.
    let hiddenCount = 0;
    const hide = (button) => { button.style.display = 'none'; hiddenCount++; toggle.textContent = `+${hiddenCount} MEHR`; };
    toggle.textContent = '+0 MEHR';
    genreButtons.forEach((b) => { if (b.offsetTop !== first.offsetTop && !selected.has(b.dataset.genre)) hide(b); });
    for (let i = genreButtons.length - 1; i >= 0 && !fitsOneRow(); i--) {
      const b = genreButtons[i];
      if (b.style.display === 'none' || selected.has(b.dataset.genre)) continue;
      hide(b);
    }
  }

  // Re-fit the single row whenever the filter's width changes.
  let lastWidth = -1;
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      const width = el.clientWidth;
      if (width === lastWidth) return;
      const isFirst = lastWidth < 0;
      lastWidth = width;
      if (!isFirst && !expanded && !el.hidden && width > 0) render();
    }).observe(el);
  }

  el.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || !el.contains(button)) return;
    if (button.hasAttribute('data-genre-more')) {
      expanded = !expanded;
      render();
      el.querySelector('[data-genre-more]')?.focus();
      return;
    }
    if (button.hasAttribute('data-genre-all')) {
      selected.clear();
    } else if (button.hasAttribute('data-genre')) {
      const key = button.dataset.genre;
      if (selected.has(key)) selected.delete(key); else selected.add(key);
    } else {
      return;
    }
    onUpdate();
  });

  return { selected, render, reset: () => selected.clear() };
}
