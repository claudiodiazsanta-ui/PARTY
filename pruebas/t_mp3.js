// ¿El mp3 que oye la tele empieza en la milésima correcta? Compara el audio descodificado por el navegador con el original (/tmp/*.wav de componer.js)
const {monta,es,total}=require('./comun.js'),fs=require('fs');
(async()=>{const m=await monta(8330),p=await(await m.nav.newContext()).newPage();await p.goto(m.B+'juegos.json');
 for(const c of ['barrio','cumbia','orbita','campanas']){const w=fs.readFileSync('/tmp/'+c+'.wav').subarray(44),n=44100*8,x=[];for(let i=44100*4;i<44100*4+n;i++)x.push(w.readInt16LE(i*4));
  const d=await p.evaluate(async([c,x])=>{const a=await new OfflineAudioContext(1,1,44100).decodeAudioData(await(await fetch('/juegos/ritmo/canciones/'+c+'.mp3')).arrayBuffer()),y=a.getChannelData(0);let b=-1e18,bl=0;for(let l=-2400;l<=2400;l+=4){let s=0;for(let i=0;i<x.length;i+=7)s+=x[i]*y[44100*4+i+l];if(s>b){b=s;bl=l}}return bl/44.1},[c,x]);es(Math.abs(d)<2,c+'.mp3 alineado',d.toFixed(2)+' ms')}
 await m.fin();total();process.exit()})();
