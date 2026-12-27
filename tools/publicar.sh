#!/bin/bash
# Publica a versão descrita em versao-atual.json. publicar.sh <clone do repositório> <owner/nome> [APK]
# Faz dois commits: primeiro os ficheiros, depois o manifesto assinado que aponta para esse commit exato.
set -e; R="$(cd "$1" && pwd)"; N="$2"; APK="${3:+$(realpath "$3")}"; cd "$(dirname "$0")/.."
[ -d "$R/.git" ] || { echo "$R não é um clone"; exit 1; }
find "$R" -mindepth 1 -maxdepth 1 ! -name .git ! -name versao.json ! -name Magna.apk -exec rm -rf {} +
tar c --exclude=./android/magna.jks --exclude=./android/chave.senha --exclude=./android/build --exclude=./entrega --exclude=__pycache__ --exclude='*.pem' . | tar x -C "$R"
[ -z "$APK" ] || cp "$APK" "$R/Magna.apk"
if find "$R" -path "$R/.git" -prune -o \( -name '*.jks' -o -name '*.senha' -o -name '*.pem' \) -print | grep .; then echo "PARADO: há segredos na pasta a publicar"; exit 1; fi
V="$(node -p "require('./versao-atual.json').name" 2>/dev/null || python3 -c "import json;print(json.load(open('versao-atual.json'))['name'])")"
git -C "$R" add -A; git -C "$R" diff --cached --quiet || git -C "$R" commit -qm "Magna $V${RODAPE:+

$RODAPE}"
C="$(git -C "$R" rev-parse HEAD)"; K="$(mktemp)"; trap 'rm -f "$K"' EXIT; chmod 600 "$K"
openssl pkcs12 -in android/magna.jks -passin file:android/chave.senha -nodes -nocerts 2>/dev/null | openssl pkey > "$K"
node tools/versao.mjs publicar "$R/versao.json" "https://raw.githubusercontent.com/$N/$C/app/" "$K"
git -C "$R" add versao.json; git -C "$R" commit -qm "Publica a versão $V${RODAPE:+

$RODAPE}"
