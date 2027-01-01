# Meter canciones

Salen todas juntas, en orden alfabético, con título, cantante y género. En la lista se puede ordenar por título, cantante o género, y ver solo un género.

**De dónde salen esos datos:** de las etiquetas del archivo. Si no tiene, del nombre `Cantante - Título.mp3`. Si la canción está en una subcarpeta, el nombre de la subcarpeta es su género.

Valen mp3, m4a, wav, ogg, flac, wma y vídeos mp4 o mov, de 12 segundos a 10 minutos y hasta 120 MB.

## Desde el ordenador (lo normal)

```
Carpeta del PC → Syncthing → servidor → un trabajador la prepara → la tele la descarga → se juega sin internet
```

1. Copia la canción en la carpeta «Canciones del juego».
2. El servidor la deja lista en segundos: volumen igualado, datos y notas de los cuatro niveles.
3. La tele la descarga entera. Mira cada 5 minutos, al abrir el juego y con el botón «Mirar la carpeta del ordenador».

La partida nunca depende de internet: la canción ya está en la tele. Lo que se quita de la carpeta se quita de la tele; con la carpeta vacía no se borra nada.

**Piezas** (en `servidor-canciones/`): `carpeta.py` entrega las canciones, con peticiones firmadas y solo lectura; `preparador.js` las prepara con el mismo analizador del juego. Necesitan delante un servidor web con https. El código de enlace es una llave: no se publica.

**Enlazar sin escribir nada:** `ENLACE=enlace.txt SALIDA=otra.apk` en `app-tele/compilar.sh` fabrica una app con el código puesto. Es privada: no se sube al repositorio. Al instalar después la pública encima, el enlace se conserva.

## Para el karaoke
Las mismas canciones sirven, sin hacer nada más. Con `KARAOKE=1`, `carpeta.py` busca la letra y el trabajador `karaoke.py --vigila` prepara cada canción. Tarda bastante (del orden de 10 a 30 minutos por canción, según el servidor) porque va despacio a propósito. La lista del karaoke dice cuántas faltan.

Necesita `numpy` y `onnxruntime` y dos modelos: `SEPARA` (`UVR-MDX-NET-Inst_HQ_3.onnx`, proyecto Ultimate Vocal Remover) y `AJUSTA` (`mms-300m-1130-forced-aligner`, versión reducida). Este segundo tiene licencia solo para uso no comercial: si algún día se vende la app hay que cambiarlo.

Las letras y las canciones son de sus autores: se quedan en vuestro servidor y en vuestra tele, nunca en el repositorio.

## Desde el móvil
En la tele: Ritmo → **Canciones** → QR → elige los archivos → espera al ✅.

## Sin Syncthing
`instalar.sh`, `canciones.py` y los programas de `ordenador/` hacen lo mismo con su propio puerto. Es la alternativa para quien no tenga Syncthing.

## Canciones de prueba
Desde la 2.5 la app no lleva canciones: solo salen las de la familia. Las nueve libres de antes (cuatro propias y cinco de Kevin MacLeod, CC BY 4.0) están en `pruebas/canciones/` y solo las usan las pruebas. Créditos en `pruebas/canciones/CREDITOS.md`.

## Notas de mantener (desde la 2.6)
`voz.py` separa la voz con un modelo libre (`UVR_MDXNET_9482.onnx`, proyecto Ultimate Vocal Remover) y apunta en qué segundos se canta y qué notas se mantienen. Solo guarda esos números, en `voz/` junto al índice, por el sonido exacto de la canción. Todo ocurre en el propio servidor. Necesita un python con `numpy` y `onnxruntime`, y las variables `VOZ` y `MODELO` en `preparador.js`; sin ellas la canción se prepara igual, con las notas largas de los instrumentos. Tarda unos minutos por canción nueva.

Se probó a usar letras sincronizadas de internet: en varias canciones iban hasta tres segundos desplazadas, así que se mide la voz directamente.

## Carátulas y nombres
`carpeta.py` busca cada canción nueva y guarda `fichas.json` y `caratulas/` junto a su índice. Las que no encuentra se vuelven a mirar a la semana. Lo escrito a mano en `correcciones.json` manda siempre. Se apaga con `CARATULAS=0`.
