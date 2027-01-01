#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Juegos de la familia: web + salas en tiempo real + partidas guardadas.
Solo usa la biblioteca estándar de Python (3.7 o superior): no hay que instalar nada más.
Uso: servidor.py [puerto] [carpeta_juegos] [carpeta_datos]"""
import asyncio, base64, gzip, hashlib, html, json, mimetypes, os, re, signal, struct, sys, time
from urllib.parse import unquote

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
GAMES = os.path.realpath(sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'juegos'))
DATA = os.path.realpath(sys.argv[3] if len(sys.argv) > 3 else os.path.join(HERE, 'datos'))
WEB = os.path.join(HERE, 'web')
HOST = os.environ.get('ESCUCHA', '0.0.0.0')
MAX_BODY, MAX_CONN, MAX_SAVES, KEEP = 300_000, 300, 60, 30 * 86400
NAMES = {'party': ('🎉', 'Party Familiar'), 'domino': ('🁫', 'FamiDominó'), 'bonpaspoly': ('🏘️', 'BonPasPoly')}
for d in (GAMES, DATA, os.path.join(DATA, 'partidas')):
    os.makedirs(d, exist_ok=True)

# ------------------------------------------------------------------ utilidades
def write_file(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(data)
    os.replace(tmp, path)

def read_json(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default

def games():
    out = []
    for n in sorted(os.listdir(GAMES)):
        if n[0] in '._' or not os.path.isfile(os.path.join(GAMES, n, 'index.html')):
            continue
        ic, title = NAMES.get(n.lower(), ('🎲', None))
        if not title:
            with open(os.path.join(GAMES, n, 'index.html'), encoding='utf-8', errors='replace') as f:
                m = re.search(r'<title>(.*?)</title>', f.read(20000), re.S | re.I)
            title = html.unescape(m.group(1)).strip()[:40] if m else n
        out.append((n, ic, title))
    out.sort(key=lambda g: g[0].lower() != 'party')
    return out

def portal():
    cards = ''.join('<a class="g" href="%s/"><b>%s</b><span>%s</span></a>' % (html.escape(n, True), ic, html.escape(t)) for n, ic, t in games())
    apk = '<p>📺 <b>Instalar en la tele:</b> <a href="tv.apk">descargar la app (tv.apk)</a></p>' if os.path.isfile(os.path.join(WEB, 'tv.apk')) else ''
    return ('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="robots" content="noindex"><title>Juegos de la familia</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#1b1236;color:#fff;'
            'font-family:system-ui,Roboto,sans-serif;text-align:center;padding:6vh 5vw}h1{font-size:clamp(28px,6vh,60px);margin:0 0 4vh}.l{display:flex;flex-wrap:wrap;gap:22px;justify-content:center}'
            '.g{width:260px;max-width:44vw;padding:28px 10px;border-radius:24px;background:#3a2c75;color:#fff;text-decoration:none;font-weight:800;font-size:22px}.g b{display:block;font-size:76px;line-height:1.25}'
            'p{margin-top:5vh;opacity:.85}a{color:#ffd23f}</style></head><body><h1>🎲 Juegos de la familia</h1><div class="l">' + cards + '</div>' + apk + '</body></html>')

# lo que el servidor añade a cada juego: dirección de las salas y control con el mando
INJ = ("<script>(function(){var r=new URL('%s',location.href);window.FAMILIA={ws:(r.protocol==='https:'?'wss://':'ws://')+r.host+r.pathname+'mqtt',api:r.href.split(/[?#]/)[0]+'api/'}})()</script>")

def inject(text, up):
    tag = INJ % up
    if 'window.TVNAV' not in text:
        tag += '<script src="%stvnav.js"></script>' % up
    m = re.search(r'<head[^>]*>', text, re.I)
    return text[:m.end()] + tag + text[m.end():] if m else tag + text

CACHE = {}
def load(path, up=None):
    st = os.stat(path)
    key = (path, st.st_mtime_ns, st.st_size, up)
    if key in CACHE:
        return CACHE[key]
    with open(path, 'rb') as f:
        data = f.read()
    ct = 'application/vnd.android.package-archive' if path.endswith('.apk') else mimetypes.guess_type(path)[0] or 'application/octet-stream'
    if ct == 'text/html' and up is not None:
        data = inject(data.decode('utf-8', 'replace'), up).encode()
    if ct.startswith('text/') or 'javascript' in ct or ct == 'application/json':
        ct += '; charset=utf-8'
    zipped = gzip.compress(data, 6) if ('charset' in ct or 'svg' in ct) and len(data) > 800 else None
    r = (data, zipped, ct, '"%s"' % hashlib.md5(data).hexdigest()[:16])
    if len(CACHE) > 60:
        CACHE.clear()
    if len(data) < 5_000_000:
        CACHE[key] = r
    return r

# ------------------------------------------------------------------ partidas guardadas
def save_path(gid):
    return os.path.join(DATA, 'partidas', gid + '.json')

def summary(x):
    G = x['G']
    t = G['teams']
    txt = ' · '.join('%s %s 🏆%d' % (str(k.get('e', ''))[:4], str(k.get('name', ''))[:16], len(k.get('tro', []))) for k in t[:6])
    return {'txt': txt, 'win': G.get('ph') == 'win', 'room': G.get('room')}

def list_saves():
    out = []
    d = os.path.join(DATA, 'partidas')
    for n in os.listdir(d):
        if not n.endswith('.json'):
            continue
        x = read_json(os.path.join(d, n), None)
        try:
            out.append(dict(summary(x), gid=n[:-5], ts=int(os.path.getmtime(os.path.join(d, n)) * 1000)))
        except Exception:
            pass
    out.sort(key=lambda s: -s['ts'])
    return out

def prune():
    for s in list_saves()[MAX_SAVES:]:
        try:
            os.remove(save_path(s['gid']))
        except OSError:
            pass

def api(method, path, body):
    """devuelve (código, objeto)"""
    if path == 'salud':
        return 200, {'ok': True, 'conectados': len(CLIENTS), 'juegos': [g[0] for g in games()]}
    if path == 'used':
        p = os.path.join(DATA, 'usadas.json')
        if method == 'GET':
            return 200, read_json(p, {})
        if method == 'PUT':
            x = json.loads(body)
            if not isinstance(x, dict) or not all(isinstance(v, list) for v in x.values()):
                return 400, {}
            write_file(p, json.dumps(x))
            return 200, {'ok': True}
    if path == 'saves' and method == 'GET':
        return 200, list_saves()
    m = re.fullmatch(r'saves/([a-z0-9]{3,24})', path)
    if m:
        p = save_path(m.group(1))
        if method == 'GET':
            x = read_json(p, None)
            return (200, x) if x else (404, {})
        if method == 'PUT':
            x = json.loads(body)
            summary(x)
            new = not os.path.exists(p)
            write_file(p, json.dumps(x, ensure_ascii=False))
            if new:
                prune()
            return 200, {'ok': True}
    return 404, {}

# ------------------------------------------------------------------ salas (MQTT 3.1.1 mínimo sobre WebSocket)
CLIENTS = set()
SUBS = {}
RET_FILE = os.path.join(DATA, 'salas.json')
RETAIN = {k: v for k, v in read_json(RET_FILE, {}).items() if time.time() - v[1] < KEEP}
dirty = False

def pkt(h, body):
    n, o = len(body), bytearray([h])
    while True:
        d = n % 128
        n //= 128
        o.append(d | 128 if n else d)
        if not n:
            break
    return bytes(o) + body

def frame(data, op=2):
    n = len(data)
    h = bytes([0x80 | op])
    h += bytes([n]) if n < 126 else bytes([126]) + struct.pack('>H', n) if n < 65536 else bytes([127]) + struct.pack('>Q', n)
    return h + data

class Client:
    def __init__(self, r, w):
        self.r, self.w, self.subs, self.buf = r, w, set(), b''

    def send(self, data, op=2):
        try:
            if self.w.transport.get_write_buffer_size() > 2_000_000:   # móvil colgado: se corta y ya reconectará
                self.w.transport.abort()
                return
            self.w.write(frame(data, op))
        except Exception:
            pass

    async def run(self):
        msg = b''
        while True:
            a, b = await asyncio.wait_for(self.r.readexactly(2), 90)
            op, n = a & 15, b & 127
            if n == 126:
                n = struct.unpack('>H', await self.r.readexactly(2))[0]
            elif n == 127:
                n = struct.unpack('>Q', await self.r.readexactly(8))[0]
            if n > MAX_BODY or not b & 128 or len(msg) + n > MAX_BODY:
                return
            mask = await self.r.readexactly(4)
            raw = await self.r.readexactly(n)
            if n:
                k = (mask * (n // 4 + 1))[:n]
                raw = (int.from_bytes(raw, 'big') ^ int.from_bytes(k, 'big')).to_bytes(n, 'big')
            if op == 8:
                self.send(b'', 8)
                return
            if op == 9:
                self.send(raw, 10)
                continue
            if op == 10:
                continue
            msg += raw
            if a & 128:
                self.buf += msg
                msg = b''
                if len(self.buf) > 2 * MAX_BODY or not self.parse():
                    return
            await self.w.drain()

    def parse(self):
        while True:
            b = self.buf
            n, m, i = 0, 1, 1
            while True:
                if i >= len(b):
                    return True
                x = b[i]
                i += 1
                n += (x & 127) * m
                m *= 128
                if not x & 128:
                    break
                if i > 4:
                    return False
            if len(b) < i + n:
                return True
            self.buf = b[i + n:]
            if not self.handle(b[0], b[i:i + n]):
                return False

    def handle(self, h, b):
        global dirty
        t = h >> 4
        if t == 1:
            self.send(pkt(0x20, b'\0\0'))
        elif t == 3:
            n = b[0] << 8 | b[1]
            topic, off = b[2:2 + n].decode('utf-8', 'replace'), 2 + n + (2 if h >> 1 & 3 else 0)
            pay = b[off:]
            if not re.fullmatch(r'pfam1/[A-Z0-9]{6}/[A-Za-z0-9/]{1,60}', topic):
                return True
            if h & 1:
                if pay:
                    RETAIN[topic] = [pay.decode('utf-8', 'replace'), time.time()]
                    if len(RETAIN) > 300:
                        RETAIN.pop(min(RETAIN, key=lambda k: RETAIN[k][1]))
                else:
                    RETAIN.pop(topic, None)
                dirty = True
            tb = topic.encode()
            out = pkt(0x30, struct.pack('>H', len(tb)) + tb + pay)
            for c in list(SUBS.get(topic, ())):
                c.send(out)
        elif t == 8:
            i, codes, new = 2, b'', []
            while i + 2 <= len(b) and len(self.subs) < 40:
                n = b[i] << 8 | b[i + 1]
                topic = b[i + 2:i + 2 + n].decode('utf-8', 'replace')
                i += 3 + n
                codes += b'\0'
                self.subs.add(topic)
                SUBS.setdefault(topic, set()).add(self)
                new.append(topic)
            self.send(pkt(0x90, b[:2] + codes))
            for topic in new:
                if topic in RETAIN:
                    tb = topic.encode()
                    self.send(pkt(0x31, struct.pack('>H', len(tb)) + tb + RETAIN[topic][0].encode()))
        elif t == 12:
            self.send(pkt(0xD0, b''))
        elif t == 14:
            return False
        return True

    def close(self):
        CLIENTS.discard(self)
        for s in self.subs:
            g = SUBS.get(s)
            if g:
                g.discard(self)
                if not g:
                    SUBS.pop(s, None)

async def saver():
    global dirty
    while True:
        await asyncio.sleep(3)
        if dirty:
            dirty = False
            try:
                write_file(RET_FILE, json.dumps(RETAIN))
            except OSError as e:
                print('No se pudo guardar:', e, flush=True)

# ------------------------------------------------------------------ HTTP
async def handle(r, w):
    try:
        while True:
            head = await asyncio.wait_for(r.readuntil(b'\r\n\r\n'), 30)
            lines = head.decode('latin-1').split('\r\n')
            method, target, _ = lines[0].split(' ', 2)
            hd = {}
            for ln in lines[1:]:
                if ':' in ln:
                    k, v = ln.split(':', 1)
                    hd[k.strip().lower()] = v.strip()
            path = unquote(target.split('?')[0])
            if hd.get('upgrade', '').lower() == 'websocket' and path.endswith('/mqtt'):
                if len(CLIENTS) >= MAX_CONN or 'sec-websocket-key' not in hd:
                    w.write(b'HTTP/1.1 503 Lleno\r\nConnection: close\r\n\r\n')
                    return
                acc = base64.b64encode(hashlib.sha1((hd['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
                w.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n%s\r\n' % (acc, 'Sec-WebSocket-Protocol: mqtt\r\n' if 'mqtt' in hd.get('sec-websocket-protocol', '') else '')).encode())
                c = Client(r, w)
                CLIENTS.add(c)
                try:
                    await c.run()
                finally:
                    c.close()
                return
            n = int(hd.get('content-length', 0) or 0)
            if n < 0 or n > MAX_BODY:
                w.write(b'HTTP/1.1 413 Demasiado grande\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
                return
            body = await asyncio.wait_for(r.readexactly(n), 20) if n else b''
            keep = hd.get('connection', '').lower() != 'close'
            await respond(w, method, path, hd, body, keep)
            if not keep:
                return
    except (asyncio.IncompleteReadError, asyncio.TimeoutError, asyncio.LimitOverrunError, ConnectionError, ValueError, IndexError):
        pass
    except Exception as e:
        print('Error:', repr(e), flush=True)
    finally:
        try:
            w.close()
        except Exception:
            pass

async def respond(w, method, path, hd, body, keep):
    code, data, ct, extra = 404, 'No encontrado'.encode(), 'text/plain; charset=utf-8', ''
    rel = path.lstrip('/')
    if rel.startswith('api/'):
        try:
            code, obj = api(method, rel[4:], body)
        except Exception:
            code, obj = 400, {}
        data, ct, extra = json.dumps(obj, ensure_ascii=False).encode(), 'application/json; charset=utf-8', 'Cache-Control: no-store\r\n'
    elif method not in ('GET', 'HEAD'):
        code = 405
    elif rel in ('', 'index.html'):
        code, data, ct, extra = 200, inject(portal(), './').encode(), 'text/html; charset=utf-8', 'Cache-Control: no-cache\r\n'
    else:
        full = None
        if '/' not in rel and os.path.isfile(os.path.join(WEB, rel)):
            full, up = os.path.join(WEB, rel), None
        else:
            full = os.path.realpath(os.path.join(GAMES, rel))
            up = '../' * rel.count('/')
            if not (full + os.sep).startswith(GAMES + os.sep) or any(p.startswith('.') for p in rel.split('/')):
                full = None
            elif os.path.isdir(full):
                if not path.endswith('/'):
                    code, data, extra = 301, b'', 'Location: %s/\r\n' % rel.rsplit('/', 1)[-1]
                    full = None
                else:
                    full = os.path.join(full, 'index.html')
        if full and os.path.isfile(full):
            data, zipped, ct, tag = load(full, up)
            code, extra = 200, 'Cache-Control: no-cache\r\nETag: %s\r\n' % tag
            if hd.get('if-none-match') == tag:
                code, data = 304, b''
            elif zipped and 'gzip' in hd.get('accept-encoding', ''):
                data = zipped
                extra += 'Content-Encoding: gzip\r\nVary: Accept-Encoding\r\n'
    names = {200: 'OK', 301: 'Moved', 304: 'Not Modified', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed'}
    w.write(('HTTP/1.1 %d %s\r\nContent-Type: %s\r\nContent-Length: %d\r\nX-Content-Type-Options: nosniff\r\nConnection: %s\r\n%s\r\n' % (code, names.get(code, ''), ct, len(data), 'keep-alive' if keep else 'close', extra)).encode())
    if method != 'HEAD':
        w.write(data)
    await w.drain()

async def main():
    srv = await asyncio.start_server(handle, HOST, PORT, limit=65536)
    asyncio.ensure_future(saver())
    print('Juegos de la familia en el puerto %d · juegos: %s' % (PORT, ', '.join(g[0] for g in games()) or 'ninguno'), flush=True)
    async with srv:
        await srv.serve_forever()

def bye(*_):
    raise KeyboardInterrupt

if __name__ == '__main__':
    signal.signal(signal.SIGTERM, bye)
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
    finally:
        if dirty:
            write_file(RET_FILE, json.dumps(RETAIN))
