/* Karaoke en Familia: el móvil es el micrófono. Calcula la nota aquí mismo y manda a la tele solo números: nota, volumen y hora exacta */
(function(){
const {sget,sset,json,esc,uid,Reloj}=FAMJ,{Oido,Puerta}=OIDO,$=s=>document.querySelector(s),ui=$('#ui');
const NIV={f:['Fácil','Perdona mucho'],m:['Medio','Hay que afinar'],d:['Difícil','Afina de verdad'],x:['Experto','Sin piedad']},NOM=['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'];
const EMO=['🎤','🦁','🐵','🐸','🐷','🦊','🐼','🐯','🐔','🐧','🦄','🐙','🐨','🐶','🐱','🐰','🦖','🦈','🦉','👽','🤡','👻','🐻','🐺','🐲','😈','🤠','😎','🤪','🥳'];
const COL=['#19c8ff','#ff4fb0','#ffd02e','#4be38a','#ff8a3c','#a883ff','#ff5b5b','#b8f03c'];
let SALA=(/^#([a-z2-9]{12})$/.exec(location.hash)||/[?&]sala=([a-z2-9]{12})$/.exec(location.search)||[])[1]||sget('kr_sala')||'';if(!/^[a-z2-9]{12}$/.test(SALA))SALA='';if(SALA)sset('kr_sala',SALA);
/* el código se queda en la barra: así el enlace se puede copiar y abrir en otro navegador. Caduca solo */
if(SALA&&!location.hash)try{history.replaceState(null,'',location.pathname+'#'+SALA)}catch(e){}
/* qué navegador es: en el iPhone cada uno pide el micrófono a su manera, y los que van dentro de otra app a veces no lo dejan usar */
const UA=navigator.userAgent,IOS=/iP(hone|ad|od)/.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1,DENTRO=/Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|; wv\)|WhatsApp/.test(UA),OTRO=IOS&&(/CriOS|FxiOS|EdgiOS|GSA\/|OPiOS|OPT\/|DuckDuckGo|Brave/.test(UA)||DENTRO||!/Safari\//.test(UA)),APP=/CriOS/.test(UA)?'Chrome':/FxiOS/.test(UA)?'Firefox':/EdgiOS/.test(UA)?'Edge':/GSA/.test(UA)?'Google':'el navegador',enlaceSala=()=>location.origin+location.pathname+'#'+SALA;
const otroNav=()=>'<div class="caja"><p><b>¿No funciona aquí?</b> Ábrelo en '+(IOS?'Safari':'Chrome')+':</p>'+(OTRO?'<a class="bt" href="x-safari-'+esc(enlaceSala())+'">🧭 Abrir en Safari</a>':'')+(!IOS&&DENTRO?'<a class="bt" href="intent://'+esc(enlaceSala().replace(/^https?:\/\//,'').replace('#','?sala='))+'#Intent;scheme=https;package=com.android.chrome;end">🌐 Abrir en Chrome</a>':'')+'<button data-a="copia">📋 Copiar el enlace</button><p><small>Después pégalo en la barra de arriba de '+(IOS?'Safari':'Chrome')+'.</small></p></div>';
addEventListener('hashchange',()=>location.reload());
let id=sget('kr_id');if(!/^[a-z0-9]{10}$/.test(id||'')){id=uid(10);sset('kr_id',id)}
let YO=json('kr_yo',null),ST=null,FAM=[],ws=null,pc=null,dc=null,ed=!YO,mapa=null,mk='',z=null,of=null,hay=false,muerta=false,b=null;const RJ=Reloj(),PU=Puerta();
const avisa=(t,ms)=>{const a=$('#avi');a.textContent=t;a.style.display='block';clearTimeout(avisa.t);avisa.t=setTimeout(()=>a.style.display='none',ms||3500)};

/* ---------- conexión: el servidor solo presenta a los dos; luego se habla directamente por la wifi ---------- */
/* vu: última vez que llegó algo por el camino directo. Si calla 1,7 s se va por el servidor; si sigue callado 5 s se monta otra vez */
let vu=0;const calla=()=>dc&&dc.readyState==='open'?performance.now()-vu:1e9,directa=()=>calla()<1700;
function manda(d,rapido){const s=JSON.stringify(d),hw=ws&&ws.readyState===1;if((rapido||!hw)&&directa())try{dc.send(s);return}catch(e){}if(hw)ws.send('{"t":"m","d":'+s+'}')}
let esp=600;
function conecta(){
 if(!SALA||muerta||ws)return;conecta.u=Date.now();let w;try{w=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/[^/]*$/,'')+'ws')}catch(e){setTimeout(conecta,2000);return}
 ws=w;w.onopen=()=>w.send(JSON.stringify({t:'movil',sala:SALA,id}));
 w.onmessage=e=>{if(w!==ws)return;let o;try{o=JSON.parse(e.data)}catch(x){return}conecta.u=Date.now();if(o.t==='v'){conecta.v=1;return}
  if(o.t==='ok'){esp=600;conecta.bien=Date.now();conecta.no=0;hay=!!o.tele;red();if(hay)presenta()}
  else if(o.t==='tele'){hay=!!o.on;red();if(hay)presenta()}
  else if(o.t==='no'){/* ya estuvimos dentro: quizá el servidor se ha reiniciado y la tele aún no ha vuelto. Se insiste un rato */if(o.m==='sala'&&conecta.bien){if(!conecta.no)conecta.no=Date.now();if(Date.now()-conecta.no<90000)return}muerta=true;ST=null;pinta(o.m==='llena'?'La sala está llena: caben 12 móviles.':'Esta sala ya no existe. Escanea otra vez el QR de la tele.')}
  else if(o.t==='p')llega(o.d)};
 w.onclose=()=>{if(w!==ws)return;ws=null;hay=false;red();if(!muerta){setTimeout(conecta,esp);esp=Math.min(8000,esp*1.6)}};
}
/* si la tele se va del karaoke un rato, se ofrece volver a los demás juegos */
let casa='',tr=0;const red=()=>{const no=!(hay||muerta||!SALA),r=$('#red');r.style.display=no?'block':'none';clearTimeout(tr);r.textContent='Sin conexión con la tele. Lo estoy intentando…';if(no&&casa)tr=setTimeout(()=>{r.innerHTML='¿La tele ya no está en el karaoke?<br><a href="'+casa+'" style="display:inline-block;margin-top:8px;background:#fff;color:#14123f;border-radius:12px;padding:8px 16px;text-decoration:none">🎮 Ir a los demás juegos</a>'},5000)};
function presenta(){if(YO)manda({hola:{n:YO.n,a:YO.a,nv:YO.nv,mic:MI.on?1:0}});else manda({hola:{}});RJ.limpia();for(let i=0;i<8;i++)setTimeout(pin,80+i*90);if(!directa())enlaza()}
/* conexión directa (WebRTC), sin servidores de terceros: solo vale dentro de la misma wifi, que es lo que queremos */
/* el navegador de la tele esconde su dirección con un nombre «.local» que muchos móviles no saben resolver; entonces todo daría la vuelta por internet.
   La tele ya dice dónde está (ST.hub), así que se prueba también con su dirección de verdad */
const LOCAL=/ [0-9a-f-]{36}\.local /gi,ipTele=()=>{const q=/^http:\/\/([0-9.]{7,15}):/.exec(ST&&ST.hub||casa||'');return q?q[1]:''};
function candidato(p,c){p.addIceCandidate(c).catch(()=>{});const t=String(c.candidate||'');if(t.search(LOCAL)<0)return;const ip=ipTele();if(ip)p.addIceCandidate(Object.assign({},c,{candidate:t.replace(LOCAL,' '+ip+' ')})).catch(()=>{});else(p.faltan=p.faltan||[]).push(c)}
function conIp(){const p=pc,ip=ipTele();if(!p||!ip||!p.listo||!p.faltan)return;p.faltan.splice(0).forEach(c=>p.addIceCandidate(Object.assign({},c,{candidate:c.candidate.replace(LOCAL,' '+ip+' ')})).catch(()=>{}))}
/* mientras no haya conexión directa se sigue intentando: seguido al principio, luego cada 30 segundos */
let inte=0,ult=0;setInterval(()=>{if(directa()){inte=0;return}if(!hay||document.hidden||!window.RTCPeerConnection)return;const n=performance.now();if(n-ult<(inte<4?5000:30000))return;inte++;enlaza()},1000);
async function enlaza(){
 if(!window.RTCPeerConnection)return;ult=performance.now();if(pc)try{pc.close()}catch(e){}dc=null;let p;try{p=pc=new RTCPeerConnection({iceServers:[]})}catch(e){return}
 const d=p.createDataChannel('n',{ordered:false,maxRetransmits:2});d.onopen=()=>{if(p!==pc)return;dc=d;vu=performance.now();RJ.limpia();for(let i=0;i<8;i++)setTimeout(pin,i*60)};d.onclose=()=>{if(dc===d){dc=null;RJ.limpia()}};d.onmessage=e=>{if(dc===d)vu=performance.now();try{llega(JSON.parse(e.data))}catch(x){}};
 try{const tr=p.addTransceiver('audio',{direction:'sendonly'});p.env=tr.sender;voz()}catch(e){}
 p.onicecandidate=e=>{if(p===pc&&e.candidate)manda({ice:e.candidate.toJSON?e.candidate.toJSON():e.candidate})};
 p.oniceconnectionstatechange=()=>{if(p===pc&&/failed|closed/.test(p.iceConnectionState))dc=null};
 try{await p.setLocalDescription(await p.createOffer());if(p===pc)manda({sdp:{type:p.localDescription.type,sdp:p.localDescription.sdp}})}catch(e){}
}
/* la voz solo se manda si en la tele han encendido «oír las voces» */
function voz(){if(!pc||!pc.env)return;const t=ST&&ST.oir&&MI.st?MI.st.getAudioTracks()[0]:null;if(pc.env.track!==t)pc.env.replaceTrack(t).catch(()=>{})}
const pin=()=>{if(hay||dc&&dc.readyState==='open')manda({c:performance.now(),r:RJ.rtt===null?0:Math.round(RJ.rtt),d:directa()?1:0},true)};setInterval(()=>{if(dc&&hay&&calla()>5000){dc=null;RJ.limpia();enlaza()}pin()},500);
/* latido con el servidor: si en 8 segundos no contesta, la conexión está muerta aunque el móvil no lo sepa. No se espera a que se cierre: se abre otra */
function otra(){const w=ws;ws=null;hay=false;if(w)try{w.close()}catch(e){}red();esp=600;conecta()}
setInterval(()=>{if(!ws||muerta)return;const n=Date.now();if(ws.readyState===1){const c=n-(conecta.u||n);if(c>(conecta.v?8000:20000)){otra();return}ws.send('{"t":"v"}')}else if(ws.readyState===0){if(!conecta.d)conecta.d=n;else if(n-conecta.d>7000){conecta.d=0;otra()}return}conecta.d=0},2500);
const mira=()=>{if(document.hidden||muerta)return;esp=600;if(!ws)conecta();else if(ws.readyState===1&&Date.now()-(conecta.u||0)>6000)otra()};addEventListener('online',mira);addEventListener('pageshow',mira);document.addEventListener('visibilitychange',()=>setTimeout(mira,60));

/* ---------- lo que dice la tele ---------- */
async function llega(m){
 if(!m||typeof m!=='object')return;
 if(m.c!==undefined){RJ.dato(m.c,m.s);z=m.z===undefined?null:m.z;if(m.o)of=m.o;return}
 if(m.sdp&&pc){try{await pc.setRemoteDescription(m.sdp);const q=pc;q.listo=1;(q.cola||[]).forEach(c=>candidato(q,c));q.cola=null;/* las que ya venían dentro de la respuesta */String(m.sdp.sdp||'').split(/\r?\n/).forEach(l=>{if(/^a=candidate:/.test(l)&&l.search(LOCAL)>=0)(q.faltan=q.faltan||[]).push({candidate:l.slice(2),sdpMLineIndex:0})});conIp()}catch(e){}return}
 if(m.ice&&pc){if(pc.listo)candidato(pc,m.ice);else(pc.cola=pc.cola||[]).push(m.ice);return}
 if(m.fam){FAM=m.fam;if(ed)pinta();return}
 if(m.mapa){mapa=m.mapa;mk=m.k;LE.i=-1;return}
 if(m.pru){MI.prueba(m.pru);return}
 if(m.st){const a=ST;ST=m.st;if(/^http:\/\/[0-9.]{7,15}:\d{2,5}\/$/.test(ST.hub||''))casa=ST.hub;conIp();if(a&&a.ses!==ST.ses){/* la tele se ha reiniciado */RJ.limpia();enlaza();for(let i=0;i<8;i++)setTimeout(pin,i*70)}voz();const k=ST.can?ST.can.k:'';if(k&&k!==mk&&ST.fase==='juego'&&llega.p!==k){llega.p=k;manda({mapa:k});setTimeout(()=>{if(mk!==k)llega.p=''},2500)}if(!a||JSON.stringify(a)!==JSON.stringify(ST))pinta();return}
}

/* ---------- el micrófono ---------- */
const MI={on:false,st:null,cx:null,of:null,L:[],u:null,ret:null,
 async pide(solo){
  const md=navigator.mediaDevices;if(!md||!md.getUserMedia){pinta.err='nav';pinta();return}if(MI.pide.ya)return;MI.pide.ya=true;const lib=setTimeout(()=>{MI.pide.ya=false;if(!MI.on){pinta.err='espera';pinta()}},15000);
  despierta();const C=window.AudioContext||window.webkitAudioContext;
  try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
  const cx=MI.cx&&MI.cx.state!=='closed'?MI.cx:new C({latencyHint:'interactive'});MI.cx=cx;const rs=cx.resume();
  let st;try{try{st=await md.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){if(/NotAllowed|Security|NotFound/.test(e&&e.name))throw e;/* hay móviles que no aceptan esas preferencias: se pide a secas */st=await md.getUserMedia({audio:true})}}catch(e){
   clearTimeout(lib);MI.pide.ya=false;const n=e&&e.name;MI.fallo=String(n||e).slice(0,40);if(solo&&!/NotAllowed|Security/.test(n)){MI.vuelve();return}MI.on=false;manda({mic:0});pinta.err=n==='NotAllowedError'||n==='SecurityError'?'denegado':n==='NotFoundError'?'no':'otro';pinta();return}
  clearTimeout(lib);MI.pide.ya=false;pinta.err='';try{await Promise.race([rs,new Promise(r=>setTimeout(r,1500))])}catch(e){}{const v=MI.st;MI.st=st;if(v)v.getTracks().forEach(t=>t.stop())}const tk=st.getAudioTracks()[0];
  MI.ver=0;tk.onended=()=>{if(MI.st===st)MI.vuelve()};tk.onmute=()=>{if(MI.st!==st)return;MI.mudo=true;setTimeout(()=>{if(MI.st===st&&MI.mudo){pinta();if(!document.hidden)MI.vuelve()}},2500)};tk.onunmute=()=>{if(MI.st===st){MI.mudo=false;pinta()}};cx.onstatechange=()=>{if(MI.on)pinta()};
  const f=cx.createMediaStreamSource(st),o=Oido(cx.sampleRate,MI.dato);MI.oido=o;MI.of=null;
  const mete=(b,fr)=>{const ts=fr/cx.sampleRate,d=performance.now()-(ts*1000+b.length/cx.sampleRate*1000);/* hora del sonido: manda el aviso que menos tardó en llegar */if(MI.of===null||d<MI.of||d>MI.of+400)MI.of=d;else MI.of+=Math.min(.02,(d-MI.of)*.0005);o.mete(b,ts)};
  if(MI.nodo)try{MI.nodo.disconnect()}catch(e){}
  MI.ud=performance.now();
  try{if(!cx.audioWorklet||MI.viejo)throw 0;if(!cx._m){await cx.audioWorklet.addModule('micro.js');cx._m=1}const n=new AudioWorkletNode(cx,'micro',{numberOfInputs:1,numberOfOutputs:1});n.port.onmessage=e=>{if(MI.nodo===n)mete(e.data.b,e.data.f)};f.connect(n);const g=cx.createGain();g.gain.value=0;n.connect(g);g.connect(cx.destination);MI.nodo=n}
  catch(e){const n=cx.createScriptProcessor(1024,1,1);let fr=0;n.onaudioprocess=e=>{const b=e.inputBuffer.getChannelData(0).slice();if(e.playbackTime)fr=Math.round(e.playbackTime*cx.sampleRate)-1024;mete(b,fr);fr+=1024};f.connect(n);n.connect(cx.destination);MI.nodo=n}
  MI.on=true;MI.mudo=false;voz();manda({mic:1});if(!directa())enlaza();else if(pc&&pc.env)voz();pinta();
 },
/* se ha parado (una llamada, otra app, el sistema): se vuelve a abrir sin que nadie toque nada, cada vez con más calma */
 vuelve(){if(MI.volv||MI.pide.ya)return;MI.ver=(MI.ver||0)+1;if(MI.ver>6){MI.ver=0;MI.corta('El micrófono se ha parado: toca para activarlo');return}MI.volv=setTimeout(()=>{MI.volv=0;if(document.hidden){return}MI.pide(true)},MI.ver===1?150:Math.min(6000,700*MI.ver))},
 corta(t){if(!MI.on)return;MI.on=false;if(MI.st)MI.st.getTracks().forEach(t=>t.stop());MI.st=null;manda({mic:0});if(t)avisa(t);pinta()},
 /* cada medida: 50 por segundo */
 dato(f){MI.ud=performance.now();
  const h=f.t*1000+MI.of,s=pos(h);MI.v=f.v;
  const tr=s!==null&&mapa&&ST&&ST.can&&mk===ST.can.k?LE.toca(s):null;
  /* en los trozos sin voz se aprende cuánto se cuela la tele en este móvil */
  if(tr===0)PU.callado(f.v);else if(tr===1&&f.c>.4)PU.cantando(f.v);
  const m=PU.nota(f),a=PU.canta(f)&&f.c>.35;MI.n=m;MI.act=a;if(s===null||!RJ.listo)return;
  MI.L.push([Math.round(h+RJ.off-retardo()),m?Math.round(m*20)/20:0,Math.round(f.v),a?1:0]);
  if(MI.L.length>=3)MI.suelta();
 },
/* si no hay por dónde mandar, se guardan hasta 5 segundos de notas y salen al volver. Por la wifi cada envío repite el anterior: si uno se pierde, no falta nada */
 suelta(){const d=directa();if(!d&&!(ws&&ws.readyState===1&&hay)){if(MI.L.length>250)MI.L.shift();return}while(MI.L.length){const q=MI.L.splice(0,50);manda({v:d&&ST&&ST.rv>1?(MI.an||[]).concat(q):q},true);MI.an=q.slice(-6)}},
 /* la tele pita y el móvil mide cuánto tarda en oírlo: es justo lo que hay que descontar al puntuar */
 prueba(p){if(!MI.on||!RJ.listo){manda({ret:null,q:0,mic:MI.on?1:0});return}const T=p.t.map(t=>(t-RJ.off-MI.of)/1000),fin=p.t[p.t.length-1]-RJ.off+1250;
  const V=[],iv=setInterval(()=>V.push(MI.v||-90),40);MI.pr=1;pinta();
  setTimeout(()=>{clearInterval(iv);MI.pr=0;const r=MI.med=MI.oido&&MI.oido.busca(T,.9);V.sort((a,b)=>a-b);
   if(r&&r.q>6&&r.pico>.08&&r.ret>.005){/* lo fuerte que llega el pitido (no el silencio de en medio) dice cuánto se cuela la tele aquí */if(V.length)PU.empieza(V[Math.floor(V.length*.97)]);MI.ret=Math.round(r.ret*1000);sset('kr_ret',JSON.stringify({v:MI.ret,s:ST&&ST.tv}));manda({ret:MI.ret,q:Math.round(r.q)})}else {/* no se han oído: el listón se aprende con la canción */PU.nueva();manda({ret:null,q:r?Math.round(r.q):0})}pinta()},Math.max(0,fin-performance.now()))}
};
const retardo=()=>{if(MI.ret!==null)return MI.ret;const g=json('kr_ret',null);if(g&&ST&&g.s===ST.tv&&g.v>0)return g.v;return ST&&ST.rd||150};
/* segundo de la canción que se estaba oyendo a la hora h de este móvil */
const pos=h=>z===null||z===undefined||!RJ.listo||ST&&ST.pausa?null:(h+RJ.off-retardo()-z)/1000;

/* ---------- la letra ---------- */
const LE={i:-1,
 /* 1 si ahora hay alguien cantando en la canción, 0 si es un trozo sin voz, null si está al filo */
 toca(s){let c=0;for(const l of mapa.l){if(s>l[0]-.15&&s<l[1]+.35)return 1;if(s>l[0]-.6&&s<l[1]+.9)c=null}return s<0?null:c},
 mia(i){return !mapa.q||!mapa.q[i]||mapa.q[i].includes(id)},
 pinta(s){let i=mapa.l.findIndex(l=>s<l[1]+.25);if(i<0)i=mapa.l.length;const l=mapa.l[i];
  if(LE.i!==i){LE.i=i;const q=mapa.l[i+1],mi=l?LE.mia(i):0;$('#l0').innerHTML=l?l[2].map(w=>'<span>'+esc(w[2])+'</span>').join(' '):'🎉';$('#l0').className=mi?'':'no';$('#l1').textContent=q?q[2].map(w=>w[2]).join(' '):'';const o=l&&mapa.q&&mapa.q[i]||[];$('#tur').textContent=!l||!mapa.q||ST.js.length<2?'':o.length===ST.js.length?'¡Todos!':mi?'¡Te toca!':'Canta '+ST.js.filter(j=>o.includes(j.id)).map(j=>j.n).join(' y ')}
  if(l){const S=$('#l0').children;l[2].forEach((w,k)=>{if(S[k]&&!S[k].y&&s>=w[0]){S[k].y=1;S[k].className='ya'}});if(s<l[0]-3)$('#ace').textContent='🎵 '+Math.ceil(l[0]-s)}}};
function bucle(){requestAnimationFrame(bucle);const can=$('#can'),j=ST&&ST.fase==='juego'&&MI.on&&!ed&&ST.js.some(p=>p.id===id);
 const ve=j?'flex':'none';if(can.style.display!==ve)can.style.display=ve;
 const v=Math.max(0,Math.min(1,((MI.v||-90)+62)/56)),mv=j?$('#mv'):$('#mv2');if(MI.on&&mv)mv.style.transform='scaleX('+v.toFixed(3)+')';const mu=j?$('#mu'):null;if(mu)mu.style.left=(100*Math.max(0,Math.min(1,(PU.umbral+62)/56)))+'%';
 const no=$('#nota');if(no&&!j){const t=MI.n?NOM[((Math.round(MI.n)%12)+12)%12]:'–';if(no.textContent!==t)no.textContent=t}
 if(!j)return;const s=pos(performance.now());const pu=$('#pun');const px=ST.pu&&of?of[0].toLocaleString('es-ES'):'🎶';if(pu.t!==px){pu.t=px;pu.textContent=px}
 if(s===null||!mapa||mk!==(ST.can||{}).k){if(ST.pausa){$('#tur').textContent='⏸️ Pausa'}return}
 LE.pinta(s);if($('#fle').oq>0&&!/⏫|⏬/.test($('#fle').textContent))$('#fle').oq-=.5;
 /* flecha: por dónde va la voz respecto a la nota que toca */
 const h=s-.12,n=mapa.n.find(n=>h>=n[0]-.03&&h<=n[0]+n[1]),f=$('#fle'),a=$('#ace');let t='',u='',c='#fff';
 if(n&&LE.mia(n[3])){if(n[4]){t='💬';u='Hablado'}else if(MI.n){let d=MI.n-(mapa.af||0)-n[2];const k=Math.round(d/12),R=LE.reg||(LE.reg={});if(!n[5]){for(const x in R)R[x]*=.99;R[k]=(R[k]||0)+1}let kg=k,mx=0;for(const x in R)if(R[x]>mx){mx=R[x];kg=+x}d-=12*k;if(k!==kg&&!n[5]&&(f.oq=(f.oq||0)+1)>8){t=k<kg?'⏫':'⏬';u=k<kg?'Más agudo':'Más grave'}else if(Math.abs(d)<.9){t='🎯';u='¡Ahí!';c='#5dffb0'}else if(d<0){t='⬆️';u='Sube'}else{t='⬇️';u='Baja'}}else{t='🎤';u='¡Canta!'}f.textContent=t;a.textContent=u;a.style.color=c}
 else if(f.textContent){f.textContent='';if(!/🎵/.test(a.textContent))a.textContent=''}
}
requestAnimationFrame(bucle);
/* el micrófono dice que va, pero no llega sonido: se prueba de la otra manera y, si tampoco, se vuelve a pedir */
setInterval(()=>{if(!MI.on||MI.mudo||document.hidden||!MI.cx||MI.cx.state!=='running'||performance.now()-(MI.ud||0)<3500)return;MI.viejo=!MI.viejo;MI.ud=performance.now()+3000;MI.pide(true)},1500);
setInterval(()=>{if(MI.on&&!document.hidden&&MI.cx&&MI.cx.state!=='running')MI.cx.resume().catch(()=>{});const t=MI.st&&MI.st.getAudioTracks()[0];if(MI.on&&!document.hidden&&t&&t.readyState==='ended')MI.vuelve();if(MI.on)despierta()},2000);

/* ---------- pantalla encendida, llamadas y cambios de app ---------- */
let wl=null;function despierta(){const v=$('#desp');if(v.paused){const p=v.play();if(p&&p.catch)p.catch(()=>{})}if(navigator.wakeLock&&!wl)navigator.wakeLock.request('screen').then(w=>{wl=w;w.addEventListener('release',()=>wl=null)}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(MI.on||YO)despierta();if(MI.cx&&MI.cx.state!=='running')MI.cx.resume().catch(()=>{});const t=MI.st&&MI.st.getAudioTracks()[0];if(MI.on&&(!t||t.readyState==='ended'||MI.mudo))MI.pide(true);if(ws&&ws.readyState===1)presenta();pinta()});
document.addEventListener('touchend',()=>{if(MI.cx&&MI.cx.state!=='running'&&MI.on)MI.cx.resume().catch(()=>{})});
['gesturestart','contextmenu','dblclick'].forEach(n=>document.addEventListener(n,e=>{if(e.target.tagName!=='INPUT')e.preventDefault()}));

/* ---------- pantallas ---------- */
function pinta(err){
 if(typeof err==='string')pinta.m=err;else if(ST)pinta.m='';
 if(!SALA||pinta.m&&!ST||muerta){ui.innerHTML='<div class="yo">🎤</div><h1>Karaoke en Familia</h1><p>'+esc(pinta.m||'Abre el karaoke en la tele y escanea su QR con la cámara del móvil.')+'</p>';return}
 if(ed){if(document.activeElement&&document.activeElement.id==='nom')return;if(!b)b=Object.assign({n:'',a:'e:'+EMO[Math.random()*EMO.length|0],nv:'f'},YO||{});
  ui.innerHTML='<h1>¿Quién eres?</h1>'+(FAM.length?'<div class="fa">'+FAM.map((f,i)=>'<button data-a="fam" data-v="'+i+'">'+esc((f.a||'').slice(0,2)==='e:'?f.a.slice(2):'📷')+' '+esc(f.n)+'</button>').join('')+'</div>':'')+'<input id="nom" maxlength="14" placeholder="Tu nombre" autocomplete="off" value="'+esc(b.n)+'"><div class="g">'+EMO.map(e=>'<button data-a="emo" data-v="'+e+'" class="'+(b.a==='e:'+e?'on':'')+'">'+e+'</button>').join('')+'</div><button class="p" data-a="entrar">Entrar ▶️</button>';return}
 const yo=ST&&ST.js.find(p=>p.id===id);let h='<div class="yo">'+esc(YO.a[0]==='e'?YO.a.slice(2):'🎤')+'</div><h1>'+esc(YO.n)+'</h1>';
 if(!MI.on){h+='<p>Tu móvil es el micrófono.<br>Tu voz no se graba ni se guarda.</p>'+(pinta.err==='denegado'?'<div class="caja"><p><b>El micrófono está bloqueado.</b><br>'+(OTRO?'En el iPhone: <b>Ajustes → Aplicaciones → '+APP+' → activa Micrófono</b>. Vuelve aquí y recarga la página.':IOS?'Toca «aA» o el icono de la barra de la dirección → Ajustes del sitio web → Micrófono → Permitir. Después, recarga la página.':'Toca el candado junto a la dirección → Permisos → Micrófono → Permitir. Después, recarga la página.')+'</p></div>':pinta.err==='no'?'<div class="caja"><p>No encuentro ningún micrófono en este aparato.</p></div>':pinta.err==='nav'?'<div class="caja"><p>Este navegador no deja usar el micrófono.</p></div>':pinta.err==='espera'?'<div class="caja"><p>El móvil no ha contestado al pedir el micrófono. Si ves una pregunta, toca «Permitir»; si no, prueba en otro navegador.</p></div>':pinta.err?'<div class="caja"><p>El micrófono está ocupado, quizá por una llamada u otra app. Ciérrala y vuelve a tocar.</p></div>':'')+(pinta.err||OTRO||DENTRO?otroNav():'')+(pinta.err&&MI.fallo?'<p><small>Detalle del fallo: '+esc(MI.fallo)+'</small></p>':'')+'<button class="p" data-a="mic">🎤 Activar el micrófono</button>'}
 else if(MI.cx&&MI.cx.state!=='running'||MI.mudo)h+='<p>El micrófono está en pausa (¿una llamada?).</p><button class="p" data-a="mic">🎤 Volver a activarlo</button>';
 else h+='<p>'+(MI.pr?'<b>🤫 Silencio: la tele está pitando para medir tu móvil…</b>':'Prueba la voz: canta un «aaaa»')+'</p><div class="med"><i id="mv2"></i></div><div class="nota" id="nota">–</div>';
 if(MI.on&&ST){const f=ST.fase;if(f==='listos'&&yo)h+='<button class="p" data-a="listo">'+(yo.li?'✅ Listo. Esperando a los demás…':'🙋 ¡Estoy listo!')+'</button>';else if(f==='resultado'){const r=(ST.res||[]).find(r=>r[0]===id);if(r&&!ST.pu)h+='<div class="caja"><h1>👏 ¡Bravo!</h1></div>';else if(r)h+='<div class="caja"><h1>'+['','🥇','🥈','🥉'][r[1]]+(r[1]>3?r[1]+'º':'')+' '+r[2].toLocaleString('es-ES')+' puntos</h1><p>Afinación '+r[3]+' %</p></div>'}else h+='<p>'+(f==='juego'&&!yo?'Hay una canción sonando: entras en la próxima.':'Elegid la canción con el mando de la tele.')+'</p>'}
 h+='<div class="nv">'+Object.keys(NIV).map(k=>'<button data-a="nv" data-v="'+k+'" class="'+(YO.nv===k?'on':'')+'">'+NIV[k][0]+'<br><small>'+NIV[k][1]+'</small></button>').join('')+'</div><button data-a="edita" style="margin-top:14px;font-size:16px;padding:8px 16px">✏️ Cambiar nombre o dibujo</button>';ui.innerHTML=h;
}
const guarda=()=>{sset('kr_yo',JSON.stringify(YO));manda({hola:{n:YO.n,a:YO.a,nv:YO.nv,mic:MI.on?1:0}})};
document.addEventListener('click',e=>{const q=e.target.closest('[data-a]');if(!q)return;const a=q.dataset.a,v=q.dataset.v,nm=$('#nom');if(nm&&b)b.n=nm.value;
 if(a==='emo'){b.a='e:'+v;if(nm)nm.blur();pinta()}else if(a==='fam'){const f=FAM[+v];b.n=f.n;if(f.a&&f.a.slice(0,2)==='e:')b.a=f.a;b.n=f.n;if(nm)nm.blur();entra()}else if(a==='entrar')entra();else if(a==='copia'){const t=enlaceSala(),mal=()=>{const e=document.createElement('textarea');e.value=t;document.body.appendChild(e);e.select();let k=false;try{k=document.execCommand('copy')}catch(x){}e.remove();avisa(k?'✅ Copiado':'Copia la dirección de la barra de arriba')};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>avisa('✅ Copiado'),mal);else mal()}else if(a==='mic')MI.pide();
 else if(a==='nv'){YO.nv=v;guarda();pinta()}else if(a==='edita'){b=null;ed=true;pinta()}else if(a==='listo'){const yo=ST&&ST.js.find(p=>p.id===id);manda({listo:yo&&yo.li?0:1});if(navigator.vibrate)try{navigator.vibrate(20)}catch(x){}}});
function entra(){const n=String(b.n||'').replace(/[<>]/g,'').trim().slice(0,14);if(!n){avisa('Escribe tu nombre');return}YO={n,a:b.a,nv:b.nv||'f'};b=null;ed=false;const i=$('#nom');if(i)i.blur();guarda();pinta();MI.pide()}
window.KARA={MI,RJ,PU,voz:()=>!!(pc&&pc.env&&pc.env.track),get directa(){return directa()},get st(){return ST},get mapa(){return mapa}};
pinta();conecta();
/* quien ya dio permiso no tiene que tocar nada: al entrar se enciende solo */
if(YO&&navigator.permissions&&navigator.permissions.query)try{navigator.permissions.query({name:'microphone'}).then(q=>{if(q.state==='granted'&&!MI.on)MI.pide(true);q.onchange=()=>{if(q.state==='granted'&&!MI.on&&YO)MI.pide(true)}}).catch(()=>{})}catch(e){}
})();
