/* Bingo en Familia: el móvil. Cartones de papel, virtuales o copiados; marcar, cantar y sacar bola. No avisa de línea ni bingo salvo que se pida en la tele */
(function(){
const {sget,sset,esc,uid,MQ}=FAMJ,R=REGLAS,$=s=>document.querySelector(s),ui=$('#ui'),pie=$('#pie'),J=(k,d)=>{try{return JSON.parse(sget(k)||'null')||d}catch(e){return d}};
const COL=['#e2283c','#f07a1a','#f2b80c','#2fae4e','#12939c','#2867e0','#7340d8','#d6409a','#8a5a34'],OSC=['#8c0f20','#9c4406','#a87a00','#14642a','#085057','#123a90','#3f1c8c','#86205c','#4a2c16'];
const EMO=['😀','😎','🤩','🥳','😂','😇','🤠','👻','👽','🤖','🦁','🐵','🐸','🦊','🐼','🐯','🐮','🦄','🐙','🐨','🐶','🐱','👑','⚽'];
let id=sget('bg_id');if(!/^[a-z0-9]{6,14}$/.test(id||'')){id=uid(10);sset('bg_id',id)}
let YO=J('bg_yo',null);if(YO&&(!YO.n||!YO.a))YO=null;const prev=J('rt_yo',null)||{};
let ST=null,ME=null,FAM=[],LIB=[],mq=null,T='',tab='car',vista='',bor=null,ED=null,con=false,fuera=false,conf=0,bora='',con1=false;
/* marcas: viven en el móvil y se mandan a la tele con un número de versión; gana la más nueva */
let M=J('bg_mar',{pid:'',mv:0,mar:{}});
const aviso=(t,ms)=>{const a=$('#av');a.textContent=t;a.style.display='block';clearTimeout(aviso.t);aviso.t=setTimeout(()=>a.style.display='none',ms||2600)};
const manda=o=>{o.id=id;const k=!!mq&&mq.pub(T+'h',JSON.stringify(o));if(!k&&!o.p)aviso('📶 Ahora no hay conexión con la tele');return k};
const saluda=()=>{if(YO&&!fuera)manda({n:YO.n,a:YO.a})};
function conecta(){fetch('/estado',{cache:'no-store'}).then(r=>r.json()).then(e=>{if(!e||!e.sala){setTimeout(conecta,1500);return}T='pfam1/'+e.sala+'/bingo/';mq=MQ((FAMILIA&&FAMILIA.ws)||'ws://'+location.host+'/mqtt','m'+id+uid(3),{estado(on){con=on;red();if(on){con1=true;saluda()}},msg:llega});mq.sub([T+'s',T+'fam',T+'car',T+'p/'+id])}).catch(()=>setTimeout(conecta,1500))}
let tr=0;const red=()=>{clearTimeout(tr);if(con){$('#red').style.display='none';return}tr=setTimeout(()=>{$('#red').style.display=con||!con1?'none':'block'},1200)};
function llega(t,p){let m;try{m=JSON.parse(p)}catch(e){return}if(!m)return;
 if(t===T+'s'){const a=ST;ST=m;if(ST.pid&&ST.pid!==M.pid&&ME&&ME.en){M={pid:ST.pid,mv:0,mar:{}};sset('bg_mar',JSON.stringify(M));tab='car'}if(!a||a.pid!==m.pid||a.pr!==m.pr)conf=0;if(a&&a.pid&&!m.pid||a&&a.N!==m.N)if(vista!=='copia'||a.N!==m.N)vista='';if(a&&m.sac.length>a.sac.length&&navigator.vibrate)try{navigator.vibrate(30)}catch(e){}pinta()}
 else if(t===T+'fam'){FAM=Array.isArray(m)?m:[];pinta()}else if(t===T+'car'){LIB=Array.isArray(m)?m:[];pinta()}
 else if(t===T+'p/'+id){
  if(m.quien){saluda();return}if(m.fuera){fuera=true;ME=null;pinta();return}
  if(m.yo!==undefined)ME=m.yo;if(m.cara&&YO){YO.a=m.cara;sset('bg_yo',JSON.stringify(YO))}
  if(ME&&ME.en&&ST&&ST.pid){if(M.pid!==ST.pid)M={pid:ST.pid,mv:0,mar:{}};if(ME.mv>=M.mv){M.mv=ME.mv;M.mar=ME.mar||{}}else mandaM();sset('bg_mar',JSON.stringify(M))}
  if(m.ok==='copia'){aviso('✅ Cartón guardado. Otro día lo tendrás en «Guardados»');ED=null;vista=''}if(m.err)aviso('⚠️ '+m.err,3800);pinta()}
}
let tm=0;const mandaM=()=>{clearTimeout(tm);tm=setTimeout(()=>manda({mar:M.mar,mv:M.mv,pid:M.pid}),150)};
setInterval(()=>{if(con&&YO&&!fuera)manda({p:1})},2500);
/* ---------- que la pantalla no se apague ---------- */
let wl=null;function despierta(){const v=$('#desp');if(v.paused){const p=v.play();if(p&&p.catch)p.catch(()=>{})}if(navigator.wakeLock&&!wl)navigator.wakeLock.request('screen').then(w=>{wl=w;w.addEventListener('release',()=>wl=null)}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(mq)mq.kick();despierta()}});
/* ---------- piezas ---------- */
const av=a=>{a=String(a||'e:🙂');const q=a[0]==='f'?(FAM.find(f=>f.a===a&&f.f)||(YO&&a===YO.a&&sget('bg_mifoto')?{f:sget('bg_mifoto')}:null)):null;return '<span class="av">'+(q&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.f)?'<img src="'+q.f+'" alt="">':esc(a[0]==='f'?'🙂':a.slice(2)))+'</span>'};
const de=n=>ST&&ST.N===75?Math.floor((n-1)/15)*2%9:Math.min(8,Math.floor(n/10)),bola=(n,c)=>'<span class="bo '+(c||'')+'" style="--c:'+COL[de(n)]+';--d:'+OSC[de(n)]+'"><span>'+n+'</span></span>',bot=(a,t,c,v)=>'<button class="'+(c||'')+'" data-a="'+a+'"'+(v!==undefined?' data-v="'+esc(v)+'"':'')+'>'+t+'</button>';
function dib(f,cl,fn){return '<div class="cg '+(cl||'')+'" style="grid-template-columns:repeat('+f[0].length+',1fr)">'+f.map((q,a)=>q.map((n,c)=>'<i '+fn(n,a,c)+'><span>'+(n||(f.length===5&&a===2&&c===2?'★':''))+'</span></i>').join('')).join('')+'</div>'}
const mini=f=>dib(f,'mini',n=>n||f.length===5?'':'class="h"'),marcados=c=>{const S=R.nums(c.f);return ME&&ME.auto?ST.sac.filter(n=>S.indexOf(n)>=0):M.mar[c.id]||[]};
function tabl(N,cl,fn){let h='';if(N===75){for(let r=1;r<=15;r++)for(let c=0;c<5;c++)h+='<i data-n="'+(c*15+r)+'" class="'+fn(c*15+r)+'">'+(c*15+r)+'</i>';return '<div class="tb '+cl+'" style="grid-template-columns:repeat(5,1fr)">'+h+'</div>'}for(let n=1;n<=N;n++)h+='<i data-n="'+n+'" class="'+fn(n)+'">'+n+'</i>';return '<div class="tb '+cl+'">'+h+'</div>'}
const jugando=()=>!!(ST&&ST.pid&&ME&&ME.en),manejo=()=>ST&&ST.pid&&ST.mov&&(!ST.can||ST.can===id);
const PRE=R.PRE;
/* ---------- pantallas ---------- */
function perfil(){if(!bor)bor={n:YO?YO.n:prev.n||'',a:YO?YO.a:prev.a&&prev.a[0]==='e'?prev.a:'e:'+EMO[Math.random()*EMO.length|0]};
 return '<h1>Bingo en Familia</h1><p>¿Cómo te llamas?</p><input type="text" id="nom" maxlength="14" placeholder="Tu nombre" autocomplete="off" value="'+esc(bor.n)+'">'+bot('entrar','✔ Entrar','p')+(FAM.length?'<p><b>O elige quién eres</b></p><div class="fa">'+FAM.map((f,i)=>'<button data-a="fam" data-v="'+i+'">'+av(f.a)+esc(f.n)+'</button>').join('')+'</div>':'')+'<p><b>Tu cara</b></p><div class="g">'+EMO.map(e=>'<button data-a="emo" data-v="'+e+'" class="'+(bor.a==='e:'+e?'on':'')+'">'+e+'</button>').join('')+'</div>'}
