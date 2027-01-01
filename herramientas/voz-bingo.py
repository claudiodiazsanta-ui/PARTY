"""Graba la voz del bingo con Piper (voces libres en español de España). No hace falta para jugar: los mp3 ya van en la app.
Uso: python3 herramientas/voz-bingo.py carpeta-de-modelos     (pip install piper-tts; necesita ffmpeg y node)
Modelo: es_ES-sharvard-medium (voz 0 hombre y voz 1 mujer, CC BY 3.0). Después, cada grabación se pasó por un reconocedor de voz y se repitió la que no se entendía."""
import sys,os,json,wave,io,subprocess,concurrent.futures as cf
from piper import PiperVoice,SynthesisConfig
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');OUT=os.path.join(R,'juegos/bingo/voz')
AP=json.loads(subprocess.check_output(['node','-e',"const A=require('%s/juegos/bingo/js/apodos.js');console.log(JSON.stringify([...Array(90)].map((_,i)=>A.de(i+1))))"%R]))
U='cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split()
D=['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa']
num=lambda n:U[n] if n<30 else D[n//10]+(' y '+U[n%10] if n%10 else '')
T={}
for n in range(1,91):
    T['n%d'%n]='¡'+num(n).capitalize()+'!';T['a%d'%n]='¡'+AP[n-1]+'!'
    if n>9:T['d%d'%n]=U[n//10].capitalize()+', '+U[n%10]+'.'
for k,v in {'b':'Be.','i':'I.','n':'Ene.','g':'Ge.','o':'O.'}.items():T['l'+k]=v
T.update({'empieza':'¡Empezamos! ¡Mucha suerte a todos!','sigue':'Seguimos jugando.','linea':'¡Han cantado línea! Vamos a revisar.','bingo':'¡Han cantado bingo! Vamos a revisar.',
'lineaok':'¡Felicidades! ¡Línea correcta! ¡Vamos para bingo!','dobleok':'¡Felicidades! ¡Dos líneas correctas! ¡Vamos para bingo!','bingook':'¡Bingo correcto! ¡Enhorabuena!','linea2ok':'¡Felicidades! ¡Línea correcta!',
'doble':'¡Han cantado dos líneas! Vamos a revisar.','mal':'No es correcto. ¡Seguimos jugando!','fin':'Han salido todas las bolas.','para':'Partida en pausa.','ultima':'¡Última bola!'})
if __name__=='__main__':
    V={'h':('sharvard',0,1.05),'m':('sharvard',1,1.05)}
    for c,(f,s,l) in V.items():
        os.makedirs(OUT+'/'+c,exist_ok=True);m=PiperVoice.load(os.path.join(sys.argv[1],'es_ES-%s-medium.onnx'%f));solo=sys.argv[2].split(',') if len(sys.argv)>2 else None
        def una(k):
            if solo and k not in solo:return
            b=io.BytesIO();w=wave.open(b,'wb');m.synthesize_wav(T[k],w,syn_config=SynthesisConfig(speaker_id=s,length_scale=l,noise_scale=.5,noise_w_scale=.4));w.close()
            cut='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse'
            subprocess.run(['ffmpeg','-v','error','-y','-i','-','-af',cut+',highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=60:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=7,aresample=24000','-ac','1','-b:a','48k','-map_metadata','-1',OUT+'/%s/%s.mp3'%(c,k)],input=b.getvalue(),check=True)
        with cf.ThreadPoolExecutor(3) as e:list(e.map(una,T))
    print(len(T),'grabaciones por voz')
