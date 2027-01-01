"""Coloca letras en una canción inventada: el «oído» se simula (qué letra suena en cada instante) y se comprueba que cada palabra cae en su sitio
aunque el catálogo venga desfasado, con un trozo cortado, con letras de otra canción o con coros que no están escritos. Uso: python3 t_karaoke_letra.py"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'servidor-canciones'))
import karaoke as K
R = np.random.default_rng(7); bien = mal = 0
def es(c, t, x=''):
    global bien, mal
    bien += bool(c); mal += not c
    print(('  ✔ ' if c else '  ✘ ') + t + (f'  [{x}]' if x != '' else ''))
PAL = 'luna casa perro verde camino noche viento fuego cantar bailar mañana corazon tiempo lejos cerca ventana calle lluvia amigo fiesta playa arena barco silla puerta mesa libro flor monte rio'.split()
def cancion(n=24, t=12.):
    F = []
    for i in range(n):
        if i % 8 == 7 and i > 8:
            w = F[7][2]                                                  # estribillo que se repite
        else:
            w = [str(x) for x in R.choice(PAL, 5)]
        L = []; a = t
        for x in w:
            d = R.uniform(.25, .6); L.append([a, a + d * .9]); a += d
        F.append([t, a, w, L]); t = a + (6 if i % 9 == 8 else R.uniform(.3, 1.2))
    return F, t + 5
def sonido(F, dur, coros=()):
    """probabilidades como las del modelo real: picos cortos en cada letra, silencio entre medias, y ruido"""
    E = np.full((int(dur * 50), 31), .0008); E[:, 0] = 1
    def di(w, a, b, f=.55):
        c = K.letras_de(w)
        for k, q in enumerate(c):
            t = int((a + (b - a) * (k + .3) / len(c)) * 50)
            if t < len(E): E[t, 0] = 1 - f; E[t, q] = f * R.uniform(.5, 1)
    for a, b, w, L in F:
        for x, (p, q) in zip(w, L): di(x, p, q)
    for a, w in coros: di(w, a, a + .5)
    return np.log(E / E.sum(1, keepdims=True)).astype('f4')
def voz(F, dur):
    t = np.arange(int(dur * K.SR)) / K.SR; v = np.zeros(len(t), 'f4')
    for a, b, w, L in F:
        for k, (p, q) in enumerate(L):
            i, j = int(p * K.SR), int(q * K.SR); f = 220 * 2 ** ((k * 2 % 7) / 12)
            v[i:j] = (sum(np.sin(2 * np.pi * f * h * t[i:j]) / h for h in range(1, 6)) * .2 * np.minimum(1, np.minimum(np.arange(j - i), np.arange(j - i)[::-1]) / 600))
    return v + R.normal(0, 1e-4, len(v)).astype('f4')
def lrc(F, mueve=lambda t: t): return '\n'.join('[%02d:%05.2f] %s' % (max(0, mueve(a)) // 60, max(0, mueve(a)) % 60, ' '.join(w)) for a, _, w, _ in F)
def error(s, F):
    D = [abs(p[0] - q[0]) for l, (a, b, w, L) in zip(s['l'], F) for p, q in zip(l[2], L)]
    return float(np.median(D)), float(np.percentile(D, 95)), max(D)
F, dur = cancion(); v = voz(F, dur)
P = lambda l, E, d=dur: K.prepara(v, [{'d': d, 'l': x} for x in l], dur, E=E)
E = sonido(F, dur)
s = P([lrc(F)], E); e = error(s, F); es(s['ok'] == 2 and e[1] < .12 and e[2] < .4, 'letra y catálogo de acuerdo: cada palabra en su sitio', 'mitad %.3f · 95 %% %.3f · peor %.2f s' % e)
n = [x for x in s['n'] if not x[4]]; G = [(p, k * 2 % 7) for a, b, w, L in F for k, (p, q) in enumerate(L)]
ac = np.mean([any(abs(x[0] - p) < .12 and round(x[2] - 57 - g) == 0 for x in n) for p, g in G]); es(ac > .93, 'las notas salen de la voz', '%.0f %% acertadas' % (ac * 100))
s = P([lrc(F, lambda t: t + 4.3)], E); e = error(s, F); es(s['ok'] == 2 and e[1] < .15 and abs(s['cal']['desfase'] + 4.3) < .3, 'catálogo entero desfasado 4,3 s', '%.3f · %.3f · %.2f' % e)
c = F[12][0]; s = P([lrc(F, lambda t: t if t < c else t + 15)], E); e = error(s, F); es(s['ok'] == 2 and e[1] < .15, 'a la grabación le falta un trozo de 15 s', '%.3f · %.3f · %.2f' % e)
s = P([lrc(F)], sonido(F, dur, [(F[i][1] + .05, 'luna') for i in range(0, 24, 3)] + [(dur - 3 + k * .5, 'casa') for k in range(5)])); e = error(s, F); es(s['ok'] == 2 and e[1] < .3, 'coros y gritos que no están escritos', '%.3f · %.3f · %.2f' % e)
Z = [[a, b, [str(x) for x in R.choice(['guitarra', 'zumo', 'jirafa', 'helado', 'quimica', 'dibujo'], 5)], L] for a, b, _, L in F]
s = P([lrc(Z)], E); es(s['ok'] == 0, 'letra de otra canción: se da cuenta y no la ofrece', s['cal'])
s = P([lrc(Z), lrc(F)], E); es(s['ok'] == 2 and error(s, F)[1] < .15, 'entre dos letras elige la buena')
es(P([], E)['ok'] == 0 and P(['[00:01.00] \n[00:02.00] instrumental'], E)['ok'] == 0, 'sin letra, no la ofrece')
q = F[17][0] - F[9][0]; F2 = F[:9] + [[a - q, b - q, w, [[x - q, y - q] for x, y in L]] for a, b, w, L in F[17:]]
s2 = K.prepara(voz(F2, dur - q), [{'d': dur, 'l': lrc(F)}], dur - q, E=sonido(F2, dur - q)); es(s2['ok'] == 2 and len(s2['l']) == len(F2) and error(s2, F2)[1] < .3, 'versión recortada: quita las frases que no suenan y las demás quedan en su sitio', '%d de %d · %.3f' % (len(s2['l']), len(F), error(s2, F2)[1]) if s2['l'] else s2['cal'])
F3 = F[:10] + F[11:]; s3 = K.prepara(v, [{'d': dur, 'l': lrc(F3)}], dur, E=sonido(F, dur)); T = [l for l in s3['l'] if all(w[2] == '♪' for w in l[2])]; H = F[10]
es(s3['ok'] == 2 and len(T) >= 1 and all(l[0] > H[0] - .5 and l[1] < H[1] + .8 for l in T) and any(H[0] < n[0] < H[1] and not n[4] for n in s3['n']), 'lo que se canta sin estar escrito lleva notas y ♪, solo ahí y sin inventar palabras', [(l[0], l[1]) for l in T] + [round(H[0], 2), round(H[1], 2)])
es(all(w[2] != '♪' for l in s['l'] for w in l[2]), 'con la letra completa no se añade nada')
du = [n[5] for n in s['n'] if not n[4]]; tt = np.arange(K.SR * 4) / K.SR; to = lambda m: sum(np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * k * tt) / k for k in range(1, 8)) * .1
d1 = K.dudosas([[.5, 1., 64, 0, 0]], to(64).astype('f4'), 0)[0][5]; d2 = K.dudosas([[.5, 1., 64, 0, 0]], (to(64) + to(52)).astype('f4'), 0)[0][5]
es(d1 == 0 and d2 == 1, 'una voz sola tiene la octava clara; un coro a dos alturas se marca como dudoso', 'en la canción de prueba %d de %d dudosas' % (sum(du), len(du)))
es(all(a[1] <= b[0] + .01 for l in s['l'] for a, b in zip(l[2], l[2][1:])) and all(w[1] > w[0] for l in s['l'] for w in l[2]), 'las palabras van en orden y no se pisan')
print('FALLAN %d' % mal if mal else 'TODO BIEN (%d)' % bien); sys.exit(bool(mal))
