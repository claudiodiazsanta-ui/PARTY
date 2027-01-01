// El código puesto de fábrica: la tele se enlaza sola, una vez, y ningún otro aparato de la wifi lo puede leer
const {monta,es,total,sleep}=require('./comun.js'),fs=require('fs'),os=require('os'),path=require('path'),R=path.join(__dirname,'../juegos/ritmo/enlace.txt');let f;
(async()=>{if(fs.existsSync(R))throw new Error('hay un enlace.txt dentro del repositorio: no puede estar ahí');const m=await monta(8411);f=m.app+'/juegos/ritmo/enlace.txt';const c='familia:https://127.0.0.1:9999/x:'+'b'.repeat(48);
 try{const a=await m.tele();await sleep(3500);es(await a.evaluate('!RITMO.SI.puesto'),'la app pública no trae ningún enlace');await a.close();
  fs.writeFileSync(f,c+'\n');const b=await m.tele();await sleep(3500);es(await b.evaluate('RITMO.SI.puesto'),'la app privada se enlaza sola');
  await b.evaluate("RITMO.SI.pon('')");await b.reload();await sleep(3500);es(await b.evaluate('!RITMO.SI.puesto'),'si se desenlaza a mano, no se vuelve a poner');
  const ip=Object.values(os.networkInterfaces()).flat().filter(x=>x.family==='IPv4'&&/^(192\.168|10)\./.test(x.address))[0],u='/juegos/ritmo/enlace.txt';
  es((await fetch(m.B.slice(0,-1)+u)).status===200,'la tele sí lo lee');
  if(!ip)es(false,'falta una dirección de red de casa: ip addr add 192.168.77.5/32 dev lo');else for(const x of ['/juegos.json',u,'/juegos/ritmo//enlace.txt','/juegos/ritmo/enlace%2Etxt','/juegos/ritmo/./enlace.txt']){const r=await new Promise(ok=>require('http').get({host:ip.address,port:new URL(m.B).port,path:x,agent:false},r=>{let t='';r.on('data',d=>t+=d).on('end',()=>ok([r.statusCode,t]))}).on('error',e=>ok([e.code,''])));if(x==='/juegos.json')es(r[0]===200,'otro aparato sí lee lo demás (control)');else es(r[0]===404&&r[1].indexOf('familia')<0,'otro aparato no lo lee',x+' → '+r[0])}}
 finally{fs.rmSync(f,{force:true})}
 es(!m.err.filter(e=>!/ERR_|Failed/.test(e)).length,'sin errores',m.err.slice(0,2).join());await m.fin();total();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
