// Ayudas de las pruebas: arranca el servidor de la app y abre una tele y varios móviles simulados
const {spawn,execFileSync}=require('child_process'),path=require('path'),fs=require('fs'),os=require('os'),{chromium}=require('playwright');
const R=path.join(__dirname,'..'),TV='Mozilla/5.0 (Linux; Android 11; MiTV) AppleWebKit/537.36 Chrome/100.0 Safari/537.36 FamiliaTV/1';
exports.sleep=ms=>new Promise(r=>setTimeout(r,ms));
exports.monta=async(puerto,dir)=>{const c=fs.mkdtempSync(path.join(os.tmpdir(),'hc-')),s=dir||fs.mkdtempSync(path.join(os.tmpdir(),'can-'));execFileSync('javac',['-nowarn','-cp',c,'-d',c,R+'/app-tele/src/com/familia/juegos/Hub.java',R+'/pruebas/HubMain.java'],{stdio:'ignore'});
 /* la app ya no lleva canciones: las pruebas usan una copia con las libres de pruebas/canciones */
 const RP=fs.mkdtempSync(path.join(os.tmpdir(),'app-'));for(const f of ['index.html','juegos.json','comun','juegos'])fs.cpSync(R+'/'+f,RP+'/'+f,{recursive:true});fs.cpSync(R+'/pruebas/canciones',RP+'/juegos/ritmo/canciones',{recursive:true});
 const p=spawn('java',['-cp',c,'HubMain',RP,s,String(puerto)],{stdio:['ignore','pipe','ignore']});process.on('exit',()=>p.kill());const l=String(await new Promise(r=>p.stdout.once('data',r)));const pt=+l.trim().split(' ')[1],B='http://127.0.0.1:'+pt+'/';
 const nav=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']}),err=[];
 const mira=(pg,n)=>{pg.on('pageerror',e=>err.push(n+': '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))err.push(n+': '+m.text())})};
 return{B,dir:s,app:RP,nav,err,
  /* la tele de las pruebas ya está cuadrada; con {nueva:1} es una tele sin medir */
  async tele(o){const{nueva,...q}=o||{},x=await nav.newContext({viewport:{width:960,height:540},userAgent:TV,...q});if(!nueva)await x.addInitScript(()=>{try{if(!localStorage.rt_ajustes)localStorage.rt_ajustes='{"ver":28,"cal":1}'}catch(e){}});const pg=await x.newPage();mira(pg,'tele');await pg.goto(B+'juegos/ritmo/?tv=1');return pg},
  async movil(n,nv,o){const x=await nav.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,...o});await x.addInitScript(([n,nv])=>{window.SEGUIR_PRUEBA=1;if(!localStorage.rt_yo&&n)localStorage.rt_yo=JSON.stringify({n,a:'e:🦊',nv})},[n,nv||'f']);const pg=await x.newPage();mira(pg,n);await pg.goto(B);return pg},
  async fin(){await nav.close();p.kill();fs.rmSync(RP,{recursive:true,force:true})}}};
/* de la sala a la canción: escenario, listos y empezar */
exports.arranca=async(tv,M,esc)=>{const z=exports.sleep,P=exports.pulsa;await P(tv,'jugar');await z(300);await P(tv,'esc',esc||'galaxia');await z(500);for(const p of M)await p.click('.listo');await z(250);/* con todos listos empieza sola a los 3 segundos */if(await tv.evaluate(()=>!!document.querySelector('#ui [data-a="go"]')))await P(tv,'go')};
exports.pulsa=(pg,a,v)=>pg.evaluate(([a,v])=>{const b=[...document.querySelectorAll('[data-a="'+a+'"]')].find(x=>v===undefined||x.dataset.v===v);if(!b)throw new Error('no está el botón '+a+' '+v);b.click()},[a,v]);
let ok=0,mal=0;exports.es=(c,t,x)=>{c?ok++:mal++;console.log((c?'  ✔ ':'  ✘ ')+t+(x!==undefined?'  ['+x+']':''))};exports.total=()=>{console.log(mal?'FALLAN '+mal:'TODO BIEN ('+ok+')');process.exitCode=mal?1:0};
