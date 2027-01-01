/* Añadir canciones de casa: el móvil abre el audio, lo analiza, crea el mapa y lo manda a la tele por la wifi */
(function(){
const {esc,uid}=FAMJ,$=s=>document.querySelector(s),cab={'X-Familia':'1'},hay=!!window.FAMILIA&&FAMILIA.hub;let LI=[],ocupado=false;const cola=[];
const mmss=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
async function lista(){
 if(!hay){$('#li').innerHTML='<p>Abre esta página con el QR de la tele para poder guardar canciones.</p>';return}
 LI=[];try{for(const id of await(await fetch('/canciones/',{cache:'no-store'})).json())try{LI.push(Object.assign(await(await fetch('/canciones/'+id+'.meta',{cache:'no-store'})).json(),{id}))}catch(e){}}catch(e){$('#li').innerHTML='<p>No encuentro la tele. ¿Está la app abierta?</p>';return}
 LI.sort((a,b)=>String(a.titulo).localeCompare(String(b.titulo),'es',{sensitivity:'base',numeric:true}));
 $('#li').innerHTML=LI.length?LI.map(c=>'<div class="c f"><div><b>'+esc(c.titulo)+'</b><small>'+(c.cantante?esc(c.cantante)+' · ':'')+esc(c.tema)+' · '+mmss(+c.dur||0)+(c.vps?' · 💻 carpeta':'')+'</small></div>'+(c.vps?'':'<button data-b="'+c.id+'">🗑️</button>')+'</div>').join(''):'<p>Todavía no hay canciones vuestras.</p>';
 $('#ts').innerHTML=LI.map(c=>c.tema).filter((t,i,a)=>a.indexOf(t)===i).map(t=>'<option value="'+esc(t)+'">').join('');
}
async function abre(b){
 const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new OC(1,1,44100),au=await new Promise((ok,no)=>{const p=c.decodeAudioData(b,ok,no);if(p&&p.catch)p.catch(no)});
 const n=au.length,x=Analizar.mono(au);
 if(au.sampleRate!==44100){const m=Math.floor(n*44100/au.sampleRate),y=new Float32Array(m),r=au.sampleRate/44100;for(let i=0;i<m;i++){const p=i*r,j=p|0;y[i]=x[j]+((x[j+1]||0)-x[j])*(p-j)}return y}return x;
}
/* se manda sin comprimir: así la tele oye exactamente las mismas milésimas que se han analizado */
function wav(x){const n=x.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),s=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};let m=.05;for(let i=0;i<n;i++){const a=Math.abs(x[i]);if(a>m)m=a}const g=.95/m;
 s(0,'RIFF');v.setUint32(4,36+n*2,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,44100,true);v.setUint32(28,88200,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,n*2,true);
 const q=new Int16Array(b,44);for(let i=0;i<n;i++)q[i]=x[i]*g*32767;return new Blob([b],{type:'audio/wav'})}
