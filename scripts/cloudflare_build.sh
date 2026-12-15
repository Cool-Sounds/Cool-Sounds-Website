#!/usr/bin/env bash
# Build command for Cloudflare Pages (Git integration).
#   Build command:          bash scripts/cloudflare_build.sh
#   Build output directory: public
#   Env vars:               HUGO_VERSION=0.172.1
# Runs the content checks and JS tests, then builds with Hugo. Fails the
# deployment if any check fails, so a broken CMS edit never goes live.
set -euo pipefail

# Cloudflare (Pages and Workers builds) sets CI=true; CF_PAGES only on Pages.
IN_CI="${CI:-}${CF_PAGES:-}"
echo "Build env: CI=${CI:-} CF_PAGES=${CF_PAGES:-} branch=${CF_PAGES_BRANCH:-${WORKERS_CI_BRANCH:-}}"
python3 --version; node --version; hugo version

# Install Python deps if missing (the build image does not ship them).
if ! python3 -c "import yaml, PIL" 2>/dev/null; then
  python3 -m pip install PyYAML Pillow \
    || python3 -m pip install --user --break-system-packages PyYAML Pillow
fi

python3 scripts/validate_content.py
node scripts/test_genre_logic.mjs
node scripts/test_filter_logic.mjs
node scripts/test_module_structure.cjs

# Shrink SVGs in the throwaway CI checkout only, so a local run never
# rewrites static/.
if [ -n "$IN_CI" ]; then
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
node scripts/test_colour_blocks.mjs
