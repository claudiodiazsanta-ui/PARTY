# Juegos en Familia

- `index.html`: menú. `juegos.json`: lista de juegos. Un juego nuevo es una carpeta en `juegos/` y una entrada en esa lista.
- `juegos/party/`: Party v25. `juegos/ritmo/`: Ritmo en Familia. `comun/`: lo compartido.
- `app-tele/`: código de la app Android TV. Se fabrica con `CLAVE=… CLAVE_PASS=… bash app-tele/compilar.sh`. La clave de firma no está aquí ni debe estarlo.
- `herramientas/componer.js`: compone las canciones propias y sus mapas.
- `pruebas/`: `node pruebas/t_juez.js`, `t_servidor.js`, `t_mp3.js`, `t_pantallas.js`, `t_app.js` y `t_partida.js grabacion.m4a` (necesitan Node, Java y Playwright).

Las canciones de la familia se suben desde el móvil a la tele por la wifi y se quedan allí. No se guardan en este repositorio.
