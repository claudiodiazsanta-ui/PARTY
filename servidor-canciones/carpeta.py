#!/usr/bin/env python3
"""Sirve a la tele las canciones de una carpeta que llega por Syncthing. Solo lee: nunca escribe en la carpeta.
Solo biblioteca estándar. Entorno: CARPETA, PUERTO, CLAVE, DIRECCION (pública, https://…), INDICE (archivo de huellas).
Escucha en 127.0.0.1; delante va nginx con https. Mismo protocolo firmado que canciones.py, así la tele usa el mismo código.
La página del código solo se entrega si nginx añade «X-Sesion: si», cosa que hace después de comprobar la sesión."""
import base64, hashlib, hmac, html, json, os, re, shutil, sys, threading, time, unicodedata, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

E = os.environ
VERSION = '7'  # la misma que en preparador.js
CARPETA, PUERTO, CLAVE, DIRECCION, INDICE = os.path.realpath(E['CARPETA']), int(E.get('PUERTO', 7140)), E.get('CLAVE', ''), E.get('DIRECCION', ''), E['INDICE']
if len(CLAVE) < 20:
    sys.exit('Falta la clave (20 letras o más)')
MAX_ARCHIVO, MARGEN = 120_000_000, 600
LISTAS = E.get('LISTAS') or os.path.join(os.path.dirname(INDICE), 'listas')
FICHAS = os.path.join(os.path.dirname(INDICE), 'fichas.json')        # título, cantante, disco y carátula confirmados
GENEROS = os.path.join(os.path.dirname(INDICE), 'generos.json')      # género de cada canción
CARATULAS = os.path.join(os.path.dirname(INDICE), 'caratulas')
LETRAS = os.path.join(os.path.dirname(INDICE), 'letras')               # karaoke: letras con tiempos, según el sonido exacto
KARAOKE = os.path.join(os.path.dirname(INDICE), 'karaoke')             # lo que deja hecho karaoke.py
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
    z = FICHA.get(n) or {}
    if z.get('h') == v[1] and z.get('c'):
        r.update(c=z['c'], d=z.get('disco', ''))
    z = GENERO.get(n) or {}
    if z.get('h') == v[1] and z.get('g'):
        r['g'] = z['g']
    if os.path.exists(p + '.json'):
        return dict(r, e='lista')
    try:
        with open(p + '.mal', encoding='utf-8') as f:
            return dict(r, e='mal', m=f.read(200))
    except OSError:
        return dict(r, e='espera' if trabaja() else 'parado')

# ---- Carátulas: se busca cada canción en el catálogo público de Deezer. Solo se manda el título y el cantante, y solo se acepta si los dos coinciden.
def lee(ruta):
    try:
        with open(ruta, encoding='utf-8') as f:
            x = json.load(f)
        return x if isinstance(x, dict) else {}
    except (OSError, ValueError):
        return {}

FICHA = lee(FICHAS)
BUSCADOR = E.get('BUSCADOR', 'https://api.deezer.com/search?limit=50&q=')
FOTOS = E.get('FOTOS', r'https://[a-z0-9.-]+\.dzcdn\.net/')

def llano(s):
    s = unicodedata.normalize('NFD', unicodedata.normalize('NFKC', str(s or ''))).encode('ascii', 'ignore').decode().lower()
    return ' '.join(re.sub('[^a-z0-9]+', ' ', s).split())

def dentro(a, b):
    """a aparece en b como palabras enteras"""
    return bool(a) and ' %s ' % a in ' %s ' % b

def baja(url, tope):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as r:
        b = r.read(tope + 1)
    if len(b) > tope:
        raise ValueError('demasiado grande')
    return b

