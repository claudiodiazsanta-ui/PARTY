# PROMPT · Bingo en Familia

Quiero añadir un tercer juego, **Bingo en Familia**, a mi app de Android TV. Ya tiene dos: **Party Familiar** y **Ritmo en Familia**. Jugamos al bingo con cartones de verdad, pero se nos ha roto el bombo: la tele será el bombo.

## Antes de empezar
1. El repositorio es `claudiodiazsanta-ui/PARTY`. Lee `CLAUDE.md` y `docs/README.md`, y de ahí `HACER-UN-JUEGO-NUEVO.md` y `COMO-FUNCIONA.md`.
2. **Todo el código actual está en la rama `main` del repositorio.** Parte siempre de ahí: no uses copias ni zips antiguos.
   Te adjunto `clave-de-la-app.zip`, que solo lleva `clave.jks` y `contrasena.txt`, para firmar la app. Descomprímelo **fuera del repositorio**. No los subas nunca a GitHub ni los muestres. Se usan así: `CLAVE=… CLAVE_PASS=… bash app-tele/compilar.sh`.
3. Enséñame un plan corto y pregúntame solo lo imprescindible. Después trabaja por fases y enséñame capturas.

Hablo español y no soy técnico. Dame pasos exactos y sin jerga.

## Regla principal: construir, nunca destruir
- El bingo va en `juegos/bingo/`, con sus datos guardados con el prefijo `bg_`, y una entrada nueva en `juegos.json`.
- No cambies ningún archivo de `juegos/party/` ni de `juegos/ritmo/`.
- Lo compartido (`comun/`, `Hub.java`, `Main.java`, `index.html`) solo se amplía. Si lo tocas, prueba los tres juegos.
- El menú pasa a tener tres juegos: comprueba que se ve y se maneja bien con el mando.
- Reutiliza lo que ya hay: conexión con los móviles, QR, mando, letras, fotos de los jugadores, pausa y guardado.

- Antes de empezar, apunta qué archivos hay. Al terminar, comprueba que **no falta ninguno**.
- El servidor de las canciones del Ritmo no se toca: el bingo no lo necesita.

## Prioridades
1. Que **todo funcione**: botones, mando, sin pantallas clavadas, móviles y tele de acuerdo.
2. Que sea **bonito**: un bingo clásico en 3D, de calidad de juego a la venta.

## El bombo en 3D
Secuencia de cada bola:
1. El bombo clásico gira con las bolas chocando dentro, con su ruido típico.
2. Cae una bola, rueda por la rampa y se para, con su sonido.
3. La bola crece hacia la cámara con un zoom, gira y enseña el número, muy grande y legible desde el sofá.
4. Pasa al cuadro de números y se queda marcada.

- Hazlo en 3D de verdad, con WebGL propio y ligero, porque la Xiaomi Box tiene poca potencia. Si crees que hace falta una librería, pregúntame antes y explícame por qué.
- Necesita calidad automática: si la tele va justa, baja los detalles sin perder fluidez.
- El número se sortea al azar de verdad, sin repetirse nunca. La animación solo lo enseña.

## Pantalla de la tele
- **Izquierda:** el cuadro con todos los números. Se iluminan al salir y se distingue el último.
- **Centro:** el bombo y la bola.
- **Siempre visible:** últimas 5 bolas, cuántas van y cuántas quedan, si jugamos a línea o a bingo, y los premios.
- **Derecha, opcional:** los jugadores y sus cartones, si han entrado con el móvil.

## Configuración antes de empezar
Todo se recuerda para la próxima vez y tiene valores por defecto, para poder empezar con un solo botón.

| Opción | Valores |
|---|---|
| Bolas | 90, 75, 60, 45 o un número a elegir |
| Ritmo | Automático o manual |
| Lo que tarda en salir la bola | 1, 2, 3 segundos o más |
| Tiempo con el número en pantalla | 3, 5 segundos o lo que elijamos |
| Voz | La tele canta el número, o lo cantamos nosotros |
| Forma de cantar | «Cuarenta y cinco» o «cuarenta y cinco, cuatro, cinco» |
| Efectos y música | Sí o no por separado, con volumen |
| Se juega a | Línea y bingo, solo bingo, u otros premios opcionales |
| Dinero | Con o sin, precio del cartón y premios |
| Cartones en pantalla | Sí o no |

- **Automático:** saca bolas solo. Se puede **parar en cualquier momento** y seguir.
- **Manual:** cantamos la bola y pulsamos el botón para que siga, desde la tele o desde un móvil.
- **La voz** tiene que sonar sin internet. La voz del propio aparato puede no existir en la Xiaomi Box, así que lleva los números ya grabados en la app, en español y con licencia libre.

## Cantar línea y bingo
Un botón grande en la tele, y también en los móviles: **«¡Han cantado línea!»**. Cuando ya ha salido la línea, pasa a ser **«¡Han cantado bingo!»**.

