#!/bin/bash
# Quita los juegos del VPS. Las partidas guardadas se conservan en /var/lib/private/juegos-familia
[ "$(id -u)" = 0 ] || { echo "Ejecútalo con: sudo bash desinstalar.sh"; exit 1; }
systemctl disable --now juegos-familia; rm -f /etc/systemd/system/juegos-familia.service; systemctl daemon-reload; rm -rf /opt/juegos-familia
echo "Quitado. Las partidas guardadas siguen en /var/lib/private/juegos-familia"
