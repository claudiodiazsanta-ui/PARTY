// Mete una canción libre en la app: la recorta, la pasa a mp3 y prepara su mapa con el mismo analizador que usa el juego.
// Uso: node incluir.js archivo id "Título" "Tema" icono "Cantante" "Autor y licencia" [segundos]
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),J=__dirname+'/../juegos/ritmo/js/',C=__dirname+'/../juegos/ritmo/canciones/';
const {analizar}=require(J+'analizar.js'),{montar,cuadra}=require(J+'mapa.js'),[,,f,id,titulo,tema,icono,cantante,autor,seg='105']=process.argv;
(async()=>{const mp=C+id+'.mp3';execFileSync('ffmpeg',['-v','error','-y','-i',f,'-t',seg,'-map','0:a','-map_metadata','-1','-af','loudnorm=I=-15:TP=-1.5,afade=t=out:st='+(seg-4)+':d=4','-ar','44100','-ac','2','-b:a','128k',mp]);
 const b=execFileSync('ffmpeg',['-v','error','-i',mp,'-ac','1','-ar','44100','-f','f32le','-'],{maxBuffer:1e9}),x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),a=await analizar(x);
 const n=montar(a.golpes,a.beats,a.dur,a.act),c={id,titulo,tema,bpm:Math.round(a.bpm),dur:+a.dur.toFixed(1)};for(const k in n)n[k]=n[k].filter(z=>z[0]+(z[3]||0)<a.dur-2.5);
 fs.writeFileSync(C+id+'.json',JSON.stringify({v:1,...c,beats:a.beats,n}));
 const l=JSON.parse(fs.readFileSync(C+'lista.json')).filter(z=>z.id!==id);l.push({...c,icono,cantante,autor,audio:'canciones/'+id+'.mp3',mapa:'canciones/'+id+'.json'});fs.writeFileSync(C+'lista.json',JSON.stringify(l,null,1));
 console.log(id,c.dur+' s',c.bpm+' ppm',Object.keys(n).map(k=>k+n[k].length).join(' '),'cuadran',cuadra(n,a.golpes)+'%')})();
