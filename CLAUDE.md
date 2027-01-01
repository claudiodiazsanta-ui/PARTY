# Juegos en Familia · reglas para cualquier sesión

App de Android TV (Xiaomi Box) con varios juegos. La tele es la pantalla madre y los móviles entran con un QR. Hablar en español, sin jerga.

**Antes de tocar nada, lee `docs/README.md`.** Para un juego nuevo, `docs/HACER-UN-JUEGO-NUEVO.md`.

## Construir, nunca destruir
- Cada juego vive en su carpeta `juegos/<nombre>/` y guarda sus datos con prefijo propio: `pf3_` Party, `rt_` Ritmo, `kr_` Karaoke, `bg_` Bingo.
- Trabajar en un juego no cambia los otros. Después de cada cambio, `git diff --stat` no debe mostrar archivos de otro juego.
- `comun/`, `Hub.java`, `Main.java` e `index.html` los usan todos: solo se amplían, sin cambiar lo que ya hacen, y se prueban **todos** los juegos.
- No se borran juegos, funciones, partidas guardadas ni canciones.

## Seguridad
- `clave.jks` y su contraseña nunca van al repositorio, que es **público**. Tampoco direcciones de servidores, códigos de enlace, datos personales, fotos ni canciones de la familia.
- La app se firma siempre con esa clave. Si no la tienes, pídela: no crees otra, porque la app dejaría de actualizarse.

## App
- Paquete `com.familia.juegos`. Cada versión sube `versionCode`. `tv.apk` va en la raíz.
- Funciona sin internet. Sin motores de juego ni librerías externas sin preguntar. Nada de CDN.
- Navegador antiguo: sin `?.`, `??`, `gap` en flex ni `inset`.
- Todo se maneja con el mando. Foco cian, nunca amarillo.

## Publicar
- Se trabaja en una rama. En `main` solo se publica con permiso de la persona, y con todas las pruebas de `pruebas/` en verde.
- Di siempre qué se ha probado y qué no. Lo simulado no cuenta como probado en la tele.
- Al terminar, actualiza `docs/` (QUE-HAY, HISTORIAL, PRUEBAS).
