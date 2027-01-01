// El servidor de la app: archivos, seguridad, canciones, 8 móviles cargando y tocando a la vez
const {monta,es,total,sleep}=require('./comun.js'),net=require('net'),fs=require('fs');
(async()=>{const m=await monta(8310),B=m.B,pt=+new URL(B).port;await m.nav.close();
 const crudo=(r)=>new Promise(k=>{const s=net.connect(pt,'127.0.0.1',()=>s.write(r));let d='';s.on('data',x=>{d+=x;s.end()});s.on('close',()=>k(d));s.on('error',()=>k(d))});
 for(const u of ['','juegos.json','juegos/party/','juegos/ritmo/','juegos/ritmo/mando.html','juegos/ritmo/canciones/barrio.mp3','comun/red.js'])es((await fetch(B+u)).status===200,'sirve /'+u);
 es((await(await fetch(B+'juegos/party/')).text()).includes('window.FAMILIA={hub:1'),'el Party sabe que está en la tele');
 for(const u of ['/../../etc/passwd','/juegos/../../../etc/passwd','/%2e%2e/etc/passwd','/.git/config','/juegos/..%2f..%2fx','//etc/passwd','/canciones/../index.html','/.gitignore'])es(/^HTTP\/1.1 404/.test(await crudo('GET '+u+' HTTP/1.1\r\nHost: x\r\n\r\n')),'no deja salir de la carpeta: '+u);
 const H={'X-Familia':'1'};es((await fetch(B+'canciones/abcdefgh.wav',{method:'PUT',body:'x'}).catch(()=>({status:0}))).status!==200,'otra web no puede subir nada');
 const b=Buffer.alloc(9e6,7);es((await fetch(B+'canciones/abcdefgh.wav',{method:'PUT',headers:H,body:b})).status===200,'sube una canción');es((await(await fetch(B+'canciones/')).json()).length===0,'a medio subir no aparece');
 await fetch(B+'canciones/abcdefgh.meta',{method:'PUT',headers:H,body:'{"titulo":"x"}'});es((await(await fetch(B+'canciones/')).json())[0]==='abcdefgh','completa sí aparece');es(Buffer.from(await(await fetch(B+'canciones/abcdefgh.wav')).arrayBuffer()).equals(b),'se descarga idéntica');
 es((await fetch(B+'canciones/..%2fx.wav',{method:'PUT',headers:H,body:'x'}).catch(()=>({status:0}))).status!==200,'nombre raro rechazado');
 await new Promise(k=>{const s=net.connect(pt,'127.0.0.1',()=>s.write('PUT /canciones/cortadaaa.wav HTTP/1.1\r\nHost: x\r\nX-Familia: 1\r\nContent-Length: 5000\r\n\r\nabc'));s.on('error',()=>{});setTimeout(()=>{s.destroy();k()},400)});await sleep(400);es(!fs.readdirSync(m.dir).some(f=>/cortada/.test(f)),'una subida cortada no deja restos');
 await fetch(B+'canciones/abcdefgh',{method:'DELETE',headers:H});es(fs.readdirSync(m.dir).length===0,'borra');
 /* 8 móviles: 6 descargas a la vez cada uno, mantienen la conexión abierta y además el canal de juego */
 const as=['','comun/red.js','juegos/ritmo/js/juez.js','juegos/ritmo/js/pista.js','juegos/ritmo/js/mando.js','juegos/ritmo/canciones/orbita.mp3'];
 const so=[],abre=u=>new Promise(k=>{const s=net.connect(pt,'127.0.0.1',()=>s.write('GET /'+u+' HTTP/1.1\r\nHost: x\r\n\r\n'));so.push(s);let n=0;s.once('data',d=>k(/200 OK/.test(d)));s.on('error',()=>k(false));s.on('close',()=>k(false))});
 es((await Promise.all([...Array(8)].flatMap(()=>as.map(abre)))).every(x=>x),'48 descargas abiertas a la vez sin rechazar a nadie');
 const S=s=>{const b=Buffer.from(s);return Buffer.concat([Buffer.from([b.length>>8,b.length&255]),b])},P=(h,...x)=>{const b=Buffer.concat(x);let n=b.length;const l=[];do{const d=n%128;n>>=7;l.push(n?d|128:d)}while(n);return Buffer.concat([Buffer.from([h,...l]),b])};
 const con=id=>new Promise((k,no)=>{const w=new WebSocket(B.replace('http','ws')+'mqtt','mqtt');w.binaryType='arraybuffer';w.onerror=no;w.onopen=()=>w.send(P(0x10,S('MQTT'),Buffer.from([4,2,0,60]),S(id)));w.onmessage=()=>k(w)}),T='pfam1/ABCDEF/ritmo/t';
 const tv=await con('tv'),G={};let ll=0,mal=0;const lat=[];tv.onmessage=e=>{const b=Buffer.from(e.data);if(b[0]>>4!==3)return;const s=b.toString(),a=JSON.parse(s.slice(s.indexOf('[')));ll++;if((G[a[0]]||0)+1!==a[1])mal++;G[a[0]]=a[1];lat.push(performance.now()-a[5])};tv.send(P(0x82,Buffer.from([0,1]),S(T),Buffer.from([0])));await sleep(200);
 const c=await Promise.all([...Array(8)].map((_,i)=>con('m'+i)));let n=0;const k=Array(8).fill(0),iv=c.map((w,i)=>setInterval(()=>{n++;w.send(P(0x30,S(T),Buffer.from(JSON.stringify(['m'+i,++k[i],1,0,null,performance.now()]))))},48+i));await sleep(10000);iv.forEach(clearInterval);await sleep(400);lat.sort((a,b)=>a-b);
 es(ll===n&&!mal,'8 mandos a unos 20 toques por segundo: ninguno perdido, desordenado ni cambiado de dueño',n+' enviados, '+ll+' recibidos, máx. '+lat[lat.length-1].toFixed(1)+' ms');
 so.forEach(s=>s.destroy());await m.fin().catch(()=>{});total();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
