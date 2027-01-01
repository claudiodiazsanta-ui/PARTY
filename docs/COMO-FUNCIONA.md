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
4. El retardo del sonido de cada tele se corrige con la calibración.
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
