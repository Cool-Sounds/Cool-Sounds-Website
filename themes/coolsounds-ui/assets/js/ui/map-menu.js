/**
 * Venue map menu (partials/map-link.html). The link itself opens OpenStreetMap
 * without JS; here it toggles a small menu with Google Maps, Apple Karten and
 * OpenStreetMap instead. Closes on Escape, outside click and focus leaving.
 */
import { qsa } from '../lib/dom.js';

export function setupMapMenus() {
  const menus = qsa('[data-map-menu]').map((link) => ({ link, list: link.nextElementSibling, root: link.parentElement }));
  if (!menus.length) return;

  const setOpen = (menu, open) => {
    menu.list.hidden = !open;
    menu.link.setAttribute('aria-expanded', String(open));
    menu.root.classList.toggle('open', open);
  };

  for (const menu of menus) {
    menu.link.setAttribute('aria-haspopup', 'true');
    menu.link.setAttribute('aria-expanded', 'false');
    menu.link.addEventListener('click', (event) => {
      event.preventDefault();
      const open = menu.list.hidden;
      menus.forEach((other) => setOpen(other, false));
      setOpen(menu, open);
    });
    menu.root.addEventListener('focusout', (event) => {
      if (!menu.root.contains(event.relatedTarget)) setOpen(menu, false);
    });
    menu.root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !menu.list.hidden) {
        setOpen(menu, false);
        menu.link.focus();
      }
    });
    menu.list.addEventListener('click', () => setOpen(menu, false));
  }

  document.addEventListener('click', (event) => {
    menus.forEach((menu) => { if (!menu.root.contains(event.target)) setOpen(menu, false); });
  });
}