1. Al pulsarlo, el bombo **se para al momento**, también en automático.
2. Se elige quién ha cantado, si hay jugadores dados de alta.
3. Una persona repasa el cartón, con los números que han salido bien grandes en la tele.
4. Dos botones: **Correcto** o **No es correcto**.
   - **Línea correcta:** celebración y «¡Vamos para bingo!».
   - **Bingo correcto:** gran celebración y después «¿Acabar la partida? Sí / No». Si decimos que no, se sigue por donde iba.
   - **No es correcto:** se sigue jugando sin perder nada.

**El sistema nunca canta línea ni bingo por su cuenta.** Si un cartón está en la app, se ve marcado que tiene la línea o el bingo, pero lo tiene que cantar la persona. Al repasar, la app sí puede confirmar si ese cartón es correcto.

Contempla que canten dos a la vez (el premio se reparte), deshacer una validación por error y que salgan todas las bolas.

## Jugadores y cartones (todo opcional)
Se puede jugar **solo con cartones de papel y la tele, sin ningún móvil**. Quien quiera, entra con el QR, pone su nombre y su foto o emoticono, y elige:

1. **Solo papel:** aparece como jugador e indica cuántos cartones tiene.
2. **Cartón virtual:** la app le da uno o varios, al azar y sin repetir entre jugadores.
3. **Copia de mi cartón de papel:** lo pasa a la app.
   - **Con foto:** hace la foto con el móvil, la app intenta leer los números y la persona los revisa y corrige **siempre** antes de aceptar.
   - **A mano:** toca los números en una cuadrícula.
   - El cartón **se guarda con un nombre** («Cartón rojo 12») y sirve para otros días sin repetirlo.

Cada uno marca su cartón tocando en su móvil, con opción de marcado automático. Si se equivoca, puede desmarcar. El cartón se ve en la tele si está activado.

Ten en cuenta que la página la sirve la tele por la wifi sin https. El navegador no deja usar la cámara en directo, pero sí el botón de hacer o elegir una foto. Si leer la foto sin internet no es fiable, dímelo con pruebas y deja la entrada a mano muy rápida.

Pregúntame cómo son nuestros cartones y pídeme una foto, sobre todo los de 60 y 45 bolas, antes de decidir su formato.

## Dinero
- Precio por cartón: 20 céntimos, 50 céntimos u otro.
- Recaudación = cartones en juego × precio. Los cartones se cuentan por jugador, o se escribe el total si jugamos sin móviles.
- La app propone el reparto entre línea y bingo. Busca el que se suele usar y explícamelo, pero en casa se reparte **todo**, sin comisión.
- Podemos subir o bajar los porcentajes o escribir los premios a mano. Avisa si no cuadran con lo recaudado.
- Calcula en céntimos enteros, sin perder ni inventar ninguno.
- Opcional: lo que lleva ganado cada uno durante la noche.
- Es solo una cuenta para jugar en casa. La app no cobra ni paga nada.

## Que no falle
- Si se apaga la tele o se cierra la app, al volver sigue la misma partida: mismas bolas, mismos cartones y mismos premios.
- Si un móvil se desconecta, la partida sigue, y al volver recupera su cartón.
- Salir y continuar otro día.
- Sin internet, con iPhone y Android a la vez.

## Pruebas antes de publicar
Como las de `pruebas/`, con una tele y varios móviles simulados:
- Miles de sorteos en cada modo: salen todas las bolas, ninguna repetida y sin favoritas.
- Cartones válidos y sin repetir.
- Línea y bingo correctos e incorrectos, dos ganadores a la vez, deshacer, y parar en cualquier instante de la animación.
- Cuentas del dinero con todo tipo de cantidades.
- Cerrar y reabrir en cada momento de la partida.
- Pulsar el mando al azar sin que se quede clavado.
- De 0 a 8 móviles, con cortes de conexión.
- Textos sin cortar en 960×540 y 1920×1080.
- **Todas las pruebas que ya existen**, para confirmar que Party y Ritmo siguen igual.

## Publicar
Cuando el bingo esté terminado y **todas** las pruebas en verde, **te doy permiso para publicarlo directamente en `main`**, sin volver a preguntarme:
1. Sube `versionCode` (el actual está en `app-tele/AndroidManifest.xml`) y pon la versión siguiente.
2. Fabrica `tv.apk` firmado con la misma clave y comprueba que la firma coincide con la de la versión anterior.
3. Actualiza `docs/`: QUE-HAY, HISTORIAL, PRUEBAS, y las piezas nuevas que sirvan para otros juegos.
4. Publica sin borrar nada, y comprueba que el `tv.apk` que se descarga es el nuevo.

Si alguna prueba falla o algo puede afectar a Party o a Ritmo, **no publiques** y cuéntamelo.

Al acabar, dime qué has probado, qué no has podido probar en la tele de verdad y qué tengo que mirar yo.
