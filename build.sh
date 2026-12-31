#!/bin/sh
set -eu

ROOT_DIR=$(CDPATH= cd "$(dirname "$0")" && pwd)
cd "$ROOT_DIR"

if ! command -v zip >/dev/null 2>&1; then
  echo "The zip command is required to build the packages." >&2
  exit 1
fi

VERSION=$(awk -F'"' '/"version"[[:space:]]*:/ { print $4; exit }' manifest.json.chrome)
if [ -z "$VERSION" ]; then
  echo "Could not read version from manifest.json.chrome" >&2
  exit 1
fi

VERSION=$(printf '%s' "$VERSION" | tr '.' '_')

restore_chrome_manifest() {
  cp manifest.json.chrome manifest.json
}

trap restore_chrome_manifest 0

create_package() {
  manifest=$1
  archive=$2

  cp "$manifest" manifest.json
  rm -f "$archive"
  echo "Creating $archive..."
  zip -qr "$archive" . \
    -x 'context.md' '*/context.md' \
       'manifest.json.chrome' '*/manifest.json.chrome' \
       'manifest.json.edge' '*/manifest.json.edge' \
       'manifest.json.ff' '*/manifest.json.ff' \
       '.gitignore' '*/.gitignore' \
       '.git/*' '.cline/*' 'test/*' '*/test/*' '*.zip'
}

create_package manifest.json.ff "LiChessTools_V${VERSION}_FF.zip"
create_package manifest.json.edge "LiChessTools_V${VERSION}_ED.zip"
create_package manifest.json.chrome "LiChessTools_V${VERSION}.zip"

echo "Done."
