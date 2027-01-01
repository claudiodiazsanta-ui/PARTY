#!/bin/bash
# Reconstruye ../tv.apk. Necesita (Ubuntu): apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk-headless
# La clave NO está en el repositorio:  CLAVE=/ruta/clave.jks CLAVE_PASS=contraseña bash compilar.sh
set -e -o pipefail; cd "$(dirname "$0")"; J=/usr/lib/android-sdk/platforms/android-23/android.jar
[ -f "$CLAVE" ] && [ -n "$CLAVE_PASS" ] || { echo "Falta CLAVE o CLAVE_PASS. Sin la clave de siempre la app no se puede actualizar."; exit 1; }
export CLAVE_PASS
O=$(mktemp -d); trap 'rm -rf "$O"' EXIT; mkdir -p $O/c $O/assets/juegos
cp ../index.html ../juegos.json $O/assets/; cp -r ../comun $O/assets/comun; cp -r ../juegos/party $O/assets/party
for d in ../juegos/*/; do n=$(basename $d); [ $n = party ] || cp -r $d $O/assets/juegos/$n; done
# Opcional y privado: ENLACE=/ruta/enlace.txt deja puesta la carpeta de canciones. Esa app no se publica: usa también SALIDA=/ruta/otra.apk
if [ -n "$ENLACE" ]; then [ -n "$SALIDA" ] || { echo "Con ENLACE hace falta SALIDA: esa app es privada"; exit 1; }; cp "$ENLACE" $O/assets/juegos/ritmo/enlace.txt; fi
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $J -d $O/c src/com/familia/juegos/*.java
dalvik-exchange --dex --min-sdk-version=21 --output=$O/classes.dex $O/c
aapt package -f -M AndroidManifest.xml -S res -A $O/assets -I $J -0 arsc -0 mp3 -F $O/a.apk
(cd $O && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 $O/a.apk $O/b.apk
apksigner sign --ks "$CLAVE" --ks-pass env:CLAVE_PASS --min-sdk-version 21 --v1-signing-enabled true --v2-signing-enabled true --out $O/tv.apk $O/b.apk
D=${SALIDA:-../tv.apk}; mv $O/tv.apk "$D"; ls -la "$D"
