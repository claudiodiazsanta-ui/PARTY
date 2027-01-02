/* Ritmo en Familia: el móvil. Apunta la hora exacta de cada toque y la manda al instante */
(function(){
const {sget,sset,json,esc,uid,MQ,Reloj}=FAMJ,$=s=>document.querySelector(s),ui=$('#ui'),toca=$('#toca'),cab=$('#cab');
const NIV={f:['Fácil','Despacio, para empezar'],m:['Medio','Más botones y combinaciones'],d:['Difícil','Dedos rápidos'],x:['Experto','Sin piedad']};
const EMO=['🦁','🐵','🐸','🐷','🦊','🐼','🐯','🐮','🐔','🐧','🦄','🐙','🐨','🐶','🐱','🐰','🦖','🦈','🐝','🦉','👽','🤡','👻','🐻','🐺','🐴','🐲','🐢','😈','🤠','😎','🤓','🤪','🥳','🎅','💩'];
const COL=['#19c8ff','#ff4fb0','#ffd02e','#4be38a','#ff8a3c','#a883ff','#ff5b5b','#b8f03c'],EQC=COL;
let id=sget('rt_id');if(!/^[a-z0-9]{10}$/.test(id||'')){id=uid(10);sset('rt_id',id)}
let YO=json('rt_yo',null),ST=null,FAM=[],mq=null,T='',z=null,of=null,ed=!YO,juego=null,ns=0,cargando=null;const RJ=Reloj();
const fotoDe=a=>{const v=String(a||'').slice(2),q=FAM.find(f=>f.a===a&&f.f)||(a&&a[0]==='f'&&sget('rt_mifoto')?{f:sget('rt_mifoto')}:null);return a&&a[0]==='f'?(q?'<img src="'+esc(q.f)+'" alt="">':'🙂'):esc(v||'🙂')};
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
 if(m.quien){saluda();return}if(m.msg){if(juego&&!juego.v.msg)juego.v.msg={m:m.msg,t:performance.now()};return}if(m.nie){if(juego){juego.nx=m.nie;toast('🌫️ ¡Te mandan niebla!')}return}if(m.cu!==undefined){if(juego)juego.cu=m.cu;return}if(m.cara&&YO){YO.a=m.cara;sset('rt_yo',JSON.stringify(YO));saluda();pinta();return}if(m.nv&&YO){YO.nv=m.nv;sset('rt_yo',JSON.stringify(YO));if(!juego)pinta();return}
 if(m.c!==undefined){RJ.dato(m.c,m.s);if(m.z!==undefined)z=m.z;if(m.d){of=m.d;pintaCab()}}
}
function llega(s){
 const a=ST;ST=s;if(a&&a.ses!==s.ses){RJ.limpia();z=null;for(let i=0;i<8;i++)setTimeout(pin,40+i*60);saluda()}const yo=s.js.find(p=>p.id===id);
 if(s.fase==='juego'&&yo&&!yo.esp&&s.can){if(!juego||juego.k!==s.can.k)prepara(s.can,yo);if(juego){juego.pausa=s.pausa;/* rescatado: se sigue sin pagar lo que pasó mientras */if(juego.ko&&!yo.ko&&z!==null){juego.jz.salta((performance.now()+RJ.off-z)/1000+1.1);juego.v.cu=undefined;if(navigator.vibrate)try{navigator.vibrate([40,60,40,60,120])}catch(e){}}juego.ko=!!yo.ko;masB(1);if(s.tur)turno(s.tur);if(s.vu&&!juego.vu){let k=3;const f=()=>{if(juego&&juego.pausa!==null&&k>0){$('#pz').innerHTML=(k--)+'<small>¡Atentos!</small>';setTimeout(f,800)}};f()}else if(!s.vu)$('#pz').innerHTML='⏸️<small>Pausa: la tele manda</small>';juego.vu=s.vu}}
 else{juego=null;z=null}
 pinta();
}
async function prepara(c,yo){
 if(cargando===c.k)return;cargando=c.k;let m=null;for(let i=0;i<5&&!m;i++)try{const u=c.mapa[0]==='/'?c.mapa:'/juegos/ritmo/'+c.mapa;const r=await fetch(u,{cache:'no-store'});if(r.ok)m=await r.json();else throw 0}catch(e){await new Promise(r=>setTimeout(r,500))}
 cargando=null;if(!m){setTimeout(()=>{if(!juego&&ST)llega(ST)},1500);return}if(!ST||!ST.can||ST.can.k!==c.k||ST.fase!=='juego')return;
 const co=Corta(m,c.mx||0);m=Object.assign({},m,co);const L=m.n[yo.nv]||m.n.f,nm=(l,nv,i)=>NotasMini(l,m.beats||[],nv,{m:c.m,v:c.bv,tr:c.tr,sd:c.sd,tu:c.tu,id:i},co),jz=Juez(c.m?nm(L,yo.nv,id):L,yo.nv);if(c.de&&yo.rs)jz.mete(yo.rs,0);PI.escenario(c.e);juego={j:c.j||0,q0:c.q0||0,de:c.de||0,dur:Math.min(m.dur||1e9,co.fin),pu:Pulso(m.beats),k:c.k,ti:c.ti,jz,nv:yo.nv,pausa:ST.pausa,luz:[0,0,0],ab:[0,0,0],fx:[],v:{N:jz.N,beats:m.beats,uno:(()=>{const o={},U=new Set(m.unos);m.beats.forEach((t,i)=>{if(U.has(t))o[i]=1});return o})(),av:m.av,bi:0,ni:0},ini:false,ko:!!(ST.js.find(p=>p.id===id)||{}).ko};juego.v.luz=juego.luz;juego.v.per={i:0,mal:0,col:[1,3,5].map(i=>parseInt((ST.modo==='equipos'?EQC[yo.eq]:COL[yo.c]).substr(i,2),16)/255)};juego.bpm=m.bpm||100;{const a=YO?YO.a:yo.a,q=FAM.find(f=>f.a===a&&f.f);PI.cabezas([{f:a[0]==='f'?(q?q.f:sget('rt_mifoto')):null,e:a[0]==='f'?'🙂':a.slice(2)}])}juego.v.fx=juego.fx;of=null;

 /* minijuegos */juego.m=c.m;masB();juego.tu=c.tu;juego.nie=c.nie;if(c.m==='ciegas')juego.v.ahk=AHK;
 if(c.m==='relevos'){const otros=ST.js.filter(q=>q.id!==id&&c.tu.some(t=>t[1]===q.id));juego.v.N=jz.N.concat(...otros.map(q=>Juez(nm(m.n[q.nv]||m.n.f,q.nv,q.id),q.nv).N.map(n=>{n.oj=1;return n}))).sort((a,b)=>a.t-b.t);juego.v.rel=c.tu.slice(1).map(t=>{const q=ST.js.find(p=>p.id===t[1]);return[t[0],rgbC(COL[q?q.c:0])]})}
 if(c.m==='patata'&&ST.tur)turno(ST.tur);
 jz.onRes=(i,r)=>{if(jz.N[i].k===4){if(r&&juego&&juego.ini)juego.fx.push({z:jz.N[i].z,r:5,t:performance.now()});return}if(juego&&juego.ini&&r===0&&jz.N[i].to)juego.fx.push({z:-1,r:0,t:performance.now()})};pinta();
}
/* ---------- turnos de los minijuegos ---------- */
const rgbC=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255),nom=i=>{const q=ST&&ST.js.find(p=>p.id===i);return q?q.n:''},hoyS=()=>juego.pausa!==null?juego.pausa:z===null?0:(performance.now()+RJ.off-z)/1000;
function toast(t){const e=$('#avi');e.textContent=t;e.className='';void e.offsetWidth;e.className='ve'}
/* Crazy Bomb: la tele despierta más calaveras a quien lleva 30 s sin pisar ninguna */
function masB(av){const y=ST&&ST.js.find(p=>p.id===id),B=y&&y.sb||[];if(!juego||!juego.m)return;const n=juego.nb||0;for(let k=n;k<B.length;k++)juego.jz.sube(k+1,B[k]);juego.nb=Math.max(n,B.length);if(av&&B.length>n)toast('☠️ ¡Más calaveras!')}
/* la patata cambia de manos: quien la recibe abre sus notas desde la hora que dice la tele */
function turno(t){const J=juego;J.tx=t.x;J.pas=t.p;if(J.tq===t.q)return;J.tq=t.q;J.td=Math.max(t.d,J.de||0);J.cu=t.c;J.jz.cierra();if(t.q===id)J.jz.abre(J.td)}
function mio(s){const J=juego;if(J.m==='patata')return J.tq===id&&!J.tx&&s>=J.td-.25;if(J.m==='relevos')return J.tu.some((t,i)=>t[1]===id&&s>=t[0]-.25&&(i+1>=J.tu.length||s<J.tu[i+1][0]+.25));return true}
function pintaT(s){
 const J=juego,e=$('#tur');if(!J||J.m!=='patata'&&J.m!=='relevos'){if(e.h!==''){e.h='';e.style.display='none'}return}let c='no',h='';
 if(J.m==='patata'){if(J.tx){c='bum';h=J.tx===id?'💥 ¡BOOM! Te ha explotado':'💥 Le ha explotado a '+esc(nom(J.tx))}else if(J.tq===id){c='yo';h=s<J.td-.25&&J.td>1?'💣 ¡VA PARA TI!':'💣 ¡TE TOCA! <b>'+(J.cu||0)+' de '+J.pas+'</b>'}else{const V=ST.js.filter(p=>!p.ko&&!p.esp),i=V.findIndex(p=>p.id===J.tq),q=V[(i+1)%V.length];h='🔒 La tiene '+esc(nom(J.tq))+(q&&q.id===id?'<small>Vas después</small>':'')}}
 else{const i=turnoDe(J.tu,Math.max(0,s));if(J.tu[i][1]===id){c='yo';const f=i+1<J.tu.length?J.tu[i+1][0]-s:9;h='🏃 ¡TE TOCA!'+(f<3.2?'<small>Cambio en '+Math.max(1,Math.ceil(f))+'</small>':'')}else{let k=i+1;while(k<J.tu.length&&J.tu[k][1]!==id)k++;const q=k<J.tu.length?J.tu[k][0]-s:null;if(q!==null&&q<3.2){c='ya';h='¡PREPÁRATE! <b>'+Math.max(1,Math.ceil(q))+'</b>'}else h='🔒 Toca '+esc(nom(J.tu[i][1]))+(q===null?'<small>Ya has terminado</small>':'<small>Tú, en '+Math.ceil(q)+' s</small>')}}
 if(e.h!==h){e.h=h;e.innerHTML=h;e.style.display='block'}if(e.c!==c){const de=e.c;e.c=c;e.className=c;if(c==='yo'&&de!=='yo'){const f=$('#flas');f.className='';void f.offsetWidth;f.className='ve';if(navigator.vibrate)try{navigator.vibrate([90,40,90])}catch(x){}}else if(c==='bum'&&navigator.vibrate)try{navigator.vibrate(J.tx===id?[300,60,500]:120)}catch(x){}}
}
/* ---------- dedos ---------- */
const dedos={};
const hora=e=>{const n=performance.now(),t=e.timeStamp;return t>0&&t<=n+5&&n-t<400?t:n};
function baja(k,x,y,h){
 const W=innerWidth,u=x/W;let zo=u<.345?0:u>.655?2:1,alt=null;if(Math.abs(u-.345)<.055)alt=zo===0?1:0;else if(Math.abs(u-.655)<.055)alt=zo===2?1:2;
 dedos[k]=zo;const t=h+RJ.off;manda(1,zo,alt,t);
 if(!juego||juego.pausa!==null||juego.ko||juego.m&&z!==null&&!mio((t-z)/1000))return;juego.luz[zo]=1;juego.ab[zo]++;
 if(z!==null&&(!juego.de||(t-z)/1000>=juego.de-.1)){const r=juego.jz.pulsa((t-z)/1000,zo,alt===null?-1:alt);if(r.i>=0){juego.fx.push({z:r.z===undefined?zo:r.z,r:r.raf?3:r.r,t:performance.now()});if(navigator.vibrate)try{navigator.vibrate(r.r===4?[110,40,200]:12)}catch(e){}}}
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
 if(!juego){const e=$('#tur');if(e.h){e.h='';e.c='';e.style.display='none'}if((bucle.k=(bucle.k||0)+1)%4===0){PI.empieza(n/1000,0);PI.acaba()}return}
 const dt=n-uf;uf=n;if(dt<500){dt>24?len++:bu++;if(len+bu>90){if(len>45&&esca>1){esca=Math.max(1,esca*.75);PI.tam(W,H,esca)}len=bu=0}}
const s=juego.pausa!==null?juego.pausa:z===null||!RJ.listo?-3:(performance.now()+RJ.off-z)/1000;
 juego.v.ko=juego.ko;if(juego.m==='ciegas')juego.v.cie=Niebla(s,juego.dur,juego.nie,juego.nv,juego.nx>s);if((bucle.q=(bucle.q||0)+1)%5===0)pintaT(s);{const q=s-juego.q0,t=juego.pausa!==null||z===null?'':q<-.05&&q>-3?Math.ceil(-q):q>=-.05&&q<.6?'YA':'';if(juego.st!==t){juego.st=t;$('#sem').innerHTML=t===''?'':'<div class="sm"><i class="'+(t===3||t===2?'r':'')+'"></i><i class="'+(t===2||t===1?'a':'')+'"></i><i class="'+(t==='YA'?'v':'')+'"></i></div><span>'+(t==='YA'?'¡YA!':t)+'</span><br><p class="n_'+juego.nv+'">Nivel '+NIV[juego.nv][0]+'</p>'}}
 if(juego.pausa===null&&z!==null&&RJ.listo&&!juego.ko){juego.jz.hasta(s-.03);juego.ini=true}
 for(let i=0;i<3;i++)juego.luz[i]=juego.ab[i]?Math.max(.6,juego.luz[i]*.9):juego.luz[i]*.8;
 {const V=juego.v,f=juego.fx[juego.fx.length-1],q=f&&(f.r===0||f.r===4)&&performance.now()-f.t<700?1:0;V.per.mal+=(q-V.per.mal)*.12;V.b=400+juego.pu(s+juego.j/1000)}
 {const V=juego.v,g=Math.max(0,1-4*(V.b%1));PI.empieza(n/1000,V.beats.length?g*.7:0,V.b,juego.luz)}
 Object.assign(juego.v,{x:0,y:0,w:W,h:H,s:s+juego.j/1000,nv:juego.nv,movil:true,ahora:performance.now(),combo:juego.jz.datos().combo});try{PI.vista(juego.v)}catch(e){if(!bucle.e){bucle.e=1;console.error('dibujo: '+(e.stack||e))}}PI.acaba();if((bucle.k=(bucle.k||0)+1)%12===0&&juego.dur)$('#pro i').style.width=Math.max(0,Math.min(100,100*s/juego.dur))+'%';
}
requestAnimationFrame(bucle);
function pintaCab(){if(!juego||!YO)return;$('#pz').style.display=juego.pausa!==null?'flex':'none';const d=of;const s=juego.pausa!==null?juego.pausa:z===null?0:(performance.now()+RJ.off-z)/1000,q=Math.max(0,juego.dur-Math.max(0,s));cab.innerHTML='<span>'+av(YO.a)+esc(YO.n)+'<i class="nx n_'+juego.nv+'">'+NIV[juego.nv][0]+'</i></span><span>'+(juego.dur?'⏳ '+Math.floor(q/60)+':'+String(Math.floor(q%60)).padStart(2,'0')+' · ':'')+(d?(d[6]>=0?'':d[4]===1?'👑 ':d[4]?d[4]+'º · ':'')+(d[5]!==undefined&&ST&&ST.lim?'':Math.round(d[1])+'% · ')+(ST&&ST.lim?'❤️ '+Math.max(0,ST.lim-d[2])+(d[5]>=0?' 💣 '+d[5]:'')+(d[6]>=0?' 👾 '+d[6]+'%':''):'✗'+d[2]):'')+'</span>'}
/* ---------- pantallas ---------- */
const lleno=()=>{try{const d=document.documentElement;if(/Android/.test(navigator.userAgent)&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}};
function pinta(){
 const jugando=!!juego||ST&&ST.fase==='calibrar'&&YO&&!ed;toca.style.display=jugando?'block':'none';cab.style.display=juego?'flex':'none';$('#pro').style.display=juego?'block':'none';if(!juego){$('#pz').style.display='none';$('#sem').innerHTML=''}
 if(juego){pintaCab();ui.style.display='none';return}ui.style.display='block';ui.style.pointerEvents=jugando?'none':'';
 if(ed||ST&&ST.fase==='calibrar')pinta.h=null;if(ed){const q=YO||{n:'',a:'e:'+EMO[Math.random()*EMO.length|0],nv:'f'};if(!pinta.b)pinta.b=Object.assign({},q);const b=pinta.b,foc=document.activeElement&&document.activeElement.id==='nom';if(foc)return;
  ui.innerHTML='<h1>¿Quién eres?</h1>'+(FAM.length?'<p>Los del Party:</p><div class="fa">'+FAM.map((f,i)=>'<button data-a="fam" data-v="'+i+'">'+av(f.a)+esc(f.n)+'</button>').join('')+'</div><p>O escribe tu nombre:</p>':'')+'<input id="nom" maxlength="14" placeholder="Tu nombre" autocomplete="off" value="'+esc(b.n)+'"><div class="g">'+EMO.map(e=>'<button data-a="emo" data-v="'+e+'" class="'+(b.a==='e:'+e?'on':'')+'">'+e+'</button>').join('')+'</div><button class="p" data-a="entrar">Entrar ▶️</button>';return}
 const f=ST?ST.fase:'',yo=ST&&ST.js.find(p=>p.id===id);let h='<div class="ok">'+av(YO.a).replace('class="av"','class="av" style="width:84px;height:84px;font-size:62px"')+'</div><h1>'+esc(YO.n)+'</h1>';
 if(ST&&ST.cp&&/^(listos|juego|resultado)$/.test(f)){const c=ST.cp,u=/^\/canciones\/[a-z0-9]{6,16}\.jpg$/.test(c.f||'')?c.f:'';h+='<div class="cp">'+(u?'<img src="'+u+'" alt="">':'<i>🎵</i>')+'<div><b>'+esc(c.t)+'</b>'+(c.a?'<span>'+esc(c.a)+'</span>':'')+'</div></div>'}
 if(f==='calibrar'){ui.innerHTML='<h1 style="margin-top:20vh">Toca al ritmo de la tele</h1><p>En cualquier parte de la pantalla, con un dedo.</p><div class="ok">👆</div>';return}
 if(f==='resultado'||f==='final'){const r=(ST.res||[]).find(x=>x[0]===id);if(r)h+='<div class="big">'+(r[1]===1?'👑 1º':r[1]+'º')+'</div><p style="font-size:22px"><b>'+String(r[2]).replace('.',',')+'% de acierto</b><br>Fallos: '+r[4]+' · Mejor racha: '+r[5]+'<br>'+r[3]+' puntos</p>'}
 else if(f==='listos'&&yo&&!yo.ko)h+=yo.li?'<button class="listo si" data-a="listo" data-v="0">✅ ¡Listo!<br><small>Empieza cuando lo diga la tele</small></button>':'<button class="listo" data-a="listo" data-v="1">¡ESTOY LISTO!</button>';
 else if(yo&&yo.ko)h+='<div class="big">💥</div><p>Has quedado fuera. ¡Anima al resto!</p>';
 else if(f==='juego')h+='<p>'+(yo&&!yo.esp?'Cargando la canción…':'Hay una canción sonando. Entras en la siguiente 👀')+'</p>';
 else h+='<p>'+(!ST?'Conectando con la tele…':yo?'✅ Estás dentro. Mira la tele.':(ST.modo==='solo'||ST.tipo==='solo')&&ST.js.length?'Esta partida es de una sola persona. Puedes mirar.':'✅ Conectado. Elegid la partida en la tele.')+'</p>';
 if(ST&&window.MINI[ST.modo]&&/^(tipo|sala|listos|canciones|escenario)$/.test(f))h+='<div class="bmb"><i>'+(ST.modo==='bomba'?'☠️':MINI[ST.modo].i)+'</i><span><b>'+MINI[ST.modo].n+'</b><br>'+MINI[ST.modo].f+'</span></div>';
 h+='<label class="ft">📸 Poner mi foto en el personaje<input type="file" id="fot" accept="image/*"></label><p><b>Tu dificultad</b>'+(f==='juego'?' (para la siguiente)':'')+'</p><div class="n4">'+Object.keys(NIV).map(k=>'<button data-a="nv" data-v="'+k+'" class="'+(YO.nv===k?'on':'')+'">'+NIV[k][0]+'<br><small>'+NIV[k][1]+'</small></button>').join('')+'</div><p>Izquierda, centro y derecha: toca la columna cuando la nota llegue a la línea. Si es larga, <b>mantén</b>. Si pone <b>¡las dos!</b>, toca izquierda y derecha a la vez.</p><button data-a="ed">✏️ Cambiar nombre o cara</button><button data-a="mus">🎤 Añadir canciones</button>';
 if(pinta.h===h&&ui.firstChild&&!pinta.b)return;const y=ui.scrollTop;ui.innerHTML=h;ui.scrollTop=y;pinta.h=h;
}
/* ---------- foto para el personaje ---------- */
const REC=$('#rec'),rc=REC.querySelector('canvas'),rx=rc.getContext('2d');let R=null;
function dibR(){if(!R)return;const b=Math.max(240/R.im.width,300/R.im.height)*R.z,w=R.im.width*b,h=R.im.height*b;R.x=Math.max(-(w-240)/2,Math.min((w-240)/2,R.x));R.y=Math.max(-(h-300)/2,Math.min((h-300)/2,R.y));rx.fillStyle='#fff';rx.fillRect(0,0,240,300);rx.drawImage(R.im,(240-w)/2+R.x,(300-h)/2+R.y,w,h)}
ui.addEventListener('change',e=>{if(e.target.id!=='fot'||!e.target.files[0])return;const u=URL.createObjectURL(e.target.files[0]),im=new Image();im.onload=()=>{R={im,z:1,x:0,y:0};REC.querySelector('input').value=1;REC.style.display='flex';dibR()};im.onerror=()=>{URL.revokeObjectURL(u);alert('No puedo abrir esa imagen. Prueba con otra o haz una foto nueva.')};im.src=u;e.target.value=''});
REC.querySelector('input').addEventListener('input',e=>{if(!R)return;const k=+e.target.value/R.z;R.z=+e.target.value;R.x*=k;R.y*=k;dibR()});
{let d=null;const m=e=>{const t=e.touches?e.touches[0]:e;return[t.clientX,t.clientY]},k=()=>240/rc.clientWidth,mv=e=>{if(!d||!R)return;e.preventDefault();const p=m(e);R.x+=(p[0]-d[0])*k();R.y+=(p[1]-d[1])*k();d=p;dibR()};rc.addEventListener('touchstart',e=>{d=m(e)},{passive:true});rc.addEventListener('touchmove',mv,{passive:false});rc.addEventListener('touchend',()=>d=null);rc.addEventListener('mousedown',e=>d=m(e));addEventListener('mousemove',mv);addEventListener('mouseup',()=>d=null)}
REC.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='ok'&&R){const d=rc.toDataURL('image/jpeg',.8);if(!mq||!mq.pub(T+'h',JSON.stringify({id,n:YO.n,foto:d}))){alert('Ahora mismo no hay conexión con la tele. Prueba otra vez.');return}sset('rt_mifoto',d)}if(R)URL.revokeObjectURL(R.im.src);R=null;REC.style.display='none'});
ui.addEventListener('input',e=>{if(e.target.id==='nom')pinta.b.n=e.target.value});
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const v=b.dataset.v,nom=$('#nom');if(nom)nom.blur();despierta();
 const entra=()=>{YO={n:pinta.b.n.trim().slice(0,14),a:pinta.b.a,nv:(YO||pinta.b).nv};sset('rt_yo',JSON.stringify(YO));ed=false;pinta.b=null;saluda();lleno();pinta()};
 ({fam(){const f=FAM[+v];pinta.b.n=f.n;pinta.b.a=f.a;entra()},emo(){pinta.b.a='e:'+v;const y=ui.scrollTop;pinta();ui.scrollTop=y},entrar(){if(!pinta.b.n.trim()){$('#nom').focus();return}entra()},nv(){YO.nv=v;sset('rt_yo',JSON.stringify(YO));saluda();pinta()},ed(){ed=true;pinta.b=null;pinta()},listo(){if(mq)mq.pub(T+'h',JSON.stringify({id,listo:+v}));lleno()},mus(){location.href='canciones.html'}})[b.dataset.a]();
});
window.MANDO={get juego(){return juego},get z(){return z},get ST(){return ST},RJ,id,PI,get mq(){return mq},get ns(){return ns}};
pinta();conecta();
})();
