#!/bin/sh
# Affiche la liste des fichiers que le service worker doit copier.
cd "$(dirname "$0")/.." || exit 1
{ echo ./; echo ./index.html; echo ./manifest.json
  ls css/*.css js/*.js js/*/*.js fonts/*.woff2 icons/*.png | sed 's|^|./|'
} | sed "s|.*|  '&',|" | sed '$ s/,$//'
