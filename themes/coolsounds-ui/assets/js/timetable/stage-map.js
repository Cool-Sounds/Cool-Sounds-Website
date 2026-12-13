/**
 * Stage map under the timetable (#stage-map in partials/timetable-section.html).
 *
 * - Lists every stage that has coordinates in the CMS (number, name, address).
 * - The Leaflet map loads only after "KARTE LADEN" (two-click solution: map tiles
 *   come from a third party). The choice is remembered in localStorage.
 * - Leaflet is self-hosted (assets/vendor/leaflet) and loaded on demand.
 * - Follows the timetable: year switch redraws, the stage filter dims other pins.
 */
import { qs, qsa } from '../lib/dom.js';
import { escape } from '../lib/text.js';
import { stagePoints } from '../lib/schedule.js';

const CONSENT_KEY = 'coolsounds-map-consent';
const hasConsent = () => { try { return localStorage.getItem(CONSENT_KEY) === '1'; } catch { return false; } };
const storeConsent = () => { try { localStorage.setItem(CONSENT_KEY, '1'); } catch { /* storage unavailable */ } };

const pinHtml = (p) => `<span class="stage-pin" style="--pin:${escape(p.color)}">${p.number}</span>`;

export function createStageMap() {
  const root = qs('#stage-map');
  if (!root) return null;
  const list = qs('#stage-map-list', root);
  const canvas = qs('#stage-map-canvas', root);
  const loadButton = qs('#stage-map-load', root);
  const config = root.dataset;

  let L = null;
  let map = null;
  let layer = null;
  let leaflet = null;
  let points = [];
  let pointsKey = '';
  let active = 'all';
  const markers = new Map();

  const loadLeaflet = () => leaflet ||= new Promise((resolve, reject) => {
    if (window.L) { resolve(window.L); return; }
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: config.leafletCss, integrity: config.leafletCssIntegrity, crossOrigin: 'anonymous' });
    const js = Object.assign(document.createElement('script'), { src: config.leafletJs, integrity: config.leafletJsIntegrity, crossOrigin: 'anonymous' });
    js.onload = () => resolve(window.L);
    js.onerror = () => { leaflet = null; reject(new Error('Leaflet failed to load')); };
    document.head.append(css, js);
  });

  function highlight() {
    const dim = (name) => active !== 'all' && name !== active;
    markers.forEach((marker, name) => marker.getElement()?.classList.toggle('is-dim', dim(name)));
    qsa('[data-stage-point]', list).forEach((b) => b.classList.toggle('is-dim', dim(b.dataset.stagePoint)));
  }

  function drawMarkers() {
    if (!map) return;
    layer.clearLayers();
    markers.clear();
    for (const p of points) {
      const icon = L.divIcon({ className: 'stage-pin-wrap', html: pinHtml(p), iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -18] });
      const popup = `<strong>${escape(p.name)}</strong>${p.address ? `<br>${escape(p.address)}` : ''}`;
      const marker = L.marker([p.lat, p.lon], { icon, title: p.name, alt: p.name, riseOnHover: true }).bindPopup(popup);
      layer.addLayer(marker);
      markers.set(p.name, marker);
    }
    if (points.length === 1) map.setView([points[0].lat, points[0].lon], 17);
    else if (points.length) map.fitBounds(points.map((p) => [p.lat, p.lon]), { padding: [40, 40], maxZoom: 18 });
    highlight();
  }

  async function showMap() {
    storeConsent();
    loadButton.disabled = true;
    loadButton.textContent = 'KARTE WIRD GELADEN …';
    try {
      L = await loadLeaflet();
    } catch {
      loadButton.disabled = false;
      loadButton.textContent = 'ERNEUT VERSUCHEN';
      return;
    }
    canvas.replaceChildren();
    canvas.classList.add('is-loaded');
    map = L.map(canvas, { scrollWheelZoom: false });
    L.tileLayer(config.tiles, { attribution: config.attribution, maxZoom: 19 }).addTo(map);
    layer = L.layerGroup().addTo(map);
    drawMarkers();
  }

  function renderList() {
    list.innerHTML = points.map((p) => `<li><button type="button" data-stage-point="${escape(p.name)}">${pinHtml(p)}`
      + `<span><strong>${escape(p.name)}</strong>${p.address ? `<small>${escape(p.address)}</small>` : ''}</span></button></li>`).join('');
  }

  // Stage in the list: centre its pin and open the popup (once the map is loaded).
  list.addEventListener('click', (e) => {
    const button = e.target.closest('[data-stage-point]');
    if (!button || !map) return;
    const marker = markers.get(button.dataset.stagePoint);
    if (!marker) return;
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 17));
    marker.openPopup();
  });
  loadButton.addEventListener('click', showMap);

  return {
    /** Redraw for a year; `stage` is the timetable's stage filter ('all' or a stage name). */
    update(year, stage = 'all') {
      active = stage;
      const next = stagePoints(year);
      const key = JSON.stringify(next);
      const wasHidden = root.hidden;
      root.hidden = !next.length;
      if (key !== pointsKey) {
        pointsKey = key;
        points = next;
        renderList();
        drawMarkers();
      } else {
        highlight();
      }
      if (map && wasHidden && !root.hidden) map.invalidateSize();
      if (!map && points.length && hasConsent() && !loadButton.disabled) showMap();
    },
  };
}
