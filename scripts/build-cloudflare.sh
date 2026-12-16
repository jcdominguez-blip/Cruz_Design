#!/usr/bin/env bash
# Arma la carpeta dist/ que publica Cloudflare Pages: SOLO los archivos
# públicos del sitio (deja afuera scripts, node_modules, configs, zips, etc.).
#
# En Cloudflare Pages:  Build command  →  bash scripts/build-cloudflare.sh
#                       Output dir     →  dist
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf dist
mkdir -p dist

# Archivos sueltos de la raíz
cp index.html 404.html llms.txt robots.txt sitemap.xml _redirects _headers dist/

# Carpetas del sitio
for d in css java img video audio models pages 2026; do
  cp -R "$d" dist/
done

# Basura de macOS
find dist -name '.DS_Store' -delete

echo "dist/ listo: $(find dist -type f | wc -l | tr -d ' ') archivos, $(du -sh dist | cut -f1)"
