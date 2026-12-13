#!/usr/bin/env bash
# Build command for Cloudflare Pages (Git integration).
#   Build command:          bash scripts/cloudflare_build.sh
#   Build output directory: public
#   Env vars:               HUGO_VERSION=0.172.1
# Runs the content checks and JS tests, then builds with Hugo. Fails the
# deployment if any check fails, so a broken CMS edit never goes live.
set -euo pipefail

if [ -n "${CF_PAGES:-}" ]; then
  # Cloudflare build image: install Python deps and shrink SVGs in the
  # throwaway checkout. Skipped locally so static/ is not rewritten.
  python3 -m pip install --quiet PyYAML Pillow
fi

python3 scripts/validate_content.py
node scripts/test_genre_logic.mjs
node scripts/test_filter_logic.mjs
node scripts/test_module_structure.cjs

if [ -n "${CF_PAGES:-}" ]; then
  python3 scripts/optimize_svg.py static/images
fi

# Production uses baseURL from hugo.toml; preview branches use their own
# *.pages.dev URL so absolute links (og:image, sponsor logos) resolve there.
if [ -n "${CF_PAGES:-}" ] && [ "${CF_PAGES_BRANCH:-}" != "main" ] && [ -n "${CF_PAGES_URL:-}" ]; then
  hugo --minify --baseURL "${CF_PAGES_URL}/"
else
  hugo --minify
fi

node scripts/test_live_logic.mjs
