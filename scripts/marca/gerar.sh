#!/bin/sh
set -eu

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
MARCA="$RAIZ/scripts/marca"
PUBLICO="$RAIZ/public"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT

foto() {
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=8000 --window-size="$2,$3" --screenshot="$4" "file://$MARCA/$1" >/dev/null 2>&1
}

foto og.html 1200 630 "$PUBLICO/og-image.png"
foto icone.html 512 512 "$TEMP/icone-512.png"
for lado in 16 32 48 180 192; do
  sips -s format png -z "$lado" "$lado" "$TEMP/icone-512.png" --out "$TEMP/icone-$lado.png" >/dev/null
done

cp "$TEMP/icone-180.png" "$PUBLICO/apple-touch-icon.png"
cp "$TEMP/icone-192.png" "$PUBLICO/icone-192.png"
cp "$TEMP/icone-512.png" "$PUBLICO/icone-512.png"
python3 "$MARCA/ico.py" "$PUBLICO/favicon.ico" "$TEMP/icone-16.png" "$TEMP/icone-32.png" "$TEMP/icone-48.png"
