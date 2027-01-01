/* Ritmo en Familia: la tele. Lleva la música, el reloj, el marcador y las partidas */
(function(){
const {NAT,sget,nget,sset,sdel,json,esc,uid,MQ,qrSVG}=FAMJ,$=s=>document.querySelector(s),ui=$('#ui'),hud=$('#hud');
const COL=['#19c8ff','#ff4fb0','#ffd02e','#4be38a','#ff8a3c','#a883ff','#ff5b5b','#b8f03c'],EQC=['#19c8ff','#ff4fb0','#ffd02e','#4be38a'],EQN=['Azules','Rosas','Amarillos','Verdes'];
const NIV={f:'Fácil',m:'Medio',d:'Difícil',x:'Experto'},NK=['f','m','d','x'];
const BOT={f:{n:'Torpe',ok:.74,sd:.062},m:{n:'Normal',ok:.89,sd:.042},d:{n:'Crack',ok:.965,sd:.024}},BN=['Robi','Chispa','Tuerca','Bit','Calambre','Pixel','Turbo','Lata'];
const MODO={solo:{n:'Individual',i:'🧍',d:'Contra tu propio récord'},todos:{n:'Todos contra todos',i:'⚔️',d:'De 2 a 8, también con robots'},equipos:{n:'Por equipos',i:'🤝',d:'Parejas o equipos, también con robots'}};
const HUB=!!window.FAMILIA&&FAMILIA.hub;
let SALA=nget('rt_sala');if(!/^[A-Z0-9]{6}$/.test(SALA||'')){SALA=uid(6).toUpperCase();sset('rt_sala',SALA)}
let AJ=Object.assign({a:90,v:60,cal:0,med:1,auto:1},json('rt_ajustes',{}));const guardaAj=()=>sset('rt_ajustes',JSON.stringify(AJ));
let P=null,fase='inicio',CON={},LIB=[],FAM=[],ac=null,J=null,cal=null,tema=null,atras=null,rev=0;
const aviso=(t,ms)=>{const a=$('#aviso');a.textContent=t;a.style.display='block';clearTimeout(aviso.t);aviso.t=setTimeout(()=>a.style.display='none',ms||2800)};

/* ---------- caras: emoji, o las fotos que ya tiene el Party ---------- */
const foto=id=>{const d=/^[a-z0-9]{4,12}$/.test(id||'')?nget('pf3_f_'+id):null;return d&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d)?d:null};
const cara=(a,c)=>{a=String(a||'e:🙂');const v=a.slice(2).split('|')[0],f=a[0]==='f'?foto(v):null;return '<span class="av" '+(c?'style="background:'+c+'55"':'')+'>'+(f?'<img src="'+f+'" alt="">':esc(a[0]==='f'?'🙂':v))+'</span>'};
function familia(){const o=json('pf3_fam',{}),L=[];let peso=0;for(const k in o){if(typeof o[k]!=='string')continue;const id=o[k].slice(2).split('|')[0],f=o[k][0]==='f'?foto(id):null;if(f){if(peso+f.length>600000)continue;peso+=f.length}L.push({n:k.replace(/(^|\s)\S/g,c=>c.toUpperCase()),a:o[k][0]==='f'?'f:'+id:'e:'+id,f:f||undefined});if(L.length>=30)break}return L}

/* ---------- red ---------- */
const T='pfam1/'+SALA+'/ritmo/';let mq=null;
const estadoHub=()=>{const e=JSON.stringify({juego:'ritmo',sala:SALA});try{if(window.AppTV&&AppTV.estado)AppTV.estado(e);else if(HUB)fetch('/estado',{method:'POST',headers:{'X-Familia':'1'},body:e}).catch(()=>{})}catch(e){}};
const dirHub=()=>{try{if(window.AppTV&&AppTV.hub)return AppTV.hub()}catch(e){}return HUB?location.origin+'/':''};
function foto_(){const js=P?P.js.map(p=>({id:p.id,n:p.n,a:p.a,nv:p.nv,c:p.c,eq:p.eq,bot:p.bot,esp:p.esp})):[];return{v:++rev,fase,modo:P&&P.modo,js,can:J?{id:J.c.id,ti:J.c.titulo,mapa:J.c.mapa,k:J.k}:null,pausa:J&&J.pausa?J.tp:null,res:fase==='resultado'||fase==='final'?resumen():null}}
const publica=()=>{if(mq)mq.pub(T+'s',JSON.stringify(foto_()),true)};
function conecta(){
 if(!HUB&&!NAT)return;let port=location.port;try{if(window.AppTV&&AppTV.port)port=AppTV.port()}catch(e){}
 mq=MQ('ws://127.0.0.1:'+port+'/mqtt','tv'+uid(5),{estado(on){if(on){estadoHub();mq.pub(T+'fam',JSON.stringify(FAM),true);publica()}},msg(t,p){const k=t.slice(T.length);let m;try{m=JSON.parse(p)}catch(e){return}if(k==='t')toque(m);else if(k==='h')hola(m)}});
 mq.sub([T+'t',T+'h']);
}
const limpio=(s,n)=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
function hola(m){
 if(!m||!/^[a-z0-9]{6,14}$/.test(m.id||''))return;const ahora=performance.now();
 if(m.c!==undefined){const p=J&&J.por[m.id],o={c:m.c,s:performance.now(),z:J&&J.z!==null&&!J.pausa?J.z:null,rev};if(p){const d=p.jz.datos();o.d=[d.combo,d.pct,d.fallos,d.pts,p.pos||0]}mq.pub(T+'p/'+m.id,JSON.stringify(o));if(CON[m.id]){const c=CON[m.id];c.ms=m.r;const off=c.off;c.t=ahora;c.off=false;if(off&&fase!=='juego')pinta()}else mq.pub(T+'p/'+m.id,JSON.stringify({quien:1}));return}
 if(m.n===undefined)return;const n=limpio(m.n,14)||'Jugador',a=/^(e:.{1,8}|f:[a-z0-9]{4,12})$/u.test(m.a||'')?m.a:'e:🙂',nv=NIV[m.nv]?m.nv:'f',antes=CON[m.id];
 CON[m.id]={n,a,nv,t:ahora,ms:m.r};
 const p=P&&P.js.find(x=>x.id===m.id);
 if(p){p.n=n;p.a=a;if(!J||J.fin||p.esp)p.nv=nv;else p.sig=nv}
 else if(P)entra(m.id);
 publica();if(fase!=='juego')pinta();else if(!antes&&!p)aviso('👋 '+n+' entra en la próxima canción');
}
const libreC=()=>{for(let i=0;i<8;i++)if(!P.js.some(p=>p.c===i))return i;return 0};
function entra(id){const max=P.modo==='solo'?1:8;if(P.fuera&&P.fuera.includes(id))return;if(P.js.length>=max){const b=P.js.findIndex(p=>p.bot);if(b<0||P.hist.length||P.modo==='solo')return;P.js.splice(b,1)}const c=CON[id];P.js.push({id,n:c.n,a:c.a,nv:c.nv,c:libreC(),eq:P.js.length%(P.neq||2),esp:fase==='juego'?1:0})}
function robot(h){if(P.js.length>=8){aviso('Ya sois 8');return}const u=BN.filter(n=>!P.js.some(p=>p.n===n));P.js.push({id:'bot'+uid(5),n:u[0]||'Robot',a:'e:🤖',nv:h,bot:h,c:libreC(),eq:P.js.length%(P.neq||2)})}
setInterval(()=>{const n=performance.now();let c=false;for(const k in CON){const o=n-CON[k].t>5000;if(o!==!!CON[k].off){CON[k].off=o;c=true}}if(c&&fase!=='juego')pinta()},1500);

/* ---------- toques ---------- */
function toque(m){                                   /* [jugador, nº, 1 baja/0 sube, zona, zona vecina, hora de la tele en que se tocó] */
 if(!Array.isArray(m)||typeof m[5]!=='number')return;const ya=performance.now();let h=m[5];if(h>ya+40)h=ya;if(ya-h>4000)return;
 if(cal){if(m[2])cal.toque(h);return}
 if(!J||J.pausa||J.fin||J.z===null)return;const p=J.por[m[0]];if(!p||p.bot)return;
 const z=m[3]|0;if(z<0||z>2)return;p.llega=(p.llega||0)+1;p.ret=ya-h;accion(p,(h-J.z)/1000,m[2],z,m[4]===undefined||m[4]===null?-1:m[4]|0);
}
function accion(p,s,baja,z,alt){
 if(baja){const r=p.jz.pulsa(s,z,alt);p.luz[z]=1;p.ab[z]=true;if(r.r>0||r.i>=0)p.fx.push({z:r.z===undefined?z:r.z,r:r.raf?3:r.r,t:performance.now(),mudo:r.raf})}
 else{p.ab[z]=false;const r=p.jz.suelta(s,z);if(r&&r.r<3)p.fx.push({z,r:r.r,t:performance.now()})}
}

/* ---------- canciones ---------- */
const TN={casa:'De casa'};
async function biblioteca(){
 const L=[];try{const b=await(await fetch('canciones/lista.json',{cache:'no-store'})).json();b.forEach(c=>L.push(c))}catch(e){}
 if(HUB)try{const ids=await(await fetch('/canciones/',{cache:'no-store'})).json();for(const id of ids)try{const c=await(await fetch('/canciones/'+id+'.meta',{cache:'no-store'})).json();if(c&&c.titulo)L.push({id,titulo:limpio(c.titulo,40),tema:limpio(c.tema,24)||'De casa',bpm:+c.bpm||0,dur:+c.dur||0,icono:'🎤',audio:'/canciones/'+id+'.wav',mapa:'/canciones/'+id+'.json',casa:1})}catch(e){}}catch(e){}
 LIB=L;
}
const can=id=>LIB.find(c=>c.id===id),mmss=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
const baraja=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const audios={};
function audio(){if(!ac)ac=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended'&&!(J&&J.pausa))ac.resume();return ac}
async function carga(c){const k=c.id;if(!audios[k]){for(const q in audios)delete audios[q];const d=await(await fetch(c.audio,{cache:'no-store'})).arrayBuffer();audios[k]=await new Promise((ok,no)=>audio().decodeAudioData(d,ok,no))}const m=await(await fetch(c.mapa,{cache:'no-store'})).json();return[audios[k],m]}

/* ---------- reloj: el del audio manda. Se busca cuánto va por delante del reloj de la página ---------- */
const RL={m:[],lee(){const n=performance.now(),o=ac.currentTime*1000-n;this.m.push([n,o]);while(this.m.length>2&&n-this.m[0][0]>1500)this.m.shift();let b=-1e15;for(const x of this.m)if(x[1]>b)b=x[1];return b},limpia(){this.m=[]}};

/* ---------- partida ---------- */
const clave=(m,n)=>'rt_s_'+m+'_'+n,leeH=(m,n)=>{const x=json(clave(m,n),null);return x&&x.v===1&&Array.isArray(x.js)?x:null};
function nueva(modo,hueco){P={v:1,modo,hueco,js:[],lista:[],i:0,hist:[],gana:'fallos',neq:2,ts:Date.now(),play:0,fuera:[]};Object.keys(CON).filter(k=>!CON[k].off).forEach(entra);fase='sala';publica();pinta()}
function guarda(){if(!P||!P.hist.length&&!P.i)return;P.ts=Date.now();sset(clave(P.modo,P.hueco),JSON.stringify(P));sset('rt_ultima',JSON.stringify({modo:P.modo,hueco:P.hueco,ts:P.ts,fin:P.i>=P.lista.length}))}
function abre(m,n){P=leeH(m,n);P.fuera=[];P.js.forEach(p=>{p.esp=0;const c=CON[p.id];if(c){p.n=c.n;p.a=c.a;p.nv=c.nv}});Object.keys(CON).forEach(k=>{if(!CON[k].off&&!P.js.some(p=>p.id===k))entra(k)});fase=P.i>=P.lista.length?'final':'sala';publica();pinta()}
const valor=(r,g)=>(g||P.gana)==='fallos'?r.pct*1e6+r.pts:r.pts*1e3+r.pct;
/* clasificación de un conjunto de resultados {id:{pts,pct,fallos,mejor}}, por jugadores o por equipos */
function orden(R){return P.js.filter(p=>R[p.id]).map(p=>Object.assign({p},R[p.id])).sort((a,b)=>valor(b)-valor(a))}
function equipos(R){const E={};P.js.forEach(p=>{if(R[p.id])(E[p.eq]=E[p.eq]||[]).push(R[p.id])});return Object.keys(E).map(k=>{const L=E[k],m=f=>L.reduce((s,r)=>s+r[f],0)/L.length;return{eq:+k,pct:Math.round(m('pct')*10)/10,pts:Math.round(m('pts')),fallos:Math.round(m('fallos')*10)/10,mejor:Math.max(...L.map(r=>r.mejor))}}).sort((a,b)=>valor(b)-valor(a))}
function total(){const R={};P.js.forEach(p=>{const L=P.hist.map(h=>h.r[p.id]).filter(Boolean);if(L.length)R[p.id]={pts:L.reduce((s,r)=>s+r.pts,0),pct:Math.round(L.reduce((s,r)=>s+r.pct,0)/L.length*10)/10,fallos:L.reduce((s,r)=>s+r.fallos,0),mejor:Math.max(...L.map(r=>r.mejor)),perf:L.reduce((s,r)=>s+(r.perf||0),0),extras:L.reduce((s,r)=>s+(r.extras||0),0),dv:L.reduce((s,r)=>s+(r.dv||0),0)/L.length}});return R}
function resumen(){const h=P.hist[P.hist.length-1],R=fase==='final'?total():h?h.r:{};return orden(R).map((r,i)=>[r.p.id,i+1,r.pct,r.pts,r.fallos,r.mejor])}

async function empieza(){
 const c=can(P.lista[P.i]);if(!c){P.lista.splice(P.i,1);if(P.i>=P.lista.length){aviso('Esa canción ya no está');fase='canciones';pinta();return}return empieza()}
 P.js=P.js.filter(p=>p.bot||CON[p.id]);P.js.forEach(p=>{p.esp=0;if(p.sig){p.nv=p.sig;delete p.sig}});
 if(!P.js.length){aviso('Falta algún jugador: escanead el QR');fase='sala';pinta();return}
 ui.innerHTML='<div style="text-align:center;padding-top:36vh"><h1>'+esc(c.titulo)+'</h1><p>Preparando la canción…</p></div>';
 let au,mapa;try{[au,mapa]=await carga(c)}catch(e){aviso('No he podido abrir «'+c.titulo+'»');fase='canciones';pinta();return}
 if(!P)return;
 const por={},js=P.js.map(p=>{const jz=Juez(mapa.n[p.nv]||mapa.n.f,p.nv),o={id:p.id,n:p.n,a:p.a,c:p.c,eq:p.eq,nv:p.nv,bot:p.bot,jz,luz:[0,0,0],ab:[false,false,false],fx:[],v:{},guion:p.bot?guion(jz,BOT[p.bot]):null,gi:0};jz.onRes=(i,r)=>{const n=jz.N[i];if(r===0&&n.to)o.fx.push({z:-1,r:0,t:performance.now()})};por[p.id]=o;return o});
 const ctx=audio();await ctx.resume();const src=ctx.createBufferSource();src.buffer=au;src.connect(ctx.destination);RL.limpia();RL.lee();
 const ini=ctx.currentTime+3.4;src.start(ini);J={c,mapa,js,por,src,ini,z:null,pausa:false,k:uid(6),dur:Math.min(mapa.dur||au.duration,au.duration),t0:Date.now(),fin:false};
 fase='juego';ui.innerHTML='';montaHud();for(let i=0;i<8;i++)RL.lee();J.z=J.ini*1000-RL.lee()+AJ.a;publica();
}
/* robots: deciden de antemano qué notas aciertan y con cuánto error */
function guion(jz,b){const L=[],g=()=>{let s=0;for(let i=0;i<6;i++)s+=Math.random();return(s-3)/.707};
 jz.N.forEach(n=>{if(n.k===3){const c=Math.round(n.c*(Math.random()<b.ok?1:.6));for(let i=0;i<c;i++){const t=n.t+n.d*i/c;L.push([t,1,i%2*2],[t+.05,0,i%2*2])}return}
  if(Math.random()>b.ok)return;const t=n.t+g()*b.sd,Z=n.k===1?[0,2]:[n.z];Z.forEach(z=>{L.push([t+(n.k===1?Math.random()*.02:0),1,z],[n.k===2?n.t+n.d*(Math.random()<b.ok?1:.6):t+.09,0,z])})});
 return L.sort((a,c)=>a[0]-c[0])}

/* reparto de la pantalla */
function reparto(n){const W=innerWidth,H=innerHeight,w=W*.81,f=n>4?2:1,c=f===1?n:Math.ceil(n/2),R=[];for(let i=0;i<n;i++){const fi=f===1?0:Math.floor(i/c),cw=n===1?Math.min(w,H*1.25):w/c;R.push({x:(n===1?(w-cw)/2:(i%c)*cw),y:fi*H/f,w:cw,h:H/f})}return R}
function montaHud(){
 const n=J.js.length,R=reparto(n);let h='';J._h='';J.js.forEach((p,i)=>{const r=R[i],c=P.modo==='equipos'?EQC[p.eq]:COL[p.c];p.col=c;p._h='';Object.assign(p.v,r,{nv:p.nv,simple:n>4,N:p.jz.N,beats:J.mapa.beats,bi:0,ni:0,luz:p.luz,fx:p.fx});
  h+='<div class="vj'+(n>2?' ap':'')+'" style="left:'+r.x+'px;top:'+r.y+'px;width:'+r.w+'px;--c:'+c+'"><div class="n">'+cara(p.a,c)+'<b>'+esc(p.n)+'</b></div><div class="d" id="d'+i+'"></div></div>'+(r.x>1&&n>1?'<div class="raya" style="left:'+r.x+'px;top:'+r.y+'px;height:'+r.h+'px"></div>':'')});
 hud.innerHTML=h+'<div id="gran"></div><div id="cla" style="--b:'+(30/(J.mapa.bpm||100)).toFixed(2)+'s"><h3>'+esc(J.c.icono||'🎵')+' '+esc(J.c.titulo)+'</h3><div class="pr"><i id="prg"></i></div><div id="cll"></div></div><div id="med"></div>';
 hud.style.setProperty('--b',(60/(J.mapa.bpm||100)).toFixed(3)+'s');
}
const r1=x=>String(Math.round(x*10)/10).replace('.',',');
function marcador(){
 const R={};J.js.forEach((p,i)=>{const d=p.jz.datos();R[p.id]=d;const h='<span>'+Math.round(d.pct)+'%</span><small>✗ '+d.fallos+'</small>';if(p._h!==h){p._h=h;const e=$('#d'+i);if(e)e.innerHTML=h}});
 const O=orden(R);O.forEach((r,i)=>J.por[r.p.id].pos=i+1);let h='';
 if(P.modo==='equipos')equipos(R).forEach((e,i)=>h+='<div class="cl" style="--c:'+EQC[e.eq]+'"><i>'+(i?i+1:'👑')+'</i><span></span><div><b>'+EQN[e.eq]+'</b><small>'+r1(e.pct)+'% · '+e.pts+'</small></div></div>');
 O.forEach((r,i)=>h+='<div class="cl" style="--c:'+J.por[r.p.id].col+'"><i>'+(i||P.modo==='equipos'?i+1:'👑')+'</i>'+cara(r.p.a)+'<div><b>'+esc(r.p.n)+'</b><small>'+r1(r.pct)+'% <em>✗'+r.fallos+'</em> · '+r.pts+'</small></div></div>');
 if(P.modo==='solo'){const k=J.c.id+'_'+J.js[0].nv+'_'+J.js[0].id,q=json('rt_rec',{})[k];h+='<p style="font-size:2.3vh">'+(q?'🏅 Tu récord: '+r1(q.pct)+'% · '+q.pts:'Aún no tienes récord en esta canción')+'</p>'}
 if(J._h!==h){J._h=h;$('#cll').innerHTML=h}
}

/* ---------- bucle de imagen ---------- */
const PI=Pista($('#cv'));let esca=Math.min(2,window.devicePixelRatio||1),lenta=0,buena=0,fps=60,uf=performance.now(),um=0;
const medir=()=>PI.tam(innerWidth,innerHeight,esca);addEventListener('resize',()=>{medir();if(fase==='juego'&&J)montaHud()});medir();
function bucle(n){
 requestAnimationFrame(bucle);const dt=n-uf;uf=n;if(dt>0&&dt<500)fps+=(1000/dt-fps)*.05;
 if(!J||fase!=='juego'){if(bucle.p=!bucle.p){PI.empieza(n/1000,0);PI.acaba()}if(cal)cal.pinta(n);return}
 /* calidad automática: si no llega a 45 imágenes por segundo, baja la definición; los textos no cambian */
 if(dt>22)lenta++;else buena++;if(lenta+buena>90){if(lenta>40&&esca>.7){esca=Math.max(.7,esca*.8);medir()}lenta=buena=0}
 const ya=performance.now();
 if(!J.pausa){const z=J.ini*1000-RL.lee()+AJ.a;J.z=J.z===null||Math.abs(z-J.z)>60?z:J.z+Math.max(-.3,Math.min(.3,z-J.z))}
 const s=J.pausa?J.tp:(ya-J.z)/1000,sv=J.pausa?s:s+AJ.v/1000,gol=J.mapa.beats.length?Math.max(0,1-4*((sv*(J.mapa.bpm||100)/60)%1)):0;
 PI.empieza(n/1000,gol*.5);
 for(const p of J.js){
  if(!J.pausa){if(p.guion)while(p.gi<p.guion.length&&p.guion[p.gi][0]<=s){const a=p.guion[p.gi++];accion(p,a[0],a[1],a[2],-1)}p.jz.hasta(s-(p.bot?.02:.32))}
  const v=p.v;for(let z=0;z<3;z++)p.luz[z]=p.ab[z]?Math.max(.55,p.luz[z]*.9):p.luz[z]*.82;v.s=sv;v.ahora=ya;v.combo=p.jz.datos().combo;PI.vista(v)}
 PI.acaba();
 if(ya-um>220){um=ya;marcador();const e=$('#prg');if(e)e.style.width=Math.max(0,Math.min(100,100*s/J.dur)).toFixed(1)+'%';
  const m=$('#med');if(m)m.textContent=AJ.med?Math.round(fps)+' imág/s · wifi '+(Math.round(Math.max(0,...J.js.map(p=>CON[p.id]&&CON[p.id].ms||0)))||'–')+' ms · v'+VER:''}
 const G=$('#gran'),q=J.pausa?J.cta:s<-.05&&s>-3?Math.ceil(-s):s<.5&&s>=-.05?'¡Ya!':'';if(G&&G._t!==q){G._t=q;G.textContent=q||''}
 if(!J.pausa&&!J.fin&&s>J.dur+.5)acabaCan();
}
const VER='2.0';requestAnimationFrame(bucle);

function pausa(){if(!J||J.pausa||J.fin)return;J.tp=(performance.now()-J.z)/1000;J.pausa=true;J.cta='';J.js.forEach(p=>p.ab=[false,false,false]);ac.suspend();publica();menuPausa()}
function menuPausa(){ui.innerHTML='<div class="caja" style="width:44vw;margin:14vh 0 0 18vw;text-align:center"><h2>⏸️ Pausa</h2>'+[['sigue','▶️ Continuar','p'],['otravez','🔁 Empezar la canción de nuevo',''],['calpausa','🎚️ Ajustar el retardo a mano',''],['dejar','🚪 Dejar la partida (se guarda)','r']].map(b=>'<button class="'+b[2]+'" data-a="'+b[0]+'" style="width:100%;margin-bottom:1.4vh">'+b[1]+'</button>').join('')+'</div>'}
function sigue(){if(!J||!J.pausa||J.vu)return;ui.innerHTML='';J.vu=1;let k=3;const f=()=>{if(!J||!J.vu)return;if(k>0){J.cta=k--;J.tm=setTimeout(f,800);return}J.cta='';ac.resume().then(()=>{if(!J)return;RL.limpia();RL.lee();J.z=J.ini*1000-RL.lee()+AJ.a;J.pausa=false;J.vu=0;publica()})};f()}
function paraMusica(){if(J){clearTimeout(J.tm);J.vu=0;try{J.src.stop()}catch(e){}J.src.disconnect();const q=J.pausa;J=null;if(q)ac.resume()}hud.innerHTML=''}
function acabaCan(){
 J.fin=true;const R={},ds=[];J.js.forEach(p=>{p.jz.hasta(1e9);const d=p.jz.datos(),v=p.jz.desvio();R[p.id]={pts:d.pts,pct:d.pct,fallos:d.fallos,mejor:d.mejor,perf:d.perf,bien:d.bien,vale:d.vale,extras:d.extras,nv:p.nv,dv:v===null?0:Math.round(v*1000)};if(!p.bot&&v!==null&&d.pct>45)ds.push(v*1000)});
 const rec=json('rt_rec',{}),nuevos=[];J.js.forEach(p=>{if(p.bot)return;const k=J.c.id+'_'+p.nv+'_'+p.id,r=R[p.id],q=rec[k];if(!q||valor(r)>valor(q)){rec[k]={pct:r.pct,pts:r.pts,fallos:r.fallos};if(q)nuevos.push(p.id)}});sset('rt_rec',JSON.stringify(rec));
 /* si todos van siempre un poco tarde o pronto, es la tele: se corrige sola */
 if(AJ.auto&&ds.length){ds.sort((a,b)=>a-b);const m=ds[ds.length>>1];if(Math.abs(m)>8){AJ.a=Math.round(Math.max(-50,Math.min(500,AJ.a+m*.7)));guardaAj();R._aj=Math.round(m*.7)}}
 const aj=R._aj;delete R._aj;P.hist.push({id:J.c.id,ti:J.c.titulo,r:R,rec:nuevos,aj});P.i++;P.play+=Date.now()-J.t0;guarda();paraMusica();fase='resultado';publica();pinta();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&fase==='juego')pausa()});

