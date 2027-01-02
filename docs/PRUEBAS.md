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
| `t_bomba.js` | Crazy Bomb: las notas de siempre no cambian, calaveras iguales en tele y móvil, bombas, curas, ataques, rescates, 8 jugadores, guardar a medias y récords aparte |
| `t_minis.js` | Patata caliente, Relevos, Jefe final y Blind Memory con móviles que tocan: turnos, bloqueo, explosión, daño, niebla, guardar a medias, finales y demostraciones. Admite nombres: `node t_minis.js patata,jefe` |
| `t_sola.js` | Lista por géneros, cuenta atrás al elegir canción (con quitar, mover el mando y salir) y empezar sola con todos listos |
| `t_sincronia.js` | Los botones siguen pegados a la música tras varias canciones, cada tele se cuadra una vez, tope de definición en 4K y música que se para a ratos |
| `t_auditoria.js` | Los fallos de Ritmo y del menú corregidos en la 2.7 |
| `t_todo.js 60` | Pulsa el mando al azar por los cuatro juegos: errores, botones fuera de la tele y pantallas vacías |
| `t_bingo_reglas.js` | Sorteo, cartones, línea, bingo, dinero, apodos y que no falte ninguna grabación |
| `t_bingo_partida.js` | Partidas completas en la tele, cierres a mitad, deshacer, dinero, todos los bombos y fallos de dibujo |
| `t_bingo_moviles.js` | 9 móviles: cartones, marcas, cantar a la vez, cortes de wifi, recargas y quien llega tarde |
| `t_bingo_mando.js 50` | Pulsa el mando al azar por todo el bingo, con apagones |
| `t_bingo_pantallas.js` | Todas las pantallas en 3 teles y 4 móviles, con 16 jugadores y nombres largos |
| `t_bingo_seguir.js` | El móvil cambia de juego con la tele |
| `t_bingo_foto.js` | Lectura de cartones por foto y su repaso |
| `t_karaoke_juez.js` | Puntos, octavas, niveles, reparto de frases, el oído del móvil y los pitidos |
| `t_karaoke_partida.js` | Tele y móviles con voces hechas por código: afinado, medio tono fuera, tarde, callado y mudo junto a la tele |
| `t_karaoke_cortes.js` | Sin conexión directa, servidor caído, recargas, permiso negado, quien llega tarde, tele reiniciada |
| `t_karaoke_directo.js` | El navegador esconde la dirección de la tele: el móvil llega igual por la wifi, y si se corta se rehace |
| `t_karaoke_red.js` | La wifi parpadea: la conexión se queda muda sin avisar y todos vuelven solos |
| `t_karaoke_micros.js` | Pantalla de micrófonos USB con una app de mentira: no lo ve, solo da corriente, voces juntas o separadas, retraso |
| `t_karaoke_mando.js` | Mando al azar por todas las pantallas; 2, 4 y 8 cantantes en dos tamaños de tele |
| `t_karaoke_sincronia.js` | Que la palabra se ilumine cuando suena de verdad, midiendo lo que sale por el altavoz |
| `t_karaoke_voces.js` | Oír las voces por la tele: apagado de serie, se enciende y se apaga |
| `t_karaoke_salas.js` | Servidor de salas: quién entra, topes, basura, caducidad y que no guarde nada |
| `t_karaoke_servidor.js` | De la carpeta a la tele: letra con un catálogo de mentira, firmas y descarga |
| `t_karaoke_letra.py` | Colocar letras con el catálogo desfasado, trozos cortados, coros sin escribir y letra equivocada |
| `contraste.py` | Compara con otro analizador independiente (librosa) |

Además, el recorrido completo con dos Syncthing reales, nginx y https (ordenador → servidor → tele) y la auditoría de cortes de conexión se guardan con la instalación del servidor.

## Resultado con canciones reales
15 canciones libres de varios estilos. En 13, más del 90 % de las notas de nivel medio caen a menos de 50 ms de un golpe según un analizador independiente. Las dos flojas son piano muy suave: 81 % y 58 % en difícil.

## El compás (2.5)
Comparado con un detector de investigación (no va en la app) en 24 canciones comerciales: del 81 % al 95 % de los pulsos en su sitio. Tres que cambiaban de velocidad o iban a la mitad pasaron del 2-4 % al 83-96 %. En las 9 de fábrica, que no se usaron para ajustar, 94 %. El «1» del compás acierta en unas dos de cada tres; si falla, solo cambia qué nota se remarca.

## Sin probar en aparatos reales
- **Crazy Bomb (2.11)**: todo con tele y móviles simulados. La dificultad se ha ajustado con cuentas (10 fallos y 3 bombas: con un 94 % de acierto se acaba casi siempre, y en Experto la mitad de las veces), no jugando. Falta sentirla en casa.
- **Minijuegos (2.12)**: todo con tele y móviles simulados. Falta ver en casa si 10 aciertos por turno se hacen cortos o largos, si el cambio de turno se ve a tiempo, si el jefe es fácil o difícil y si la niebla desespera. La fluidez en la Xiaomi Box con el robot y 8 pistas tampoco está comprobada.
- **Crazy Bomb más difícil (2.13)**: que salen el doble y que suben está comprobado con partidas simuladas. Falta ver en casa si ahora se pisan y si no agobia.
- **2.14**: simulado. Falta ver en casa si «cada 5 calaveras» equilibra, si la nota entre dos calaveras se ve a tiempo en Experto y si 10 y 3 segundos son buenas esperas.
- **Micrófonos USB (2.10)**: ni que la Xiaomi los acepte ni el retraso. Para eso es la pantalla.
- **Karaoke 2.9.1**: la 2.9 se probó en casa con la tele y móviles; los arreglos de la 2.9.1 (botón de Safari, micrófono que vuelve solo, latido, octavas) solo con móviles simulados.
- **Karaoke, sincronía de la letra**: una de cada diez frases puede irse más de 0,1–0,5 s en la mayoría; en las peores (Beat It, Like A Prayer, Total Eclipse, Bohemian Rhapsody), más de 0,7–1,5 s. Es la diferencia con los tiempos del catálogo, no oído por personas.
De la 2.8: que la música deje de ir lenta en la tele donde se notó. En la caja no se ha podido medir; «Calibrar y ajustes» dice ahora si la música se retrasó en la última canción.

Del bingo: la fluidez del bombo en la Xiaomi Box, cómo suenan las voces y la música por los altavoces, la cámara de iPhone y Android, y la lectura con fotos de vuestros cartones.

Del resto: Xiaomi Box con la 2.1 (fluidez, calor, calidad automática), iPhone y Android de verdad, la wifi de casa, que la pantalla del móvil no se apague, y la carpeta con un ordenador y una tele de verdad.
