# Pruebas

Necesitan Node, Java, Playwright y ffmpeg. Abren una tele y varios móviles simulados contra el servidor real de la app.

| Prueba | Comprueba |
|---|---|
| `t_juez.js` | Reglas de acierto y mapas |
| `t_servidor.js` | Servidor, seguridad, 8 móviles a la vez |
| `t_mp3.js` | El sonido empieza en la milésima correcta (usa los `.wav` de `herramientas/componer.js`) |
| `t_pantallas.js` | De 1 a 8 jugadores sin textos cortados ni encimados |
| `t_app.js` | Menú, calibración y Party con sus partidas antiguas |
| `t_partida.js grabacion.m4a` | 8 móviles con hasta 200 ms de retardo; móvil y tele cuentan igual |
| `t_modos.js` | Listos, semáforo, pausa, guardar y volver, competición, supervivencia |
| `t_mando.js 55` | Pulsa el mando al azar y comprueba que nunca se queda clavado |
| `t_dificil.js` | Grabaciones flojas, saturadas, con silencios, cortas o rotas |
| `t_carpeta.js` | Carpeta → VPS → tele, con los programas de Mac/Linux y Windows |
| `t_canciones.js carpeta` | Analiza una carpeta de canciones y valora sus mapas |
| `contraste.py` | Compara con otro analizador independiente (librosa) |

Además, el recorrido completo con dos Syncthing reales, nginx y https (ordenador → servidor → tele) y la auditoría de cortes de conexión se guardan con la instalación del servidor.

## Resultado con canciones reales
15 canciones libres de varios estilos. En 13, más del 90 % de las notas de nivel medio caen a menos de 50 ms de un golpe según un analizador independiente. Las dos flojas son piano muy suave: 81 % y 58 % en difícil.

## Sin probar en aparatos reales
Xiaomi Box con la 2.1 (fluidez, calor, calidad automática), iPhone y Android de verdad, la wifi de casa, que la pantalla del móvil no se apague, y la carpeta con un ordenador y una tele de verdad.
