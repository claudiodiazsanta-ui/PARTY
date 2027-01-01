// Party con móviles: sala abierta desde la tele, 4 móviles con asiento, una tablet de pizarra, recargas a mitad y partida completa.
// Cada aparato pulsa solo los botones que él ve. Se usa solo el servidor de la propia app: nada sale a internet.
const {monta,es,total,sleep}=require('./comun.js');const TV='Mozilla/5.0 (Linux; Android 11; MiTV) AppleWebKit/537.36 Chrome/100.0 Safari/537.36 FamiliaTV/1',VEL=6;
(async()=>{const m=await monta(8406),err=[],hechos=new Set(),malos=new Set();
 const abre=async(n,o,url)=>{const c=await m.nav.newContext(o);await c.route(u=>!/127\.0\.0\.1/.test(u.hostname),r=>r.abort());
  await c.addInitScript(v=>{const W=WebSocket;window.WebSocket=function(u,p){return new W(/127\.0\.0\.1/.test(u)?u:'ws://127.0.0.1:9/',p)};Object.assign(window.WebSocket,{OPEN:1,CONNECTING:0,CLOSING:2,CLOSED:3});
   const st=window.setTimeout;window.__st=st;const t0=Date.now(),D=Date.now.bind(Date);Date.now=()=>t0+(D()-t0)*v;window.setTimeout=(f,ms,...a)=>st(f,ms>1000?ms/v:ms,...a)},n==='tele'?VEL:1);
  const p=await c.newPage();p.on('pageerror',e=>err.push(n+': '+e.message));p.on('console',x=>{if(x.type()==='error'&&!/404|favicon|Failed to load|WebSocket|ERR_|navigator\.vibrate/.test(x.text()))err.push(n+': '+x.text())});await p.goto(url);return p};
 const B=m.B+'juegos/party/',mv={viewport:{width:360,height:640},hasTouch:true,isMobile:true};
 const tv=await abre('tele',{userAgent:TV,viewport:{width:960,height:540}},B+'?tv=1');await tv.waitForSelector('[data-act=slot]');
 await tv.evaluate(()=>{S.teams=[{name:'Rojos',e:EMOJIS[0],m:['Ana','Beto']},{name:'Azules',e:EMOJIS[1],m:['Clara','Dani']}];Object.assign(S,{mode:'online',meta:3,voice:false,sound:false});saveS();startHostSession()});
 await tv.waitForFunction("screen==='lobby'");const sala=await tv.evaluate('G.room');
 const N=['Ana','Beto','Clara','Dani'],M=await Promise.all(N.map(n=>abre(n,mv,B+'?tv=0#sala='+sala)));
 await Promise.all(M.map(p=>p.waitForFunction("!!G&&screen==='lobby'",null,{timeout:20000})));es(true,'los 4 móviles entran en la sala con el enlace');
 for(let i=0;i<4;i++)await M[i].evaluate(s=>document.querySelector('[data-act=seat][data-s="'+s+'"]').click(),(i>>1)+':'+i%2);
 await tv.waitForFunction("Object.keys(G.claims).length===4",null,{timeout:6000});es(true,'cada uno coge su asiento y la tele lo ve');
 await M[3].evaluate("intent({t:'claim',s:'0:0'})");await sleep(400);es(await tv.evaluate("G.claims[Object.keys(G.claims).find(d=>G.claims[d].includes('1:1'))].length===1"),'nadie puede quitar el asiento a otro');
 await tv.evaluate("document.querySelector('[data-act=startonline]').click()");await Promise.all(M.map(p=>p.waitForFunction("screen==='game'")));es(true,'la partida empieza en los 5 aparatos');
 await tv.evaluate("(async()=>{const r=boardSheet()})()");await sleep(300);await tv.evaluate("closeModal('x')");
 const tab=await abre('tablet',{viewport:{width:1024,height:700},hasTouch:true,isMobile:true},B+'?tv=0#pizarra='+sala);await tab.waitForFunction("screen==='board'&&isBoard()",null,{timeout:15000});es(true,'la tablet se enlaza como pizarra');
 /* que salga un dibujo seguro: la tablet dibuja y la tele lo enseña */
 await tv.evaluate("abortRun();G.turn=0;G.teams[0].perf=0;beginTrial(0,'d',false)");await tab.waitForFunction("brdMine()&&PRIV&&PRIV.id===G.tr.id",null,{timeout:6000});
 await tab.evaluate(()=>[...document.querySelectorAll('#sheet button,#sh button,.sheet button,[data-do]')].find(b=>b.dataset.do==='tword').click()).catch(e=>err.push('tablet: '+e.message.split('\n')[0]));
 await sleep(300);await tab.evaluate(()=>{const b=document.querySelector('[data-do=tgo]');b&&b.click()});await tab.waitForFunction("brdLive()",null,{timeout:5000}).catch(()=>{});
 const q=await tab.evaluate(()=>{const r=document.querySelector('#cv').getBoundingClientRect();return[r.left,r.top,r.width,r.height]});await tab.mouse.move(q[0]+q[2]*.3,q[1]+q[3]*.3);await tab.mouse.down();for(let i=0;i<12;i++){await tab.mouse.move(q[0]+q[2]*(.3+i*.03),q[1]+q[3]*(.3+i*.03));await sleep(15)}await tab.mouse.up();await sleep(500);
 const tr=await Promise.all([tv,M[1],M[2]].map(p=>p.evaluate("CV?CV.strokes.length+'/'+CV.strokes.reduce((a,s)=>a+s.p.length,0):'sin lienzo'")));es(tr.every(x=>/^1\/1\d$/.test(x)),'el dibujo de la tablet sale en la tele y en los móviles',tr.join(' · '));
 const pal=await tv.evaluate('H.sec.word');es(!(await M[1].evaluate(()=>document.body.innerText)).includes(pal),'quien adivina no ve la palabra en su móvil');es(!(await tv.evaluate(()=>SHEET.innerText)).includes(pal),'la tele tampoco la enseña');es((await M[2].evaluate(()=>document.body.innerText)).includes(pal),'el juez sí la ve');
 await M[1].evaluate(w=>{const i=document.querySelector('#gtxt');i.value=w;document.querySelector('[data-do=guess]').click()},pal);await tv.waitForFunction("G.tr.step==='verify'",null,{timeout:4000});es(true,'acertar escribiendo para el tiempo y pide el visto bueno del juez');
 await M[0].evaluate("intent({t:'tvok'})");await sleep(300);es(await tv.evaluate("G.tr.step==='verify'"),'el propio equipo no puede darse el visto bueno');
 /* partida entera: cada aparato pulsa lo suyo */
 const ini=Date.now();let gana=null,corta=0,ant='',quieto=0,rec=0,n=0;const T=[...M,tab];
 const paso=p=>p.evaluate(()=>{if(!G)return{};const w={tgood:5,tvok:5,tvno:1,tsi:5,tno:1,qok:5,qno:1,tgive:.3,ttabu:.3,tpause:.3,tadj:.3,trep:.5,guess:0,hskip:.1,hjudge:.1,hpaper:0},V=e=>{const q=e.getBoundingClientRect();return q.width&&q.height&&!e.disabled};
   const fue=[...document.querySelectorAll('button')].filter(V).filter(e=>{const q=e.getBoundingClientRect();return q.left<-1||q.right>innerWidth+1}).map(e=>e.textContent.slice(0,30));
   const L=[...document.querySelectorAll('[data-do],[data-hn],[data-act=roll],[data-bd=tgood]')].filter(V).filter(e=>(w[e.dataset.do]===undefined?1:w[e.dataset.do])>0&&!(e.classList.contains('clk')));if(!L.length)return{fue};let b=null;
   if(G.ph==='move'&&G.mv&&G.mv.opts){const t=G.teams[G.mv.ti],c=G.mv.opts.map(x=>{const V=new Map([[x,1],[G.mv.cur,0]]),Q=[x];while(Q.length){const a=Q.shift();if(NODES[a].kind==='trophy'&&!t.tro.includes(NODES[a].cat))return V.get(a)+(V.get(a)===G.mv.left?-50:0);NB[a].forEach(z=>{if(!V.has(z)){V.set(z,V.get(a)+1);Q.push(z)}})}return 99});b=L.find(e=>+e.dataset.hn===G.mv.opts[c.indexOf(Math.min(...c))])}
   if(!b){let s=0;L.forEach(e=>s+=w[e.dataset.do]||3);let z=Math.random()*s;b=L.find(e=>(z-=w[e.dataset.do]||3)<=0)||L[0]}
   b.dispatchEvent(new MouseEvent('click',{bubbles:true}));return{fue,b:b.dataset.do||b.dataset.act||b.dataset.bd||'camino'}}).catch(()=>({}));
 while(Date.now()-ini<95000){n++;const k=await tv.evaluate("[G.ph,G.tr&&G.tr.step,G.tr&&G.tr.cat,G.turn,G.rev].join()");if(k.startsWith('win')){gana=1;break}
  if(k===ant){if(++quieto>90){await tv.screenshot({path:'/tmp/pm-tele.png'});es(false,'atascado en '+k);break}}else{quieto=0;ant=k}
  const R=await Promise.all(T.map(paso));R.forEach((r,i)=>{if(r.b)hechos.add(r.b);(r.fue||[]).forEach(x=>malos.add(['Ana','Beto','Clara','Dani','tablet'][i]+' '+x))});
  if(!corta&&Date.now()-ini>50000){corta=1;/* al trofeo hay que llegar con la tirada exacta: si la suerte alarga la partida, al que va ganando le basta uno más */await tv.evaluate('G.set.meta=Math.min(G.set.meta,1+Math.max(...G.teams.map(t=>t.tro.length)))')}
  if(quieto>30)await paso(tv);   /* lo que no lleva ningún móvil se hace con el mando */
  if(n%70===0&&rec<4){const p=M[rec++];await p.reload();await p.waitForFunction("!!G&&screen==='game'",null,{timeout:12000}).catch(()=>es(false,'el móvil '+N[rec-1]+' no vuelve tras recargar'))}
  await sleep(45)}
 es(!!gana,'partida completa jugada desde los móviles',n+' pasos, '+rec+' recargas, '+((Date.now()-ini)/1000|0)+' s');
 await sleep(900);const g=await Promise.all(M.map(p=>p.evaluate("G.ph+G.winner")));es(new Set(g).size===1,'los 4 móviles ven el mismo ganador',g.join());await M[0].screenshot({path:'/tmp/pm-movil.png'});await tv.screenshot({path:'/tmp/pm-tele.png'});await tab.screenshot({path:'/tmp/pm-tablet.png'});
 es(!malos.size,'nada se sale en los móviles de 360 de ancho',[...malos].slice(0,5).join(' · '));es(!err.length,'sin errores en ningún aparato',[...new Set(err)].slice(0,4).join(' | '));console.log('   botones usados: '+[...hechos].join(' '));
 await m.fin();total();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
