#!/usr/bin/env node
/* Karaoke en Familia: junta los móviles con su tele. Sirve la página del móvil (con https delante el navegador deja usar el micrófono)
   y pasa mensajes cortos entre los dos hasta que se conectan directamente por la wifi de casa. Si no pueden, los números siguen pasando por aquí.
   No guarda nada: ni nombres, ni notas, ni direcciones. Nunca pasa voz. Solo Node, sin librerías. Entorno: PUERTO, PAGINA (carpeta con la página del móvil) */
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');
const PUERTO=+process.env.PUERTO||7150,PAGINA=process.env.PAGINA||path.join(__dirname,'pagina'),BASE='/karaoke/';
const MAX={salas:+process.env.SALAS||150,moviles:12,porIp:+process.env.PORIP||40,movil:20000,tele:400000,porSeg:90},SIN_TELE=+process.env.SIN_TELE||15*60e3;
const TIPO={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',woff2:'font/woff2',mp4:'video/mp4',svg:'image/svg+xml'};
const F={};for(const f of fs.readdirSync(PAGINA))if(/^[a-z0-9-]+\.(html|js|woff2|mp4|svg)$/.test(f))F[f]=fs.readFileSync(path.join(PAGINA,f));
const CSP="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; font-src 'self'; connect-src 'self' ws: wss:; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const S=new Map(),IP=new Map();                       /* sala → {llave, tele, movs, t} */
const igual=(a,b)=>{const x=crypto.createHash('sha256').update(a).digest(),y=crypto.createHash('sha256').update(b).digest();return crypto.timingSafeEqual(x,y)};
const web=http.createServer((q,r)=>{
 const u=q.url.split('?')[0],cab={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex','Permissions-Policy':'camera=(), microphone=(self), geolocation=()','Content-Security-Policy':CSP};
 if(q.method!=='GET'&&q.method!=='HEAD'){r.writeHead(405,cab);return r.end()}
 if(u===BASE+'hola'){r.writeHead(200,Object.assign(cab,{'Content-Type':'text/plain','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}));return r.end('karaoke')}
 const f=u===BASE?'index.html':u.indexOf(BASE)===0?u.slice(BASE.length):'';if(!Object.prototype.hasOwnProperty.call(F,f)){r.writeHead(404,cab);return r.end()}
 const e='"'+crypto.createHash('sha1').update(F[f]).digest('hex').slice(0,16)+'"';cab.ETag=e;cab['Cache-Control']='no-cache';if(q.headers['if-none-match']===e){r.writeHead(304,cab);return r.end()}
 cab['Content-Type']=TIPO[f.split('.').pop()];cab['Content-Length']=F[f].length;r.writeHead(200,cab);r.end(q.method==='HEAD'?undefined:F[f]);
});
/* WebSocket mínimo: solo texto, con tope de tamaño y de ritmo */
function marco(op,b){const n=b.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):Buffer.from([128|op,127,0,0,0,0,n>>>24,n>>>16&255,n>>>8&255,n&255]);return Buffer.concat([h,b])}
web.on('upgrade',(q,so)=>{
 const ip=String(q.headers['x-real-ip']||so.remoteAddress),k=q.headers['sec-websocket-key'];
 if(q.url.split('?')[0]!==BASE+'ws'||!k||(IP.get(ip)||0)>=MAX.porIp){so.end('HTTP/1.1 '+(k?'429 Too Many':'400 Bad')+'\r\nConnection: close\r\n\r\n');return}
 IP.set(ip,(IP.get(ip)||0)+1);so.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(k+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');so.setNoDelay(true);
 const c={so,sala:null,id:'',tele:false,vivo:Date.now(),n:0,seg:0,di(o){if(!so.destroyed&&so.writableLength<4e6)so.write(marco(1,Buffer.from(typeof o==='string'?o:JSON.stringify(o))))},fuera(){if(!so.destroyed){so.end(marco(8,Buffer.alloc(0)));setTimeout(()=>so.destroy(),500)}}};
 let b=Buffer.alloc(0),trozos=[],peso=0,cerrado=false;const t0=setTimeout(()=>{if(!c.sala)c.fuera()},10000);
 const cierra=()=>{if(cerrado)return;cerrado=true;clearTimeout(t0);const n=(IP.get(ip)||1)-1;n>0?IP.set(ip,n):IP.delete(ip);sale(c)};so.on('close',cierra);so.on('error',()=>so.destroy());
 so.on('data',d=>{c.vivo=Date.now();b=b.length?Buffer.concat([b,d]):d;
  for(;;){if(b.length<2)return;const op=b[0]&15,fin=b[0]&128;let n=b[1]&127,i=2;if(!(b[1]&128))return so.destroy();if(n===126){if(b.length<4)return;n=b.readUInt16BE(2);i=4}else if(n===127){if(b.length<10)return;if(b.readUInt32BE(2))return so.destroy();n=b.readUInt32BE(6);i=10}
   if(n+peso>(c.tele?MAX.tele:MAX.movil))return so.destroy();if(b.length<i+4+n)return;const m=b.subarray(i,i+4),p=Buffer.from(b.subarray(i+4,i+4+n));for(let j=0;j<n;j++)p[j]^=m[j&3];b=b.subarray(i+4+n);
   if(op===8)return c.fuera();if(op===9){so.write(marco(10,p));continue}if(op===10)continue;if(op>2)return so.destroy();
   trozos.push(p);peso+=n;if(!fin)continue;const s=Buffer.concat(trozos).toString('utf8');trozos=[];peso=0;
   const g=Date.now()/1000|0;if(g!==c.seg){c.seg=g;c.n=0}if(++c.n>MAX.porSeg*(c.tele?4:1))continue;let o;try{o=JSON.parse(s)}catch(e){continue}if(o&&typeof o==='object')try{llega(c,o,s)}catch(e){}}});
});
function llega(c,o,s){
 if(o.t==='v'){c.di({t:'v'});return}/* latido: quien no lo recibe sabe que su conexión está muerta */
 if(!c.sala){
  const q=String(o.sala||'');if(!/^[a-z2-9]{12}$/.test(q))return c.fuera();let z=S.get(q);
  if(o.t==='tele'){const ll=String(o.llave||'');if(ll.length<16||ll.length>80)return c.fuera();
   if(z&&!igual(z.llave,ll)){c.di({t:'no',m:'ocupada'});return c.fuera()}if(!z){if(S.size>=MAX.salas){c.di({t:'no',m:'lleno'});return c.fuera()}z={llave:ll,tele:null,movs:new Map(),t:Date.now()};S.set(q,z)}
   if(z.tele&&z.tele!==c){const v=z.tele;z.tele=null;v.fuera()}c.sala=z;c.q=q;c.tele=true;z.tele=c;z.t=Date.now();c.di({t:'ok',movs:[...z.movs.keys()]});z.movs.forEach(m=>m.di({t:'tele',on:1}));return}
  if(o.t==='movil'){const id=String(o.id||'');if(!/^[a-z0-9]{10}$/.test(id))return c.fuera();if(!z){c.di({t:'no',m:'sala'});return c.fuera()}
   const v=z.movs.get(id);if(!v&&z.movs.size>=MAX.moviles){c.di({t:'no',m:'llena'});return c.fuera()}c.sala=z;c.q=q;c.id=id;z.movs.set(id,c);if(v)v.fuera();c.di({t:'ok',tele:z.tele?1:0});if(z.tele)z.tele.di({t:'entra',de:id});return}
  return c.fuera()}
 const z=c.sala;if(c.tele){z.t=Date.now();if(o.t!=='p'||o.d===undefined)return;const m=JSON.stringify({t:'p',d:o.d});if(o.a==='*')z.movs.forEach(x=>x.di(m));else{const x=z.movs.get(String(o.a));if(x)x.di(m)}}
 else if(o.t==='m'&&o.d!==undefined&&z.tele)z.tele.di(JSON.stringify({t:'m',de:c.id,d:o.d}));
}
function sale(c){const z=c.sala;if(!z)return;if(c.tele){if(z.tele===c){z.tele=null;z.t=Date.now();z.movs.forEach(m=>m.di({t:'tele',on:0}))}}else if(z.movs.get(c.id)===c){z.movs.delete(c.id);if(z.tele)z.tele.di({t:'sale',de:c.id})}}
/* limpieza: salas sin tele y conexiones muertas. Un corte corto de la tele no cierra la sala */
setInterval(()=>{const n=Date.now();S.forEach((z,q)=>{if(!z.tele&&n-z.t>SIN_TELE){S.delete(q);z.movs.forEach(m=>{m.sala=null;m.di({t:'no',m:'sala'});m.fuera()});return}
 [z.tele,...z.movs.values()].forEach(c=>{if(!c)return;if(n-c.vivo>45000)c.so.destroy();else if(n-c.vivo>12000&&!c.so.destroyed)c.so.write(marco(9,Buffer.alloc(0)))})})},Math.min(10000,SIN_TELE)).unref();
web.listen(PUERTO,'127.0.0.1',()=>console.log('Salas del karaoke en el puerto',web.address().port));