/* ---------- calibración guiada ---------- */
function calibra(paso){
 const ctx=audio();ctx.resume();RL.limpia();const g=[],per=640,N=14;let t0=null,done=false;const ini=ctx.currentTime+1.4;
 if(paso===1){for(let i=0;i<N;i++){const o=ctx.createOscillator(),v=ctx.createGain(),t=ini+i*per/1000;o.frequency.value=i%4?900:1350;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.7,t+.002);v.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(v);v.connect(ctx.destination);o.start(t);o.stop(t+.1)}}
 fase='calibrar';publica();ui.innerHTML='<div style="text-align:center"><h1>🎚️ Calibrar · paso '+paso+' de 2</h1><p style="font-size:3.4vh">'+(paso===1?'👂 <b>Cierra los ojos</b> y toca en el móvil con cada golpe que <b>oigas</b>':'👁️ Ahora sin sonido: toca en el móvil cuando el círculo se <b>encienda</b>')+'</p><p id="cn" style="margin-top:52vh;font-size:3.4vh">Prepárate…</p></div><div id="flash"></div>';
 cal={get t0(){return t0},paso,per,toque(h){if(t0!==null)g.push(h)},pinta(n){const b=paso===1?RL.lee():0;if(t0===null||paso===1)t0=paso===1?ini*1000-b:(t0===null?n+1400:t0);const k=(performance.now()-t0)/per,i=Math.floor(k),f=$('#flash');if(f)f.style.opacity=paso===2&&i>=0&&i<N&&k-i<.16?1:.06;const c=$('#cn');if(c)c.textContent=i<0?'Prepárate…':'Toques recibidos: '+g.length;
   if(k>N+1.2&&!done){done=true;cal=null;const d=g.map(h=>{let x=((h-t0)%per+per)%per;return x>per*.78?x-per:x}).slice(2).sort((a,b)=>a-b);
    if(d.length<7){fase='ajustes';aviso('Me han llegado pocos toques. Prueba otra vez con el móvil en la mano',4500);publica();pinta();return}
    const m=Math.round(d[d.length>>1]),iq=d[d.length*3>>2]-d[d.length>>2];if(iq>110){fase='ajustes';aviso('Los toques han salido muy desiguales. Repítelo siguiendo bien el golpe',4500);publica();pinta();return}
    if(paso===1){AJ.a=m;calibra(2)}else{AJ.v=Math.max(0,m);AJ.cal=Date.now();guardaAj();fase='ajustes';aviso('✅ Calibrado: sonido '+AJ.a+' ms, imagen '+AJ.v+' ms',4500);publica();pinta()}}}};
}

