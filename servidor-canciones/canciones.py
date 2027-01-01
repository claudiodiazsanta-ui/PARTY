#!/usr/bin/env python3
"""Carpeta de canciones de la familia en el VPS. El ordenador sube, la tele descarga.
Solo biblioteca estándar. Uso: canciones.py puerto carpeta_datos clave
Cada petición va firmada con la clave (HMAC-SHA256): la clave nunca viaja por internet."""
import base64, hashlib, hmac, json, os, re, shutil, sys, threading, time, unicodedata
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PUERTO, DATOS, CLAVE = int(sys.argv[1]), os.path.realpath(sys.argv[2]), os.environ.get('CLAVE') or (sys.argv[3] if len(sys.argv) > 3 else '')
if len(CLAVE) < 20:
    sys.exit('Falta la clave (20 letras o más)')
MUSICA, PAPELERA, INDICE = (os.path.join(DATOS, x) for x in ('musica', 'papelera', 'indice.json'))
MAX_ARCHIVO, MAX_TOTAL, MARGEN = 120_000_000, 5_000_000_000, 600
TIPOS = ('.mp3', '.m4a', '.aac', '.wav', '.ogg', '.flac', '.mp4', '.mov')
CERROJO, PLAZAS = threading.Lock(), threading.BoundedSemaphore(24)
for d in (MUSICA, PAPELERA):
    os.makedirs(d, exist_ok=True)

def indice():
    try:
        with open(INDICE, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}