def parecido(titulo, cantante, datos):
    """El resultado que es esa canción, con el título y el cantante ya limpios, o None"""
    partes, mejor = [x.strip() for x in re.split(r'\s+[-–—|]\s+', unicodedata.normalize('NFKC', titulo)) if x.strip()], None
    for i, z in enumerate(datos if isinstance(datos, list) else []):
        try:
            art, tit, disco, foto = z['artist']['name'], z['title_short'], z['album']['title'], z['album']['cover_big']
        except (KeyError, TypeError):
            continue
        a, t = llano(art), llano(tit)
        if not a or not t or not re.match(FOTOS, str(foto)):
            continue
        suyo = dentro(a, llano(cantante)) or dentro(llano(cantante), a)
        otra = [p for p in partes if llano(p) == a]                              # «Cantante - Título» o «Título - Cantante» metido en el título
        if not suyo and not otra:
            continue
        resto = [p for p in partes if p not in otra] or partes
        mio = next((p for p in resto if dentro(t, llano(p)) or dentro(llano(p), t)), None)
        if not mio or min(len(llano(mio)), len(t)) < .4 * max(len(llano(mio)), len(t)):
            continue
        rara = bool(re.search(r'karaoke|tribute|tributo|cover|originally|made famous', llano(tit + ' ' + str(z.get('title')) + ' ' + disco)))
        if rara:
            continue
        que = llano(disco + ' ' + str(z.get('title')))                          # mejor el disco original que un directo, una banda sonora o un recopilatorio
        recop = 2 if re.search(r'exitos|greatest|hits|best of|coleccion|collection|banda sonora|soundtrack|motion picture|musical|live|directo|concert|tour|this is it|remix|albums|anthology|sinfonico|espanol de los|de los 80|80s', que) else 1 if re.search(r'deluxe|edition|version|juntos', que) else 0
        if mejor is None or (recop, i) < mejor[0]:
            mio = mio.capitalize() if mio.isupper() and len(mio) > 4 else mio
            mejor = ((recop, i), {'titulo': mio[:40], 'cantante': (cantante if suyo and llano(cantante) == a and not cantante.isupper() else art)[:40], 'disco': str(disco)[:60], 'foto': foto})
    return mejor and mejor[1]

def ficha(titulo, cantante):
    for q in dict.fromkeys((llano(cantante + ' ' + titulo), llano(titulo))):
        d = parecido(titulo, cantante, json.loads(baja(BUSCADOR + urllib.parse.quote(q[:120]), 2_000_000)).get('data'))
        if d:
            b = baja(d.pop('foto'), 600_000)
            if b[:3] != b'\xff\xd8\xff':
                raise ValueError('no es una foto')
            d['c'] = hashlib.sha256(b).hexdigest()[:40]
            os.makedirs(CARATULAS, exist_ok=True)
            with open(os.path.join(CARATULAS, d['c'] + '.tmp'), 'wb') as f:
                f.write(b)
            os.replace(os.path.join(CARATULAS, d['c'] + '.tmp'), os.path.join(CARATULAS, d['c'] + '.jpg'))
            return d
        time.sleep(1)
    return {}

def caratulas():
    """Una canción cada vez y sin prisa. Lo que no se encuentra se vuelve a mirar a la semana; si no hay internet, a los diez minutos"""
    while True:
        espera = 15
        try:
            si, _ = mira()
            for k, v in sorted(si.items()):
                e = estado(k, v)
                z = FICHA.get(e['n']) or {}
                if e['e'] != 'lista' or z.get('h') == v[1] and (z.get('c') or time.time() - z.get('t', 0) < 604800):
                    continue
                j = lee(os.path.join(LISTAS, e['id'] + '.json'))
                d = ficha(str(j.get('titulo') or ''), str(j.get('cantante') or ''))
                FICHA[e['n']] = dict(d, h=v[1], t=int(time.time()))
                with open(FICHAS + '.tmp', 'w', encoding='utf-8') as f:
                    json.dump(FICHA, f, ensure_ascii=False)
                os.replace(FICHAS + '.tmp', FICHAS)
                print(('🖼️ %s · %s · %s' % (d['titulo'], d['cantante'], d['disco'])) if d else '🖼️ sin carátula: ' + e['n'], flush=True)
                time.sleep(1.5)
        except Exception as x:
            print('Carátulas: lo intento luego (%s)' % type(x).__name__, flush=True)
            espera = 600
        time.sleep(espera)

# ---- Género: se pregunta a dos catálogos públicos (solo título y cantante) y se mira el idioma de la letra. Así «Pop» no se lleva casi todas
GENERO = lee(GENEROS)
TIENDA = E.get('TIENDA', 'https://itunes.apple.com/search?entity=song&limit=10&country=ES&term=')
DISCO = E.get('DISCO', 'https://api.deezer.com/album/')
FAMILIAS = (('U', r'reggaeton|regueton|urban|trap'), ('RE', r'rock en espanol'), ('PE', r'pop en espanol'), ('T', r'salsa|tropical|cumbia|bachata|merengue'), ('L', r'latin|mexic|flamenc'),
            ('R', r'rock|metal|punk|grunge'), ('A', r'alternativ'), ('H', r'rap|hip hop'), ('E', r'electro|dance|house|techno'), ('S', r'r b|soul|funk|disco'), ('P', r'pop|cantautor'))
