#!/bin/bash
# Compila la app definitiva con la firma guardada en GitHub (secreto ANDROID_FIRMA = clave:base64) y comprueba que es la de siempre.
# Deja el resultado en /tmp/firmada/. Antes hay que haber hecho `cap sync android`.
set -euo pipefail
cd "$(dirname "$0")/../android"
LIMPIA=$(printf %s "$ANDROID_FIRMA" | tr -d '[:space:]')
export FLUFLI_CLAVE="${LIMPIA%%:*}" FLUFLI_FIRMA="$RUNNER_TEMP/flufli.p12"
echo "::add-mask::$FLUFLI_CLAVE"
trap 'rm -f "$FLUFLI_FIRMA"' EXIT
printf %s "${LIMPIA#*:}" | base64 -d > "$FLUFLI_FIRMA"
./gradlew assembleRelease --no-daemon --console=plain
V=$(node -p "require('../package.json').version")
mkdir -p /tmp/firmada && cp app/build/outputs/apk/release/app-release.apk "/tmp/firmada/Flufli-$V.apk"
HUELLA=$("$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)/apksigner" verify --print-certs "/tmp/firmada/Flufli-$V.apk" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
[ "$HUELLA" = "$(cat ../firma.txt)" ] || { echo "::error::La firma no es la de siempre: $HUELLA"; exit 1; }
echo "FIRMA correcta en Flufli-$V.apk"
