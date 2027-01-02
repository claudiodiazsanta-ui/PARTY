/* Carpeta del ordenador → servidor → tele. Códigos: familia:IP:PUERTO:CLAVE (canciones.py) o familia:https://sitio/ruta:CLAVE (carpeta.py). Baja las canciones nuevas, prepara su mapa y las deja guardadas: luego se juega sin internet */
(function(){
const {nget,sset,sdel,json,uid}=FAMJ,enc=new TextEncoder(),H={'X-Familia':'1'};
const hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
const lee=c=>{const m=/^familia:([A-Za-z0-9.-]{3,80}):(\d{2,5}):([A-Za-z0-9]{20,64})$/.exec(String(c||'').replace(/\s/g,''));if(m)return{u:'http://'+m[1]+':'+m[2],k:m[3]};const s=/^familia:(https:\/\/[A-Za-z0-9.-]{3,80}(?::\d{2,5})?(?:\/[A-Za-z0-9_-]{1,40}){0,4}):([A-Za-z0-9]{20,64})$/.exec(String(c||'').replace(/\s/g,''));return s?{u:s[1],k:s[2]}:null};
function corta(ms){const a=window.AbortController?new AbortController():null,t=setTimeout(()=>a&&a.abort(),ms);return{s:a?a.signal:undefined,fin(){clearTimeout(t)}}}
async function pide(v,ruta,ms){const c=corta(ms);try{const t=(await(await fetch(v.u+'/hora',{cache:'no-store',signal:c.s})).text()).trim();const k=await crypto.subtle.importKey('raw',enc.encode(v.k),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const f=hex(await crypto.subtle.sign('HMAC',k,enc.encode('GET\n'+ruta+'\n'+t+'\n')));const r=await fetch(v.u+ruta,{cache:'no-store',signal:c.s,headers:{'X-Hora':t,'X-Firma':f}});if(r.status===403)throw new Error('clave');if(!r.ok)throw new Error('http');return new Uint8Array(await r.arrayBuffer())}finally{c.fin()}}
const nombre=b=>{const s=atob(b.replace(/-/g,'+').replace(/_/g,'/'));return new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0))).normalize('NFC')};
const pon=async(f,b)=>{const r=await fetch('/canciones/'+f,{method:'PUT',headers:H,body:b});if(!r.ok)throw new Error(r.status===507?'sitio':'tele')};
const limpio=(s,n)=>s.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
const lis=a=>Array.isArray(a)&&a.length<9999&&a.every(x=>typeof x==='number')?a:undefined;
function analiza(x){return new Promise((ok,no)=>{const w=new Worker('js/trabajador.js'),t=setTimeout(()=>{w.terminate();no(new Error('mapa'))},240000),f=()=>{clearTimeout(t);w.terminate()};w.onmessage=e=>{f();e.data.ok?ok(e.data):no(new Error('mapa'))};w.onerror=()=>{f();no(new Error('mapa'))};w.postMessage(x.buffer,[x.buffer])})}
/* op: {libre() ¿se puede trabajar ahora?, di(texto), cambio()} */
window.Sincro=function(op){
 let activo=false;
 async function preparadas(v,Q){
  const hay={};let nuevas=0,i=0;for(const id of await(await fetch('/canciones/',{cache:'no-store'})).json())try{const m=await(await fetch('/canciones/'+id+'.meta',{cache:'no-store'})).json();if(m.vps)hay[m.vps]={id,h:m.h,m}}catch(e){}
  const estan={};Q.forEach(x=>estan[x.k]=1);if(Q.length)for(const b in hay)if(!estan[b]){await fetch('/canciones/'+hay[b].id,{method:'DELETE',headers:H});nuevas++}
  let seg=0,sin=0;const F=Q.filter(x=>x.e==='lista'&&!(hay[x.k]&&hay[x.k].h===x.id)),mal=Q.filter(x=>x.e==='mal'),esp=Q.filter(x=>x.e==='espera'||x.e==='parado').length;
  for(const x of F)try{while(!op.libre())await new Promise(r=>setTimeout(r,1500));
   const j=JSON.parse(new TextDecoder().decode(await pide(v,'/p/'+x.id+'.json',60000))),id=hay[x.k]?hay[x.k].id:uid(10),meta={titulo:limpio(j.titulo,40)||'Canción',cantante:limpio(j.cantante,40),tema:limpio(String(x.g||''),24)||limpio(j.tema,24),dur:+j.dur,bpm:+j.bpm,vps:x.k,h:x.id,ext:'aud'};if(hay[x.k]&&hay[x.k].m.c){meta.c=hay[x.k].m.c;meta.disco=hay[x.k].m.disco}S.di('Bajando '+(++i)+' de '+F.length+': '+meta.titulo);
   let d=null;for(let t=0;!d;t++)try{d=await pide(v,'/p/'+x.id+'.mp3',600000);if(hex(await crypto.subtle.digest('SHA-256',d))!==j.sonido){d=null;throw new Error('cortada')}}catch(e){d=null;if(t>=3||e.message==='clave')throw e;await new Promise(r=>setTimeout(r,1000<<t))}
   await pon(id+'.aud',d);await pon(id+'.json',JSON.stringify(Object.assign({v:1,id,beats:j.beats,unos:lis(j.unos),av:lis(j.av),pa:lis(j.pa),n:j.n},meta)));await pon(id+'.meta',JSON.stringify(meta));hay[x.k]={id,h:x.id,m:meta};nuevas++;seg=0;op.cambio()}
  /* una canción que no baja bien no frena a las demás: se sigue y se reintenta más tarde. Dos seguidas: es la conexión */
  catch(e){if(e.message==='clave'||e.message==='sitio'||++seg>1)throw e;sin++}
  /* género: lo averigua el servidor, a veces después de que la canción ya esté en la tele */
  for(const x of Q){const o=hay[x.k],g=limpio(String(x.g||''),24);if(!o||!g||o.m.tema===g)continue;try{await pon(o.id+'.meta',JSON.stringify(Object.assign(o.m,{tema:g})));nuevas++}catch(e){}}
  /* carátulas: si falla alguna no pasa nada, se queda la de colores y se intenta otro día */
  for(const x of Q)if(hay[x.k]&&/^[0-9a-f]{40}$/.test(x.c||'')&&hay[x.k].m.c!==x.c)try{while(!op.libre())await new Promise(r=>setTimeout(r,1500));const o=hay[x.k],d=await pide(v,'/p/'+x.c+'.jpg',30000);if(d[0]!==255||d[1]!==216)continue;await pon(o.id+'.jpg',d);await pon(o.id+'.meta',JSON.stringify(Object.assign(o.m,{c:x.c,disco:limpio(String(x.d||''),50)})));nuevas++;if(++i%4===0)op.cambio()}catch(e){}
  if(sin&&!esp)S.tm=setTimeout(()=>S.ya(),60000);S.nf=0;S.di((esp?'⏳ El servidor está preparando '+esp+(esp>1?' canciones':' canción')+'. Listas: ':'✅ Carpeta al día: ')+(Q.length-mal.length-esp-sin)+(esp?'':' canciones')+(mal.length?'. No se pueden usar: '+mal.slice(0,3).map(x=>x.n.split('/').pop()).join(', ')+(mal.length>3?'…':''):'')+(sin?'. Queda '+sin+' por bajar: lo intento otra vez en un minuto':''));if(nuevas)op.cambio();if(esp)S.tm=setTimeout(()=>S.ya(),8000);
 }
 const S={txt:'',
  get puesto(){return !!lee(nget('rt_vps'))},
  pon(c){if(!c){sdel('rt_vps');sdel('rt_vps_mal');S.di('');return true}if(!lee(c))return false;sset('rt_vps',String(c).replace(/\s/g,''));sdel('rt_vps_mal');S.ya();return true},
  /* una app preparada en privado puede traer el código puesto (enlace.txt, que no está en el repositorio): se enlaza sola, una vez por código */
  async auto(){try{const r=await fetch('enlace.txt',{cache:'no-store'});if(!r.ok)return;const c=(await r.text()).trim();if(!lee(c)||nget('rt_enlace')===c)return;sset('rt_enlace',c);S.pon(c)}catch(e){}},
  di(t){S.txt=t;op.di(t)},
  async ya(){
   clearTimeout(S.tm);
   const v=lee(nget('rt_vps'));if(!v||activo||!window.FAMILIA)return;activo=true;let nuevas=0;
   try{
    /* si el servidor ya las entrega preparadas, la tele solo descarga. Solo si el trabajador del servidor está parado y no hay ninguna lista, las prepara la tele */
    let Q=null;if(/^https/.test(v.u))try{Q=JSON.parse(new TextDecoder().decode(await pide(v,'/preparadas',20000)))}catch(e){if(e.message!=='http')throw e}
    if(Q&&!(Q.length&&Q.every(x=>x.e==='parado'))){await preparadas(v,Q);activo=false;return}
    S.di('Mirando si hay canciones nuevas…');const L=new TextDecoder().decode(await pide(v,'/lista',20000)).split('\n').map(l=>l.split(' ')).filter(l=>l.length===3&&/^[A-Za-z0-9_-]{4,700}$/.test(l[0])&&/^[0-9a-f]{64}$/.test(l[1]));
    const hay={};for(const id of await(await fetch('/canciones/',{cache:'no-store'})).json())try{const m=await(await fetch('/canciones/'+id+'.meta',{cache:'no-store'})).json();if(m.vps)hay[m.vps]={id,h:m.h}}catch(e){}
    const mal=json('rt_vps_mal',{}),remoto={};L.forEach(l=>remoto[l[0]]=l[1]);for(const b in mal)if(mal[b]!==remoto[b])delete mal[b];
    /* lo que se quita de la carpeta se quita de la tele; con la carpeta vacía no se borra nada */
    if(L.length)for(const b in hay)if(!remoto[b]){await fetch('/canciones/'+hay[b].id,{method:'DELETE',headers:H});nuevas++}
    const F=L.filter(l=>!mal[l[0]]&&!(hay[l[0]]&&hay[l[0]].h===l[1]));let i=0;
    for(const [b,h] of F){
     while(!op.libre())await new Promise(r=>setTimeout(r,1500));
     const ruta=nombre(b).split('/'),archivo=ruta.pop();S.di('Preparando '+(++i)+' de '+F.length+': '+limpio(archivo,50));
     try{const d=await pide(v,'/a/'+b,600000);if(hex(await crypto.subtle.digest('SHA-256',d))!==h)throw new Error('cortada');const et=Etiquetas(d,archivo,ruta[0]||'');
      while(!op.libre())await new Promise(r=>setTimeout(r,1500));
      let au;try{au=await new Promise((ok,no)=>{const p=new OfflineAudioContext(1,1,44100).decodeAudioData(d.buffer.slice(0),ok,no);if(p&&p.catch)p.catch(no)})}catch(e){throw new Error('formato')}
      const n=au.length,x=Analizar.mono(au);au=null;
      if(n<44100*12||n>44100*600)throw new Error('duracion');const a=await analiza(x);if(a.n.f.length<8)throw new Error('mapa');
      const id=hay[b]?hay[b].id:uid(10),meta={titulo:et.titulo,cantante:et.cantante,tema:et.tema,dur:+a.dur.toFixed(1),bpm:a.bpm,vps:b,h,ext:'aud'};
      await pon(id+'.aud',d);await pon(id+'.json',JSON.stringify(Object.assign({v:1,id,beats:a.beats,unos:lis(a.unos),av:lis(a.av),pa:lis(a.pa),n:a.n},meta)));await pon(id+'.meta',JSON.stringify(meta));nuevas++;op.cambio();
     }catch(e){if(/formato|duracion|mapa/.test(e.message))mal[b]=h;else throw e}
    }
    sset('rt_vps_mal',JSON.stringify(mal));const m=Object.keys(mal).map(b=>nombre(b).split('/').pop());S.di('✅ Carpeta al día: '+(L.length-m.length)+' canciones'+(m.length?'. No he podido usar: '+m.slice(0,3).join(', ')+(m.length>3?'…':''):''));if(nuevas)op.cambio();
   }catch(e){S.di(e.message==='clave'?'❌ El código de la carpeta no es correcto':e.message==='sitio'?'❌ La tele no tiene sitio libre':'⚠️ No conecto con el servidor. Lo sigo intentando; se puede jugar con las canciones ya guardadas');if(!/clave|sitio/.test(e.message)){S.nf=Math.min((S.nf||0)+1,5);S.tm=setTimeout(()=>S.ya(),5000<<S.nf)}}
   activo=false;
  }};
 return S;
};
})();