function sala(){const g=ME||{pap:0,car:[]},n=g.pap+g.car.length,foto=ST.N===90;
 return '<div class="f2"><b>'+av(YO.a)+' '+esc(YO.n)+'</b><button data-a="ed">✏️</button></div>'+(ST.pid?'<div class="cj"><p>🎱 Ya hay una partida en marcha. <b>Entras en la próxima</b>.</p>'+(ST.sac.length?'<div id="ul">'+bola(ST.sac[ST.sac.length-1],'g1')+'</div>':'')+bot('num','Ver los números que han salido')+'</div>':ST.fase==='fin'?'<p>🏁 Partida terminada. Prepara los cartones para la próxima.</p>':'<p>Prepara tus cartones. La partida empieza desde la tele.</p>')
 +'<div class="cj"><div class="f2"><b>📄 Cartones de papel<br><small>los que tengo en la mano</small></b><span style="white-space:nowrap">'+bot('pap','−','',-1)+'<b style="font-size:26px;margin:0 4px 0 11px">'+g.pap+'</b>'+bot('pap','+','',1)+'</span></div></div>'
 +'<h2>En este móvil: '+g.car.length+'</h2>'+bot('mas','➕ Dame un cartón','p')+'<div class="f2" style="align-items:stretch">'+(foto?'<label class="ft s" style="flex:1;margin:5px 6px 5px 0">📸 Copiar con foto<input type="file" id="fcar" accept="image/*"></label>':'')+'<button data-a="mano" style="flex:1;margin:5px 0;width:auto">✍️ Copiar a mano</button></div>'+(LIB.length?bot('lib','📚 Guardados ('+LIB.length+')'):'')
 +g.car.map(c=>'<div class="cj"><div class="f2"><b>'+esc(c.nom)+'</b><span style="white-space:nowrap">'+(c.t==='v'?bot('cambia','🔄 Otro','',c.id):'')+bot('quita','Quitar','',c.id)+'</span></div>'+mini(c.f)+'</div>').join('')
 +(ST.din&&ST.din.precio?'<p>💰 '+n+' × '+R.euros(ST.din.precio)+' = <b>'+R.euros(n*ST.din.precio)+'</b></p>':'')+'<p><small>Con «Copiar» metes un cartón de papel y lo marcas aquí. Se queda guardado para otros días.</small></p><label class="ft s">📷 Poner mi foto<input type="file" id="fcara" accept="image/*"></label>'}
