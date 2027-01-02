# Cómo funciona

```
Móviles (navegador) ──wifi de casa──► App de la tele (Xiaomi Box)
                                        ├─ Hub.java: servidor web + canal de mensajes (MQTT por WebSocket)
                                        ├─ WebView: el juego, el sonido y la clasificación oficial
                                        └─ carpeta privada con las canciones de la familia
Ordenador ──► servidor (prepara la canción) ◄── la tele la descarga entera
```

La tele manda. Los móviles abren una página que les sirve la propia tele; no se instala nada en ellos.

## Que los toques cuadren aunque la wifi tarde
1. Cada móvil mide la diferencia entre su reloj y el de la tele con muchos pings y se queda con los más rápidos.
2. Un toque lleva **la hora a la que ocurrió**, no la hora a la que llega.
3. Móvil y tele usan el mismo juez (`juez.js`). El móvil responde al instante; la tele da el resultado oficial y espera 0,32 s antes de dar una nota por fallada.
4. El retardo del sonido y de la imagen de cada tele se mide una vez (calibración). Luego el juego se adapta a cómo toca la gente, pero solo al juzgar: los botones nunca se separan de la música.
5. Cada arranque de la tele tiene un número de sesión (`ses`). Si cambia, el móvil vuelve a ponerse en hora.

## De una canción a las notas
`analizar.js` busca los golpes de la grabación y el pulso. `mapa.js` reparte esos golpes en cuatro niveles. Las notas se colocan **sobre golpes detectados**, no sobre una rejilla inventada; los huecos largos con música se rellenan con el pulso. Lo hace el móvil que sube la canción o, si llega por la carpeta, la tele en un hilo aparte (`trabajador.js`).

## Dibujo
`pista.js` lo pinta todo con WebGL en una sola orden de dibujo por imagen, con las piezas en una única lámina. Hay versión de reserva sin WebGL. Si el aparato va justo, baja la calidad solo. Un error al dibujar se anota y nunca congela la partida.

## Archivos de Ritmo
| Archivo | Papel |
|---|---|
| `js/tele.js` | Pantallas, modos, guardado, sonido y reloj |
| `js/mando.js` | El móvil |
| `js/juez.js` | Acierto, racha, puntos. `Trampas()` pone las calaveras de Crazy Bomb sobre el mapa ya hecho: con la misma semilla (`can.sd`) salen iguales en tele y móvil. Nota de tipo 4. Con `mas` salen el doble y cinco tandas dormidas (r = -1) que la tele despierta con `sube()` |
| `js/minis.js` | Reglas de los minijuegos, iguales en tele y móvil: turnos de Relevos, ataques del jefe, niebla y reparto de notas. La tele guarda todo lo de la partida en `J.bo`; con pista única, además, `J.com` |
| `js/pista.js` | Dibujo, personajes, público y efectos |
| `js/escenarios.js` | Los 13 escenarios |
| `js/analizar.js`, `mapa.js`, `trabajador.js` | De la canción a las notas |
| `js/subir.js`, `sincro.js` | Canciones desde el móvil y desde el servidor |
| `js/etiquetas.js` | Título, cantante y género de un archivo |

Datos guardados en la tele: `rt_s_<modo>_<casilla>` (partidas), `rt_rec` (récords), `rt_fam` y `rt_f_<id>` (jugadores y fotos), `rt_vps` (enlace). Los del Party empiezan por `pf3_`: no tocarlos.

## Cuidado con la tele vieja
El navegador de Android TV puede ser antiguo. No usar `?.`, `??`, `gap` en flex ni `inset`.

