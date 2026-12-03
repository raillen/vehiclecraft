#!/usr/bin/env bash
# Builds and publishes dist/ to the gh-pages branch of `origin` (GitHub Pages, branch source).
# Needs no workflow token. The commit uses a generic identity on purpose.
set -euo pipefail
cd "$(dirname "$0")/.."
remote=$(git remote get-url origin)
npm run build
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -r dist/. "$tmp"/
touch "$tmp/.nojekyll"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name=vehiclecraft-deploy -c user.email=deploy@users.noreply.github.com \
  commit -q -m "deploy: $(date -u +%Y-%m-%dT%H:%MZ)"
git push -f -q "$remote" gh-pages
echo "Published to gh-pages. Pages rebuilds in about a minute."
