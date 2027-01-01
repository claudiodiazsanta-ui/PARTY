/* Lo común a los juegos: guardado, conexión con la tele (MQTT mínimo sobre WebSocket, el mismo que usa el Party), reloj y QR */
(function(){
const NAT=window.AppTV&&AppTV.put&&AppTV.get?AppTV:null,mem={};
const sget=k=>{let v=null;try{v=localStorage.getItem(k)}catch(e){v=mem[k]||null}if(v===null&&NAT)try{v=NAT.get(k)||null}catch(e){}return v};
/* en la tele manda la copia de la app: no depende del puerto en el que haya arrancado el servidor */
const nget=k=>{if(NAT)try{const v=NAT.get(k);if(v)return v}catch(e){}return sget(k)};
const sset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){mem[k]=v}if(NAT)try{NAT.put(k,v)}catch(e){}};
const sdel=k=>{try{localStorage.removeItem(k)}catch(e){}delete mem[k];if(NAT)try{NAT.put(k,'')}catch(e){}};
const json=(k,d)=>{try{const x=JSON.parse(nget(k)||'null');return x===null?d:x}catch(e){return d}};
const esc=s=>String(s===undefined||s===null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=n=>{const a='abcdefghijkmnpqrstuvwxyz23456789';let s='';for(let i=0;i<(n||10);i++)s+=a[Math.random()*a.length|0];return s};
function MQ(url,cid,cb){
 const enc=new TextEncoder(),dec=new TextDecoder();let ws=null,buf=new Uint8Array(0),cerrado=false,ping=0,con=0,rt=0,subs=[],ok=false,pid=0,last=0;
 const cat=(...a)=>{const o=new Uint8Array(a.reduce((s,x)=>s+x.length,0));let p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o};
 const str=s=>{const b=enc.encode(s);return cat(Uint8Array.of(b.length>>8,b.length&255),b)};
 const vl=n=>{const o=[];do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d)}while(n>0);return Uint8Array.from(o)};
 const pkt=(h,b)=>cat(Uint8Array.of(h),vl(b.length),b),send=u=>{try{if(ws&&ws.readyState===1){ws.send(u);return true}}catch(e){}return false};
 const sendSub=l=>{pid=pid%65534+1;send(pkt(0x82,cat(Uint8Array.of(pid>>8,pid&255),...l.map(t=>cat(str(t),Uint8Array.of(0))))))};
 function trata(h,b){const t=h>>4;
  if(t===2){ok=true;clearTimeout(con);clearInterval(ping);last=Date.now();ping=setInterval(()=>{if(Date.now()-last>12000){drop();return}send(Uint8Array.of(0xC0,0))},4000);if(subs.length)sendSub(subs);cb.estado&&cb.estado(true)}
  else if(t===3){const tl=b[0]<<8|b[1];cb.msg(dec.decode(b.subarray(2,2+tl)),dec.decode(b.subarray(2+tl)))}}
 function lee(){for(;;){if(buf.length<2)return;let rl=0,m=1,i=1,x;for(;;){if(i>=buf.length)return;x=buf[i++];rl+=(x&127)*m;m*=128;if(!(x&128))break}
  if(buf.length<i+rl)return;const h=buf[0],b=buf.slice(i,i+rl);buf=buf.slice(i+rl);trata(h,b)}}
 function drop(){const w=ws;ws=null;const was=ok;ok=false;clearTimeout(con);clearInterval(ping);clearTimeout(rt);try{w&&w.close()}catch(e){}if(was&&cb.estado)cb.estado(false);open()}
 function open(){if(cerrado)return;try{ws=new WebSocket(url,'mqtt')}catch(e){rt=setTimeout(open,1000);return}
  const yo=ws;ws.binaryType='arraybuffer';buf=new Uint8Array(0);ok=false;con=setTimeout(()=>{if(yo===ws)drop()},4000);
  ws.onopen=()=>send(pkt(0x10,cat(str('MQTT'),Uint8Array.of(4,2,0,30),str(cid))));
  ws.onmessage=e=>{if(yo!==ws)return;last=Date.now();buf=buf.length?cat(buf,new Uint8Array(e.data)):new Uint8Array(e.data);lee()};
  ws.onclose=()=>{if(yo!==ws)return;clearTimeout(con);clearInterval(ping);const was=ok;ok=false;if(was&&cb.estado)cb.estado(false);if(!cerrado)rt=setTimeout(open,700)}}
 open();
 return{sub(l){l.forEach(t=>{if(subs.indexOf(t)<0)subs.push(t)});if(ok)sendSub(l)},pub:(t,p,r)=>ok&&send(pkt(0x30|(r?1:0),cat(str(t),enc.encode(p)))),get ok(){return ok},kick(){if(!cerrado)drop()},close(){cerrado=true;clearTimeout(rt);clearTimeout(con);clearInterval(ping);try{ws&&ws.close()}catch(e){}}};
}
/* Reloj del móvil respecto a la tele: muchas idas y vueltas, y mandan las más rápidas */
function Reloj(){let L=[];return{off:0,rtt:null,listo:false,
 dato(c,s){const n=performance.now(),r=n-c;if(r<0||r>3000)return;L.push({r,o:s-(c+n)/2,n});L=L.filter(x=>n-x.n<30000).slice(-40);const b=L.slice().sort((a,z)=>a.r-z.r).slice(0,Math.max(1,Math.min(4,L.length>>1)));const o=b.reduce((q,x)=>q+x.o,0)/b.length;this.off=o;this.rtt=b[0].r;this.listo=L.length>=4},
 limpia(){L=[];this.listo=false}}}
function qrSVG(t){const q=qrcode(0,'M');q.addData(t);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+x+' '+y+'h1v1h-1z';return '<svg class="qr" viewBox="-3 -3 '+(n+6)+' '+(n+6)+'" shape-rendering="crispEdges"><path fill="#fff" d="M-3-3h'+(n+6)+'v'+(n+6)+'h-'+(n+6)+'z"/><path fill="#0a0a1e" d="'+d+'"/></svg>'}
window.FAMJ={NAT,sget,nget,sset,sdel,json,esc,uid,MQ,Reloj,qrSVG};
})();
