#!/usr/bin/env python3
"""Prepara el karaoke de una canción: música sin voz, letra palabra por palabra y notas que hay que cantar.
Uso: karaoke.py cancion.mp3 letras.json salida   →  salida.json, salida.i.mp3 (música sin voz) y salida.v.mp3 (la voz aparte)
     karaoke.py --vigila                          →  trabajador: hace todas las que falten, de una en una
Entorno: SEPARA (modelo que quita la voz, UVR-MDX-NET-Inst_HQ_3.onnx) y AJUSTA (modelo que oye las letras, mms-300m-1130 en onnx). Opcional: HILOS.
letras.json: lista de versiones del catálogo [{"d": duración, "l": "[mm:ss.cc] texto\\n…"}]. Lo escribe carpeta.py; este programa no usa internet.
salida.json: {"v":1, "dur":…, "af": afinación, "l":[[empieza, acaba, [[empieza, acaba, "palabra"]…]]…], "n":[[empieza, dura, nota, frase, habla 0/1]…],
         "cal":{…medidas…}, "ok": 2 se puede puntuar · 1 letra buena pero sin puntos · 0 sin letra fiable}"""
import json, os, re, subprocess, sys, unicodedata
import numpy as np
os.environ['ORT_DISABLE_TELEMETRY'] = '1'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voz import tono

SR, H, T = 44100, 1024, 256

def lee(f, sr=SR, ca=2):
    b = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-protocol_whitelist', 'file,pipe', '-i', 'file:' + f, '-t', '601', '-ac', str(ca), '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, 'f4').reshape(-1, ca).T

def sesion(modelo):
    import onnxruntime as ort
    ort.disable_telemetry_events()
    o = ort.SessionOptions()
    o.intra_op_num_threads, o.inter_op_num_threads, o.enable_cpu_mem_arena = int(os.environ.get('HILOS', 1)), 1, False
    return ort.InferenceSession(modelo, o, providers=['CPUExecutionProvider'])

