#!/bin/sh
set -e
cd "$(dirname "$0")/.."

SITE_REPOSITORY=${1:-jusaprint/dabadaba}
COMMIT_MESSAGE=${2:-Publish the help page and the privacy page}
SITE_FOLDER=store/work/site

rm -rf "$SITE_FOLDER"
mkdir -p "$SITE_FOLDER"
cp store/site/index.html public/ui/title.webp "$SITE_FOLDER"
sed 's#\./ui/title\.webp#./title.webp#' public/privacy.html > "$SITE_FOLDER/privacy.html"
touch "$SITE_FOLDER/.nojekyll"

cd "$SITE_FOLDER"
git init --quiet --initial-branch=main
git add .
git commit --quiet --message "$COMMIT_MESSAGE"
git push --force "https://github.com/$SITE_REPOSITORY.git" main