const pon=(u,b,pr)=>new Promise((ok,no)=>{const r=new XMLHttpRequest();r.open('PUT','/canciones/'+u);r.setRequestHeader('X-Familia','1');if(pr)r.upload.onprogress=e=>{if(e.total)pr(e.loaded/e.total)};r.onload=()=>r.status===200?ok():no(new Error(r.status===507?'La tele no tiene sitio libre':r.status===413?'Archivo demasiado largo':'La tele no lo ha aceptado'));r.onerror=()=>no(new Error('Se ha cortado la conexión con la tele'));r.send(b)});
async function una(t){
 const e=t.el,di=(m,p)=>{e.querySelector('small').textContent=m;if(p!==undefined)e.querySelector('i').style.width=Math.round(p*100)+'%'};
 try{
  di('Abriendo…',.04);let x,et;try{const b=await t.f.arrayBuffer();et=Etiquetas(new Uint8Array(b),t.f.name,t.tema);x=await abre(b)}catch(q){throw new Error('Este móvil no puede abrir ese archivo. Prueba con m4a, mp3 o wav')}
  const dur=x.length/44100;if(dur<12)throw new Error('Es muy corta: hacen falta al menos 12 segundos');if(dur>600)throw new Error('Es muy larga: como mucho 10 minutos');
  const a=await Analizar(x,p=>di('Escuchando la canción y buscando el ritmo…',.05+p*.5)),n=Mapa.montar(a.golpes,a.beats,a.dur,a.act,a);if(n.f.length<8)throw new Error('No encuentro golpes claros en esta grabación');
  const id=uid(10),meta={titulo:et.titulo,cantante:et.cantante,tema:et.tema,dur:+dur.toFixed(1),bpm:a.bpm};
  await pon(id+'.wav',wav(x),p=>di('Mandando a la tele… '+Math.round(p*100)+'%',.55+p*.42));await pon(id+'.json',JSON.stringify(Object.assign({v:1,id,beats:a.beats.map(b=>+b.toFixed(3)),unos:a.unos,av:n.av,pa:n.pa,n:Mapa.solo(n)},meta)));await pon(id+'.meta',JSON.stringify(meta));
  di('✅ Lista. Notas: fácil '+n.f.length+', medio '+n.m.length+', difícil '+n.d.length+', experto '+n.x.length+'. El '+Mapa.cuadra(n,a.golpes)+' % cae justo sobre un golpe de la música'+(a.regular<.5?'. El ritmo es muy libre: el mapa sigue la voz más que el compás.':''),1);lista();
 }catch(q){di('❌ '+q.message,0)}
}
async function marcha(){if(ocupado)return;ocupado=true;while(cola.length)await una(cola.shift());ocupado=false}
$('#fi').addEventListener('change',e=>{const tema=$('#tema').value.trim();for(const f of e.target.files){const ti=f.name.replace(/\.[^.]+$/,'').replace(/_/g,' ').trim().slice(0,40)||'Canción',el=document.createElement('div');el.className='c';el.innerHTML='<b>'+esc(ti)+'</b><small>En cola…</small><div class="b"><i></i></div>';$('#cola').appendChild(el);cola.push({f,ti,tema,el})}e.target.value='';if(!hay){alert('Abre esta página con el QR de la tele');return}marcha()});
$('#li').addEventListener('click',async e=>{const b=e.target.closest('[data-b]');if(!b)return;const c=LI.find(x=>x.id===b.dataset.b);if(!confirm('¿Borrar «'+c.titulo+'» de la tele?'))return;await fetch('/canciones/'+c.id,{method:'DELETE',headers:cab}).catch(()=>{});lista()});
/* enlace con la carpeta del ordenador: el código va directo a la tele, por la wifi */
let mq=null,T='';(async()=>{if(!hay)return;let e=null;try{e=await(await fetch('/estado',{cache:'no-store'})).json()}catch(x){}if(!e||!e.sala){$('#est').textContent='Abre Ritmo en la tele para enlazar la carpeta.';return}T='pfam1/'+e.sala+'/ritmo/';
 mq=FAMJ.MQ(FAMILIA.ws,'c'+uid(8),{msg(t,p){let m;try{m=JSON.parse(p)}catch(x){return}$('#est').textContent=m.t||'';$('#des').style.display=m.on?'block':'none';if(/^✅/.test(m.t))lista()}});mq.sub([T+'vps'])})();
const vps=c=>{if(!mq||!mq.pub(T+'h',JSON.stringify({id:'canciones',vps:c})))$('#est').textContent='No hay conexión con la tele. ¿Está abierto Ritmo?'};
$('#enl').onclick=()=>{const c=$('#cod').value.trim();if(c){$('#cod').value='';vps(c)}};$('#des').onclick=()=>{if(confirm('¿Desenlazar? Las canciones ya guardadas se quedan en la tele.'))vps('')};
$('#vol').onclick=()=>location.replace('/');lista();
})();