def sin_voz(x, modelo, nfft=6144, ajuste=1.022, cruce=.1):
    """La música sin la voz, en estéreo. Los trozos se solapan para que no se note la unión"""
    s = sesion(modelo)
    e = s.get_inputs()[0]
    F, n, borde, largo = e.shape[2], x.shape[1], nfft // 2, H * (T - 1)
    util = largo - 2 * borde
    paso = int(util * (1 - cruce))
    c = util - paso
    win, sal, peso, rampa = np.hanning(nfft + 1)[:-1].astype('f4'), np.zeros((2, n), 'f4'), np.zeros(n, 'f4'), np.ones(util, 'f4')
    rampa[:c] = np.linspace(0, 1, c + 2)[1:-1]
    rampa[-c:] = rampa[:c][::-1]
    for a in range(-c, n, paso):
        q, i0 = np.zeros((2, largo), 'f4'), a - borde
        u, v = max(0, i0), min(n, i0 + largo)
        if v <= u:
            continue
        q[:, u - i0:v - i0] = x[:, u:v]
        p = np.pad(q, ((0, 0), (borde, borde)), mode='reflect')
        S = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(p, nfft, axis=1)[:, ::H] * win, axis=2).transpose(0, 2, 1).astype('c8')
        Y = s.run(None, {e.name: np.stack([S[0].real, S[0].imag, S[1].real, S[1].imag])[None, :, :F].astype('f4')})[0][0]
        g, z = max(0, a), min(n, a + util)
        for ch in (0, 1):
            Z = np.zeros((nfft // 2 + 1, T), 'c8')
            Z[:F] = Y[2 * ch] + 1j * Y[2 * ch + 1]
            r = np.fft.irfft(Z.T, nfft, axis=1) * win
            y, w = np.zeros(largo + 2 * borde), np.zeros(largo + 2 * borde)
            for k in range(T):
                y[k * H:k * H + nfft] += r[k]
                w[k * H:k * H + nfft] += win * win
            y = (y / np.maximum(w, 1e-6))[2 * borde:2 * borde + util]
            sal[ch, g:z] += (y[g - a:z - a] * rampa[g - a:z - a]).astype('f4')
        peso[g:z] += rampa[g - a:z - a]
    return sal / np.maximum(peso, 1e-6) * ajuste

# ---------- letra ----------
VOC = {c: i + 4 for i, c in enumerate("aienoutsrmkldghybpwcvjzf'qx")}
FPS = 50

def letras_de(t):
    t = unicodedata.normalize('NFD', t.lower().replace('’', "'").replace('ß', 'ss').replace('&', ' and '))
    return [VOC[c] for c in t if c in VOC]

def versiones(L):
    """De cada versión del catálogo, sus frases con tiempo. Se quitan las repetidas y las que no son letra"""
    R, vistas = [], set()
    for z in L:
        f = []
        for m in re.finditer(r'^((?:\[\d+:\d+(?:[.:]\d+)?\]\s*)+)(.*)$', str(z.get('l') or ''), re.M):
            tx = re.sub(r'<\d+:\d+(?:\.\d+)?>', ' ', m.group(2))
            tx = re.sub(r'\s+', ' ', re.sub(r'[♪♫♬*_#~|<>\[\]{}]', ' ', tx)).strip()
            if re.match(r'^\(?(instrumental|música|music|intro|outro|solo|coro|chorus|verse|letra|lyrics|written|compositor)\b.{0,24}$', tx, re.I) and not re.search(r'\w+\s+\w+\s+\w+\s+\w+', tx):
                tx = ''
            for q in re.findall(r'\[(\d+):(\d+(?:[.:]\d+)?)\]', m.group(1)):
                f.append((int(q[0]) * 60 + float(q[1].replace(':', '.')), tx))
        f.sort(key=lambda a: a[0])
        f = [(a, b) for a, b in f if letras_de(b)]
        latinas = sum(len(letras_de(b)) for _, b in f)
        todas = sum(1 for _, b in f for c in b if c.isalpha())
        k = ' '.join(re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', b.lower())) for _, b in f)
        if len(f) < 4 or latinas < .9 * todas or k in vistas:
            continue
        vistas.add(k)
        R.append({'d': float(z.get('d') or 0), 'f': f})
    return R

def oye(v16, modelo):
    """Qué letra suena en cada instante (50 por segundo), como probabilidades"""
    s = sesion(modelo)
    nom, n, W, B, S = s.get_inputs()[0].name, len(v16), 24 * 16000, 3 * 16000, []
    tot = n // 320
    for a in range(0, n, W):
        u, w = max(0, a - B), min(n, a + W + B)
        q = v16[u:w]
        if len(q) < 800:
            break
        q = (q - q.mean()) / (q.std() + 1e-5)                     # igual que al entrenarlo
        y = s.run(None, {nom: q[None].astype('f4')})[0][0]
        y = y - np.logaddexp.reduce(y, axis=1, keepdims=True)
        i = (a - u) // 320
        S.append(y[i:i + min(W, n - a) // 320])
    E = np.concatenate(S)[:tot]
    return E[:, :31]

def encaja(E, frases, previo=None, margen=None, huec=-.9, salta=None):
    """Coloca todas las letras en su sitio (camino más probable). Entre frases puede haber cualquier cosa: coros, gritos…
    previo: segundo aproximado de cada frase; margen: cuánto puede separarse. Devuelve [(frase, palabra, primer cuadro, último, acierto)] y el acierto medio"""
    tok, que, pen = [], [], []                                            # estados: 0 silencio, -1 hueco entre frases
    for i, (_, tx) in enumerate(frases):
        tok.append(-1); que.append((i, -1)); pen.append(0)
        for j, p in enumerate(tx.split()):
            for z, c in enumerate(letras_de(p)):
                tok += [0, c]
                que += [(i, -1), (i, j)]
                # esperar callado sale gratis antes de una frase, cuesta un poco entre palabras y más a mitad de palabra
                pen += [-.1 if z else -.05 if j else 0, 0]
    tok.append(-1); que.append((len(frases), -1)); pen.append(0); pen = np.array(pen, 'f4')
    tok = np.array(tok); N, F = len(tok), len(E)
    D, atras = np.full(N, -1e9, 'f4'), np.zeros((F, N), 'i1')
    D[0] = 0; D[1] = 0; D[2] = 0
    lim = None
    if previo is not None:
        ini, fin = {}, {}
        for k, (i, j) in enumerate(que):
            if j >= 0:
                ini.setdefault(i, k); fin[i] = k
        margen = np.zeros(len(frases)) + margen
        lim = [(ini[i], int((previo[i] - margen[i]) * FPS), int((previo[i] + margen[i]) * FPS)) for i in ini]
        # y ninguna frase se estira más de lo que se tarda en cantarla: si no, el final de la canción se iba detrás de los coros
        lim += [(fin[i], 0, int((previo[i] + margen[i] + 4 + .8 * len(frases[i][1].split())) * FPS)) for i in fin]
    # salta: lo que cuesta dar una frase por ausente (grabaciones recortadas)
    H = np.array([k for k, (i, j) in enumerate(que) if tok[k] == -1]); antes = np.zeros(N, int); antes[H[1:]] = H[:-1]
    letra = tok > 0
    igual = np.zeros(N, bool); igual[2:] = letra[2:] & (tok[2:] == tok[:-2])
    for t in range(F):
        e = np.where(tok == -1, huec, E[t][np.maximum(tok, 0)]) + pen
        a = D; b = np.full(N, -1e9, 'f4'); b[1:] = D[:-1]; c = np.full(N, -1e9, 'f4'); c[2:] = np.where(letra[2:] & ~igual[2:] & (tok[1:-1] == 0), D[:-2], -1e9)
        # el hueco entre frases también se puede saltar
        M = np.stack([a, b, c]); k = M.argmax(0)
        D = M[k, np.arange(N)] + e
        if salta:
            w = a[H[:-1]] - salta + e[H[1:]]; q = w > D[H[1:]]
            D[H[1:][q]] = w[q]; k[H[1:][q]] = 3
        atras[t] = k
        if lim:
            for q, x, y in lim:
                if t < x or t > y and k[q] != 0:
                    D[q] = -1e9
    s = N - 1 if D[N - 1] >= D[N - 2] else N - 2
    if D[s] < -1e8:
        return None
    cam = np.zeros(F, int)
    for t in range(F - 1, -1, -1):
        cam[t] = s
        s = antes[s] if atras[t][s] == 3 else s - int(atras[t][s])
    R = []
    pun = E[np.arange(F), np.maximum(tok[cam], 0)]
    for t in range(F):
        i, j = que[cam[t]]
        if j < 0:
            continue
        if R and R[-1][0] == i and R[-1][1] == j:
            R[-1][3] = t; R[-1][4].append(float(pun[t]))
        else:
            R.append([i, j, t, t, [float(pun[t])]])
    return [(i, j, a, b, float(np.exp(np.mean(q)))) for i, j, a, b, q in R]

def energia(v, fps=100):
    h = SR // fps
    e = np.sqrt((v[:len(v) // h * h].reshape(-1, h) ** 2).mean(1))
    return np.convolve(e, np.ones(3) / 3, 'same')

def nota_de(R):
    """Lo bien que encaja una versión: media por palabra, sin dejar que unas pocas muy malas pasen desapercibidas"""
    q = np.array([r[4] for r in R])
    return float(q.mean()) if len(q) else 0

def seguras(R, n):
    """Cuánto fiarse de cada frase, de 0 a 1: en los coros superpuestos o los gritos el modelo no entiende nada, y eso no es lo mismo que estar mal"""
    pun = {}
    for r in R:
        pun.setdefault(r[0], []).append(r[4])
    q = np.array([np.mean(pun.get(i, [0])) for i in range(n)])
    return np.where(q < .02, 0, np.clip(q / max(.06, np.percentile(q, 70)), 0, 1))

def mediana(x, w):
    o = np.argsort(x); a = np.cumsum(w[o])
    return float(x[o][np.searchsorted(a, a[-1] / 2)]) if a[-1] > 0 else float(np.median(x))

def elige(E, V, dur):
    """Prueba las versiones más parecidas en duración y se queda con la que mejor encaja con lo que se oye"""
    V = sorted(V, key=lambda z: abs(z['d'] - dur))[:10]
    mejor = None
    for z in V:
        R = encaja(E, z['f'])
        if not R:
            continue
        ini = {}
        for r in R:
            ini.setdefault(r[0], r[2] / FPS)
        dif = np.array([ini[i] - z['f'][i][0] for i in ini]); w = seguras(R, len(z['f']))[list(ini)] + 1e-3
        d0 = mediana(dif, w); cerca = float(((np.abs(dif - d0) < 1.2) * w).sum() / w.sum())
        letras = sum(len(letras_de(b)) for _, b in z['f'])
        p = nota_de(R) * (.6 + .4 * cerca) * (1 + .12 * min(1, letras / 1200))      # a igualdad, la letra más completa
        if mejor is None or p > mejor[0]:
            mejor = (p, z, R, d0, cerca)
    return mejor

def tramos(dif, w, cambio=2.2):
    """El desfase de cada frase, igual por tramos: el que mejor explica a la mayoría con pocos cambios"""
    n = len(dif); B = np.arange(max(-150, dif.min()), min(150, dif.max()) + .26, .25)
    em = w[:, None] * np.maximum(0, 1 - np.abs(dif[:, None] - B) / .8)
    D, atr = em[0], np.zeros((n, len(B)), int)
    for i in range(1, n):
        m = int(D.argmax()); c = D[m] - cambio
        atr[i] = np.where(D >= c, np.arange(len(B)), m); D = np.maximum(D, c) + em[i]
    cam, k = np.zeros(n), int(D.argmax())
    for i in range(n - 1, -1, -1):
        cam[i] = B[k]; k = atr[i][k]
    return cam

def recorta(E, z, R, dur, en):
    """La grabación es una versión recortada: se buscan los trozos que faltan y se quitan enteros de la letra"""
    f = z['f']; n = len(f)
    S = encaja(E, f, salta=85) or R
    ini = {}
    for r in S:
        ini.setdefault(r[0], r[2] / FPS)
    dif = np.array([ini[i] - f[i][0] if i in ini else np.nan for i in range(n)]); w = seguras(S, n)
    w = np.where(np.isnan(dif), 0, w); cam = tramos(np.where(np.isnan(dif), np.nanmedian(dif), dif), w, 1.8)
    t = np.array([x[0] for x in f]) + cam
    # una frase dudosa solo vale si en su sitio hay alguien cantando
    um = np.percentile(en[en > 1e-3], 85) * .12 if (en > 1e-3).sum() > 50 else 1
    canta = np.array([0 <= a < dur - .5 and (en[int(a * 100):int((a + .3 * len(x[1].split())) * 100) + 1] > um).mean() > .5 for a, x in zip(t, f)])
    val = np.where((t >= 0) & (t < dur) & ((w > .3) | canta), w + .02, -1)
    # si dos frases chocan en el tiempo es justo lo que se cortó: se queda la que de verdad se oye
    mej, ant = val.copy(), np.full(n, -1)
    for a in range(n):
        for b in range(a):
            if val[b] > 0 and t[b] + .3 < t[a] and mej[b] + val[a] > mej[a]:
                mej[a], ant[a] = mej[b] + val[a], b
    queda, k = [], int(mej.argmax())
    while k >= 0:
        queda.insert(0, k); k = ant[k]
    if len(queda) < 6:
        return dict(z, fuera=0), R
    Y = dict(z, f=[(float(t[i]), f[i][1]) for i in queda], fuera=n - len(queda))
    return Y, encaja(E, Y['f']) or R

def repasa(E, z, R, d0):
    """Las frases que quedaron lejos de su sitio aproximado se vuelven a colocar, esta vez cerca de él.
    El desfase se mira por zonas: hay grabaciones con un trozo de más o de menos"""
    f = z['f']; ini = {}
    for r in R:
        ini.setdefault(r[0], r[2] / FPS)
    n = len(f); dif = np.array([ini.get(i, np.nan) - f[i][0] for i in range(n)]); w = seguras(R, n); w = np.where(np.isnan(dif), 0, .05 + 1.3 * w); dif = np.where(np.isnan(dif), d0, dif)
    # el desfase que mejor explica a la mayoría de frases, con pocos cambios: las colocadas lejos por error no arrastran a las vecinas
    cam = tramos(dif, w)
    loc = np.zeros(n)
    for i in range(n):
        q = [j for j in range(max(0, i - 8), min(n, i + 9)) if cam[j] == cam[i] and abs(dif[j] - cam[i]) < .8 and w[j] > .3][:11]
        loc[i] = mediana(dif[q], w[q]) if len(q) >= 3 else cam[i]
    pre = np.array([f[i][0] for i in range(n)]) + loc
    pre = np.maximum.accumulate(pre)
    # donde se entiende, manda el sonido; donde no, la frase se queda pegada a su sitio del catálogo ya corregido
    for m in (1.6, 2.6, 5):
        Q = encaja(E, f, pre, np.where(w > .35, m, .4 if m < 2 else m))
        if Q:
            return Q, pre
    return R, pre

def palabras(R, z, en, dur):
    """Tiempos finales de cada palabra: el principio se pega a donde arranca la voz y el final a donde se apaga o empieza la siguiente"""
    ref = np.percentile(en[en > 1e-3], 85) if (en > 1e-3).sum() > 50 else 1
    um = ref * .12; P = []
    for i, j, a, b, q in R:
        P.append([i, j, a / FPS, (b + 1) / FPS, q])
    for k, p in enumerate(P):
        sig = P[k + 1][2] if k + 1 < len(P) else dur
        ant = P[k - 1][3] if k else 0
        t = int(p[2] * 100)
        m = max(int(ant * 100), t - 22)                          # el modelo avisa un pelín tarde: se retrocede mientras haya voz subiendo
        while t > m and t < len(en) and en[t - 1] > um and en[t - 1] < en[min(len(en) - 1, t + 3)] * 1.15:
            t -= 1
        if t < len(en) and en[t] < um:                           # o cayó en silencio: se adelanta hasta la voz
            u = t
            while u < min(len(en) - 1, int(p[3] * 100)) and en[u] < um:
                u += 1
            t = u
        p[2] = max(ant, t / 100)
        u = int(p[3] * 100); mx = min(len(en) - 1, int(sig * 100) if P[min(k + 1, len(P) - 1)][0] == p[0] else int(min(sig, p[3] + 6) * 100))
        bajo = 0
        while u < mx and bajo < 9:
            bajo = bajo + 1 if en[u] < um else 0
            u += 1
        p[3] = max(p[2] + .08, min((u - bajo) / 100, sig))
    L = []
    for i, j, a, b, q in P:
        tx = z['f'][i][1].split()
        if not L or L[-1][3] != i:
            L.append([a, b, [], i, []])
        L[-1][2].append([round(a, 2), round(b, 2), tx[j]]); L[-1][1] = b; L[-1][4].append(q)
    return L

# ---------- notas ----------
def suave(p, c, umbral):
    """Tono sin saltos de octava sueltos ni pinchazos"""
    q = np.where(c > umbral, p, np.nan)
    o = q.copy()
    for i in range(len(q)):
        w = q[max(0, i - 4):i + 5]
        w = w[~np.isnan(w)]
        if len(w) >= 4:
            o[i] = np.median(w)
        else:
            o[i] = np.nan
    return o

def dudosas(N, v, af):
    """Notas en las que no está claro si es la grave o la aguda: coros a dos alturas o voz muy ronca. Se mira si suenan los armónicos de una octava más abajo,
    o si solo suenan los de una más arriba. En esas valen las dos octavas. Contrastado con pyin: caza entre 3 y 4 de cada 4 discrepancias"""
    w = np.hanning(33); w /= w.sum()
    z = np.convolve(v, w, 'same')[::4]; S = SR / 4; W = 1024; h = np.hanning(W)
    for n in N:
        n[5:] = [0]
        if n[4]:
            continue
        a = max(0, int(n[0] * S) - W // 4); b = min(len(z), max(a + W, int((n[0] + n[1]) * S) + W // 4))
        if b - a < W:
            continue
        X = sum(np.abs(np.fft.rfft(z[j:j + W] * h, 8192)) for j in range(a, b - W + 1, 256)); F = 440 * 2 ** ((n[2] + af - 69) / 12) * 8192 / S
        g = lambda k: float(X[int(F * k * .97):int(F * k * 1.03) + 2].max()) if F * k < 3340 else 0.
        tod = sum(g(k) for k in range(1, 7)); baja = sum(g(k - .5) for k in range(1, 7)); imp = g(1) + g(3) + g(5); par = g(2) + g(4) + g(6)
        n[5] = int(baja > .25 * tod or imp < .5 * par)
    return N

def notas(L, v):
    """Notas que hay que cantar: dentro de cada palabra, los trozos en los que la voz se queda en un tono"""
    p, c, e, hz = tono(v)
    on = e > 1e-4
    ref = np.percentile(e[on], 80) if on.any() else 1
    ok = (e > ref * .1)
    q = suave(p, np.where(ok, c, 0), .6)
    # afinación de la grabación: no todas están justo en 440
    f = q[~np.isnan(q)]
    af = float(np.angle(np.exp(2j * np.pi * f).mean()) / 2 / np.pi) if len(f) > 200 else 0
    N = []
    for k, l in enumerate(L):
        for w in l[2]:
            a, b = int(w[0] * hz), min(len(q), max(int(w[1] * hz), int(w[0] * hz) + 8))
            t = q[a:b]; val = ~np.isnan(t)
            if b - a < 6:
                continue
            if val.mean() < .35 or val.sum() < 8:                 # sin tono claro: se dice, no se canta
                N.append([w[0], max(.1, w[1] - w[0]), None, k, 1]); continue
            i = 0; S = []
            while i < len(t):
                if np.isnan(t[i]):
                    i += 1; continue
                m, j, u, vals = t[i], i, i, [t[i]]
                while j + 1 < len(t):
                    j += 1
                    if np.isnan(t[j]):
                        if j - u > 10:
                            break
                        continue
                    if abs(t[j] - np.median(vals[-25:])) < .85:
                        vals.append(t[j]); u = j
                    elif j - u > 7:                               # se queda en otro tono: nota nueva
                        break
                S.append([i, u + 1, float(np.median(vals)), len(vals)]); i = u + 1
            G = []
            for s in S:                                           # los trocitos de paso se reparten entre las notas de verdad
                if s[1] - s[0] < 9:
                    continue
                n = int(round(s[2] - af))
                if G and G[-1][2] == n and s[0] - G[-1][1] < 12:
                    G[-1][1] = s[1]
                else:
                    G.append([s[0], s[1], n])
            if not G:
                n = int(round(float(np.nanmedian(t)) - af)); i = np.flatnonzero(val); G = [[i[0], i[-1] + 1, n]]
            for g in G:
                N.append([w[0] + g[0] / hz, max(.08, (g[1] - g[0]) / hz), g[2], k, 0])
    M = np.array([n[2] for n in N if n[2] is not None])
    if len(M):                                                    # saltos de octava del medidor: se acerca cada nota a sus vecinas
        for i, n in enumerate(N):
            if n[2] is None:
                continue
            V = [x[2] for x in N[max(0, i - 8):i + 9] if x[2] is not None and x is not n]
            if len(V) >= 5:
                m = float(np.median(V))
                while n[2] - m > 9:
                    n[2] -= 12
                while m - n[2] > 9:
                    n[2] += 12
        med = int(np.median([n[2] for n in N if n[2] is not None]))
        for i, n in enumerate(N):                                 # lo hablado se dibuja a la altura de sus vecinas
            if n[2] is None:
                V = [x[2] for x in N[max(0, i - 4):i + 5] if x[2] is not None]
                n[2] = int(np.median(V)) if V else med
    else:
        for n in N:
            n[2] = 64
    # frases casi enteras sin tono: se puntúan por ritmo
    for k in range(len(L)):
        F = [n for n in N if n[3] == k]
        if F and sum(n[1] for n in F if n[4]) > .55 * sum(n[1] for n in F):
            for n in F:
                n[4] = 1
    return [[round(n[0], 2), round(n[1], 2), n[2], n[3], n[4], n[5]] for n in dudosas(N, v, af)], af, hz

def tarareo(L, v, en, dur):
    """Trozos en los que se canta y la letra publicada no dice nada («oh, oh», adornos, coros): se ofrecen sus notas con ♪, sin inventar palabras"""
    p, c, e, hz = tono(v)
    on = en[en > 1e-3]
    if len(on) < 200:
        return []
    um = np.percentile(on, 85) * .2
    n = int(dur * 100); m = np.zeros(n, bool); k = min(n, len(en)); m[:k] = en[:k] > um
    libre = np.ones(n, bool)
    for l in L:
        libre[max(0, int(l[0] * 100) - 20):int(l[1] * 100) + 20] = False
    m &= libre
    def trozos(x, junta):
        R = []
        for a, b in tramos01(x):
            if R and a - R[-1][1] < junta:
                R[-1][1] = b
            else:
                R.append([a, b])
        return R
    S = []
    for a, b in trozos(m, 45):                                    # frases: silencios de menos de medio segundo no cortan
        if b - a < 120:
            continue
        q = c[int(a * hz / 100):int(b * hz / 100)]
        if len(q) < 20 or (q > .7).mean() < .5:                   # sin un tono claro no es canto (golpes, guitarra colada)
            continue
        W = []
        for x, y in trozos(m[a:b], 8):                            # sílabas: lo que va seguido, en trozos de menos de un segundo
            if y - x < 12:
                continue
            z = max(1, int(np.ceil((y - x) / 100)))
            W += [[round((a + x + (y - x) * i / z) / 100, 2), round((a + x + (y - x) * (i + 1) / z) / 100, 2), '♪'] for i in range(z)]
        while W:                                                  # líneas que caben en la pantalla
            g = [w for w in W[:8]]; W = W[8:]
            S.append([g[0][0], g[-1][1], g])
    return S

def tramos01(x):
    d = np.diff(np.concatenate([[0], x.astype(int), [0]]))
    return list(zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)))

def prepara(v, versi, dur, ajusta=None, E=None):
    """v: la voz sola (mono, 44100)"""
    sal = {'v': 1, 'dur': round(dur, 2), 'af': 0, 'l': [], 'n': [], 'cal': {}, 'ok': 0}
    V = versiones(versi)
    if not V:
        sal['cal']['por'] = 'sin letra en el catálogo'
        return sal
    en = energia(v)
    if E is None:
        import math
        k = np.hanning(33); k /= k.sum()
        y = np.convolve(v, k, 'same')
        m = int(len(y) * 16000 / SR)
        E = oye(np.interp(np.arange(m) * SR / 16000, np.arange(len(y)), y).astype('f4'), ajusta)
    m = elige(E, V, dur)
    if not m:
        sal['cal']['por'] = 'ninguna letra encaja'
        return sal
    _, z, R, d0, cerca = m
    if z['d'] - dur > 12:
        z, R = recorta(E, z, R, dur, en); sal['cal']['quitadas'] = z['fuera']
    Q, pre = repasa(E, z, R, d0)
    L = palabras(Q, z, en, dur)
    pal = np.array([r[4] for r in Q])
    N, af, hz = notas(L, v)
    cantado = sum(n[1] for n in N if not n[4]); hablado = sum(n[1] for n in N if n[4])
    sal.update(af=round(af, 3), l=[[round(l[0], 2), round(l[1], 2), l[2]] for l in L], n=N)
    # Fiabilidad: el ajuste por sonido y los tiempos que puso una persona en el catálogo son dos medidas independientes. Si coinciden, la letra está en su sitio
    ini = {}
    for r in R:
        ini.setdefault(r[0], r[2] / FPS)
    dis = np.array([abs(ini[i] - pre[i]) for i in ini]); fin = np.array([abs(l[0] - pre[l[3]]) for l in L])
    w = seguras(R, len(z['f'])); wi, wf = w[list(ini)], seguras(Q, len(z['f']))[[l[3] for l in L]]
    casa, cerca = [float(((d < k) * q).sum() / max(1e-6, q.sum())) for d, k, q in ((dis, .7, wi), (fin, .5, wf))]
    fin, oidas = fin[wf > .25] if (wf > .25).sum() > 3 else fin, float((wf > .25).mean())
    sal['cal'].update({'letra': round(float(pal.mean()), 3), 'coincide': round(casa, 2), 'en su sitio': round(cerca, 2), 'se entiende': round(oidas, 2), 'dif50': round(float(np.median(fin)), 2), 'dif90': round(float(np.percentile(fin, 90)), 2), 'catalogo': round(z['d'], 1),
                  'desfase': round(d0, 2), 'hablado': round(float(hablado / max(.1, cantado + hablado)), 2), 'frases': len(L)})
    # Con la letra de otra canción, «coincide» no pasa de 0,25 (medido en 8 cruces). El acierto por letra es más bajo en inglés y no sirve solo
    sal['ok'] = 2 if casa >= .5 and cerca >= .68 and oidas > .45 and pal.mean() > .035 else 1 if casa >= .42 and cerca >= .5 and oidas > .35 and pal.mean() > .03 else 0
    if sal['ok']:
        T = tarareo(L, v, en, dur)
        if T:
            X = sorted([list(l[:3]) for l in L] + T, key=lambda l: l[0])
            N, af, hz = notas(X, v)
            sal.update(af=round(af, 3), l=[[round(l[0], 2), round(l[1], 2), l[2]] for l in X], n=N)
            sal['cal']['sin palabras'] = round(float(sum(t[1] - t[0] for t in T)), 1)
    return sal

def mp3(y, f, kbps):
    """y: (canales, muestras). Se escribe aparte y se cambia de golpe: nunca queda uno a medias"""
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(len(y)), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '%dk' % kbps, '-f', 'mp3', f + '.tmp'],
                   input=y.T.astype('f4').tobytes(), check=True)
    os.replace(f + '.tmp', f)

def escribe(j, f):
    with open(f + '.tmp', 'w', encoding='utf-8') as a:
        json.dump(j, a, ensure_ascii=False, separators=(',', ':'))
    os.replace(f + '.tmp', f)

def una(f, le, fin):
    """De una canción: fin.json (letra y notas), fin.i.mp3 (música sin voz) y fin.v.mp3 (la voz aparte). Lo que ya está no se repite"""
    with open(le, encoding='utf-8') as a:
        versi = json.load(a)
    if not versiones(versi):
        escribe({'v': 1, 'l': [], 'n': [], 'af': 0, 'ok': 0, 'cal': {'por': 'sin letra en el catálogo'}}, fin + '.json')
        return
    x = lee(f)
    dur = x.shape[1] / SR
    s = sin_voz(x, os.environ['SEPARA'])
    v = (x - s).mean(0)
    del x
    if not os.path.exists(fin + '.json'):
        # la letra va la última: mientras no está, la canción no se ofrece. Antes se suelta lo que ya no hace falta en la memoria
        mp3(s, fin + '.i.mp3', 160)
        del s
        mp3(v[None], fin + '.v.mp3', 64)
        escribe(prepara(v, versi, dur, os.environ['AJUSTA']), fin + '.json')
    else:
        mp3(s, fin + '.i.mp3', 160)
        mp3(v[None], fin + '.v.mp3', 64)

def vigila():
    """Trabajador: prepara de una en una las canciones que tienen letra buscada. Cada una en un proceso aparte, para devolver la memoria.
    Entorno: LISTAS (lo que deja preparador.js), LETRAS (lo que deja carpeta.py) y KARAOKE (donde se guarda)"""
    import time
    LI, LE, KA = (os.environ[k] for k in ('LISTAS', 'LETRAS', 'KARAOKE'))
    os.makedirs(KA, exist_ok=True)
    for f in os.listdir(KA):
        if f.endswith('.tmp'):
            os.remove(os.path.join(KA, f))
    print('Trabajador del karaoke en marcha', flush=True)
    luego, VISTO = {}, {}
    while True:
        P = {}
        for f in os.listdir(LI):
            if not re.fullmatch(r'[0-9a-f]{40}\.json', f):
                continue
            if f not in VISTO:
                try:
                    with open(os.path.join(LI, f), encoding='utf-8') as a:
                        j = json.load(a)
                    VISTO[f] = (str(j.get('sonido')), str(j.get('titulo')))
                except (OSError, ValueError):
                    continue
            s, t = VISTO[f]
            m = os.path.join(LI, f[:-5] + '.mp3')
            if re.fullmatch('[0-9a-f]{64}', s) and os.path.exists(m):
                P[s] = (m, t)
        cola = []
        for s, (m, t) in P.items():
            le, fin = os.path.join(LE, s + '.json'), os.path.join(KA, s)
            if not os.path.exists(le) or luego.get(s, 0) > time.time():
                continue
            hay = [os.path.exists(fin + x) for x in ('.json', '.i.mp3', '.v.mp3')]
            if hay[0]:
                try:
                    with open(fin + '.json', encoding='utf-8') as a:
                        ok = json.load(a).get('ok')
                except (OSError, ValueError):
                    ok = 2
                # sin letra fiable no hace falta quitar la voz; si más tarde aparece una letra nueva, se intenta otra vez
                if not ok:
                    if os.path.getmtime(le) > os.path.getmtime(fin + '.json') and os.path.getsize(le) > 10:
                        os.remove(fin + '.json')
                        cola.append((2, t, s, m))
                    continue
            if not all(hay):
                cola.append((0 if hay[0] else 1, t, s, m))       # primero, quitar la voz a las que ya se pueden cantar
        if not cola:
            time.sleep(20)
            continue
        _, t, s, m = sorted(cola)[0]
        t0, fin = time.time(), os.path.join(KA, s)
        r = subprocess.run([sys.executable, os.path.abspath(__file__), m, os.path.join(LE, s + '.json'), fin], stderr=subprocess.PIPE)
        if r.returncode:
            luego[s] = time.time() + 21600
            print('⚠️ %s: %s. Lo intento otra vez en 6 horas' % (t, (r.stderr or b'').decode('utf-8', 'replace').strip().split('\n')[-1][:160] or 'se ha parado'), flush=True)
        else:
            with open(fin + '.json', encoding='utf-8') as a:
                j = json.load(a)
            print('%s %s · %.0f min · %s' % ({2: '✅', 1: '🟡', 0: '❌'}[j['ok']], t, (time.time() - t0) / 60, json.dumps(j.get('cal'), ensure_ascii=False)), flush=True)

if __name__ == '__main__':
    if sys.argv[1:] == ['--vigila']:
        vigila()
    else:
        una(*sys.argv[1:4])
