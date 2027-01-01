# Servidor de salas del karaoke

`salas.js` sirve la página del micrófono y presenta cada móvil a su tele. Solo Node, sin librerías. No guarda nada y por aquí nunca pasa voz.

**Montaje.** Copia en una carpeta los archivos de `juegos/karaoke/movil/`, `comun/red.js`, `comun/despierta.mp4`, `comun/letras/lilita.woff2` y `comun/letras/baloo.woff2`. Después:

```
PUERTO=7150 PAGINA=/ruta/a/esa/carpeta node salas.js
```

Escucha solo dentro del propio servidor. Delante va un servidor web con https que pase `/karaoke/` (con WebSocket), ponga `X-Real-IP` y no apunte las visitas. Tiene que estar en la misma dirección que la carpeta de canciones: la tele la deduce de ese enlace.

**Topes.** 150 salas, 12 móviles por sala y 40 conexiones por casa (`SALAS`, `PORIP`). Una sala sin tele caduca a los 15 minutos (`SIN_TELE`, en milisegundos).

Comprobación: `/karaoke/hola` responde `karaoke`.