function guardados(){return '<h1>📚 Guardados</h1>'+bot('atras','⬅️ Volver')+(LIB.length?'':'<p>Todavía no hay ninguno.</p>')+LIB.map(c=>'<div class="cj"><div class="f2"><b>'+esc(c.nom)+(c.uso?'<br><small>lo tiene '+esc(c.uso)+'</small>':'')+'</b><span style="white-space:nowrap">'+(c.uso?'':bot('usa','Usar','p',c.id))+bot('borra',bora===c.id?'¿Borrar?':'🗑️',bora===c.id?'seg':'',c.id)+'</span></div>'+mini(c.f)+'</div>').join('')}
function numeros(){const L=ST.sac,u=L[L.length-1];return '<div id="ul">'+(u?bola(u,'g1')+'<span class="ap">'+apodo(u)+'</span>':'<p>Todavía no ha salido ninguna bola</p>')+'</div>'+tabl(ST.N,'',n=>n===u?'ul':L.indexOf(n)>=0?'si':'')+'<p>Han salido '+L.length+' · quedan '+(ST.N-L.length)+'</p>'}
const apodo=n=>ST.N===75?R.letra(n)+' · '+n:APODOS.icono(n)+' '+esc(APODOS.de(n));
function partida(){const L=ST.sac,u=L[L.length-1],aqui=ME.car.length,g=ST.gan;let h='<div class="ta">'+bot('tab','🎟️ Mis cartones',tab==='car'?'on':'','car')+bot('tab','🔢 Números',tab==='num'?'on':'','num')+(ST.can===id?bot('tab','🎤 Cantar',tab==='mic'?'on':'','mic'):'')+'</div>';
 if(ST.fase==='celebra'&&g.length){const x=g[g.length-1],mio=x.ids.indexOf(id)>=0;h+='<div class="cj"><h1>'+(mio?'🎉 ¡Has ganado!':'🎉 ¡'+PRE[x.k].n+'!')+'</h1><p style="font-size:20px">'+esc((x.n||[]).join(' y '))+(ST.din&&x.pa&&x.pa[0]?'<br><b>'+x.pa.map(R.euros).join(' + ')+'</b>':'')+'</p></div>'}
 if(ST.rev)h+='<div class="cj"><h2>🔍 Revisando '+PRE[ST.rev.k].g+'…</h2><p>'+(ST.rev.ids.indexOf(id)>=0?'Enseña tu cartón o lee tus números.':'Si tú también has cantado, pulsa el botón de abajo.')+'</p></div>';else if(ST.ago)h+='<div class="cj"><p><b>Ya han salido todas las bolas.</b></p></div>';else if(ST.pausa&&L.length&&ST.fase!=='celebra')h+='<p>⏸️ En pausa</p>';
 if(tab==='num')return h+numeros();
 if(tab==='mic'&&ST.can===id)return h+(u?'<div style="margin-top:14px">'+bola(u,'g2')+'</div><h1 style="font-size:36px">'+apodo(u)+'</h1><p style="font-size:24px">'+(u>9?String(u).split('').join(', '):'')+'</p>':'<p style="font-size:20px">Pulsa «Sacar bola» y canta el número en voz alta.</p>')+'<p>Última anterior: '+(L[L.length-2]||'—')+'</p>';
 h+='<div id="ul">'+(u?bola(u,'g1')+'<span class="ap">'+apodo(u)+'<br><span style="display:flex">'+L.slice(-5,-1).reverse().map(n=>bola(n)).join('')+'</span></span>':'<p>¡Suerte! En cuanto salga la primera bola empezamos.</p>')+'</div>';
 if(ME.pap)h+='<p>📄 Juegas con <b>'+ME.pap+'</b> de papel: márcalo'+(ME.pap>1?'s':'')+' en la mesa.</p>';
 h+=ME.car.map(c=>{const m=marcados(c),e=ST.avi&&ST.pr&&R.mira(c.f,L,ST.pr,ST.lib);return '<div class="cj" data-c="'+c.id+'"><div class="f2"><b>'+esc(c.nom)+'</b>'+(e&&e.ok?'<b style="color:#9dffb8">⭐ ¡Tienes '+PRE[ST.pr].g+'!</b>':'')+'</div>'+dib(c.f,'',n=>n?'data-m="'+n+'" class="'+(m.indexOf(n)>=0?'m':'')+'"':c.f.length===5?'':'class="h"')+'</div>'}).join('');
 if(aqui)h+=bot('auto',ME.auto?'✅ Se marca solo':'👆 Lo marco yo · cambiar a marcar solo');
 if(!aqui&&!ME.pap)h+='<p>No tienes cartones en esta partida, pero puedes seguir los números.</p>';return h}