/* ---------- pantallas ---------- */
function lado(extra){const d=dirHub(),n=Object.keys(CON).filter(k=>!CON[k].off);return '<div class="lado caja"><b>📱 Entrad con el móvil</b><div style="margin:1.2vh auto">'+(d?qrSVG(d):'<p>'+(HUB||NAT?'La tele no está conectada a la wifi':'Para jugar con los móviles hace falta la app de la tele. Aquí puedes ver una demostración con robots.')+'</p>')+'</div><p style="font-size:2.1vh">'+esc(d)+'<br>En la misma wifi que la tele</p><p style="color:#8ff0c0;font-weight:800">'+(n.length?'✅ '+n.length+(n.length===1?' conectado':' conectados'):'Nadie conectado aún')+'</p>'+(extra||'')+'</div>'}
const bot=(a,t,c,v)=>'<button class="'+(c||'')+'" data-a="'+a+'"'+(v!==undefined?' data-v="'+v+'"':'')+'>'+t+'</button>';
const fecha=t=>{const d=new Date(t);return d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})};
const PAN={
 inicio(){const u=json('rt_ultima',null),x=u&&!u.fin&&leeH(u.modo,u.hueco);return '<div class="fila"><div class="col"><h1>Ritmo en Familia</h1><p>Toca con los dedos en el móvil cuando la nota llegue a la línea.</p><div class="modos">'+Object.keys(MODO).map(k=>'<button data-a="modo" data-v="'+k+'"><i>'+MODO[k].i+'</i>'+MODO[k].n+'<small>'+MODO[k].d+'</small></button>').join('')+'</div><div class="bar">'+(x?bot('seguir','▶️ Continuar partida ('+MODO[u.modo].n+', casilla '+u.hueco+')','p'):'')+bot('demo','👀 Ver demostración')+bot('biblio','🎵 Canciones')+bot('ajustes','🎚️ Calibrar y ajustes'+(AJ.cal?'':' ⚠️'))+bot('menu','🏠 Menú de juegos')+'</div>'+(AJ.cal?'':'<p>⚠️ La primera vez, calibrad: se tarda medio minuto y es lo que hace que los toques cuadren.</p>')+'</div>'+lado()+'</div>'},
 huecos(){const m=PAN.m;return '<h2>'+MODO[m].i+' '+MODO[m].n+' · elige casilla</h2><div class="h">'+[1,2,3,4].map(n=>{const x=leeH(m,n);if(!x)return '<div><button data-a="hueco" data-v="'+n+'">➕ Casilla '+n+' libre<small>Empezar una partida nueva</small></button></div>';return '<div><button data-a="hueco" data-v="'+n+'">'+n+'. '+x.js.slice(0,8).map(p=>esc(p.n)).join(', ')+'<small>'+(x.i>=x.lista.length?'🏁 Terminada':'Canción '+(x.i+1)+' de '+x.lista.length)+' · 📅 '+fecha(x.ts)+' · ⏳ '+Math.max(1,Math.round(x.play/60000))+' min</small></button>'+bot('borra','🗑️','r',n)+'</div>'}).join('')+'</div><div class="bar" style="margin-top:3vh">'+bot('inicio','⬅️ Volver')+'</div>'},
 sala(){const eq=P.modo==='equipos';return '<div class="fila"><div class="col"><h2>'+MODO[P.modo].i+' '+MODO[P.modo].n+(P.modo==='solo'?'':' · '+P.js.length+' de 8')+'</h2><div class="bar">'+bot(P.hist.length||P.i?'sigcan':'acan',P.hist.length||P.i?'▶️ Seguir: canción '+(P.i+1)+' de '+P.lista.length:'🎵 Elegir canciones','p')+(P.modo==='solo'?'':bot('robot','🤖 Añadir robot')+(eq?bot('neq',P.neq+' equipos'):''))+bot('gana','🏆 Gana: '+(P.gana==='fallos'?'menos fallos':'más puntos'))+bot('inicio','⬅️ Salir')+'</div><div class="scroll">'+(P.js.length?P.js.map(p=>'<div class="ju '+(!p.bot&&(!CON[p.id]||CON[p.id].off)?'off':'')+'" style="--c:'+(eq?EQC[p.eq]:COL[p.c])+'">'+cara(p.a)+'<b>'+esc(p.n)+(!p.bot&&(!CON[p.id]||CON[p.id].off)?' · sin conexión':'')+'</b><div>'+(eq?'<button class="s" data-a="eq" data-v="'+p.id+'">'+EQN[p.eq]+'</button>':'')+'<button class="s" data-a="nv" data-v="'+p.id+'">'+(p.bot?'Robot '+BOT[p.bot].n.toLowerCase():NIV[p.nv])+'</button><button class="s r" data-a="quita" data-v="'+p.id+'">Quitar</button></div></div>').join(''):'<p style="font-size:3.2vh">Escanead el QR con la cámara del móvil para entrar.'+(P.modo==='solo'?'':' También podéis añadir robots.')+'</p>')+'</div></div>'+lado()+'</div>'},
 canciones(){const bib=!P,Ts=['Todas'].concat(LIB.map(c=>c.tema).filter((t,i,a)=>a.indexOf(t)===i)),L=LIB.filter(c=>!tema||c.tema===tema),d=dirHub();return '<div class="fila"><div class="col"><h2>🎵 '+(bib?'Canciones':'Elige una o varias canciones')+'</h2><div class="bar">'+(bib?'':(P.lista.length?bot('jugar','▶️ ¡A jugar! ('+P.lista.length+')','p'):'')+bot('azar','🎲 Al azar: 3','',3)+bot('azar','🎲 Todas mezcladas','',99))+bot(bib?'inicio':'asala','⬅️ Volver')+'</div><div class="bar">'+(Ts.length>2?Ts.map(t=>bot('tema',esc(t),'s '+((tema||'Todas')===t?'on':''),esc(t))).join(''):'')+'</div><div class="scroll can">'+L.map(c=>{const k=bib?-1:P.lista.indexOf(c.id);return '<button data-a="can" data-v="'+c.id+'" class="'+(k>=0?'on':'')+'"><i>'+esc(c.icono||'🎵')+'</i><span>'+esc(c.titulo)+'<small>'+esc(c.tema)+' · '+mmss(c.dur)+'</small></span><u>'+(k>=0?k+1:'')+'</u></button>'}).join('')+'</div></div><div class="lado caja"><b>🎤 Añadir las vuestras</b><div style="margin:1.2vh auto">'+(d?qrSVG(d+'juegos/ritmo/canciones.html'):'')+'</div><p style="font-size:2.3vh">Escanea, elige el archivo y el juego prepara el mapa. Se quedan en la tele, no van a internet.</p></div></div>'},
 resultado(){const h=P.hist[P.hist.length-1],O=orden(h.r),q=P.i<P.lista.length;return '<h2>'+esc(h.ti)+' · '+(P.modo==='solo'?'tu resultado':'resultado')+'</h2><div class="bar">'+(q?bot('sigcan','▶️ Siguiente: '+esc((can(P.lista[P.i])||{}).titulo||'canción'),'p'):bot('final','🏆 Ver el podio final','p'))+bot('repite','🔁 Repetir')+bot('asala','👥 Jugadores')+bot('inicio','🏠 Salir (guardado)')+'</div>'+(P.modo==='equipos'?'<div class="bar" style="font-size:3.4vh;font-weight:900">'+equipos(h.r).map((e,i)=>'<span style="color:'+EQC[e.eq]+'">'+(i?'':'👑 ')+EQN[e.eq]+' '+r1(e.pct)+'%</span>').join('')+'</div>':'')+tabla(O,h)+(h.aj?'<p>🎚️ He ajustado el retardo '+Math.abs(h.aj)+' ms: tocabais un poco '+(h.aj>0?'tarde':'pronto')+'.</p>':'')},
 final(){const R=total(),O=orden(R),eq=P.modo==='equipos',E=eq?equipos(R):null,L=eq?E.map(e=>({n:EQN[e.eq],c:P.js.filter(p=>p.eq===e.eq&&R[p.id]).slice(0,2).map(p=>cara(p.a)).join(''),e})):O.map(r=>({n:r.p.n,c:cara(r.p.a),e:r}));const pod=[1,0,2].filter(i=>L[i]);return '<h2 style="text-align:center">'+(L[0]?'🎉 ¡'+(eq?'Ganan los ':'Gana ')+esc(L[0].n)+'!':'Partida terminada')+'</h2><div class="fila" style="height:78vh;grid-template-columns:1fr 30vw"><div><div class="pod">'+pod.map(i=>'<div>'+L[i].c+'<b>'+esc(L[i].n)+'</b><small>'+r1(L[i].e.pct)+'% · ✗ '+L[i].e.fallos+'</small><p style="height:'+[24,16,10][i]+'vh">'+['🥇','🥈','🥉'][i]+'</p></div>').join('')+'</div><div class="bar" style="text-align:center;margin-top:3vh">'+bot('otra','🔁 Otra partida igual','p')+bot('inicio','🏠 Inicio')+'</div></div><div class="col"><h2>Premios</h2><div class="pre">'+premios(O).map(x=>'<div class="caja">'+x+'</div>').join('')+'</div></div></div>'},
 ajustes(){return '<div class="fila"><div class="col"><h2>🎚️ Calibrar y ajustes</h2><p>El sonido de la tele llega un poco tarde. Con un móvil conectado, el juego mide cuánto.</p><div class="bar" style="margin:2vh 0">'+bot('calibrar','▶️ Calibrar con el móvil','p')+'</div><div class="caja" style="margin-bottom:2vh"><p><b>Retardo del sonido: '+AJ.a+' ms</b></p>'+bot('aa','➖ 10','s',-10)+' '+bot('aa','➕ 10','s',10)+'<p style="margin-top:1.6vh"><b>Retardo de la imagen: '+AJ.v+' ms</b></p>'+bot('av','➖ 10','s',-10)+' '+bot('av','➕ 10','s',10)+'</div><div class="bar">'+bot('auto','Ajuste solo después de cada canción: '+(AJ.auto?'sí':'no'))+bot('med','Ver medidas en pantalla: '+(AJ.med?'sí':'no'))+bot('inicio','⬅️ Volver')+'</div></div>'+lado()+'</div>'},
 calibrar(){return null},juego(){return null}
};
function tabla(O,h){return '<table><tr><th></th><th>Jugador</th><th>Acierto</th><th>Fallos</th><th>Mejor racha</th><th>Perfectos</th><th>Puntos</th></tr>'+O.map((r,i)=>'<tr><td>'+(i?i+1:'👑')+'</td><td>'+cara(r.p.a)+esc(r.p.n)+' <small style="color:#aebcff">'+(r.p.bot?'robot':NIV[r.nv]||'')+(h.rec&&h.rec.includes(r.p.id)?' · 🏅 ¡récord!':'')+'</small></td><td>'+r1(r.pct)+'%</td><td>'+r.fallos+'</td><td>'+r.mejor+'</td><td>'+r.perf+'</td><td>'+r.pts+'</td></tr>').join('')+'</table>'}
function premios(O){const S=[],m=(f,t)=>{if(O.length<2)return;const q=O.slice().sort((a,b)=>f(b)-f(a))[0];if(f(q)>0)S.push(t+'<br><b>'+esc(q.p.n)+'</b>')};m(r=>r.perf,'⏱️ Reloj suizo');m(r=>r.mejor,'🔥 Imparable');m(r=>r.extras,'🥁 Metralleta: toques de más');m(r=>r.dv-12,'🐢 Llega tarde hasta aquí');m(r=>-r.dv-12,'🐇 Siempre con prisa');m(r=>r.fallos,'🧻 Dedos de mantequilla');if(O.length===1)S.push('🔥 Mejor racha: <b>'+O[0].mejor+'</b>','⏱️ Perfectos: <b>'+O[0].perf+'</b>');return S}
function pinta(){const h=(PAN[fase]||PAN.inicio)();if(h!==null){const s=ui.querySelector('.scroll'),y=s?s.scrollTop:0;ui.innerHTML=h;const d=ui.querySelector('.scroll');if(d)d.scrollTop=y}}
const ir=f=>{fase=f;publica();pinta()};
const A={
 inicio(){if(P)guarda();paraMusica();P=null;tema=null;ir('inicio')},modo(v){PAN.m=v;ir('huecos')},seguir(){const u=json('rt_ultima',null);if(u)abre(u.modo,u.hueco)},
 hueco(v){const n=+v;if(leeH(PAN.m,n))abre(PAN.m,n);else nueva(PAN.m,n)},borra(v){if(A.b===v){sdel(clave(PAN.m,+v));A.b=null;aviso('Casilla '+v+' libre')}else{A.b=v;aviso('Pulsa otra vez 🗑️ para borrar la casilla '+v)}pinta()},
 robot(){robot('m');publica();pinta()},neq(){P.neq=P.neq>=4?2:P.neq+1;P.js.forEach((p,i)=>p.eq=i%P.neq);publica();pinta()},gana(){P.gana=P.gana==='fallos'?'puntos':'fallos';pinta()},
 eq(v){const p=P.js.find(x=>x.id===v);p.eq=(p.eq+1)%P.neq;publica();pinta()},nv(v){const p=P.js.find(x=>x.id===v);if(p.bot){p.bot=p.nv=p.bot==='f'?'m':p.bot==='m'?'d':'f'}else{p.nv=NK[(NK.indexOf(p.nv)+1)%4];if(CON[v])CON[v].nv=p.nv;if(mq)mq.pub(T+'p/'+v,JSON.stringify({nv:p.nv}))}publica();pinta()},
 quita(v){P.js=P.js.filter(x=>x.id!==v);P.fuera.push(v);publica();pinta()},
 async acan(){if(!P.js.length){aviso('Primero entrad con el móvil, escaneando el QR');return}if(P.modo==='todos'&&P.js.length<2){aviso('Hacen falta 2: otra persona o un robot');return}if(P.modo==='equipos'&&new Set(P.js.map(p=>p.eq)).size<2){aviso('Hacen falta al menos 2 equipos con gente');return}await biblioteca();ir('canciones')},
 async biblio(){P=null;await biblioteca();ir('canciones')},tema(v){tema=v==='Todas'?null:v;pinta()},can(v){if(!P){demo(v);return}const i=P.lista.indexOf(v);if(i>=0)P.lista.splice(i,1);else P.lista.push(v);pinta()},
 azar(v){P.lista=baraja(LIB.filter(c=>!tema||c.tema===tema).map(c=>c.id)).slice(0,+v);A.jugar()},jugar(){if(P.lista.length){P.i=0;empieza()}},async sigcan(){if(!LIB.length)await biblioteca();empieza()},repite(){P.hist.pop();P.i--;empieza()},
 asala(){ir('sala')},final(){ir('final')},otra(){const q=P;P=Object.assign({},q,{i:0,hist:[],play:0,fuera:[]});ir('sala')},
 ajustes(){ir('ajustes')},calibrar(){if(!Object.keys(CON).some(k=>!CON[k].off)){aviso('Conecta antes un móvil con el QR');return}calibra(1)},aa(v){AJ.a+=+v;guardaAj();pinta()},av(v){AJ.v=Math.max(0,AJ.v+ +v);guardaAj();pinta()},auto(){AJ.auto=AJ.auto?0:1;guardaAj();pinta()},med(){AJ.med=AJ.med?0:1;guardaAj();pinta()},
 demo(){demo()},menu(){if(window.AppTV&&AppTV.exit)AppTV.exit();else location.href='../../'},
 sigue(){sigue()},otravez(){paraMusica();empieza()},calpausa(){ui.innerHTML='<div class="caja" style="width:44vw;margin:20vh 0 0 18vw;text-align:center"><h2>Retardo del sonido: '+AJ.a+' ms</h2><p>Si tocando bien sale «fallo» por llegar tarde, súbelo.</p>'+bot('ap','➖ 10','',-10)+' '+bot('ap','➕ 10','',10)+' '+bot('mp','✔ Listo','p')+'</div>'},ap(v){AJ.a+=+v;guardaAj();A.calpausa()},mp(){menuPausa()},dejar(){if(P&&P.demo)P=null;A.inicio()}
};
async function demo(id){if(!LIB.length)await biblioteca();if(!LIB.length){aviso('No encuentro las canciones');return}P={v:1,modo:'todos',hueco:0,demo:1,js:[],lista:[id||LIB[Math.random()*LIB.length|0].id],i:0,hist:[],gana:'fallos',neq:2,play:0,fuera:Object.keys(CON)};robot('d');robot('m');robot('f');empieza()}
const g0=guarda;guarda=function(){if(P&&!P.demo)g0()};
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;audio();const a=A[b.dataset.a];if(a)a(b.dataset.v)});
TVNAV.scope=()=>ui;TVNAV.sel='button';
TVNAV.tap=k=>{if(fase==='juego'&&J){if(J.pausa)return !!J.vu;if(k==='ok'||k==='back')pausa();return true}return fase==='calibrar'&&k!=='back'};
TVNAV.back=()=>{if(fase==='juego'&&J&&J.pausa){if(ui.innerHTML)sigue();return true}if(fase==='calibrar'){cal=null;if(ac){ac.close();ac=null}ir('ajustes');return true}if(fase==='inicio'){if(window.AppTV)return false;A.menu();return true}if(fase==='canciones'&&P){ir('sala');return true}A.inicio();return true};
window.RITMO={get cal(){return cal},get J(){return J},get P(){return P},get fase(){return fase},CON,AJ,get ac(){return ac},PI,reparto,pinta,get LIB(){return LIB},get fps(){return fps}};
FAM=familia();estadoHub();conecta();biblioteca();pinta();
})();
