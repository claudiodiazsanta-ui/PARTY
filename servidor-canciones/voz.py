#!/usr/bin/env python3
"""Mide dónde se canta y dónde la voz se queda en una nota. Separa la voz del resto de la música y sigue su tono.
Uso: voz.py cancion.mp3 modelo.onnx  →  {"v":1,"l":[[empieza, dura, tono, fuerza]…],"s":[[empieza, acaba]…]}   (segundos)
Lo usa preparador.js. No necesita internet: solo numpy, onnxruntime, ffmpeg y el modelo. No guarda ni la voz ni la letra, solo esos números."""
import json, subprocess, sys
import numpy as np

SR, H, T = 44100, 1024, 256

def separa(f, modelo, nfft=6144):
    import os
    os.environ['ORT_DISABLE_TELEMETRY'] = '1'
    import onnxruntime as ort
    ort.disable_telemetry_events()                       # nada de estadísticas de uso
    o = ort.SessionOptions()
    o.intra_op_num_threads = o.inter_op_num_threads = 1
    o.enable_cpu_mem_arena = False                       # gasta mucha menos memoria
    s = ort.InferenceSession(modelo, o, providers=['CPUExecutionProvider'])
    e = s.get_inputs()[0]
    F = e.shape[2]
    b = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-protocol_whitelist', 'file,pipe', '-i', 'file:' + f, '-t', '601', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, 'f4').reshape(-1, 2).T
    n, borde = x.shape[1], nfft // 2
    largo = H * (T - 1)
    util = largo - 2 * borde
    win, sal = np.hanning(nfft + 1)[:-1].astype('f4'), np.zeros(n, 'f4')
    for a in range(0, n, util):
        q, i0 = np.zeros((2, largo), 'f4'), a - borde
        u, v = max(0, i0), min(n, i0 + largo)
        q[:, u - i0:v - i0] = x[:, u:v]
        p = np.pad(q, ((0, 0), (borde, borde)), mode='reflect')
        S = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(p, nfft, axis=1)[:, ::H] * win, axis=2).transpose(0, 2, 1).astype('c8')
        Y = s.run(None, {e.name: np.stack([S[0].real, S[0].imag, S[1].real, S[1].imag])[None, :, :F].astype('f4')})[0][0]
        Z = np.zeros((nfft // 2 + 1, T), 'c8')
        Z[:F] = (Y[0] + 1j * Y[1] + Y[2] + 1j * Y[3]) / 2
        r = np.fft.irfft(Z.T, nfft, axis=1) * win
        y, w = np.zeros(largo + 2 * borde), np.zeros(largo + 2 * borde)
        for k in range(T):
            y[k * H:k * H + nfft] += r[k]
            w[k * H:k * H + nfft] += win * win
        m = min(util, n - a)
        sal[a:a + m] = (y / np.maximum(w, 1e-6))[2 * borde:2 * borde + m]
    return sal

def tono(v, sr=SR):
    """Tono (en notas), claridad 0-1 y fuerza, cien veces por segundo: autocorrelación normalizada a 11 kHz"""
    k=4;n=len(v)//k*k;w=np.hanning(33);w/=w.sum();y=np.convolve(v[:n],w,'same')[::k].astype('f4');s=sr//k;h=110;W=512;M=180;F=(len(y)-W-M)//h
    fr=np.lib.stride_tricks.sliding_window_view(y,W+M)[::h][:F];hz=s/h;p=np.zeros(F);c=np.zeros(F);e=np.zeros(F)
    for a in range(0,F,4096):
        q=fr[a:a+4096];N=2048;A=np.fft.rfft(q[:,:W],N);B=np.fft.rfft(q,N);r=np.fft.irfft(np.conj(A)*B,N)[:,:M]
        cs=np.cumsum(np.pad(q.astype('f8')**2,((0,0),(1,0))),1);e0=cs[:,W]-cs[:,0];eT=cs[:,W:W+M]-cs[:,:M];nr=r/np.sqrt(e0[:,None]*eT+1e-9);e[a:a+len(q)]=np.sqrt(e0/W)
        lo=int(s/900);z=nr[:,lo:];mx=z.max(1)
        loc=(z[:,1:-1]>=z[:,:-2])&(z[:,1:-1]>z[:,2:])&(z[:,1:-1]>.9*mx[:,None]);i=np.where(loc.any(1),loc.argmax(1)+1,z.argmax(1));R=np.arange(len(q));c[a:a+len(q)]=z[R,i]
        i2=np.clip(i,1,z.shape[1]-2);d0,d1,d2=z[R,i2-1],z[R,i2],z[R,i2+1];dd=.5*(d0-d2)/(d0-2*d1+d2-1e-9);p[a:a+len(q)]=69+12*np.log2(s/(i+lo+np.clip(dd,-1,1))/440)
    return p,c,e,hz
def largas(v, minimo=.5):
    """Notas mantenidas: mismo tono (aguanta el vibrato) y sin volver a atacar. «Na-na-na» en la misma nota son tres, no una"""
    p, c, e, hz = tono(v)
    on = e > 1e-4
    ref = np.percentile(e[on], 80) if on.any() else 1
    ok, F, L, i = (c > .72) & (e > ref * .13), len(p), [], 0
    while i < F:
        if not ok[i]:
            i += 1
            continue
        m, j, u, pico, M = p[i], i, i, e[i], [p[i]]
        while j + 1 < F:
            j += 1
            if ok[j] and abs((p[j] - m + 6) % 12 - 6) < 1.1 and abs(p[j] - m) < 13:      # a veces el tono salta una octava
                if abs(p[j] - m) < 1.1:
                    M.append(p[j])
                    m += (p[j] - m) * (.06 if len(M) > 12 else .2)
                u, pico = j, max(pico, e[j])
                if e[j] < pico * .22:
                    break
                if j - i > 20 and e[j - 6] < .55 * min(e[max(i, j - 24):j - 6].max(), e[j - 5:j + 1].max()) and e[j - 6] <= e[j - 12:j + 1].min() * 1.02:   # baja y vuelve a subir: otra sílaba
                    u = j - 6
                    break
            elif j - u > 6:
                break
        if (u - i) / hz >= minimo:
            L.append((i / hz + .02, (u - i) / hz, float(np.median(M)), float(e[i:u].mean() / ref)))
            i = u + 1
        else:
            i += max(1, min(4, u - i))
    return L

def canta(v):
    """Trozos en los que alguien canta"""
    h = SR // 50
    e = np.sqrt((v[:len(v) // h * h].reshape(-1, h) ** 2).mean(1)) if len(v) >= h else np.zeros(1)
    e = np.convolve(e, np.ones(5) / 5, 'same')
    ref = np.percentile(e[e > 1e-3], 85) if (e > 1e-3).sum() > 50 else 1
    L = []
    for i in np.flatnonzero((e > ref * .16) & (e > .006)):
        if L and i / 50 - L[-1][1] < .35:
            L[-1][1] = i / 50 + .02
        else:
            L.append([i / 50, i / 50 + .02])
    return [x for x in L if x[1] - x[0] > .25]

if __name__ == '__main__':
    v = separa(sys.argv[1], sys.argv[2])
    print(json.dumps({'v': 1, 'l': [[round(float(x), 3) for x in q] for q in largas(v)], 's': [[round(float(x), 2) for x in q] for q in canta(v)]}))
