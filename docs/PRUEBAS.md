# Pruebas

Necesitan Node, Java, Playwright y ffmpeg. Abren una tele y varios móviles simulados contra el servidor real de la app.

| Prueba | Comprueba |
|---|---|
| `t_juez.js` | Reglas de acierto y mapas |
| `t_servidor.js` | Servidor, seguridad, 8 móviles a la vez |
| `t_mp3.js` | El sonido empieza en la milésima correcta (usa los `.wav` de `herramientas/componer.js`) |
| `t_caratulas.js` | Carátulas de punta a punta: carpeta, servidor, tele y móvil, con un catálogo de mentira |
| `t_pantallas.js` | De 1 a 8 jugadores sin textos cortados ni encimados |
| `t_app.js` | Menú, calibración y Party con sus partidas antiguas |
| `t_partida.js grabacion.m4a` | 8 móviles con hasta 200 ms de retardo; móvil y tele cuentan igual |
| `t_modos.js` | Listos, semáforo, pausa, guardar y volver, competición, supervivencia |
| `t_ultimo.js` | El último superviviente entero, y moverse por los menús al acabar una canción |
| `t_voz.py` | Medida de las notas cantadas largas, con una voz inventada (necesita numpy) |
| `t_largas.js` | El servidor usa esa medida, la guarda y sigue si falla |
| `t_mando.js 55` | Pulsa el mando al azar y comprueba que nunca se queda clavado |
| `t_dificil.js` | Grabaciones flojas, saturadas, con silencios, cortas o rotas |
| `t_carpeta.js` | Carpeta → VPS → tele, con los programas de Mac/Linux y Windows |
| `t_compas.js` | Canciones inventadas que cambian de velocidad: pulso, botones en su sitio, sin huecos, niveles y recorte, arranque, final y notas de mantener |
| `t_recorte.js` | Duración máxima en una partida: se recuerda, se sigue a medias y aguanta que cambie el mapa |
| `t_canciones.js carpeta` | Analiza una carpeta de canciones y valora sus mapas |
| `t_party_partida.js` | Cuatro partidas completas del Party con el mando, con cierres a mitad, y los fallos corregidos en la 2.7 |
| `t_party_moviles.js` | Party con la tele, cuatro móviles y una tableta, con recargas |
| `t_sincronia.js` | Los botones siguen pegados a la música tras varias canciones, cada tele se cuadra una vez, tope de definición en 4K y música que se para a ratos |
| `t_auditoria.js` | Los fallos de Ritmo y del menú corregidos en la 2.7 |
| `t_todo.js 60` | Pulsa el mando al azar por los tres juegos: errores, botones fuera de la tele y pantallas vacías |
| `t_bingo_reglas.js` | Sorteo, cartones, línea, bingo, dinero, apodos y que no falte ninguna grabación |
| `t_bingo_partida.js` | Partidas completas en la tele, cierres a mitad, deshacer, dinero, todos los bombos y fallos de dibujo |
| `t_bingo_moviles.js` | 9 móviles: cartones, marcas, cantar a la vez, cortes de wifi, recargas y quien llega tarde |
| `t_bingo_mando.js 50` | Pulsa el mando al azar por todo el bingo, con apagones |
| `t_bingo_pantallas.js` | Todas las pantallas en 3 teles y 4 móviles, con 16 jugadores y nombres largos |
| `t_bingo_seguir.js` | El móvil cambia de juego con la tele |
| `t_bingo_foto.js` | Lectura de cartones por foto y su repaso |
| `contraste.py` | Compara con otro analizador independiente (librosa) |

Además, el recorrido completo con dos Syncthing reales, nginx y https (ordenador → servidor → tele) y la auditoría de cortes de conexión se guardan con la instalación del servidor.

## Resultado con canciones reales
15 canciones libres de varios estilos. En 13, más del 90 % de las notas de nivel medio caen a menos de 50 ms de un golpe según un analizador independiente. Las dos flojas son piano muy suave: 81 % y 58 % en difícil.

## El compás (2.5)
Comparado con un detector de investigación (no va en la app) en 24 canciones comerciales: del 81 % al 95 % de los pulsos en su sitio. Tres que cambiaban de velocidad o iban a la mitad pasaron del 2-4 % al 83-96 %. En las 9 de fábrica, que no se usaron para ajustar, 94 %. El «1» del compás acierta en unas dos de cada tres; si falla, solo cambia qué nota se remarca.

## Sin probar en aparatos reales
De la 2.8: que la música deje de ir lenta en la tele donde se notó. En la caja no se ha podido medir; «Calibrar y ajustes» dice ahora si la música se retrasó en la última canción.

Del bingo: la fluidez del bombo en la Xiaomi Box, cómo suenan las voces y la música por los altavoces, la cámara de iPhone y Android, y la lectura con fotos de vuestros cartones.

Del resto: Xiaomi Box con la 2.1 (fluidez, calor, calidad automática), iPhone y Android de verdad, la wifi de casa, que la pantalla del móvil no se apague, y la carpeta con un ordenador y una tele de verdad.
