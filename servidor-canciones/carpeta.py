#!/usr/bin/env python3
"""Sirve a la tele las canciones de una carpeta que llega por Syncthing. Solo lee: nunca escribe en la carpeta.
Solo biblioteca estándar. Entorno: CARPETA, PUERTO, CLAVE, DIRECCION (pública, https://…), INDICE (archivo de huellas).
Escucha en 127.0.0.1; delante va nginx con https. Mismo protocolo firmado que canciones.py, así la tele usa el mismo código.
La página del código solo se entrega si nginx añade «X-Sesion: si», cosa que hace después de comprobar la sesión."""
import base64, hashlib, hmac, html, json, os, re, shutil, sys, threading, time, unicodedata
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

E = os.environ
VERSION = '5'  # la misma que en preparador.js
CARPETA, PUERTO, CLAVE, DIRECCION, INDICE = os.path.realpath(E['CARPETA']), int(E.get('PUERTO', 7140)), E.get('CLAVE', ''), E.get('DIRECCION', ''), E['INDICE']
if len(CLAVE) < 20:
    sys.exit('Falta la clave (20 letras o más)')
MAX_ARCHIVO, MARGEN = 120_000_000, 600
LISTAS = E.get('LISTAS') or os.path.join(os.path.dirname(INDICE), 'listas')
TIPOS = ('.mp3', '.wma', '.opus', '.aiff', '.m4a', '.aac', '.wav', '.ogg', '.flac', '.mp4', '.mov')
CERROJO = threading.Lock()

def carga():
    try:
        with open(INDICE, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}

HUELLAS = carga()
VISTO = {'t': 0, 'si': {}, 'no': []}

def mira():
    """{nombre en base64: (ruta, huella, tamaño)} y lo que no vale, con su motivo. Se repasa como mucho cada 5 segundos."""
    with CERROJO:
        if time.time() - VISTO['t'] < 5:
            return VISTO['si'], VISTO['no']
        si, no, vivas = {}, [], {}
        for d, ds, fs in os.walk(CARPETA):                          # no sigue enlaces
            ds[:] = sorted(x for x in ds if not x.startswith('.'))  # .stversions, .stfolder
            for f in sorted(fs):
                r = os.path.join(d, f)
                n = unicodedata.normalize('NFC', os.path.relpath(r, CARPETA))
                if f.startswith(('.', '~')) or f.lower() in ('desktop.ini', 'thumbs.db') or '.sync-conflict-' in f or os.path.islink(r):
                    continue
                try:
                    n.encode('utf-8')
                    s = os.stat(r)
                except (OSError, UnicodeError):
                    continue
                if not f.lower().endswith(TIPOS):
                    no.append((n, 'no es una canción (vale mp3, m4a, wav, ogg, flac o vídeo mp4/mov)'))
                    continue
                k = base64.urlsafe_b64encode(n.encode()).decode().rstrip('=')
                if s.st_size > MAX_ARCHIVO or s.st_size < 1000 or len(k) > 700 or re.search(r'[\x00-\x1f\\]', n):
                    no.append((n, 'pesa más de 120 MB' if s.st_size > MAX_ARCHIVO else 'está vacía' if s.st_size < 1000 else 'el nombre es demasiado largo o raro'))
                    continue
                m = '%d-%d' % (s.st_size, s.st_mtime_ns)
                v = HUELLAS.get(n)
                if not v or v[0] != m:
                    h = hashlib.sha256()
                    try:
                        with open(r, 'rb') as a:
                            for b in iter(lambda: a.read(1 << 20), b''):
                                h.update(b)
                    except OSError:
                        no.append((n, 'no la puedo leer'))
                        continue
                    v = [m, h.hexdigest()]
                v = [v[0], v[1], os.path.relpath(r, CARPETA)]
                vivas[n] = v
                si[k] = (r, v[1], s.st_size)
        if vivas != HUELLAS:
            HUELLAS.clear()
            HUELLAS.update(vivas)
            try:
                with open(INDICE + '.tmp', 'w', encoding='utf-8') as f:
                    json.dump(HUELLAS, f)
                os.replace(INDICE + '.tmp', INDICE)
            except OSError:
                pass
        VISTO.update(t=time.time(), si=si, no=no)
        return si, no

def estado(k, v):
    """Cómo va esa canción: preparada por preparador.js, en espera o imposible."""
    n = base64.urlsafe_b64decode(k + '=' * (-len(k) % 4)).decode()
    i = hashlib.sha256(('%s\n%s\n%s' % (VERSION, v[1], n)).encode()).hexdigest()[:40]
    try:
        with open(os.path.join(LISTAS, 'revisiones.json'), encoding='utf-8') as f:
            j = json.load(f).get(i, '')
        if re.fullmatch('[0-9a-f]{40}', j) and os.path.exists(os.path.join(LISTAS, j + '.json')):
            i = j
    except (OSError, ValueError):
        pass
    p, r = os.path.join(LISTAS, i), {'k': k, 'n': n, 'id': i, 'h': v[1]}
    if os.path.exists(p + '.json'):
        return dict(r, e='lista')
    try:
        with open(p + '.mal', encoding='utf-8') as f:
            return dict(r, e='mal', m=f.read(200))
    except OSError:
        return dict(r, e='espera' if trabaja() else 'parado')

def trabaja():
    try:
        return time.time() - os.stat(os.path.join(LISTAS, 'latido')).st_mtime < 1800
    except OSError:
        return False

