// Canciones reales: analiza cada archivo y comprueba que los mapas salen jugables. Uso: node t_canciones.js carpeta [salida.json]
// Si se da salida.json, contraste.py compara luego las notas con otro analizador (librosa).
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),{es,total}=require('./comun.js'),J=__dirname+'/../juegos/ritmo/js/';
const {analizar}=require(J+'analizar.js'),{montar,cuadra}=require(J+'mapa.js');
(async()=>{const D=process.argv[2]||__dirname+'/canciones',out={};for(const f of fs.readdirSync(D).filter(f=>/\.(mp3|m4a|wav|ogg|flac)$/i.test(f)).filter((_,i)=>!process.argv[4]||i%+process.argv[4].split('/')[1]===+process.argv[4].split('/')[0])){
 const b=execFileSync('ffmpeg',['-v','error','-i',path.join(D,f),'-t','300','-ac','1','-ar','44100','-f','f32le','-'],{maxBuffer:1e9}),x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
 const t=Date.now(),a=await analizar(x),n=montar(a.golpes,a.beats,a.dur,a.act,a),hue=k=>{let m=0,q=0,p=0;n[k].forEach(z=>{if(z[0]-p>m){let s=0,c=0;for(let u=p;u<z[0];u+=.25){c++;s+=a.act[u*4|0]||0}if(s/c>.6){m=z[0]-p;q=p}}p=z[0]+(z[3]||0)});return m},den=k=>n[k].length/a.dur;
 const ord=['f','m','d','x'].every(k=>n[k].every((z,i,A)=>!i||z[0]>=A[i-1][0])),mal=[];if(!ord)mal.push('desorden');if(!(den('f')<den('m')&&den('m')<=den('d')&&den('d')<=den('x')))mal.push('los niveles no crecen');if(n.f.length<a.dur/6)mal.push('pocas notas');if(hue('m')>7)mal.push('hueco de '+hue('m').toFixed(1)+' s');
 out[f]={n,beats:a.beats};es(!mal.length,f.slice(0,28),mal.join(', ')||Math.round(a.dur)+' s · '+a.bpm+' ppm · notas '+['f','m','d','x'].map(k=>n[k].length).join('/')+' · cuadran '+cuadra(n,a.golpes)+'% · hueco máx. '+hue('m').toFixed(1)+' s · '+((Date.now()-t)/1000).toFixed(1)+' s de análisis')}
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(out));total()})();
