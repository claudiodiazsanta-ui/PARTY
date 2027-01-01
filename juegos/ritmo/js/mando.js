/* Ritmo en Familia: el móvil. Apunta la hora exacta de cada toque y la manda al instante */
(function(){
const {sget,sset,json,esc,uid,MQ,Reloj}=FAMJ,$=s=>document.querySelector(s),ui=$('#ui'),toca=$('#toca'),cab=$('#cab');
const NIV={f:['Fácil','Despacio, para empezar'],m:['Medio','Con dobles y notas largas'],d:['Difícil','Dedos rápidos'],x:['Experto','Sin piedad']};
const EMO=['🦁','🐵','🐸','🐷','🦊','🐼','🐯','🐮','🐔','🐧','🦄','🐙','🐨','🐶','🐱','🐰','🦖','🦈','🐝','🦉','👽','🤡','👻','🐻','🐺','🐴','🐲','🐢','😈','🤠','😎','🤓','🤪','🥳','🎅','💩'];
let id=sget('rt_id');if(!/^[a-z0-9]{10}$/.test(id||'')){id=uid(10);sset('rt_id',id)}
let YO=json('rt_yo',null),ST=null,FAM=[],mq=null,T='',z=null,of=null,ed=!YO,juego=null,ns=0,cargando=null;const RJ=Reloj();
const fotoDe=a=>{const v=String(a||'').slice(2),q=FAM.find(f=>f.a===a&&f.f);return a&&a[0]==='f'?(q?'<img src="'+esc(q.f)+'" alt="">':'🙂'):esc(v||'🙂')};
const av=a=>'<span class="av">'+fotoDe(a)+'</span>';
async function conecta(){
 if(!window.FAMILIA||!FAMILIA.ws){ui.innerHTML='<h1>Ritmo en Familia</h1><p>Abre el juego en la tele y escanea su QR con la cámara.</p>';return}
 let e=null;try{e=await(await fetch('/estado',{cache:'no-store'})).json()}catch(x){}
 if(!e||e.juego!=='ritmo'||!e.sala){if(e&&e.juego&&e.juego!=='ritmo'){location.replace('/');return}setTimeout(conecta,1200);return}
 T='pfam1/'+e.sala+'/ritmo/';
 mq=MQ(FAMILIA.ws,'m'+id+uid(3),{estado(on){$('#red').style.display=on?'none':'block';if(on){saluda();RJ.limpia();for(let i=0;i<8;i++)setTimeout(pin,60+i*70)}},msg(t,p){let m;try{m=JSON.parse(p)}catch(x){return}const k=t.slice(T.length);if(k==='s')llega(m);else if(k==='fam'){FAM=Array.isArray(m)?m.filter(f=>!f.f||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.f)):[];if(!juego)pinta()}else privado(m)}});
 mq.sub([T+'s',T+'fam',T+'p/'+id]);
}
const pin=()=>{if(mq)mq.pub(T+'h',JSON.stringify({id,c:performance.now(),r:RJ.rtt===null?0:Math.round(RJ.rtt*10)/10}))};setInterval(pin,1000);
const saluda=()=>{if(mq&&YO)mq.pub(T+'h',JSON.stringify({id,n:YO.n,a:YO.a,nv:YO.nv}))};
function privado(m){
 if(m.quien){saluda();return}if(m.nv&&YO){YO.nv=m.nv;sset('rt_yo',JSON.stringify(YO));if(!juego)pinta();return}
 if(m.c!==undefined){RJ.dato(m.c,m.s);if(m.z!==undefined)z=m.z;if(m.d){of=m.d;pintaCab()}if(ST&&m.rev>ST.v+3)saluda()}
}
function llega(s){
 const a=ST;ST=s;const yo=s.js.find(p=>p.id===id);
 if(s.fase==='juego'&&yo&&!yo.esp&&s.can){if(!juego||juego.k!==s.can.k)prepara(s.can,yo);if(juego)juego.pausa=s.pausa}
 else{juego=null;z=null}
 pinta();
}
async function prepara(c,yo){
 if(cargando===c.k)return;cargando=c.k;let m=null;for(let i=0;i<5&&!m;i++)try{const u=c.mapa[0]==='/'?c.mapa:'/juegos/ritmo/'+c.mapa;const r=await fetch(u,{cache:'no-store'});if(r.ok)m=await r.json()}catch(e){await new Promise(r=>setTimeout(r,500))}
 cargando=null;if(!m||!ST||!ST.can||ST.can.k!==c.k||ST.fase!=='juego')return;
 const jz=Juez(m.n[yo.nv]||m.n.f,yo.nv);juego={k:c.k,ti:c.ti,jz,nv:yo.nv,pausa:ST.pausa,luz:[0,0,0],ab:[0,0,0],fx:[],v:{N:jz.N,beats:m.beats,bi:0,ni:0},ini:false};juego.v.luz=juego.luz;juego.v.fx=juego.fx;of=null;
 jz.onRes=(i,r)=>{if(juego&&juego.ini&&r===0&&jz.N[i].to)juego.fx.push({z:-1,r:0,t:performance.now()})};pinta();
}
/* ---------- dedos ---------- */
const dedos={};
const hora=e=>{const n=performance.now(),t=e.timeStamp;return t>0&&t<=n+5&&n-t<400?t:n};
function baja(k,x,y,h){
 const W=innerWidth,u=x/W;let zo=u<.345?0:u>.655?2:1,alt=null;if(Math.abs(u-.345)<.055)alt=zo===0?1:0;else if(Math.abs(u-.655)<.055)alt=zo===2?1:2;
 dedos[k]=zo;const t=h+RJ.off;manda(1,zo,alt,t);
 if(!juego||juego.pausa!==null)return;juego.luz[zo]=1;juego.ab[zo]++;
 if(z!==null){const r=juego.jz.pulsa((t-z)/1000,zo,alt===null?-1:alt);if(r.i>=0){juego.fx.push({z:r.z===undefined?zo:r.z,r:r.raf?3:r.r,t:performance.now()});if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}}}
}
function sube(k,h){const zo=dedos[k];if(zo===undefined)return;delete dedos[k];const t=h+RJ.off;manda(0,zo,null,t);if(!juego)return;juego.ab[zo]=Math.max(0,juego.ab[zo]-1);if(z!==null&&juego.pausa===null){const r=juego.jz.suelta((t-z)/1000,zo);if(r&&r.r<3)juego.fx.push({z:zo,r:r.r,t:performance.now()})}}
function manda(d,zo,alt,t){if(mq)mq.pub(T+'t','["'+id+'",'+(++ns)+','+d+','+zo+','+alt+','+t.toFixed(1)+']')}
if('ontouchstart' in window){
 toca.addEventListener('touchstart',e=>{e.preventDefault();const h=hora(e);for(const t of e.changedTouches)baja(t.identifier,t.clientX,t.clientY,h);despierta()},{passive:false});
 const f=e=>{e.preventDefault();const h=hora(e);for(const t of e.changedTouches)sube(t.identifier,h)};toca.addEventListener('touchend',f,{passive:false});toca.addEventListener('touchcancel',f,{passive:false});toca.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
}else{toca.addEventListener('pointerdown',e=>{baja('p'+e.pointerId,e.clientX,e.clientY,hora(e));despierta()});addEventListener('pointerup',e=>sube('p'+e.pointerId,hora(e)));addEventListener('pointercancel',e=>sube('p'+e.pointerId,hora(e)))}
['gesturestart','contextmenu','dblclick','selectstart'].forEach(n=>document.addEventListener(n,e=>{if(e.target.tagName!=='INPUT')e.preventDefault()}));
/* ---------- que no se apague la pantalla ---------- */
let wl=null;function despierta(){const v=$('#desp');if(v.paused){const p=v.play();if(p&&p.catch)p.catch(()=>{})}if(navigator.wakeLock&&!wl)navigator.wakeLock.request('screen').then(w=>{wl=w;w.addEventListener('release',()=>wl=null)}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k in dedos)sube(k,performance.now())}else{if(mq)mq.kick();despierta()}});
/* ---------- dibujo ---------- */
const PI=Pista($('#cv'));let esca=Math.min(2,window.devicePixelRatio||1),W=0,H=0,uf=0,len=0,bu=0;
function bucle(n){
 requestAnimationFrame(bucle);if(W!==innerWidth||H!==innerHeight){W=innerWidth;H=innerHeight;PI.tam(W,H,esca)}
 if(!juego){if((bucle.k=(bucle.k||0)+1)%4===0){PI.empieza(n/1000,0);PI.acaba()}return}
 const dt=n-uf;uf=n;if(dt<500){dt>24?len++:bu++;if(len+bu>90){if(len>45&&esca>1){esca=Math.max(1,esca*.75);PI.tam(W,H,esca)}len=bu=0}}
 PI.empieza(n/1000,0);const s=juego.pausa!==null?juego.pausa:z===null||!RJ.listo?-3:(performance.now()+RJ.off-z)/1000;
 if(juego.pausa===null&&z!==null&&RJ.listo){juego.jz.hasta(s-.03);juego.ini=true}
 for(let i=0;i<3;i++)juego.luz[i]=juego.ab[i]?Math.max(.6,juego.luz[i]*.9):juego.luz[i]*.8;
 Object.assign(juego.v,{x:0,y:0,w:W,h:H,s,nv:juego.nv,movil:true,ahora:performance.now(),combo:juego.jz.datos().combo});PI.vista(juego.v);PI.acaba();
}
requestAnimationFrame(bucle);
function pintaCab(){if(!juego||!YO)return;const d=of;cab.innerHTML='<span>'+av(YO.a)+esc(YO.n)+'</span><span>'+(d?(d[4]===1?'👑 ':d[4]?d[4]+'º · ':'')+Math.round(d[1])+'% · ✗'+d[2]:'')+'</span>'}
/* ---------- pantallas ---------- */
const lleno=()=>{try{const d=document.documentElement;if(/Android/.test(navigator.userAgent)&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}};
function pinta(){
 const jugando=!!juego||ST&&ST.fase==='calibrar'&&YO&&!ed;toca.style.display=jugando?'block':'none';cab.style.display=juego?'flex':'none';
 if(juego){pintaCab();ui.style.display='none';return}ui.style.display='block';ui.style.pointerEvents=jugando?'none':'';
 if(ed){const q=YO||{n:'',a:'e:'+EMO[Math.random()*EMO.length|0],nv:'f'};if(!pinta.b)pinta.b=Object.assign({},q);const b=pinta.b,foc=document.activeElement&&document.activeElement.id==='nom';if(foc)return;
  ui.innerHTML='<h1>¿Quién eres?</h1>'+(FAM.length?'<p>Los del Party:</p><div class="fa">'+FAM.map((f,i)=>'<button data-a="fam" data-v="'+i+'">'+av(f.a)+esc(f.n)+'</button>').join('')+'</div><p>O escribe tu nombre:</p>':'')+'<input id="nom" maxlength="14" placeholder="Tu nombre" autocomplete="off" value="'+esc(b.n)+'"><div class="g">'+EMO.map(e=>'<button data-a="emo" data-v="'+e+'" class="'+(b.a==='e:'+e?'on':'')+'">'+e+'</button>').join('')+'</div><button class="p" data-a="entrar">Entrar ▶️</button>';return}
 const f=ST?ST.fase:'',yo=ST&&ST.js.find(p=>p.id===id);let h='<div class="ok">'+av(YO.a).replace('class="av"','class="av" style="width:84px;height:84px;font-size:62px"')+'</div><h1>'+esc(YO.n)+'</h1>';
 if(f==='calibrar'){ui.innerHTML='<h1 style="margin-top:20vh">Toca al ritmo de la tele</h1><p>En cualquier parte de la pantalla, con un dedo.</p><div class="ok">👆</div>';return}
 if(f==='resultado'||f==='final'){const r=(ST.res||[]).find(x=>x[0]===id);if(r)h+='<div class="big">'+(r[1]===1?'👑 1º':r[1]+'º')+'</div><p style="font-size:22px"><b>'+String(r[2]).replace('.',',')+'% de acierto</b><br>Fallos: '+r[4]+' · Mejor racha: '+r[5]+'<br>'+r[3]+' puntos</p>'}
 else if(f==='juego')h+='<p>'+(yo&&!yo.esp?'Cargando la canción…':'Hay una canción sonando. Entras en la siguiente 👀')+'</p>';
 else h+='<p>'+(!ST?'Conectando con la tele…':yo?'✅ Estás dentro. Mira la tele.':ST.modo==='solo'&&ST.js.length?'Esta partida es de una sola persona. Puedes mirar.':'✅ Conectado. Elegid la partida en la tele.')+'</p>';
 h+='<p><b>Tu dificultad</b>'+(f==='juego'?' (para la siguiente)':'')+'</p><div class="n4">'+Object.keys(NIV).map(k=>'<button data-a="nv" data-v="'+k+'" class="'+(YO.nv===k?'on':'')+'">'+NIV[k][0]+'<br><small>'+NIV[k][1]+'</small></button>').join('')+'</div><p>Izquierda, centro y derecha: toca la columna cuando la nota llegue a la línea. Si es larga, <b>mantén</b>. Si pone <b>¡rápido!</b>, toca muchas veces.</p><button data-a="ed">✏️ Cambiar nombre o cara</button><button data-a="mus">🎤 Añadir canciones</button>';
 ui.innerHTML=h;
}
ui.addEventListener('input',e=>{if(e.target.id==='nom')pinta.b.n=e.target.value});
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const v=b.dataset.v,nom=$('#nom');if(nom)nom.blur();despierta();
 const entra=()=>{YO={n:pinta.b.n.trim().slice(0,14),a:pinta.b.a,nv:(YO||pinta.b).nv};sset('rt_yo',JSON.stringify(YO));ed=false;pinta.b=null;saluda();lleno();pinta()};
 ({fam(){const f=FAM[+v];pinta.b.n=f.n;pinta.b.a=f.a;entra()},emo(){pinta.b.a='e:'+v;const y=ui.scrollTop;pinta();ui.scrollTop=y},entrar(){if(!pinta.b.n.trim()){$('#nom').focus();return}entra()},nv(){YO.nv=v;sset('rt_yo',JSON.stringify(YO));saluda();pinta()},ed(){ed=true;pinta.b=null;pinta()},mus(){location.href='canciones.html'}})[b.dataset.a]();
});
window.MANDO={get juego(){return juego},get z(){return z},get ST(){return ST},RJ,id,PI,get mq(){return mq},get ns(){return ns}};
pinta();conecta();
})();
