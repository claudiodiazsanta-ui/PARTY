#!/bin/bash
# Mac o Linux: mantiene la carpeta «Canciones Familia» igual que la del VPS. Doble clic y dejar abierto.
export LC_ALL=en_US.UTF-8; C="${CARPETA:-$HOME/Canciones Familia}"; A="${AJUSTES:-$HOME/.canciones-familia}"
mkdir -p "$C"; if [ ! -s "$A" ]; then echo "Pega el código que te dio el VPS (empieza por familia:) y pulsa Intro:"; read -r X; (umask 077; printf '%s' "$X" | tr -d ' \r\n' > "$A"); fi
IFS=: read -r F H P K < "$A" || true
if [ "$F" != familia ] || [ -z "$K" ]; then rm -f "$A"; echo "Ese código no es válido. Vuelve a abrir el programa."; exit 1; fi
U="http://$H:$P"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
sha() { if command -v shasum >/dev/null; then shasum -a 256 "$1"; else sha256sum "$1"; fi | cut -c1-64; }
pide() { # método ruta hash salida [archivo]
 local t f; t=$(curl -fsS -m 15 "$U/hora") || return 1
 f=$(printf '%s\n%s\n%s\n%s' "$1" "$2" "$t" "$3" | openssl dgst -sha256 -hmac "$K" | sed 's/^.*= *//')
 curl -fsS -m 900 -X "$1" -H "X-Hora: $t" -H "X-Firma: $f" -H "X-Hash: $3" -o "$4" ${5:+-T "$5"} "$U$2"; }
huella() { find "$C" -type f ! -name '.*' -exec ls -ln {} + 2>/dev/null | cksum; }
echo "Carpeta: $C"; echo "Crea dentro una carpeta por tema y mete ahí las canciones. Deja esta ventana abierta."
ANT=; while :; do
 AHORA=$(huella)
 if [ "$AHORA" != "$ANT" ]; then sleep "${ESPERA:-3}"
  if [ "$(huella)" = "$AHORA" ]; then
   if pide GET /lista "" "$T/remoto"; then MAL=0; : > "$T/local"
    while IFS= read -r -d '' f; do n="${f#"$C"/}"; b=$(printf '%s' "$n" | base64 | tr '+/' '-_' | tr -d '=\n'); h=$(sha "$f"); echo "$b" >> "$T/local"
     grep -q "^$b $h " "$T/remoto" || { echo "⬆️  $n"; pide PUT "/a/$b" "$h" "$T/r" "$f" || { echo "   no se ha podido subir, lo reintento luego"; MAL=1; }; }
    done < <(find "$C" -type f ! -name '.*' \( -iname '*.mp3' -o -iname '*.m4a' -o -iname '*.aac' -o -iname '*.wav' -o -iname '*.ogg' -o -iname '*.flac' -o -iname '*.mp4' -o -iname '*.mov' \) -print0)
    # si la carpeta está vacía no se borra nada: puede ser un disco sin conectar
    if [ -s "$T/local" ]; then while read -r b _; do grep -qxF -- "$b" "$T/local" || { echo "🗑️  quitada una canción"; pide DELETE "/a/$b" "" "$T/r" || MAL=1; }; done < "$T/remoto"; fi
    [ $MAL = 0 ] && { ANT="$AHORA"; echo "✅ Al día ($(date +%H:%M))"; }
   else echo "❌ No conecto con el VPS. Lo intento otra vez en un minuto."; fi
  fi
 fi
 [ -n "$UNA_VEZ" ] && exit "${MAL:-1}"; sleep 60
done