def vigila():
    while True:
        try:
            mira()
        except Exception as x:
            print('No puedo mirar la carpeta:', x, flush=True)
        time.sleep(6)

def pagina(nonce):
    si, no = mira()
    es = sorted((estado(k, v) for k, v in si.items()), key=lambda x: x['n'].lower())
    no = no + [(x['n'], x['m']) for x in es if x['e'] == 'mal']
    nom = [('✅ ' if x['e'] == 'lista' else '⏳ preparándose: ') + x['n'] for x in es if x['e'] != 'mal']
    li = lambda x: '<li>' + html.escape(x) + '</li>'
    return ('''<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Canciones del juego</title>
<style nonce="%s">body{font:18px/1.5 system-ui,sans-serif;background:#0b0d2e;color:#fff;max-width:640px;margin:0 auto;padding:20px}textarea{width:100%%;height:90px;font:16px monospace;border-radius:12px;padding:12px;box-sizing:border-box}button{font:700 19px system-ui;width:100%%;padding:14px;border:0;border-radius:12px;background:#19d3ff;color:#06122e;margin:10px 0}li{overflow-wrap:anywhere}.m{color:#ffb3b3}</style>
<h1>🎵 Canciones del juego</h1><p>Copia este código y pégalo una sola vez en la página <b>Canciones</b> del juego (la del QR de la tele). Es la llave de la carpeta: no lo compartas.</p>
<textarea id="c" readonly>%s</textarea><button id="b">Copiar el código</button>
<h2>En la carpeta: %d</h2><ul>%s</ul>%s
<script nonce="%s">document.getElementById('b').onclick=function(){var c=document.getElementById('c'),b=this;c.select();var ok=function(){b.textContent='✅ Copiado'};if(navigator.clipboard)navigator.clipboard.writeText(c.value).then(ok);else{document.execCommand('copy');ok()}}</script></html>'''
        % (nonce, html.escape('familia:%s:%s' % (DIRECCION.rstrip('/'), CLAVE)), len(nom), ''.join(map(li, nom)) or '<li>Todavía no ha llegado ninguna</li>',
           '<h2>No se pueden usar</h2><ul class="m">' + ''.join(li('%s: %s' % x) for x in no[:50]) + '</ul>' if no else '', nonce)).encode()

class H(BaseHTTPRequestHandler):
    protocol_version, timeout = 'HTTP/1.1', 60
    server_version, sys_version = 'canciones', ''

    def log_message(self, *a):
        pass

    def cabecera(self, codigo, tipo, n, mas=()):
        self.send_response(codigo)
        for k, v in (('Content-Type', tipo), ('Content-Length', str(n)), ('Access-Control-Allow-Origin', '*'), ('Access-Control-Allow-Headers', 'X-Hora, X-Firma'),
                     ('Access-Control-Allow-Methods', 'GET'), ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'), *mas):
            self.send_header(k, v)
        self.end_headers()

    def di(self, codigo, cuerpo=b'', tipo='text/plain; charset=utf-8', mas=()):
        self.cabecera(codigo, tipo, len(cuerpo), mas)
        self.wfile.write(cuerpo)

    def firmado(self):
        t, f = self.headers.get('X-Hora', ''), self.headers.get('X-Firma', '')
        if not re.fullmatch(r'\d{9,11}', t) or abs(time.time() - int(t)) > MARGEN:
            return False
        bien = hmac.new(CLAVE.encode(), ('GET\n%s\n%s\n' % (self.path, t)).encode('utf-8', 'replace'), hashlib.sha256).hexdigest()
        return hmac.compare_digest(bien.encode(), f.lower().encode('utf-8', 'replace'))

    def do_OPTIONS(self):
        self.di(204)

    def do_GET(self):
        if self.path == '/hora':
            return self.di(200, str(int(time.time())).encode())
        if self.path == '/codigo' and self.headers.get('X-Sesion') == 'si':
            n = base64.b64encode(os.urandom(12)).decode()
            return self.di(200, pagina(n), 'text/html; charset=utf-8', (('Content-Security-Policy', "default-src 'none'; style-src 'nonce-%s'; script-src 'nonce-%s'; frame-ancestors 'none'; base-uri 'none'" % (n, n)),
                                                                     ('Referrer-Policy', 'no-referrer')))
        if not self.firmado():
            return self.di(403, 'Clave incorrecta'.encode())
        si, _ = mira()
        if self.path == '/lista':
            return self.di(200, ''.join('%s %s %d\n' % (k, v[1], v[2]) for k, v in sorted(si.items())).encode())
        if self.path == '/preparadas':
            return self.di(200, json.dumps([estado(k, v) for k, v in sorted(si.items())]).encode(), 'application/json')
        v = si.get(self.path[3:]) if self.path.startswith('/a/') else None
        m = re.fullmatch(r'/p/([0-9a-f]{40}\.(?:json|mp3))', self.path)
        if m:
            v = (os.path.join(LISTAS, m.group(1)),)
        try:
            f = open(v[0], 'rb') if v else None
        except OSError:
            f = None
        if not f:
            return self.di(404, b'No existe')
        with f:
            self.cabecera(200, 'application/octet-stream', os.fstat(f.fileno()).st_size)
            shutil.copyfileobj(f, self.wfile, 65536)

class S(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, q, a):
        pass

if __name__ == '__main__':
    print('Carpeta de canciones en el puerto', PUERTO, flush=True)
    threading.Thread(target=vigila, daemon=True).start()
    S(('127.0.0.1', PUERTO), H).serve_forever()