function copia(){const F=R.forma(ST.N),f=cuad(),E=R.revisa(ST.N,f),lleno=ED.filas.every((r,i)=>r.length===porF(i)),T2=new Set([].concat.apply([],ED.filas));
 return '<h1>'+(ED.foto?'📸 Repasa el cartón':'✍️ Copiar un cartón')+'</h1>'+(ED.foto?'<p>Compáralo con la foto. Lo que está en <b style="color:#ffcf5a">amarillo</b> no se ve claro. Para corregir, toca la fila y luego los números.</p><img id="fot2" src="'+ED.foto+'" alt="Tu cartón">':'<p>Toca los números de la <b>fila '+(ED.fila+1)+'</b>. Se colocan solos.</p>')
 +dib(f,'ed',(n,a,c)=>'data-fi="'+a+'" class="'+(a===ED.fila?'ac ':'')+(n?(ED.duda[n]?'du':''):F.us?'':'h')+'"')
 +'<p><b>Fila '+(ED.fila+1)+': '+ED.filas[ED.fila].length+' de '+porF(ED.fila)+'</b></p>'+tabl(ST.N,'to',n=>ED.filas[ED.fila].indexOf(n)>=0?'si':T2.has(n)?'ot':'')
 +(lleno&&E.length?'<p style="color:#ffcf5a"><b>⚠️ '+esc(E[0])+'</b></p>':'')+'<input type="text" id="cnom" maxlength="18" placeholder="Nombre: rojo 12, el de mamá…" autocomplete="off" value="'+esc(ED.nom)+'">'+'<button class="p" data-a="guarda"'+(lleno&&!E.length?'':' disabled')+'>✔ Guardar y usar</button>'+bot('cancela','Cancelar')}