## El karaoke por dentro
```
Móvil ──https──► servidor de salas (página del micrófono y presentación)
  └────────── wifi de casa, directo ──────────► tele (música, letra, notas y puntos)
Servidor de canciones: separa la voz ─► coloca cada palabra ─► saca las notas ─► la tele lo descarga
```
- El navegador solo deja usar el micrófono en páginas seguras, y la tele no lo es. Por eso el móvil abre la página del servidor (`servidor-karaoke/salas.js`) y desde ahí se conecta directamente con la tele (WebRTC). Si no puede, los números pasan por el servidor.
- **La voz no sale del móvil.** `movil/oido.js` calcula la nota 50 veces por segundo y manda nota, volumen y hora exacta. Solo si se enciende «Oír las voces» viaja el sonido, por la wifi, sin guardarse.
- **Puntúa solo la tele**, con `js/juez.js`. Cada nota llega con la hora a la que se cantó, así que da igual lo que tarde la wifi.
- **Tres retrasos**: el reloj común, el del sonido y la imagen de la tele (medidos en Ritmo, aquí solo se leen) y el del micrófono de cada móvil (los pitidos).
- **La música de la tele no puntúa**: en los trozos sin voz el móvil aprende cuánto se cuela y exige cantar por encima.
- **Salas**: código al azar de 12 letras, llave de la tele, 12 móviles como mucho, límites de tamaño, ritmo y conexiones. Caducan a los 15 minutos sin tele. El servidor no guarda nada.
- La dirección del servidor sale del enlace de la carpeta de canciones: no está escrita en la app.

**Preparar una canción** (`servidor-canciones/karaoke.py`, sin internet): separa la voz con un modelo libre, encuentra en la grabación cada palabra de la letra con otro, saca las notas de la voz y comprueba si todo cuadra. El resultado lleva una nota de confianza: 2 puntúa, 1 se canta sin puntos, 0 no se ofrece. La letra la trae antes `carpeta.py` de un catálogo público, enviando solo título, cantante y duración.

| Archivo | Papel |
|---|---|
| `js/tele.js` | Pantallas, modos, sonido, reloj y letra |
| `js/partitura.js` | El pentagrama y las voces |
| `js/juez.js` | Puntos y reparto de frases |
| `js/sala.js` | Conexión de la tele con los móviles |
| `js/bajar.js` | Trae letra, música sin voz y voz |
| `movil/` | La página del micrófono |

Los personajes, escenarios, pitidos y etiquetas son los de Ritmo. Datos: `kr_conf`, `kr_rec`, `kr_bib`, `kr_sala`, `kr_tv`, `kr_orden`, `kr_diag`, `kr_servidor`. En la tele, cada canción añade `.kar` (letra y notas), `.ins` (sin voz) y `.voz`; en total unos 12 MB.

## El bingo por dentro
- La tele manda. Publica el estado (`…/bingo/s`), la biblioteca de cartones (`car`), las caras (`fam`) y lo de cada persona (`p/<id>`). Los móviles solo piden cosas por `h`.
- **Una bola se guarda antes de enseñarla.** `sac` son las sorteadas y `vis` cuántas se han visto. Si la app se cierra entre medias, al volver se repite la animación con la misma bola. Para revisar un cartón solo cuentan las vistas.
- El reloj de la partida (`tic`) no depende del dibujo: un tirón o un fallo del 3D no para ni adelanta nada.
- Las marcas viven en el móvil con un número de versión. Gana la más nueva: así se recuperan tras un corte o una recarga.
- «Esta noche» se calcula siempre de la lista de partidas, no sumando y restando. Por eso deshacer nunca descuadra.
- Datos: `bg_conf`, `bg_gente`, `bg_partida`, `bg_anterior`, `bg_cartones`, `bg_noche`, `bg_fam`, `bg_f_*`, `bg_sala`, `bg_cal`. De los otros juegos solo se leen las caras.
- **Foto de un cartón**: se hace con el selector de archivos, porque sin https el navegador no deja usar la cámara en directo. El móvil endereza la cuadrícula, una red muy pequeña lee cada casilla y se cuadra con las reglas: 5 por fila, cada decena en su columna y de menor a mayor. La foto no sale del móvil.
