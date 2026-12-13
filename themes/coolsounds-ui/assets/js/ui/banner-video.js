/**
 * Decorative banner video ([data-banner-video], event page under TURN IT UP).
 * The markup has no autoplay and preload="none": without JS, or with
 * prefers-reduced-motion, only the poster shows and nothing is downloaded.
 * Otherwise the muted loop starts, and stops again if the setting changes.
 */
import { qsa } from '../lib/dom.js';

export function setupBannerVideos() {
  const videos = qsa('[data-banner-video]');
  if (!videos.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const apply = () => {
    for (const video of videos) {
      if (reduce.matches) video.pause();
      else video.play().catch(() => {});
    }
  };
  apply();
  reduce.addEventListener('change', apply);
}
