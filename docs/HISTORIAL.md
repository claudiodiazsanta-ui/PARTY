# Historial

## 2.4 (versionCode 16)
- El cantante sale del título («Cantante - Título») y no del canal de donde se bajó la canción.
- La pantalla Canciones enseña la dirección para abrirla desde el ordenador.
- Una app preparada en privado puede traer el código de la carpeta puesto y se enlaza sola. Ese código solo lo lee la propia tele.
- Une el bingo y las mejoras del Ritmo, que se hicieron a la vez.

## 2.3 (versionCode 15)
- Tercer juego: **Bingo en Familia**. Ver `QUE-HAY.md`.
- El menú acepta tres juegos en fila. La app guarda también los datos que empiezan por `bg_`. Party y Ritmo no cambian.

## 2.2 (versionCode 14)
- Cinco canciones libres más, de varios géneros: nueve en total.
- Lista alfabética con título, cantante y género, leídos del archivo.
- Carpeta del ordenador por Syncthing. El servidor prepara las canciones y la tele solo descarga.
- Conexión reforzada: reintentos, comprobación de cada descarga y partida sin depender de internet.

## 2.1 (versionCode 13)
- Modos competición y supervivencia; cuatro formas de ganar; «listos» y semáforo.
- Pausa para todos, guardar a mitad de canción, volver sin quien falte.
- 13 escenarios que reaccionan a los toques, público que baila, letras propias, clasificación animada, avisos de racha.
- Foto en el personaje. Carpeta del ordenador sincronizada por el VPS.
- Análisis más fuerte: grabaciones flojas, saturadas, con canales invertidos o con silencios.

## 2.0 (versionCode 12)
Menú de juegos, Ritmo en Familia y servidor dentro de la app. El Party sigue en v25.

## Fallos que enseñaron algo
| Fallo | Lección |
|---|---|
| Al recargar la tele, los móviles seguían con la hora vieja | Identificar cada arranque con un número de sesión |
| Un fallo en un adorno podía congelar la partida | El dibujo va protegido aparte del juego |
| La feria daba error con algunas canciones: una función de dibujo se llamaba igual que el pulso | No repetir nombres entre datos y funciones |
| El velo oscuro de «listos» se quedaba durante la canción | Probar el camino completo, no solo la demostración |
| «Seguir sin esa persona» se volvía a preguntar en cada canción | Lo decidido se guarda con la partida |
| La lista de canciones podía quedarse vieja si se leía dos veces a la vez | Solo vale la última lectura |
| Tras cerrarse y volver la tele, el primer toque de un móvil podía perderse unos segundos | Quien ya estaba apuntado se acepta sin volver a presentarse |
| El botón «Sacar bola» del móvil podía quedarse apagado en manual | Avisar a los móviles cuando cambia lo que se puede hacer, no solo cuando sale una bola |
| La última decena (81 a 89 y 90) tiene otro tamaño y el generador podía pedir más números de los que hay | Comprobar cada columna con todos los tamaños de bombo |
| Un cartón de papel doblado no cuadra con sus cuatro esquinas | El lector prueba también con las columnas curvadas |
| La prueba del servidor tardaba 90 s en acabar | Simular el corte real, no un móvil parado |
