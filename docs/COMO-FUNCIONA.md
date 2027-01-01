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
| `js/juez.js` | Acierto, racha, puntos |
| `js/pista.js` | Dibujo, personajes, público y efectos |
| `js/escenarios.js` | Los 13 escenarios |
| `js/analizar.js`, `mapa.js`, `trabajador.js` | De la canción a las notas |
| `js/subir.js`, `sincro.js` | Canciones desde el móvil y desde el servidor |
| `js/etiquetas.js` | Título, cantante y género de un archivo |

Datos guardados en la tele: `rt_s_<modo>_<casilla>` (partidas), `rt_rec` (récords), `rt_fam` y `rt_f_<id>` (jugadores y fotos), `rt_vps` (enlace). Los del Party empiezan por `pf3_`: no tocarlos.

## Cuidado con la tele vieja
El navegador de Android TV puede ser antiguo. No usar `?.`, `??`, `gap` en flex ni `inset`.

## El bingo por dentro
- La tele manda. Publica el estado (`…/bingo/s`), la biblioteca de cartones (`car`), las caras (`fam`) y lo de cada persona (`p/<id>`). Los móviles solo piden cosas por `h`.
- **Una bola se guarda antes de enseñarla.** `sac` son las sorteadas y `vis` cuántas se han visto. Si la app se cierra entre medias, al volver se repite la animación con la misma bola. Para revisar un cartón solo cuentan las vistas.
- El reloj de la partida (`tic`) no depende del dibujo: un tirón o un fallo del 3D no para ni adelanta nada.
- Las marcas viven en el móvil con un número de versión. Gana la más nueva: así se recuperan tras un corte o una recarga.
- «Esta noche» se calcula siempre de la lista de partidas, no sumando y restando. Por eso deshacer nunca descuadra.
- Datos: `bg_conf`, `bg_gente`, `bg_partida`, `bg_anterior`, `bg_cartones`, `bg_noche`, `bg_fam`, `bg_f_*`, `bg_sala`, `bg_cal`. De los otros juegos solo se leen las caras.
- **Foto de un cartón**: se hace con el selector de archivos, porque sin https el navegador no deja usar la cámara en directo. El móvil endereza la cuadrícula, una red muy pequeña lee cada casilla y se cuadra con las reglas: 5 por fila, cada decena en su columna y de menor a mayor. La foto no sale del móvil.
