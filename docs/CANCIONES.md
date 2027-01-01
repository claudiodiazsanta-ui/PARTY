# Meter canciones

## Desde el móvil (sin nada más)
1. En la tele: Ritmo → **Canciones** → escanea el QR.
2. Escribe el tema (opcional) y elige los archivos. Valen mp3, m4a, wav y vídeos del móvil.
3. Espera al ✅. La canción se queda en la tele.

Mínimo 12 segundos. El resultado indica cuántas notas caen justo sobre un golpe de la música.

## Carpeta del ordenador, a través del VPS
**En el VPS, una vez.** Copia allí la carpeta `servidor-canciones` y ejecuta `sudo bash instalar.sh`. Al acabar muestra un código `familia:…`. Abre en el cortafuegos de Hostinger el puerto TCP que indique.

**En el ordenador, una vez.** Abre `ordenador/sincronizar-mac.command` o `ordenador/sincronizar-windows.bat` y pega el código. Se crea la carpeta de canciones: cada subcarpeta es un tema.

**En la tele, una vez.** Ritmo → Canciones → QR → pega el código en «enlazar».

Desde entonces, lo que entra en la carpeta aparece en la tele, y lo que se quita, se quita. Lo borrado queda 30 días en la papelera del VPS. Si la carpeta aparece vacía de golpe, no se borra nada. Las canciones descargadas funcionan sin internet.

El código es una llave: no lo publiques ni lo subas al repositorio. Las peticiones van firmadas y caducan, pero el audio viaja sin cifrar.