const porF=i=>ST.N===75?(i===2?4:5):R.forma(ST.N).por,cuad=()=>{const F=R.forma(ST.N);return ED.filas.map(r=>{const o=Array(F.col).fill(0);r.forEach(n=>o[R.colDe(ST.N,n)]=n);return o})};
function pinta(){let h,p='';
 if(!YO||vista==='perfil')h=perfil();
 else if(fuera)h='<h1>👋</h1><p>Te han quitado de la partida desde la tele.</p>'+bot('vuelve','Volver a entrar','p');
 else if(!ST||!ME)h='<h1>Bingo en Familia</h1><p>Conectando con la tele…</p>';
 else if(vista==='copia'&&ED&&!jugando())h=copia();
 else if(vista==='lib'&&!jugando())h=guardados();
 else if(vista==='num'&&ST.pid&&!jugando())h=bot('atras','⬅️ Volver')+numeros();
 else if(jugando()){h=partida();const sig=manejo()&&(ST.fase==='juego');p=(sig?'<button class="p sg" data-a="'+(ST.auto&&!ST.pausa?'para':'sig')+'"'+(ST.auto||ST.sig?'':' disabled')+'>'+(ST.auto?(ST.pausa?'▶️ Seguir':'⏸️ Parar'):'🎱 Sacar bola')+'</button>':'')+((ST.fase==='juego'||ST.fase==='menu'||ST.rev)&&ST.pr?'<button class="can '+(conf?'seg':'v')+'" data-a="canta"'+(ST.sac.length&&!(ST.rev&&ST.rev.ids.indexOf(id)>=0)?'':' disabled')+'>'+(conf?'¿Seguro? Pulsa otra vez':'📣 ¡'+PRE[ST.pr].g.toUpperCase()+'!')+'</button>':'')}
 else h=sala();
 if(pie._h!==p){pie._h=p;pie.innerHTML=p;pie.style.display=p?'flex':'none';ui.className=p?'conpie':''}
 if(pinta.h===h)return;const fo=document.activeElement&&document.activeElement.id,q=fo&&(fo==='nom'||fo==='cnom')?document.activeElement.selectionStart:-1,y=ui.scrollTop,v=vista+(jugando()?tab:'');pinta.h=h;ui.innerHTML=h;ui.scrollTop=pinta.v===v?y:0;pinta.v=v;
 if(q>=0){const e=document.getElementById(fo);if(e){e.focus();try{e.setSelectionRange(q,q)}catch(x){}}}}