def guarda(x):
    with open(INDICE + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(x, f)
    os.replace(INDICE + '.tmp', INDICE)

def nombre(b64):
    """Nombre relativo («Tema/cancion.mp3») o None si no es válido. Se guarda en disco con otro nombre, así que nunca se usa como ruta."""
    if not re.fullmatch(r'[A-Za-z0-9_-]{4,700}', b64):
        return None
    try:
        n = base64.urlsafe_b64decode(b64 + '=' * (-len(b64) % 4)).decode('utf-8')
    except ValueError:
        return None
    if re.search(r'[\x00-\x1f\\]', n) or not n.lower().endswith(TIPOS) or any(not p or p.startswith('.') for p in n.split('/')):
        return None
    return n

def disco(b64):
    return os.path.join(MUSICA, hashlib.sha256(b64.encode()).hexdigest()[:32])

class H(BaseHTTPRequestHandler):
    protocol_version, timeout = 'HTTP/1.1', 60
    server_version, sys_version = 'canciones', ''

    def log_message(self, *a):
        pass

    def di(self, codigo, cuerpo=b'', tipo='text/plain; charset=utf-8'):
        self.send_response(codigo)
        self.send_header('Content-Type', tipo)
        self.send_header('Content-Length', str(len(cuerpo)))
        self.cors()
        self.end_headers()
        self.wfile.write(cuerpo)

    def cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'X-Hora, X-Firma, X-Hash')
        self.send_header('Access-Control-Allow-Methods', 'GET')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')

    def firmado(self):
        t, f, h = (self.headers.get(k, '') for k in ('X-Hora', 'X-Firma', 'X-Hash'))
        if not re.fullmatch(r'\d{9,11}', t) or abs(time.time() - int(t)) > MARGEN:
            return False
        bien = hmac.new(CLAVE.encode(), ('%s\n%s\n%s\n%s' % (self.command, self.path, t, h)).encode('utf-8', 'replace'), hashlib.sha256).hexdigest()
        return hmac.compare_digest(bien.encode(), f.lower().encode('utf-8', 'replace'))

    def no(self, codigo, texto):
        self.close_connection = True
        self.di(codigo, texto.encode())

    def do_OPTIONS(self):
        self.di(204)

    def do_GET(self):
        if self.path == '/hora':
            return self.di(200, str(int(time.time())).encode())
        if not self.firmado():
            return self.no(403, 'Clave incorrecta')
        if self.path == '/lista':
            with CERROJO:
                x = indice()
            return self.di(200, ''.join('%s %s %d\n' % (k, v['h'], v['s']) for k, v in sorted(x.items())).encode())
        m = re.fullmatch(r'/a/([A-Za-z0-9_-]+)', self.path)
        if not m or not nombre(m.group(1)):
            return self.no(404, 'No existe')
        try:
            f = open(disco(m.group(1)), 'rb')
        except OSError:
            return self.no(404, 'No existe')
        with f:
            self.send_response(200)
            self.send_header('Content-Type', 'application/octet-stream')
            self.send_header('Content-Length', str(os.fstat(f.fileno()).st_size))
            self.cors()
            self.end_headers()
            shutil.copyfileobj(f, self.wfile, 65536)

    def do_PUT(self):
        m = re.fullmatch(r'/a/([A-Za-z0-9_-]+)', self.path)
        n = self.headers.get('Content-Length', '')
        if not self.firmado():
            return self.no(403, 'Clave incorrecta')
        if not m or not nombre(m.group(1)):
            return self.no(400, 'Nombre no admitido')
        if not n.isdigit() or not 0 < int(n) <= MAX_ARCHIVO:
            return self.no(413, 'Demasiado grande')
        n, k, h = int(n), m.group(1), hashlib.sha256()
        with CERROJO:
            if sum(v['s'] for v in indice().values()) + n > MAX_TOTAL or shutil.disk_usage(DATOS).free < n + 500_000_000:
                return self.no(507, 'No queda sitio')
        t = os.path.join(DATOS, 'sube-%d-%d.tmp' % (threading.get_ident(), time.time_ns()))
        try:
            with open(t, 'wb') as f:
                while n:
                    b = self.rfile.read(min(65536, n))
                    if not b:
                        self.close_connection = True
                        return
                    f.write(b)
                    h.update(b)
                    n -= len(b)
                s = f.tell()
            if h.hexdigest() != self.headers.get('X-Hash', '').lower():
                return self.no(400, 'Ha llegado mal')
            with CERROJO:
                os.replace(t, disco(k))
                x = indice()
                x[k] = {'h': h.hexdigest(), 's': s}
                guarda(x)
        finally:
            if os.path.exists(t):
                os.remove(t)
        self.di(200, b'ok')

    def do_DELETE(self):
        m = re.fullmatch(r'/a/([A-Za-z0-9_-]+)', self.path)
        if not self.firmado():
            return self.no(403, 'Clave incorrecta')
        with CERROJO:
            x = indice()
            if not m or m.group(1) not in x:
                return self.no(404, 'No existe')
            k = m.group(1)
            del x[k]
            guarda(x)
            if os.path.exists(disco(k)):                 # 30 días en la papelera, por si fue sin querer
                d = os.path.join(PAPELERA, '%d-%s' % (time.time(), re.sub(r'[^\w. -]', '_', unicodedata.normalize('NFC', nombre(k) or 'x'))[-80:]))
                shutil.move(disco(k), d)
            for p in os.listdir(PAPELERA):
                if p.split('-')[0].isdigit() and time.time() - int(p.split('-')[0]) > 30 * 86400:
                    os.remove(os.path.join(PAPELERA, p))
        self.di(200, b'ok')

class S(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 32

    def process_request(self, q, a):
        if not PLAZAS.acquire(blocking=False):
            self.shutdown_request(q)
            return
        try:
            super().process_request(q, a)
        except BaseException:
            PLAZAS.release()
            raise

    def process_request_thread(self, q, a):
        try:
            super().process_request_thread(q, a)
        finally:
            PLAZAS.release()

    def handle_error(self, q, a):
        pass

for p in os.listdir(DATOS):
    if p.startswith('sube-') and p.endswith('.tmp'):
        os.remove(os.path.join(DATOS, p))
if __name__ == '__main__':
    print('Canciones en el puerto', PUERTO, flush=True)
    S(('0.0.0.0', PUERTO), H).serve_forever()
