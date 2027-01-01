/* Trae del servidor lo que el karaoke necesita de cada canción: letra con tiempos y notas (.kar), música sin voz (.ins) y la voz aparte, para la guía (.voz).
   Las canciones son las mismas de Ritmo. Una vez en la tele, aquí se quedan */
(function(){
const {nget,sset,json}=FAMJ,enc=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join(''),H={'X-Familia':'1'};
const lee=()=>{const m=/^familia:(https:\/\/[A-Za-z0-9.-]{3,80}(?::\d{2,5})?(?:\/[A-Za-z0-9_-]{1,40}){0,4}):([A-Za-z0-9]{20,64})$/.exec(String(nget('rt_vps')||'').replace(/\s/g,''));return m?{u:m[1],k:m[2]}:null};
async function pide(v,ruta,ms){const a=window.AbortController?new AbortController():null,tm=setTimeout(()=>a&&a.abort(),ms),s=a?a.signal:undefined;try{const t=(await(await fetch(v.u+'/hora',{cache:'no-store',signal:s})).text()).trim(),k=await crypto.subtle.importKey('raw',enc.encode(v.k),{name:'HMAC',hash:'SHA-256'},false,['sign']),f=hex(await crypto.subtle.sign('HMAC',k,enc.encode('GET\n'+ruta+'\n'+t+'\n')));const r=await fetch(v.u+ruta,{cache:'no-store',signal:s,headers:{'X-Hora':t,'X-Firma':f}});if(!r.ok)throw new Error(r.status===404?'no':'http');return new Uint8Array(await r.arrayBuffer())}finally{clearTimeout(tm)}}
/* op: {libre(), cambio(), lib(): canciones con k (clave) y h (versión)} */
window.Bajar=function(op){let activo=false,tm=0;const B={txt:'',get tengo(){return json('kr_bib',{})},
 async ya(){clearTimeout(tm);if(activo)return;const v=lee();if(!v||!window.FAMILIA)return;activo=true;let esp=300000;
  try{const Q=JSON.parse(new TextDecoder().decode(await pide(v,'/karaoke',20000))),L=op.lib(),K=json('kr_bib',{});let falta=0,pend=0;const ids={};L.forEach(c=>ids[c.id]=1);for(const k in K)if(!ids[k])delete K[k];
   const par=Q.map(q=>({q,c:L.find(c=>c.k===q.k&&c.h===q.h)})).filter(x=>x.c);
   const baja=async(c,q,que,ext,h)=>{const t=K[c.id]&&K[c.id].s===q.s?K[c.id]:{s:q.s};if(!h||t[que]===h)return;while(!op.libre())await new Promise(r=>setTimeout(r,1500));const d=await pide(v,'/k/'+q.s+ext,600000);if(hex(await crypto.subtle.digest('SHA-256',d)).slice(0,40)!==h)throw new Error('cortada');
    while(!op.libre())await new Promise(r=>setTimeout(r,1500));const r=await fetch('/canciones/'+c.id+{j:'.kar',i:'.ins',v:'.voz'}[que],{method:'PUT',headers:H,body:d});if(!r.ok)throw new Error(r.status===507?'sitio':'tele');t[que]=h;if(que==='j')t.ok=q.ok;K[c.id]=t;sset('kr_bib',JSON.stringify(K));op.cambio()};
   /* primero todas las letras, que pesan poco; luego la música sin voz */
   for(const e of [['j','.json'],['v','.v.mp3'],['i','.i.mp3']])for(const {q,c} of par)try{if(e[0]==='j'||q.ok)await baja(c,q,e[0],e[1],q[e[0]])}catch(x){if(x.message==='sitio')throw x;falta++}
   sset('kr_bib',JSON.stringify(K));pend=Q.filter(q=>!q.j).length;B.txt=pend?'⏳ El servidor está preparando '+pend+(pend===1?' canción':' canciones')+' para cantar':'✅ Todo preparado';if(falta||pend)esp=45000;op.cambio()
  }catch(e){B.txt=e.message==='sitio'?'❌ La tele no tiene sitio libre':'⚠️ No conecto con el servidor; se puede cantar lo que ya está en la tele si hay internet para los móviles';esp=30000;op.cambio()}
  activo=false;tm=setTimeout(B.ya,esp)}};return B};
})();
