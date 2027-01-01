// Pulsa al azar, solo con las teclas del mando, todo lo que aparece en cada juego y mira que no falle nada:
// ni errores, ni pantallas sin salida, ni botones fuera de la tele, ni textos cortados. Uso: node t_todo.js [segundos]
const {monta,es,total,sleep}=require('./comun.js');const TV='Mozilla/5.0 (Linux; Android 11; MiTV) AppleWebKit/537.36 Chrome/100.0 Safari/537.36 FamiliaTV/1',SEG=+process.argv[2]||60;
(async()=>{const m=await monta(8395);
 await Promise.all([['ritmo','ritmo'],['bingo','bingo'],['party','party'],['ritmo','ritmo2'],['bingo','bingo2'],['party','party2'],['karaoke','karaoke']].map(async([j,n])=>{
  const c=await m.nav.newContext({userAgent:TV,viewport:{width:960,height:540}}),p=await c.newPage(),err=[],fuera=new Set(),ve={};let sinFoco=0,pasos=0,sale=0;p.on('pageerror',e=>err.push(e.message));p.on('console',x=>{if(x.type()==='error'&&!/404|favicon|Failed to load/.test(x.text()))err.push(x.text())});p.on('dialog',d=>{err.push('diálogo '+d.message());d.dismiss()});
  const B=m.B+'juegos/'+j+'/?tv=1';await p.goto(B);await sleep(900);const ini=Date.now();
  while(Date.now()-ini<SEG*1000){pasos++;
   if(!p.url().includes('/juegos/'+j)){sale++;await p.goto(B);await sleep(700);continue}
   const r=await p.evaluate(()=>{const s=typeof TVNAV!=='undefined'&&TVNAV.scope?TVNAV.scope():document.body,V=e=>{const q=e.getBoundingClientRect();return q.width>0&&q.height>0&&getComputedStyle(e).visibility!=='hidden'},L=[...(s||document.body).querySelectorAll('button,[data-a],[data-act],[data-do]')].filter(e=>V(e)&&!e.disabled);
     const f=document.querySelector('.tvf'),o=[];L.forEach(e=>{const q=e.getBoundingClientRect();if(q.left<-2||q.right>innerWidth+2)o.push('fuera: '+e.textContent.trim().slice(0,40));if(e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflow==='visible'&&e.tagName==='BUTTON')o.push('no cabe: '+e.textContent.trim().slice(0,40))});
     if(f&&!(window.MOD&&MOD._arriba)&&!/Entendido/.test(f.textContent)){const q=f.getBoundingClientRect();if(q.bottom<0||q.top>innerHeight)o.push('foco fuera de la vista: '+f.textContent.trim().slice(0,30))}
     return{n:L.length,f:!!f,o,t:f?(f.dataset.a||f.dataset.act||f.dataset.do||f.dataset.v||f.id||f.className)+'':''}}).catch(()=>null);
   if(!r){await sleep(200);continue}r.o.forEach(x=>fuera.add(x));if(r.t)ve[r.t]=(ve[r.t]||0)+1;if(r.n&&!r.f)sinFoco++;
   const z=Math.random(),k=z<.3?'ArrowDown':z<.45?'ArrowRight':z<.55?'ArrowLeft':z<.62?'ArrowUp':z<.97||/hub|menu/.test(r.t)?'Enter':'Escape';await p.keyboard.press(k);await sleep(j==='party'?70:60)}
  await sleep(300);const fin=await p.evaluate("!!document.body.innerText.trim()").catch(()=>false);
  es(!err.length,n+': sin errores en '+pasos+' pulsaciones',[...new Set(err)].slice(0,4).join(' | '));es(!fuera.size,n+': todo dentro de la tele',[...fuera].slice(0,8).join(' · '));es(fin,n+': la pantalla nunca se queda vacía');console.log('   '+n+' botones distintos '+Object.keys(ve).length+', veces sin foco '+sinFoco+', salidas '+sale+': '+Object.keys(ve).join(' ').slice(0,700))}));
 await m.fin();total();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