/* ---------- tocar ---------- */
const nuevaED=()=>({nom:'',filas:Array.from({length:R.forma(ST.N).fil},()=>[]),fila:0,duda:{},foto:null});
function tocaNum(n){const F=ED.filas,r=F[ED.fila],i=r.indexOf(n);ED.duda[n]=0;if(i>=0){r.splice(i,1);return}const o=F.findIndex(x=>x.indexOf(n)>=0);if(o>=0)F[o].splice(F[o].indexOf(n),1);
 const c=R.colDe(ST.N,n),j=r.findIndex(x=>R.colDe(ST.N,x)===c);if(ST.N===75&&ED.fila===2&&c===2){aviso('El centro del cartón es libre');return}if(j>=0)r.splice(j,1);else if(r.length>=porF(ED.fila)){aviso('Esa fila ya tiene '+porF(ED.fila)+'. Toca uno de los suyos para quitarlo');return}r.push(n);
 if(r.length===porF(ED.fila)&&!ED.foto){const k=F.findIndex((x,q)=>x.length<porF(q));if(k>=0)ED.fila=k}}
ui.addEventListener('click',e=>{despierta();const m=e.target.closest('[data-m]');
 if(m&&jugando()){const n=+m.dataset.m,c=m.closest('[data-c]').dataset.c;if(ME.auto)return;if(ST.sac.indexOf(n)<0){aviso('El '+n+' todavía no ha salido');return}const L=(M.mar[c]||[]).slice(),i=L.indexOf(n);if(i>=0)L.splice(i,1);else L.push(n);M.mar[c]=L;M.mv++;sset('bg_mar',JSON.stringify(M));mandaM();pinta();return}
 if(vista==='copia'&&ED){const f=e.target.closest('[data-fi]');if(f){ED.fila=+f.dataset.fi;pinta();return}const n=e.target.closest('[data-n]');if(n){tocaNum(+n.dataset.n);pinta();return}}
 toca(e)});
pie.addEventListener('click',e=>{despierta();toca(e)});
const A={fam(v){const f=FAM[+v];bor={n:f.n,a:f.a};A.entrar()},emo(v){bor.a='e:'+v;pinta()},entrar(){const n=bor.n.trim().slice(0,14);if(!n){aviso('Escribe tu nombre');const i=$('#nom');if(i)i.focus();return}YO={n,a:bor.a};sset('bg_yo',JSON.stringify(YO));bor=null;vista='';fuera=false;saluda();pinta()},ed(){bor=null;vista='perfil';pinta()},vuelve(){fuera=false;saluda();pinta()},
 pap(v){const k=Math.max(0,Math.min(20,ME.pap+ +v));if(manda({pap:k})){ME.pap=k;pinta()}},mas(){manda({mas:1})},cambia(v){manda({cambia:v})},quita(v){manda({quita:v})},lib(){vista='lib';bora='';pinta()},atras(){vista='';pinta()},num(){vista='num';pinta()},usa(v){if(manda({usa:v})){vista='';pinta()}},borra(v){if(bora===v){bora='';manda({borra:v})}else bora=v;pinta()},
 mano(){ED=nuevaED();vista='copia';pinta()},cancela(){ED=null;vista='';pinta()},guarda(){manda({copia:{f:cuad(),nom:ED.nom.trim()}})},
 tab(v){tab=v;pinta()},auto(){const k=ME.auto?0:1;if(manda({auto:k})){ME.auto=k;pinta()}},sig(){manda({sig:1})},para(){manda({para:1})},
 canta(){if(Date.now()-conf<3500){conf=0;manda({canta:1})}else{conf=Date.now();setTimeout(()=>{if(conf&&Date.now()-conf>=3400){conf=0;pinta()}},3500)}pinta()}};
