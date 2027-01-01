// Party: partidas completas jugadas con los botones de la pantalla (tiempo acelerado), de la primera tirada a la gran final,
// con cortes a mitad. Vigila que nunca se quede atascado, que nada se salga de la tele y que los datos sean coherentes.
const {monta,es,total,sleep}=require('./comun.js');const TV='Mozilla/5.0 (Linux; Android 11; MiTV) AppleWebKit/537.36 Chrome/100.0 Safari/537.36 FamiliaTV/1',VEL=14;
const CASOS=[
 {n:'2 parejas, 3 discos',t:[2,2],s:{meta:3},corta:1},
 {n:'3 equipos con trío, dos dados',t:[3,2,2],s:{meta:3,dice2:true,rd:'same',lt:'t'}},
 {n:'6 equipos, sin gran final',t:[2,3,2,2,2,2],s:{meta:3,gf:false,lt:'l',dif:'sube'}},
 {n:'2 parejas, 5 discos, nombres muy largos',t:[2,2],s:{meta:5,dif:'3'},largo:1,corta:1}];
(async()=>{const m=await monta(8390),vis={},hechos=new Set(),pasos=new Set(),fuera=new Set();
 await Promise.all(CASOS.map(async(C,ci)=>{const c=await m.nav.newContext({userAgent:TV,viewport:{width:960,height:540}});
  await c.addInitScript(v=>{const t0=Date.now(),D=Date.now.bind(Date),st=window.setTimeout,si=window.setInterval;Date.now=()=>t0+(D()-t0)*v;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/v,...a);window.setInterval=(f,ms,...a)=>si(f,Math.max(15,(ms||0)/v),...a)},VEL);
  const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',x=>{if(x.type()==='error'&&!/404|favicon|Failed to load/.test(x.text()))err.push(x.text())});
  const B=m.B+'juegos/party/?tv=1';await p.goto(B);await p.waitForFunction("typeof S==='object'&&!!S");await p.waitForSelector('[data-act=slot]');
  await p.evaluate(([C])=>{const E=EMOJIS;S.teams=C.t.map((k,i)=>({name:C.largo?'Los Invencibles de la Abuela '+(i+1):'Equipo '+(i+1),e:E[i],m:Array.from({length:k},(_,j)=>(C.largo?'María del Carmen ':'J')+(i*3+j+1))}));Object.assign(S,{mode:'local',voice:false,sound:false},C.s);saveS();startHostSession()},[C]);
  let gana=null,quieto=0,ant='',n=0,cortes=0;const ini=Date.now();
  while(Date.now()-ini<100000){
   const r=await p.evaluate(()=>{ /* un paso: pulsa lo que toque de lo que se ve */
    if(!G)return{f:'sin partida'};const o={ph:G.ph,st:G.tr?G.tr.cat+(G.tr.mode||'')+'/'+G.tr.step:'',rev:G.rev,busy:H.busy,fuera:[],mal:[]};
    G.teams.forEach((t,i)=>{if(new Set(t.tro).size!==t.tro.length)o.mal.push('disco repetido');if(t.tro.length>G.set.meta)o.mal.push('demasiados discos');if(!NODES[t.node])o.mal.push('casilla imposible')});
    if(!validGame(JSON.parse(JSON.stringify(G))))o.mal.push('estado no válido');
    const sc=TVNAV.scope(),L=[...sc.querySelectorAll('button,[data-hn]')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&q.height&&!e.disabled});
    if(SHEET.classList.contains('on'))L.filter(e=>e.tagName==='BUTTON').forEach(e=>{const q=e.getBoundingClientRect();if(q.left<-1||q.right>innerWidth+1)o.fuera.push(o.st+' '+e.textContent.slice(0,30))});
    if(G.ph==='win'){o.gana=G.winner;return o}
    const d=L.filter(e=>e.dataset.do||e.dataset.hn||e.dataset.act==='roll'),w={tgood:5,tvok:5,tvno:1,tsi:5,tno:1,qok:5,qno:1,tgive:.4,ttabu:.4,tpause:.6,tadj:.6,trep:.5,hskip:.1,hjudge:.2};
    if(!d.length)return o;
    let b=null;if(G.ph==='move'&&G.mv&&G.mv.opts){ /* va hacia un disco que le falte: si no, la partida no acabaría nunca */
     const t=G.teams[G.mv.ti],q={},c=G.mv.opts.map(x=>{const V=new Map([[x,1]]),Q=[x];V.set(G.mv.cur,0);while(Q.length){const a=Q.shift();if(NODES[a].kind==='trophy'&&!t.tro.includes(NODES[a].cat))return V.get(a)+(V.get(a)===G.mv.left?-50:0);NB[a].forEach(z=>{if(!V.has(z)){V.set(z,V.get(a)+1);Q.push(z)}})}return 99});const k=c.indexOf(Math.min(...c));b=d.find(e=>+e.dataset.hn===G.mv.opts[k])}
    if(!b){let s=0;d.forEach(e=>s+=w[e.dataset.do]||3);let z=Math.random()*s;b=d.find(e=>(z-=w[e.dataset.do]||3)<=0)||d[0]}
    o.b=b.dataset.do||b.dataset.act||'camino';b.dispatchEvent(new MouseEvent('click',{bubbles:true}));return o});
   n++;if(r.f){es(false,C.n,r.f);break}if(r.b)hechos.add(r.b);if(r.st)pasos.add(r.st);r.fuera.forEach(x=>fuera.add(x));if(r.mal.length){es(false,C.n+': datos incoherentes',r.mal.join());break}
   if(r.gana!==undefined){gana=r.gana;break}
   const k=r.ph+r.st+r.rev;if(k===ant){if(++quieto>150){await p.screenshot({path:'/tmp/party-atasco-'+ci+'.png'});es(false,C.n+': atascado',k);break}}else{quieto=0;ant=k}
   if(C.corta&&n%90===0&&cortes<6){ /* se va la luz y se vuelve a entrar */const a=await p.evaluate('JSON.stringify(G.teams.map(t=>t.tro))');await p.goto(B);await p.waitForSelector('[data-act=continue],[data-act=slot]');await p.evaluate('resumeHost()');const d=await p.evaluate('JSON.stringify(G.teams.map(t=>t.tro))');cortes++;if(d.length<a.length)es(false,C.n+': se pierden discos al reabrir',a+' → '+d)}
   await sleep(35)}
  if(gana!==null){const f=await p.evaluate(()=>({t:G.teams[G.winner].tro.length,m:G.set.meta,b:[...TVNAV.scope().querySelectorAll('button')].length}));await sleep(900);await p.screenshot({path:'/tmp/party-final-'+ci+'.png'});es(f.t>=f.m&&f.b>0,C.n+': hay ganador',n+' pulsaciones, '+cortes+' cortes, '+((Date.now()-ini)/1000|0)+' s');
   await p.evaluate("ACT.rematch()");await sleep(300);es(await p.evaluate("G.ph==='roll'&&G.teams.every(t=>!t.tro.length)"),C.n+': la revancha empieza de cero')}
  else es(false,C.n+': no ha terminado',n+' pulsaciones');es(!err.length,C.n+': sin errores',err.slice(0,3).join(' | '))}));
 { /* botones del menú que fallaban (auditoría 2.7) */
  const p=await(await m.nav.newContext({userAgent:TV,viewport:{width:960,height:540}})).newPage(),err=[];p.on('pageerror',e=>err.push(e.message));await p.goto(m.B+'juegos/party/?tv=1');await p.waitForSelector('[data-act=slot]');await sleep(400);
  await p.evaluate("ACT.dice()");await sleep(200);await p.evaluate("$('#dgo').click()");await sleep(150);await p.keyboard.press('Escape');await sleep(900);es(!err.length,'cerrar los dados mientras ruedan no da error',err[0]);
  await p.evaluate("ACT.rules()");await sleep(500);const a0=await p.evaluate('MOD.scrollTop');await p.keyboard.press('ArrowDown');await sleep(400);const a1=await p.evaluate('MOD.scrollTop');es(a0===0&&a1>100,'las reglas se leen desde el principio y bajan con la flecha',a0+' → '+a1);await p.keyboard.press('Escape');await sleep(300);
  await p.evaluate("ACT.tvtest()");await sleep(300);for(const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'])await p.keyboard.press(k);await sleep(500);await p.keyboard.press('Escape');await sleep(200);es(await p.evaluate("MOD.classList.contains('on')"),'la prueba de la tele no se puede dejar a medias mientras tira el dado');await sleep(5200);await p.keyboard.press('Escape');await sleep(300);es(await p.evaluate("!G&&!MOD.classList.contains('on')&&!TVNAV.tap"),'al acabar la prueba todo queda como estaba');
  await p.evaluate("Object.assign(S,{mode:'local',sound:false});startHostSession()");await sleep(400);await p.evaluate('void settingsSheet()');await sleep(500);es(await p.evaluate('MOD.scrollTop')===0,'los ajustes se abren por el principio');await p.keyboard.press('Escape');await sleep(300);
  await p.evaluate(()=>{Object.assign(S,{mode:'local',voice:false,sound:false,lt:'t'});startHostSession();beginTrial(0,'l',false);G.tr.step='judge';commit()});await sleep(200);await p.evaluate("document.querySelector('[data-do=trep]').click()");await sleep(200);es(await p.evaluate("G.tr.step==='tres'"),'telepatía: «repetir» vuelve a contar tres');es(!err.length,'menú sin errores',err[0]);hechos.add('trep')}
 es(!fuera.size,'ningún botón se sale de la tele',[...fuera].slice(0,4).join(' · '));
 const F=['roll','camino','tword','tgo','tgood','tgive','ttabu','tpause','tadj','qstart','qstop','reveal','qok','qno','ttema','tlisto','tsi','tno','trep','tnext','gran'].filter(x=>!hechos.has(x));es(!F.length,'se han pulsado todos los botones de las pruebas',F.join()||hechos.size);
 const Q=['q/ready','q/play','q/judge','q/result','mms/play','pnull/play','ll/play','lt/play','lt/judge','d/play'].filter(x=>![...pasos].some(y=>y.replace(/null/,'')===x.replace(/null/,'')));es(!Q.length,'han salido todas las clases de prueba',Q.join()||pasos.size);
 await m.fin();total();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
