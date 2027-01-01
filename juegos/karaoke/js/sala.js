/* La tele y los móviles del karaoke. El navegador solo deja usar el micrófono en páginas seguras, así que el móvil entra por el servidor de la familia;
   después los dos se conectan directamente por la wifi. Si eso falla, los números pasan por el servidor */
(function(){
const {nget,sset}=FAMJ,A='abcdefghijkmnpqrstuvwxyz23456789',azar=n=>{const b=crypto.getRandomValues(new Uint8Array(n));let s='';b.forEach(x=>s+=A[x&31]||A[0]);return s};
/* la dirección sale del enlace de la carpeta de canciones: no está escrita en la app */
const servidor=()=>{const f=nget('kr_servidor');if(f&&/^https?:\/\/[A-Za-z0-9.:-]{3,80}(\/[A-Za-z0-9_-]{1,40}){0,3}$/.test(f))return f;const m=/^familia:(https:\/\/[A-Za-z0-9.-]{3,80}(?::\d{2,5})?)(?:\/[A-Za-z0-9_-]{1,40}){0,4}:[A-Za-z0-9]{20,64}$/.exec(String(nget('rt_vps')||''));return m?m[1]+'/karaoke':''};
/* cb: llega(id,dato,directo), entra(id), sale(id), estado(on), voz(id,flujo) */
window.Sala=function(cb){
 let g=null;try{g=JSON.parse(nget('kr_sala')||'null')}catch(e){}if(!g||!/^[a-z2-9]{12}$/.test(g.s||'')||!g.k||Date.now()-(g.t||0)>12*3600e3)g={s:azar(12),k:azar(40),t:Date.now()};sset('kr_sala',JSON.stringify(g));
 let ws=null,ok=false,esp=1000,tm=0,ul=0,late=false;const PC={};
 const X={get on(){return ok},get puesto(){return !!servidor()},get url(){const u=servidor();return u?u+'/#'+g.s:''},/* si por la wifi no llega nada en 2 segundos, se contesta por el servidor */directo:id=>!!(PC[id]&&PC[id].dc&&PC[id].dc.readyState==='open'&&performance.now()-(PC[id].vu||0)<2000),
  /* rapido: por la wifi si se puede */
  a(id,d,rapido){if((rapido||!ok)&&X.directo(id))try{PC[id].dc.send(JSON.stringify(d));return}catch(e){}if(ok&&ws.readyState===1)ws.send(JSON.stringify({t:'p',a:id,d}))},
  todos(d){if(ok&&ws.readyState===1){ws.send(JSON.stringify({t:'p',a:'*',d}));return}/* sin servidor, a los que están por la wifi les llega igual */const s=JSON.stringify(d);Object.keys(PC).forEach(id=>{if(X.directo(id))try{PC[id].dc.send(s)}catch(e){}})},
  ya(){if(!ws){clearTimeout(tm);conecta()}},
  fuera(id){const p=PC[id];if(p){delete PC[id];try{p.close()}catch(e){}}}};
 function conecta(){const u=servidor();if(!u){tm=setTimeout(conecta,3000);return}let w;try{w=new WebSocket(u.replace(/^http/,'ws')+'/ws')}catch(e){tm=setTimeout(conecta,5000);return}
  ws=w;const t=setTimeout(()=>{if(w===ws&&!ok)w.close()},8000);w.onopen=()=>w.send(JSON.stringify({t:'tele',sala:g.s,llave:g.k}));
  w.onmessage=e=>{if(w!==ws)return;ul=Date.now();let o;try{o=JSON.parse(e.data)}catch(x){return}if(o.t==='v'){late=true;return}
   if(o.t==='ok'){clearTimeout(t);ok=true;esp=1000;cb.estado(true);(o.movs||[]).forEach(cb.entra)}else if(o.t==='no'){if(o.m==='ocupada'){g={s:azar(12),k:azar(40),t:Date.now()};sset('kr_sala',JSON.stringify(g))}}
   else if(o.t==='entra')cb.entra(o.de);else if(o.t==='sale')cb.sale(o.de);else if(o.t==='m')dato(o.de,o.d,false)};
  w.onclose=()=>{clearTimeout(t);if(w!==ws)return;ws=null;const q=ok;ok=false;if(q)cb.estado(false);tm=setTimeout(conecta,esp);esp=Math.min(15000,esp*1.7)}}
 function dato(id,d,dir){if(!d||typeof d!=='object')return;if(d.sdp)return contesta(id,d.sdp);if(d.ice){const p=PC[id];if(p){if(p.listo)p.addIceCandidate(d.ice).catch(()=>{});else p.cola.push(d.ice)}return}cb.llega(id,d,dir)}
 async function contesta(id,sdp){if(!window.RTCPeerConnection)return;X.fuera(id);let p;try{p=new RTCPeerConnection({iceServers:[]})}catch(e){return}PC[id]=p;p.cola=[];
  p.onicecandidate=e=>{if(PC[id]===p&&e.candidate)X.a(id,{ice:e.candidate.toJSON?e.candidate.toJSON():e.candidate})};
  p.ondatachannel=e=>{const c=e.channel;p.dc=c;c.onmessage=m=>{if(PC[id]!==p)return;p.vu=performance.now();try{dato(id,JSON.parse(m.data),true)}catch(x){}};c.onopen=()=>{p.vu=performance.now();cb.entra(id,true)}};
  p.ontrack=e=>{if(PC[id]===p)cb.voz(id,e.streams[0]||new MediaStream([e.track]),p)};
  try{await p.setRemoteDescription(sdp);p.listo=true;p.cola.forEach(c=>p.addIceCandidate(c).catch(()=>{}));await p.setLocalDescription(await p.createAnswer());if(PC[id]===p)X.a(id,{sdp:{type:p.localDescription.type,sdp:p.localDescription.sdp}})}catch(e){}}
 /* latido: si el servidor no contesta en 8 segundos, la conexión está muerta (un parpadeo de la wifi) y se abre otra sin esperar */
 const otra=()=>{const w=ws;ws=null;if(ok){ok=false;cb.estado(false)}if(w)try{w.close()}catch(e){}clearTimeout(tm);esp=1000;conecta()};
 setInterval(()=>{if(!ws||ws.readyState!==1||!ok)return;if(late&&Date.now()-ul>8000){otra();return}ws.send('{"t":"v"}')},2500);addEventListener('online',()=>{if(!ws||Date.now()-ul>6000)otra()});
 conecta();return X};
window.Sala.servidor=servidor;
})();