function toca(e){const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b.dataset.v)}
ui.addEventListener('input',e=>{if(e.target.id==='nom')bor.n=e.target.value;if(e.target.id==='cnom'&&ED){ED.nom=e.target.value}});
/* ---------- fotos: el navegador las abre con la cámara o la galería; no hace falta permiso ni internet ---------- */
function abreFoto(f,fn){const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{fn(im);setTimeout(()=>URL.revokeObjectURL(u),60000)};im.onerror=()=>{URL.revokeObjectURL(u);aviso('No puedo abrir esa imagen. Prueba con otra o haz una foto nueva.',4000)};im.src=u}
ui.addEventListener('change',e=>{const i=e.target,f=i.files&&i.files[0];if(!f)return;if(i.id==='fcara')abreFoto(f,im=>{K={im,z:1,x:0,y:0};$('#rec input').value=1;$('#rec').style.display='flex';dibR()});else if(i.id==='fcar')abreFoto(f,esquinas);i.value=''});
let K=null;const rc=$('#rec canvas'),rx=rc.getContext('2d');function dibR(){if(!K)return;const b=Math.max(240/K.im.width,300/K.im.height)*K.z,w=K.im.width*b,h=K.im.height*b;K.x=Math.max(-(w-240)/2,Math.min((w-240)/2,K.x));K.y=Math.max(-(h-300)/2,Math.min((h-300)/2,K.y));rx.drawImage(K.im,(240-w)/2+K.x,(300-h)/2+K.y,w,h)}
$('#rec input').addEventListener('input',e=>{if(!K)return;const k=+e.target.value/K.z;K.z=+e.target.value;K.x*=k;K.y*=k;dibR()});
/* arrastrar con dedo o ratón, sirve para las dos fotos */
function arrastra(c,ini,mueve,fin){let d=null;const p=e=>{const t=e.touches?e.touches[0]:e,r=c.getBoundingClientRect();return[(t.clientX-r.left)*c.width/r.width,(t.clientY-r.top)*c.height/r.height]},a=e=>{d=p(e);ini(d);if(e.cancelable)e.preventDefault()},m=e=>{if(!d)return;const q=p(e);mueve(q,q[0]-d[0],q[1]-d[1]);d=q;if(e.cancelable)e.preventDefault()},z=()=>{if(d){d=null;if(fin)fin()}};c.addEventListener('touchstart',a,{passive:false});c.addEventListener('touchmove',m,{passive:false});c.addEventListener('touchend',z);c.addEventListener('touchcancel',z);c.addEventListener('mousedown',a);addEventListener('mousemove',m);addEventListener('mouseup',z)}
arrastra(rc,()=>{},(q,x,y)=>{if(K){K.x+=x;K.y+=y;dibR()}});
$('#rec').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='ok'&&K){const d=rc.toDataURL('image/jpeg',.8);if(!manda({n:YO.n,foto:d}))return;sset('bg_mifoto',d)}K=null;$('#rec').style.display='none'});
/* ---------- leer un cartón: se ajustan las cuatro esquinas sobre la foto ---------- */
let Q=null;const fc=$('#fo canvas'),fx=fc.getContext('2d');
function esquinas(im){const k=Math.min(1,1500/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);$('#fo').style.display='flex';
 const aw=Math.min(innerWidth-24,620),ah=innerHeight-190,s=Math.min(aw/c.width,ah/c.height),d=Math.min(2.5,window.devicePixelRatio||1);fc.style.width=c.width*s+'px';fc.style.height=c.height*s+'px';fc.width=Math.round(c.width*s*d);fc.height=Math.round(c.height*s*d);
 const W=fc.width,H=fc.height;const v=H>W*1.9,w=v?W*.5:W*.84,h=v?H*.84:Math.min(w/2.6,H*.84);const E=[[W/2-w/2,H/2-h/2],[W/2+w/2,H/2-h/2],[W/2+w/2,H/2+h/2],[W/2-w/2,H/2+h/2]];
 Q={c,E,s:W/c.width,d,i:-1};dibQ()}
