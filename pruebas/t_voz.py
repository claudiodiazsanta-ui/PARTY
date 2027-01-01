# La medida de la voz: notas cantadas inventadas aquí mismo (con vibrato) entre frases habladas deprisa. Hace falta numpy
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'servidor-canciones'))
from voz import SR, canta, largas
mal = 0
def es(c, t, x=''):
    global mal
    mal += not c
    print(('  ✔ ' if c else '  ✘ ') + t, x)
x, az = np.zeros(SR * 40, 'f4'), np.random.default_rng(3)
def nota(t, d, m, vib=.25):
    n = int(d * SR); s = np.arange(n) / SR
    f = 440 * 2 ** ((m + vib * np.sin(6.283 * 5.5 * s) * np.minimum(1, s * 2) - 69) / 12); p = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(p * k) / k for k in range(1, 9)) * np.minimum(1, s * 40) * np.minimum(1, (d - s) * 25) * .2
    a = int(t * SR); x[a:a + n] += y.astype('f4')
L = [(3, 1.6, 62), (8, .9, 67), (14, 2.8, 70), (22, 1.2, 57), (31, 2.0, 64)]
for t, d, m in L: nota(t, d, m)
for a, b in ((5, 7.5), (10, 13), (18, 21), (26, 30)):                  # sílabas rápidas, cada una en su tono
    t = a
    while t < b: nota(t, .16, 60 + az.integers(-5, 8), 0); t += .2
for k in range(12): nota(34.5 + k * .22, .19, 62, 0)                       # «na-na-na» siempre en la misma nota: no es larga
x += az.normal(0, .002, len(x)).astype('f4')
R = [r for r in largas(x) if r[1] >= .7]
es(len(R) == len(L), 'encuentra las largas y ninguna más', len(R))
es(all(any(abs(r[0] - t) < .06 and abs(r[0] + r[1] - t - d) < .12 for r in R) for t, d, m in L), 'con su principio y su final', [(round(r[0], 2), round(r[1], 2)) for r in R])
es(all(any(abs(r[0] - t) < .1 and abs(r[2] - m) < .5 for r in R) for t, d, m in L), 'y su tono')
C = canta(x)
es(not any(a < 24.5 and b > 23.6 for a, b in C) and any(a < 27 and b > 29 for a, b in C), 'sabe cuándo se canta y cuándo no')
es(not largas(np.zeros(SR * 20, 'f4')) and not canta(np.zeros(SR * 20, 'f4')), 'una canción sin voz no da ninguna')
print('FALLAN %d' % mal if mal else 'TODO BIEN'); sys.exit(1 if mal else 0)
