# Juegos en Familia

- `index.html`: menú. `juegos.json`: lista de juegos. Un juego nuevo es una carpeta en `juegos/` y una entrada en esa lista.
- `juegos/party/`: Party v25. `juegos/ritmo/`: Ritmo en Familia. `juegos/bingo/`: Bingo en Familia. `comun/`: lo compartido.
- `app-tele/`: código de la app Android TV. Se fabrica con `CLAVE=… CLAVE_PASS=… bash app-tele/compilar.sh`. La clave de firma no está aquí ni debe estarlo.
- `herramientas/componer.js`: compone las canciones propias y sus mapas.
- `herramientas/voz-bingo.py` y `herramientas/leer-cartones.py`: graban la voz y fabrican el lector de cartones del bingo.
- `pruebas/`: ver `docs/PRUEBAS.md`.
- `servidor-canciones/`: carpeta de canciones sincronizada con el VPS (opcional). Ver `docs/CANCIONES.md`.
- `docs/`: **toda la documentación**. Empieza por `docs/README.md`.

Las canciones de la familia se suben desde el móvil a la tele por la wifi y se quedan allí. No se guardan en este repositorio.