NOMBRES = {'U': 'Urbano y reguetón', 'RE': 'Rock en español', 'PE': 'Pop en español', 'T': 'Latino', 'L': 'Latino', 'R': 'Rock', 'H': 'Hip hop', 'E': 'Electrónica y dance', 'S': 'Soul y funk', 'P': 'Pop'}

def en_espanol(letras):
    p = llano(' '.join(re.sub(r'\[[^\]]*\]', ' ', str(l)) for l in letras)).split()
    return len(p) > 20 and sum(x in ('que', 'de', 'la', 'el', 'y', 'en', 'mi', 'un', 'por', 'los', 'con', 'una', 'se', 'lo') for x in p) > .12 * len(p)

def decide(nombres, espanol):
    """Recuento de los géneros que dicen los catálogos → uno de los nuestros, o ''"""
    V = {}
    for g in nombres:
        f = next((f for f, r in FAMILIAS if re.search(r, llano(g))), None)
        if f:
            V[f] = V.get(f, 0) + 1
    if 'A' in V:                                                                # «alternativa» a secas: solo vale si no hay nada más claro
        a = V.pop('A')
        V = V or {'R': a}
    if not V:
        return ''
    n = sum(V.values())
    if V.get('U', 0) >= .25 * n or V.get('H') and (V.get('L') or V.get('U')):
        return NOMBRES['U']
    if V.get('T', 0) >= .25 * n:
        return NOMBRES['T']
    if V.get('RE', 0) >= .25 * n:
        return NOMBRES['RE']
    if espanol:
        V['PE'] = V.get('PE', 0) + V.pop('P', 0)
        V['RE'] = V.get('RE', 0) + V.pop('R', 0)
    return NOMBRES[max(V, key=lambda k: (V[k], k in ('P', 'PE')))]

def genero(titulo, cantante, letras):
    """(género, seguro). Sin la tienda queda solo lo que digan los discos, y se vuelve a mirar más tarde"""
    suyo = lambda a: bool(llano(a)) and (dentro(llano(a), llano(cantante)) or dentro(llano(cantante), llano(a)))
    q, N, seguro = llano(cantante + ' ' + titulo)[:120], [], True
    try:
        N = [str(z.get('primaryGenreName') or '') for z in json.loads(baja(TIENDA + urllib.parse.quote(q), 2_000_000)).get('results', []) if suyo(z.get('artistName'))]
    except (OSError, ValueError):
        seguro = False
    if not decide(N, False):
        discos = dict.fromkeys(z['album']['id'] for z in json.loads(baja(BUSCADOR + urllib.parse.quote(q), 2_000_000)).get('data') or [] if suyo(z['artist']['name']))
        for i in list(discos)[:5]:
            N += [str(g.get('name')) for g in (json.loads(baja(DISCO + str(int(i)), 2_000_000)).get('genres') or {}).get('data', [])]
            time.sleep(PAUSA)
    return decide(N, en_espanol(letras) or any(re.search('en espanol', llano(x)) for x in N)), seguro

PAUSA = float(E.get('PAUSA', 1))

def generos():
    """Una canción cada vez y despacio. Lo dudoso se vuelve a mirar a la hora; lo que no aparece, a la semana"""
    while True:
        espera = 15
        try:
            si, _ = mira()
            for k, v in sorted(si.items()):
                e = estado(k, v)
                z = GENERO.get(e['n']) or {}
                if e['e'] != 'lista' or z.get('h') == v[1] and (z.get('g') and not z.get('p') or time.time() - z.get('t', 0) < (3600 if z.get('p') else 604800)):
                    continue
                j, L = lee(os.path.join(LISTAS, e['id'] + '.json')), []
                try:
                    with open(os.path.join(LETRAS, sonido(e['id']) + '.json'), encoding='utf-8') as f:
                        L = [x['l'] for x in json.load(f)][:3]
                except (OSError, ValueError, KeyError, TypeError):
                    pass
                g, seguro = genero(str(j.get('titulo') or ''), str(j.get('cantante') or ''), L)
                GENERO[e['n']] = dict({'g': g, 'h': v[1], 't': int(time.time())}, **({} if seguro else {'p': 1}))
                with open(GENEROS + '.tmp', 'w', encoding='utf-8') as f:
                    json.dump(GENERO, f, ensure_ascii=False)
                os.replace(GENEROS + '.tmp', GENEROS)
                print('🎼 %s: %s%s' % (e['n'], g or 'sin género', '' if seguro else ' (provisional)'), flush=True)
                time.sleep(4 * PAUSA)
        except Exception as x:
            print('Géneros: lo intento luego (%s)' % type(x).__name__, flush=True)
            espera = 600
        time.sleep(espera)

