#!/bin/bash
# Compila, alinha e assina o APK. Ferramentas: aapt2, dalvik-exchange, zipalign, apksigner (apt) + android-all.jar (Maven Central).
set -e; cd "$(dirname "$0")"; JAR="${ANDROID_JAR:?define ANDROID_JAR}"; RES="${ANDROID_RES:-$JAR}"; B="${BUILD:-build}"; rm -rf "$B"; mkdir -p "$B"/{gen,cls,dex,assets}
[ -f magna.jks ] || keytool -genkeypair -keystore magna.jks -storepass:file chave.senha -alias magna -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Magna" 2>/dev/null
cp -r ../app "$B/assets/www"
node ../tools/versao.mjs fabrica "$B/assets/www.json"
keytool -exportcert -rfc -keystore magna.jks -storepass:file chave.senha -alias magna 2>/dev/null | openssl x509 -pubkey -noout | openssl pkey -pubin -outform DER -out "$B/assets/pub.der"
aapt2 compile --dir res -o "$B/res.zip"
aapt2 link -o "$B/base.apk" -I "$RES" --manifest AndroidManifest.xml --java "$B/gen" -A "$B/assets" --min-sdk-version 28 --target-sdk-version 36 -0 .webp -0 .woff2 "$B/res.zip"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -classpath "$JAR" -d "$B/cls" $(find java "$B/gen" -name '*.java') 2>&1 | grep -vE "warning|Note:|Picked up" || true
dalvik-exchange --dex --min-sdk-version=28 --output="$B/dex/classes.dex" "$B/cls" 2>&1 | grep -v "Picked up" || true
test -s "$B/dex/classes.dex"; (cd "$B/dex" && zip -q ../base.apk classes.dex)
zipalign -f -p 4 "$B/base.apk" "$B/aligned.apk"
apksigner sign --ks magna.jks --ks-pass "file:chave.senha" --ks-key-alias magna --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --out "$B/Magna.apk" "$B/aligned.apk" 2>&1 | grep -v "Picked up" || true
apksigner verify --verbose "$B/Magna.apk" 2>/dev/null | grep -E "^Verifies|v[23] scheme|Number"; zipalign -c -p 4 "$B/Magna.apk" && echo "alinhamento OK"; ls -la "$B/Magna.apk"
