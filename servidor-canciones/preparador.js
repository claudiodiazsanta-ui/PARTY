#!/usr/bin/env node
/* El trabajador de las canciones: en cuanto llega una a la carpeta, la deja lista para jugar (sonido ligero con el volumen igualado,
   título, cantante, género y mapa de notas de los cuatro niveles). La tele solo descarga el resultado.
   Usa el mismo analizador que el juego. Entorno: CARPETA, INDICE (lo escribe carpeta.py), LISTAS, MOTOR (carpeta con analizar.js, mapa.js y etiquetas.js)
   Opcional, para que las notas largas salgan de lo que se canta: VOZ (python con numpy y onnxruntime) y MODELO. Si falta o falla, la canción se prepara igual sin eso */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process');
const {CARPETA,INDICE,LISTAS,MOTOR}=process.env,{analizar}=require(path.join(MOTOR,'analizar.js')),{montar,cuadra,solo}=require(path.join(MOTOR,'mapa.js')),Etiquetas=require(path.join(MOTOR,'etiquetas.js'));
const VERSION='7',ANTES=[];              /* súbela si mejora el analizador: las canciones se preparan otra vez solas. Igual en carpeta.py */
const MONO=globalThis.Analizar.mono,sleep=ms=>new Promise(r=>setTimeout(r,ms)),clave=(n,h,v)=>crypto.createHash('sha256').update((v||VERSION)+'\n'+h+'\n'+n).digest('hex').slice(0,40);
/* dónde se canta y qué notas se mantienen (voz.py). Se guarda por el sonido exacto: aunque cambie el analizador no hay que volver a medirlo */
const voz=(mp3,sonido)=>new Promise(ok=>{const d=path.join(path.dirname(INDICE),'voz'),f=path.join(d,sonido+'.json');try{const j=JSON.parse(fs.readFileSync(f,'utf8'));if(j.v===1)return ok(j)}catch(e){}
 const {VOZ,MODELO}=process.env;if(!VOZ||!MODELO||!fs.existsSync(VOZ)||!fs.existsSync(MODELO))return ok(null);let s='';const p=spawn(VOZ,[path.join(__dirname,'voz.py'),mp3,MODELO],{stdio:['ignore','pipe','ignore']}),t=setTimeout(()=>p.kill('SIGKILL'),2400000),no=()=>{clearTimeout(t);console.log('⚠️ no he podido medir la voz: sigo sin ella');ok(null)};
 /* puede tardar minutos: sigue dando señales de vida */const l=setInterval(()=>{try{fs.writeFileSync(path.join(LISTAS,'latido'),'')}catch(e){}},60000);
 p.stdout.on('data',b=>s+=b);p.on('error',()=>{clearInterval(l);no()});p.on('close',c=>{clearInterval(l);try{const j=JSON.parse(s);if(c||j.v!==1||!Array.isArray(j.l))throw 0;clearTimeout(t);try{fs.mkdirSync(d,{recursive:true});fs.writeFileSync(f+'.tmp',s);fs.renameSync(f+'.tmp',f)}catch(e){}ok(j)}catch(e){no()}})});
class Mala extends Error{}
const ff=(a,max)=>new Promise((ok,no)=>{const p=spawn('ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file,pipe',...a],{stdio:['ignore','pipe','ignore']}),t=setTimeout(()=>p.kill('SIGKILL'),600000),L=[];let n=0;p.stdout.on('data',b=>{n+=b.length;if(n>max)p.kill('SIGKILL');else L.push(b)});p.on('error',e=>{clearTimeout(t);no(e)});p.on('close',(c,s)=>{clearTimeout(t);n>max?no(new Mala('Es muy larga: como mucho 10 minutos')):c?no(new Mala('El archivo está estropeado o no lleva sonido')):ok(Buffer.concat(L))})});
/* correcciones.json (opcional, junto al índice): {"archivo.mp3":{"titulo":"…","cantante":"…"}} */
const junto=f=>{try{return JSON.parse(fs.readFileSync(path.join(path.dirname(INDICE),f),'utf8'))}catch(e){return{}}};
/* fichas.json lo escribe carpeta.py al confirmar la canción en un catálogo. Lo corregido a mano manda */
const arregla=n=>{const z=junto('fichas.json')[n]||{},o={};if(z.c&&z.titulo){o.titulo=z.titulo;o.cantante=z.cantante}return Object.assign(o,junto('correcciones.json')[n])};
const etiqueta=(n,real,todos)=>{const e=Etiquetas(new Uint8Array(fs.readFileSync(path.join(CARPETA,real))),path.basename(n),n.includes('/')?n.split('/')[0]:'',todos.map(x=>path.basename(x)));return Object.assign(e,arregla(n))};
/* Al cambiar la carpeta se repasan los nombres de todas: una canción nueva puede aclarar quién canta otra. La corregida estrena número, y así la tele la cambia sola */
const REV=()=>path.join(LISTAS,'revisiones.json'),leeRev=()=>{try{return JSON.parse(fs.readFileSync(REV(),'utf8'))}catch(e){return{}}};
function repasa(x){const R=leeRev(),todos=Object.keys(x);let c=0;for(const n in x){const id=clave(n,x[n][1]),a=path.join(LISTAS,R[id]||id);try{const j=JSON.parse(fs.readFileSync(a+'.json','utf8')),e=etiqueta(n,x[n][2],todos);if(['titulo','cantante','tema'].every(k=>j[k]===e[k]))continue;
  const d=crypto.createHash('sha256').update(id+JSON.stringify(e)).digest('hex').slice(0,40),b=path.join(LISTAS,d);if(a!==b)fs.copyFileSync(a+'.mp3',b+'.mp3');fs.writeFileSync(b+'.json.tmp',JSON.stringify(Object.assign(j,e)));fs.renameSync(b+'.json.tmp',b+'.json');R[id]=d;c++;console.log('✏️ '+n+' → '+e.titulo+' · '+e.cantante)}catch(e){}}
 if(c){fs.writeFileSync(REV()+'.tmp',JSON.stringify(R));fs.renameSync(REV()+'.tmp',REV())}}
