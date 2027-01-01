/* Prueba de micrófonos enchufados a la tele: si la caja los reconoce, si separa las dos voces y con cuánto retraso os oiríais. Nada se graba */
window.Micros=function(o){
 const T=window.AppTV,NOM=['do','do♯','re','re♯','mi','fa','fa♯','sol','sol♯','la','la♯','si'];let tm=0,L=null,ab=-1,oir=false,E={},txt='';
 const jz=s=>{try{return JSON.parse(s)}catch(e){return null}},puede=()=>!!(T&&T.micLista),hay=()=>L&&L.ent.find(e=>e.usb);
 const bar=i=>{const v=Math.max(0,Math.min(1,((E.v||[])[i]+60)/55))||0,n=(E.n||[])[i];return '<p><b>'+(E.c===2?'Micrófono '+(i+1):'Micrófono')+'</b> <span style="display:inline-block;width:20vw;height:2.4vh;background:#ffffff22;border-radius:1.2vh;overflow:hidden;vertical-align:middle;margin:0 1vw"><i style="display:block;height:100%;width:'+Math.round(v*100)+'%;background:#36e08a"></i></span>'+(n?NOM[((Math.round(n)%12)+12)%12]:'')+'</p>'};
 function dice(){
  if(!puede())return 'Esta versión de la app, o esta tele, no permite enchufar micrófonos. Se sigue cantando con el móvil.';
  if(!L)return 'Mirando…';const u=hay();
  if(!u)return L.usb.length?(L.usb.some(x=>x.audio)?'⚠️ La caja ve el aparato, pero no lo usa como micrófono.':'⚠️ Hay algo enchufado, pero no es un micrófono: su USB quizá solo da corriente.')+' <small>('+L.usb.map(x=>o.esc(x.n||'sin nombre')).join(', ')+')</small>':'No se ve ningún micrófono. Enchufad el receptor al USB de la caja.';
  return '✅ <b>La tele reconoce «'+o.esc(u.n||'micrófono USB')+'»</b>'}
 function voces(){if(!E.on)return E.err?'<p>⚠️ No se puede usar: '+o.esc(E.err)+'</p>':'';
  return bar(0)+(E.c===2?bar(1):'')+'<p>'+(E.c!==2?'⚠️ Llega una sola señal: con dos micrófonos, las voces irían mezcladas.':X.vi[0]&&X.vi[1]?'✅ Las dos voces llegan por separado: se puede puntuar a cada uno.':E.ig>.9&&Math.max(E.v[0],E.v[1])>-40?'⚠️ Ahora mismo las dos señales son iguales. Si solo canta uno y se mueven las dos barras, van mezcladas.':'Cantad primero solo por un micrófono y luego solo por el otro.'+(X.vi[0]||X.vi[1]?' Ya he oído uno; falta el otro. Si al cantar por el otro se mueve la misma barra, van mezcladas.':''))+'</p>'+(E.usb?'':'<p>⚠️ La tele está escuchando por otro micrófono, no por el USB.</p>')
   +(E.mi?'<p>🤫 Silencio: pita tres veces. Acercad un micrófono a la tele…</p>':E.m>=0?'<p>⏱️ <b>Retraso al oíros por la tele: '+E.m+' ms.</b> '+(E.m<=40?'✅ Casi no se nota.':E.m<=80?'Se nota un poco.':'⚠️ Se nota: mejor no oír la voz por la tele.')+'</p>':E.m===-2?'<p>No he oído bien los pitidos. Subid el volumen y acercad el micrófono a la tele.</p>':'')}
 const X={puede,
  html(){return '<h2>🎙️ Micrófonos enchufados a la tele</h2><div class="bar">'+(hay()?o.bo('mmide','⏱️ Medir el retraso','p')+o.bo('moir','🔊 Oírme por la tele: '+(oir?'sí':'no')):o.bo('mbusca','🔎 Buscar otra vez','p'))+o.bo('ajustes','⬅️ Volver')+'</div><div class="caja" style="font-size:3.1vh;line-height:1.5"><p>'+dice()+'</p><div id="mvo"></div><p>'+txt+'</p></div>'},
  entra(){X.sale();if(puede()){L=jz(T.micLista())||{ent:[],usb:[]};mira();tm=setInterval(mira,150)}},
  sale(){clearInterval(tm);if(puede()&&ab>=0)T.micCierra();ab=-1;oir=false;E={};L=null;txt='';X.pi=0;X.nl=0;X.mu=0;X.vi=[0,0]},
  mide(){if(E.on){if(oir)X.oir();T.micMide()}},oir(){oir=!oir;T.micOir(oir);o.pinta()}};
 function mira(){const a=JSON.stringify(L);if(++X.nl%10===0)L=jz(T.micLista())||L;const u=hay();
  if(!u){if(ab>=0){T.micCierra();ab=-1;oir=false;E={}}}
  else if(ab!==u.id){if(T.micPermiso(!X.pi)){txt='';ab=u.id;T.micAbre(ab)}else{X.pi=1;txt='Android pregunta si la app puede usar el micrófono: elegid «Permitir».'}}
  else{E=jz(T.micEstado())||{};/* solo vale si se ha oído cada lado por su cuenta */if(E.on&&E.c===2)[0,1].forEach(i=>{if(E.v[i]>-40&&E.v[1-i]<E.v[i]-12)X.vi[i]=1});
   /* se cerró al salir un momento de la app: se vuelve a abrir */if(E.on||E.err)X.mu=0;else if(++X.mu>15){X.mu=0;ab=-1}}
  if(JSON.stringify(L)!==a||X.t!==txt){X.t=txt;o.pinta()}const e=document.querySelector('#mvo'),h=voces();if(e&&e.h!==h){e.h=h;e.innerHTML=h}}
 return X};
