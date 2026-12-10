#!/bin/sh
# Builds the app for https://genz000.github.io/Lintone/ and publishes dist/ to the gh-pages branch.
set -e
cd "$(dirname "$0")/.."
npx tsc -p tsconfig.json --noEmit
npx vite build --base=/Lintone/
touch dist/.nojekyll
cd dist
git init -q -b gh-pages
git add -A
git -c user.name="Genzo" -c user.email="$(git -C .. config user.email)" commit -q -m "Deploy $(git -C .. rev-parse --short HEAD)"
git push -q -f "$(git -C .. remote get-url origin)" gh-pages
rm -rf .git
echo "Published to gh-pages"