# ---- Karaoke: la letra con sus tiempos se busca en el catálogo libre LRCLIB. Solo se manda el título y el cantante
CANCIONERO = E.get('CANCIONERO', 'https://lrclib.net/api/search?')
SONIDOS, HECHO = {}, {}

def sonido(i):
    if i not in SONIDOS:
        s = str(lee(os.path.join(LISTAS, i + '.json')).get('sonido') or '')
        if not re.fullmatch('[0-9a-f]{64}', s):
            return ''
        SONIDOS[i] = s
    return SONIDOS[i]

def busca_letra(titulo, cantante):
    R, t = {}, re.sub(r'\s*(feat\.|ft\.|\().*', '', titulo, flags=re.I)
    for q in ({'track_name': t, 'artist_name': cantante}, {'q': (t + ' ' + cantante).strip()}):
        for z in json.loads(baja(CANCIONERO + urllib.parse.urlencode(q), 6_000_000)):
            if isinstance(z, dict) and z.get('syncedLyrics') and len(R) < 24:
                R[z.get('id')] = {'d': z.get('duration') or 0, 'l': str(z['syncedLyrics'])[:30000]}
        time.sleep(1)
    return list(R.values())

def letras():
    """Una canción cada vez. Si no aparece, se vuelve a mirar a la semana"""
    while True:
        espera = 20
        try:
            os.makedirs(LETRAS, exist_ok=True)
            si, _ = mira()
            for k, v in sorted(si.items()):
                e = estado(k, v)
                s = e['e'] == 'lista' and sonido(e['id'])
                f = s and os.path.join(LETRAS, s + '.json')
                if not s or os.path.exists(f) and (os.path.getsize(f) > 10 or time.time() - os.path.getmtime(f) < 604800):
                    continue
                j = lee(os.path.join(LISTAS, e['id'] + '.json'))
                L = busca_letra(str(j.get('titulo') or ''), str(j.get('cantante') or ''))
                with open(f + '.tmp', 'w', encoding='utf-8') as a:
                    json.dump(L, a, ensure_ascii=False)
                os.replace(f + '.tmp', f)
                print('🎤 %s: %s' % (e['n'], '%d versiones de la letra' % len(L) if L else 'sin letra'), flush=True)
                time.sleep(1.5)
        except Exception as x:
            print('Letras: lo intento luego (%s)' % type(x).__name__, flush=True)
            espera = 600
        time.sleep(espera)

def huella40(p):
    """Primeros 40 caracteres de la huella de un archivo ya terminado, o nada"""
    try:
        s = os.stat(p)
        m = (s.st_size, s.st_mtime_ns)
        if HECHO.get(p, (0,))[0] != m:
            h = hashlib.sha256()
            with open(p, 'rb') as a:
                for b in iter(lambda: a.read(1 << 20), b''):
                    h.update(b)
            HECHO[p] = (m, h.hexdigest()[:40], lee(p).get('ok', 0) if p.endswith('.json') else 0)
        return HECHO[p]
    except OSError:
        return None

def karaoke(si):
    L = []
    for k, v in sorted(si.items()):
        e = estado(k, v)
        s = e['e'] == 'lista' and sonido(e['id'])
        if not s:
            continue
        r = {'k': k, 'h': e['id'], 's': s}
        for q, x in (('j', '.json'), ('i', '.i.mp3'), ('v', '.v.mp3')):
            h = huella40(os.path.join(KARAOKE, s + x))
            if h:
                r[q] = h[1]
                if q == 'j':
                    r['ok'] = h[2]
        L.append(r)
    return L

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
        if self.path == '/karaoke':
            return self.di(200, json.dumps(karaoke(si)).encode(), 'application/json')
        v = si.get(self.path[3:]) if self.path.startswith('/a/') else None
        m = re.fullmatch(r'/p/([0-9a-f]{40}\.(?:json|mp3|jpg))', self.path)
        if m:
            v = (os.path.join(CARATULAS if m.group(1).endswith('jpg') else LISTAS, m.group(1)),)
        m = re.fullmatch(r'/k/([0-9a-f]{64}\.(?:json|[iv]\.mp3))', self.path)
        if m:
            v = (os.path.join(KARAOKE, m.group(1)),)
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
    if E.get('CARATULAS', '1') != '0':
        threading.Thread(target=caratulas, daemon=True).start()
        threading.Thread(target=generos, daemon=True).start()
    if E.get('KARAOKE', '0') == '1':
        threading.Thread(target=letras, daemon=True).start()
    S(('127.0.0.1', PUERTO), H).serve_forever()
