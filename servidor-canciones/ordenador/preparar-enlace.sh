#!/bin/bash
# Hace «Enlazar la tele.bat» con el codigo ya puesto. El resultado es PRIVADO: no se sube al repositorio.
# Uso: preparar-enlace.sh archivo-con-el-codigo salida.bat
set -e; C=$(tr -d '\r\n ' < "$1"); [[ "$C" =~ ^familia:[A-Za-z0-9.:/_-]+$ ]] || { echo "Ese código no es válido"; exit 1; }
{ cat <<'B'
@echo off
title Enlazar la tele
chcp 65001 >nul
set "YO=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:YO,[Text.Encoding]::UTF8); & ([ScriptBlock]::Create($t.Substring($t.LastIndexOf('#'+'PS1#')+5)))"
echo.
pause
exit /b
#PS1#
B
sed "s#__CODIGO__#$C#" "$(dirname "$0")/enlazar-tele.ps1"; } | sed 's/\r$//;s/$/\r/' > "$2"