async function prepara(n,real,id,todos,h){
 const f='file:'+path.join(CARPETA,real),tmp=path.join(LISTAS,id+'.tmp.mp3'),fin=path.join(LISTAS,id);
 try{
  const et=etiqueta(n,real,todos);
  /* si solo ha cambiado cómo se leen los nombres, no hace falta analizar otra vez */
  for(const v of ANTES){const a=path.join(LISTAS,clave(n,h,v));if(fs.existsSync(a+'.json')&&fs.existsSync(a+'.mp3')){const j=Object.assign(JSON.parse(fs.readFileSync(a+'.json','utf8')),et);fs.copyFileSync(a+'.mp3',fin+'.mp3');fs.writeFileSync(fin+'.json.tmp',JSON.stringify(j));fs.renameSync(fin+'.json.tmp',fin+'.json');return j}};
  await ff(['-y','-i',f,'-map','0:a:0','-t','601','-map_metadata','-1','-af','loudnorm=I=-15:TP=-1.5','-ar','44100','-ac','2','-c:a','libmp3lame','-b:a','160k',tmp],1e6);
  const mp=fs.readFileSync(tmp),sonido=crypto.createHash('sha256').update(mp).digest('hex'),V=await voz(tmp,sonido);   /* antes de cargar la canción entera, para no juntar las dos memorias */
  /* se analiza el mp3 ya hecho, no el original: así el mapa cae en la milésima exacta de lo que va a sonar en la tele */
  const b=await ff(['-i','file:'+tmp,'-ac','2','-ar','44100','-f','f32le','-'],600.5*44100*8),m=b.length>>3,I=new DataView(b.buffer,b.byteOffset),A=new Float32Array(m),B=new Float32Array(m);for(let i=0;i<m;i++){A[i]=I.getFloat32(i*8,true);B[i]=I.getFloat32(i*8+4,true)}
  if(m<44100*12)throw new Mala('Es muy corta: hacen falta al menos 12 segundos');
  const a=await analizar(MONO({length:m,numberOfChannels:2,sampleRate:44100,getChannelData:c=>c?B:A})),q=montar(a.golpes,a.beats,a.dur,a.act,Object.assign(a,V?{voz:V}:{}));if(q.f.length<8)throw new Mala('No encuentro golpes claros en esta grabación');
  const j={v:1,...et,dur:+a.dur.toFixed(1),bpm:a.bpm,cuadra:cuadra(q,a.golpes),sonido,beats:a.beats.map(x=>+x.toFixed(3)),unos:a.unos,av:q.av,pa:q.pa,n:solo(q)};
  fs.renameSync(tmp,fin+'.mp3');fs.writeFileSync(fin+'.json.tmp',JSON.stringify(j));fs.renameSync(fin+'.json.tmp',fin+'.json');return j;
 }finally{fs.rmSync(tmp,{force:true})}
}
(async()=>{fs.mkdirSync(LISTAS,{recursive:true});for(const f of fs.readdirSync(LISTAS))if(/\.tmp/.test(f))fs.rmSync(path.join(LISTAS,f));
 console.log('Trabajador de canciones en marcha');const intentos={};let limpia=0,firma='';
 for(;;){fs.writeFileSync(path.join(LISTAS,'latido'),'');let x={};try{x=JSON.parse(fs.readFileSync(INDICE,'utf8'))}catch(e){}
  const vivas=new Set();let hecho=false;
  for(const n in x){const[,h,real]=x[n],id=clave(n,h),p=path.join(LISTAS,id);vivas.add(id);if(hecho||fs.existsSync(p+'.json')||fs.existsSync(p+'.mal')||(intentos[id]||0)>Date.now())continue;
   const t=Date.now();try{const j=await prepara(n,real,id,Object.keys(x),h);console.log('✅ '+j.titulo+' · '+((Date.now()-t)/1000).toFixed(1)+' s · fácil '+j.n.f.length+', medio '+j.n.m.length+', difícil '+j.n.d.length+', experto '+j.n.x.length)}
   catch(e){if(e instanceof Mala){fs.writeFileSync(p+'.mal',e.message);console.log('❌ '+n+': '+e.message)}else{intentos[id]=Date.now()+300000;console.log('⚠️ '+n+': '+(e.code||e.message)+'. Lo intento otra vez en 5 minutos')}}hecho=true}   /* de una en una, y se vuelve a mirar la carpeta */
  if(!hecho){let m='';for(const q of ['correcciones.json','fichas.json'])try{m+=fs.statSync(path.join(path.dirname(INDICE),q)).mtimeMs+' '}catch(e){}const f=m+JSON.stringify(Object.keys(x).sort().map(n=>[n,x[n][1]]));if(f!==firma){firma=f;repasa(x)}}
  const R=leeRev();for(const k in R)if(vivas.has(k))vivas.add(R[k]);vivas.add('revisiones');vivas.add('latido');
  if(Date.now()-limpia>3600000&&Object.keys(x).length){limpia=Date.now();for(const f of fs.readdirSync(LISTAS)){const p=path.join(LISTAS,f);if(!vivas.has(f.split('.')[0])&&Date.now()-fs.statSync(p).mtimeMs>30*864e5)fs.rmSync(p)}}   /* copias preparadas de canciones quitadas hace más de un mes */
  await sleep(hecho?200:3000)}
})();
