#!/bin/bash
# Prepara la carpeta de canciones en el VPS. Uso: sudo bash instalar.sh [puerto]
# No toca nada más: carpeta, servicio y puerto propios. Se puede repetir: conserva la clave y las canciones.
set -e; cd "$(dirname "$0")"
[ "$(id -u)" = 0 ] || { echo "Ejecútalo con: sudo bash instalar.sh"; exit 1; }
D=/opt/canciones-familia; U=/etc/systemd/system/canciones-familia.service; E=/etc/canciones-familia.env
command -v python3 >/dev/null || { apt-get update -qq; apt-get install -y -qq python3; }
ocupado() { python3 -c "import socket,sys;s=socket.socket();s.setsockopt(1,2,1);s.bind(('0.0.0.0',$1))" 2>/dev/null && return 1 || return 0; }
systemctl stop canciones-familia 2>/dev/null || true
P="$1"; [ -n "$P" ] || { [ -f "$E" ] && P=$(sed -n 's/^PUERTO=//p' "$E"); } || true
[ -n "$P" ] || for q in 8120 8121 8122 8123 8124 8125; do ocupado $q || { P=$q; break; }; done
[[ "$P" =~ ^[0-9]+$ ]] || { echo "No encuentro un puerto libre. Indica uno: sudo bash instalar.sh 9120"; exit 1; }
ocupado "$P" && { echo "El puerto $P está ocupado. Prueba otro: sudo bash instalar.sh 9120"; exit 1; }
K=$([ -f "$E" ] && sed -n 's/^CLAVE=//p' "$E" || true); [ -n "$K" ] || K=$(python3 -c "import secrets;print(secrets.token_hex(16))")
(umask 077; printf 'PUERTO=%s\nCLAVE=%s\n' "$P" "$K" > "$E"); chmod 600 "$E"
mkdir -p $D; cp canciones.py $D/; chmod -R a+rX $D
cat > "$U" <<S
[Unit]
Description=Canciones de la familia
After=network.target
[Service]
EnvironmentFile=$E
ExecStart=$(command -v python3) $D/canciones.py \${PUERTO} /var/lib/canciones-familia
DynamicUser=yes
StateDirectory=canciones-familia
Restart=always
RestartSec=3
MemoryMax=200M
CPUQuota=50%
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
[Install]
WantedBy=multi-user.target
S
systemctl daemon-reload; systemctl enable canciones-familia >/dev/null 2>&1 || true; systemctl restart canciones-familia
if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then ufw allow "$P"/tcp >/dev/null; fi
ok=; for _ in 1 2 3 4 5 6 7 8; do sleep 1; python3 -c "import urllib.request as u;u.urlopen('http://127.0.0.1:$P/hora',timeout=2)" 2>/dev/null && { ok=1; break; }; done
[ -n "$ok" ] || { echo "❌ No ha arrancado. Copia esto y pásaselo a Claude:"; journalctl -u canciones-familia -n 15 --no-pager; exit 1; }
IP=$(python3 -c "import urllib.request as u;print(u.urlopen('https://api.ipify.org',timeout=5).read().decode())" 2>/dev/null || hostname -I | awk '{print $1}')
echo; echo "✅ Listo. Este es vuestro código (es como una contraseña, no lo publiques):"; echo; echo "   familia:$IP:$P:$K"; echo
echo "Ponlo en el programa del ordenador y en la tele. Si no conecta, permite el puerto TCP $P en el cortafuegos de Hostinger."
