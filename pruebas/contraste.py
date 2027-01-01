"""Compara las notas con otro analizador independiente (librosa). Uso: python3 contraste.py carpeta salida.json"""
import json,sys,os,numpy as np,librosa
d=json.load(open(sys.argv[2]))
for f,v in sorted(d.items()):
    y,sr=librosa.load(os.path.join(sys.argv[1],f),sr=22050,mono=True,duration=300);h=256
    e=librosa.onset.onset_strength(y=y,sr=sr,hop_length=h)
    o=librosa.onset.onset_detect(onset_envelope=e,sr=sr,hop_length=h,units='time',delta=.03);r=''
    for k in 'md':
        t=np.array([n[0] for n in v['n'][k]]);q=np.array([o[np.argmin(abs(o-x))]-x for x in t]);r+=' %s: %3.0f%% a <50 ms, mediana %+4.0f ms |'%(k,100*np.mean(abs(q)<.05),1000*np.median(q[abs(q)<.07]))
    rng=np.random.default_rng(1);z=rng.uniform(1,len(y)/sr-1,800);a=np.mean([min(abs(o-x))<.05 for x in z])
    bt=librosa.beat.beat_track(onset_envelope=e,sr=sr,hop_length=h,units='time')[1];b=np.array(v['beats']);bq=np.mean([min(abs(b-x))<.06 for x in bt]) if len(bt) else 0
    print('%-28s%s al azar sería %2.0f%% | pulsos comunes %3.0f%%'%(f[:28],r,100*a,100*bq),flush=True)
