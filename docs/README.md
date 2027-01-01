# Documentación de Juegos en Familia

| Documento | Para qué |
|---|---|
| [QUE-HAY.md](QUE-HAY.md) | Qué hace hoy cada juego |
| [COMO-FUNCIONA.md](COMO-FUNCIONA.md) | Cómo está hecho por dentro y por qué |
| [HACER-UN-JUEGO-NUEVO.md](HACER-UN-JUEGO-NUEVO.md) | Piezas reutilizables y receta para crear o fusionar juegos |
| [CANCIONES.md](CANCIONES.md) | Cómo meter canciones: móvil, o carpeta del ordenador con el VPS |
| [PRUEBAS.md](PRUEBAS.md) | Qué se comprueba y qué falta por probar en aparatos reales |
| [HISTORIAL.md](HISTORIAL.md) | Versiones, fallos encontrados y lo aprendido |
| [IDEAS.md](IDEAS.md) | Lo que queda por hacer |
| [PROMPT-BINGO.md](PROMPT-BINGO.md) | Encargo del tercer juego, el bingo |
| [../servidor-karaoke/LEEME.md](../servidor-karaoke/LEEME.md) | Servidor de salas del karaoke: qué hace y cómo se instala |
| [../servidor-party/NOTA.md](../servidor-party/NOTA.md) | Servidor antiguo del Party, guardado solo como referencia |

Capturas en `capturas/`.

## Reglas que no cambian

1. `clave.jks` y su contraseña **no se suben nunca**. Sin esa clave no se puede actualizar la app ya instalada: guarda dos copias.
2. El paquete es siempre `com.familia.juegos`; cada versión sube `versionCode`.
3. `tv.apk` va en la raíz del repositorio.
4. En `main` solo se publica con permiso expreso: es lo que usa la familia.
5. El Party no se rompe: sus partidas guardadas tienen que seguir abriéndose.
6. Sin motores de juego, sin librerías de internet: todo va dentro de la app y funciona sin conexión.
7. Ni canciones comerciales ni canciones de la familia en el repositorio.
8. Todo se maneja con el mando; el foco es cian, nunca amarillo.
