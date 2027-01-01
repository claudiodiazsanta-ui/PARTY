# Hacer un juego nuevo

## Receta
1. Crea `juegos/<nombre>/index.html` (la tele) y, si hace falta, `mando.html` (el móvil).
2. Añade una entrada en `juegos.json`. El menú lo muestra solo.
3. Guarda las partidas con un prefijo propio en `localStorage`, y añádelo a `put()` en `Main.java`: si no, la tele no lo guarda al cerrarse.
4. Carga `comun/red.js`, `comun/tvnav.js` y `comun/qr.js` desde la tele; `comun/seguir.js` desde el móvil.
5. Añade una prueba en `pruebas/` copiando la estructura de `t_modos.js`.
6. Sube `versionCode`, fabrica `tv.apk` y pide permiso antes de publicar en `main`.

## Piezas que se reutilizan
| Pieza | Qué da | Sirve para |
|---|---|---|
| `comun/red.js` | Conexión tele ↔ móviles que se recupera sola | Cualquier juego con móviles |
| `comun/tvnav.js` | Moverse por los botones con el mando | Cualquier pantalla de la tele |
| `comun/qr.js` | El código QR de entrada | Cualquier juego |
| `comun/seguir.js` | El móvil sigue a la tele cuando cambia de juego | Cualquier juego |
| `comun/letras/` | Letras Lilita One y Baloo 2 (licencia libre OFL) | Todo |
| `Hub.java` | Servidor y mensajes dentro de la app | Todo; no suele hacer falta tocarlo |
| Reloj de `mando.js` (`RJ`) | Hora común con precisión de milésimas | Pulsadores, reflejos, carreras |
| `juez.js` | Aciertos por tiempo, rachas | Karaoke, baile, batería |
| `analizar.js` + `mapa.js` | Pulso y golpes de una canción | Todo lo que lleve música |
| `etiquetas.js` | Datos de mp3, m4a, flac y ogg | Cualquier lista de música |
| `preparador.js` | Trabajador que deja canciones listas en el servidor | Karaoke |
| `escenarios.js` | 13 fondos animados | Fondos, karaoke, podios |
| `pista.js` | Personajes con foto, público, chispas | Podios, avatares |
| `bingo/js/bombo.js` | Objetos 3D con WebGL propio, calidad automática y plan B sin 3D | Dados, ruletas, cofres |
| `bingo/js/sonido.js` | Efectos y música hechos por código, y frases grabadas que se encadenan | Cualquier juego |
| `herramientas/voz-bingo.py` | Graba frases en español con voces libres | Cualquier juego que hable |
| `bingo/js/leer.js` | Endereza una foto con 4 esquinas y lee números sin internet | Sumar puntos, leer fichas |
| `bingo/js/reglas.js` | Azar sin favoritos y repartir dinero sin perder céntimos | Sorteos, apuestas de broma |
| `karaoke/js/sala.js` + `servidor-karaoke/` | Móviles con página segura (https) conectados directos a la tele | Lo que necesite micrófono, cámara o sensores |
| `karaoke/movil/oido.js` | La nota que se canta, en directo y sin librerías | Afinadores, retos de voz |
| Listos, semáforo, pausa, «falta alguien» (`tele.js`) | El ciclo completo de una partida | Copiar como base |

`escenarios.js` y el reloj viven hoy dentro de `juegos/ritmo/`. Cuando los use un segundo juego, conviene pasarlos a `comun/`.

## Añadir un escenario
En `escenarios.js`, una entrada con nombre, colores, `pinta(x)` (fondo fijo de 2048×1024) y `anima(L)` (lo que se mueve: `L.p` luz, `L.v` barra, `L.f` foco, `L.b` pulso de la canción, `L.to` fuerza de los toques). Añade sus tres puntos en `REAC` para que reaccione a los toques. `L.b` no está limitado: para elegir de una lista, usa siempre el resto de la división.

## Fusionar juegos
Un Party con pruebas de ritmo es viable: el Party abriría Ritmo con una canción y un modo fijados, y recogería el orden final. Falta definir ese paso; hoy los dos juegos son independientes.
