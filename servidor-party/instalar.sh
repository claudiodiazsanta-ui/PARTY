#!/bin/bash
# Instala o actualiza los juegos de la familia en el VPS. Uso: sudo bash instalar.sh [puerto]
# No toca ningún otro proyecto: carpeta propia, servicio propio y un puerto libre.
set -e
cd "$(dirname "$0")"
DEST=/opt/juegos-familia; UNIT=/etc/systemd/system/juegos-familia.service
[ "$(id -u)" = 0 ] || { echo "Ejecútalo con: sudo bash instalar.sh"; exit 1; }
command -v systemctl >/dev/null || { echo "Este servidor no usa systemd; pásale PROMPT-CLAUDE-CODE.md a Claude Code."; exit 1; }
if ! command -v python3 >/dev/null; then echo "Instalando Python…"; apt-get update -qq && apt-get install -y -qq python3; fi
python3 -c 'import sys; sys.exit(sys.version_info < (3,7))' || { echo "Hace falta Python 3.7 o superior."; exit 1; }

libre() { python3 - "$1" <<'P'
import socket,sys
s=socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
try: s.bind(('0.0.0.0',int(sys.argv[1])))
except OSError: sys.exit(1)
P
}
PUERTO="$1"
[ -z "$PUERTO" ] && [ -f "$UNIT" ] && PUERTO=$(sed -n 's/^Environment=PUERTO=//p' "$UNIT")
systemctl stop juegos-familia 2>/dev/null || true
if [ -z "$PUERTO" ]; then for p in 8090 8091 8092 8093 8094 8095 8096 8097 8098 8099; do if libre $p; then PUERTO=$p; break; fi; done; fi
[ -n "$PUERTO" ] || { echo "No hay puertos libres entre 8090 y 8099. Indica uno: sudo bash instalar.sh 9000"; exit 1; }
libre "$PUERTO" || { echo "El puerto $PUERTO está ocupado por otro programa. Prueba: sudo bash instalar.sh 8095"; exit 1; }

mkdir -p $DEST/juegos $DEST/web
cp servidor.py $DEST/; cp -r web/. $DEST/web/; cp -r juegos/. $DEST/juegos/
chmod -R a+rX $DEST

cat > "$UNIT" <<U
[Unit]
Description=Juegos de la familia
After=network.target
[Service]
Environment=PUERTO=$PUERTO
ExecStart=$(command -v python3) $DEST/servidor.py \${PUERTO} $DEST/juegos /var/lib/juegos-familia
DynamicUser=yes
StateDirectory=juegos-familia
Restart=always
RestartSec=3
MemoryMax=200M
CPUQuota=60%
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
[Install]
WantedBy=multi-user.target
U
systemctl daemon-reload; systemctl enable juegos-familia >/dev/null 2>&1 || true; systemctl restart juegos-familia
if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then ufw allow "$PUERTO"/tcp >/dev/null && echo "Cortafuegos: puerto $PUERTO abierto."; fi

BIEN=
for _ in 1 2 3 4 5 6 7 8 9 10; do sleep 1
 if python3 -c "import urllib.request as u;u.urlopen('http://127.0.0.1:$PUERTO/api/salud',timeout=2)" 2>/dev/null; then BIEN=1; break; fi; done
[ -n "$BIEN" ] || { echo "❌ No ha arrancado. Copia esto y pásaselo a Claude:"; journalctl -u juegos-familia -n 20 --no-pager; exit 1; }
IP=$(python3 -c "import urllib.request as u;print(u.urlopen('https://api.ipify.org',timeout=5).read().decode())" 2>/dev/null || hostname -I | awk '{print $1}')
echo
echo "✅ ¡Listo! Los juegos están en marcha."
echo "   Móviles y ordenador:  http://$IP:$PUERTO/"
echo "   App para la tele:     http://$IP:$PUERTO/tv.apk"
echo "   En la app de la tele escribe:  $IP:$PUERTO"
echo
echo "Si desde el móvil no se abre, permite el puerto TCP $PUERTO en el cortafuegos del panel de Hostinger."