function dibQ(){if(!Q)return;const W=fc.width,H=fc.height,E=Q.E,d=Q.d;fx.drawImage(Q.c,0,0,W,H);const a=LEER.acuesta(E),T=LEER.homo(a);fx.lineWidth=1.3*d;const lin=(x0,y0,x1,y1,g)=>{const p=LEER.punto(T,x0,y0),q=LEER.punto(T,x1,y1);fx.beginPath();fx.moveTo(p[0],p[1]);fx.lineTo(q[0],q[1]);fx.strokeStyle='#000a';fx.lineWidth=(g?4:2.6)*d;fx.stroke();fx.strokeStyle='#19e3ff';fx.lineWidth=(g?2.4:1.1)*d;fx.stroke()};
 for(let i=0;i<=9;i++)lin(i,0,i,3,i%9===0);for(let i=0;i<=3;i++)lin(0,i,9,i,i%3===0);E.forEach((p,i)=>{fx.beginPath();fx.arc(p[0],p[1],(i===Q.i?9:13)*d,0,7);fx.fillStyle=i===Q.i?'#ffb52e55':'#ffb52ecc';fx.fill();fx.lineWidth=2.5*d;fx.strokeStyle='#fff';fx.stroke()});
 if(Q.i>=0){/* lupa, para no tapar la esquina con el dedo */const p=E[Q.i],r=Math.min(W,H)*.2,x=p[0]<W/2?W-r-8*d:r+8*d,y=r+8*d,z=3/d*Q.s*d;fx.save();fx.beginPath();fx.arc(x,y,r,0,7);fx.fillStyle='#000';fx.fill();fx.clip();fx.drawImage(Q.c,x-p[0]/Q.s*z,y-p[1]/Q.s*z,Q.c.width*z,Q.c.height*z);fx.strokeStyle='#19e3ff';fx.lineWidth=2*d;fx.beginPath();fx.moveTo(x-r,y);fx.lineTo(x+r,y);fx.moveTo(x,y-r);fx.lineTo(x,y+r);fx.stroke();fx.restore();fx.beginPath();fx.arc(x,y,r,0,7);fx.strokeStyle='#fff';fx.lineWidth=3*d;fx.stroke()}}
arrastra(fc,p=>{if(!Q)return;let m=1e9;Q.E.forEach((e,i)=>{const d=Math.hypot(e[0]-p[0],e[1]-p[1]);if(d<m){m=d;Q.i=i}});if(m>90*Q.d)Q.i=-1;dibQ()},(q,x,y)=>{if(!Q||Q.i<0)return;const e=Q.E[Q.i];e[0]=Math.max(0,Math.min(fc.width,e[0]+x));e[1]=Math.max(0,Math.min(fc.height,e[1]+y));dibQ()},()=>{if(Q){Q.i=-1;dibQ()}});
$('#fo').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b||!Q||Q.ley)return;if(b.dataset.f==='no'){Q=null;$('#fo').style.display='none';return}
 const q=Q;q.ley=1;b.textContent='Leyendo…';setTimeout(()=>{let r=null;try{r=LEER.lee(q.c,q.E.map(p=>[p[0]/q.s,p[1]/q.s]))}catch(x){console.error('leer: '+(x.stack||x))}b.textContent='✔ Leer';Q=null;$('#fo').style.display='none';if(jugando())return;ED=nuevaED();vista='copia';if(r){ED.filas=r.f.map(x=>x.filter(Boolean));ED.duda=r.duda;ED.foto=r.img;if(r.mal)aviso('No se lee bien. Repasa con cuidado o copia a mano.',4500)}else aviso('No he podido leerlo. Cópialo a mano: son 15 toques.',4500);pinta()},60)});
window.MANDO={get ST(){return ST},get ME(){return ME},get M(){return M},get ED(){return ED},get Q(){return Q},id,esquinas,A,get mq(){return mq}};
addEventListener('resize',()=>{if(Q)dibQ()});pinta();conecta();
})();
