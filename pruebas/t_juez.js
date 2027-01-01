// Gestos, notas largas y retardos de red: el resultado no puede depender de la wifi
const {Juez}=require('../juegos/ritmo/js/juez.js'),{es,total}=require('./comun.js');
let j=Juez([[1,0,0],[2,0,1],[3,0,2]],'d');es(j.pulsa(1.03,0).r===3,'toque a 30 ms: perfecto');es(j.pulsa(2.09,1).r===2,'a 90 ms: bien');es(j.pulsa(3.14,2).r===1,'a 140 ms: vale');
j=Juez([[1,0,0]],'d');es(j.pulsa(1.2,0).r===-1,'a 200 ms: fuera');j.hasta(2);es(j.datos().malos===1&&j.datos().extras===1,'nota perdida y toque de más cuentan como fallos');
j=Juez([[1,0,0]],'f');j.pulsa(.3,2);es(j.datos().fallos===0,'en fácil no se castiga tocar de más');
j=Juez([[1,1,0]],'d');j.pulsa(1.01,0);es(j.N[0].r===null,'doble: con una mano aún no vale');j.pulsa(1.06,2);es(j.N[0].r===2,'doble: cuenta la peor de las dos');
j=Juez([[1,1,0]],'d');j.pulsa(1,0);j.hasta(2);es(j.N[0].r===0,'doble con una sola mano: fallo');
const L=(f,t)=>{const j=Juez([[1,2,0,1]],'d');j.pulsa(1,0);if(f)j.suelta(t,0);j.hasta(3);return j.N[0].r};es(L(1,2)===3,'nota larga entera');es(L(0)===3,'larga sin soltar');es(L(1,1.6)===2,'larga soltada antes: baja');es(L(1,1.2)===0,'larga soltada enseguida: fallo');
j=Juez([[1,3,1,1,4]],'d');[1,1.2,1.4,1.6,1.8].forEach((t,i)=>j.pulsa(t,i%3));es(j.N[0].r===3&&!j.datos().extras,'ráfaga con cualquier dedo');j=Juez([[1,3,1,1,4]],'d');j.pulsa(1.1,0);j.pulsa(1.2,0);j.hasta(3);es(j.N[0].r===1,'ráfaga a medias');
j=Juez([[1,0,0]],'d');es(j.pulsa(1,1,0).r===3,'dedo justo en la raya: vale la zona de al lado');
/* la misma partida con retardos de 20, 80 y 200 ms, con picos de medio segundo, y la tele avanzando a 60 imágenes por segundo */
const fs=require('fs');for(const niv of ['f','d','x']){const N=JSON.parse(fs.readFileSync(__dirname+'/../juegos/ritmo/canciones/orbita.json')).n[niv],E=[];let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
 N.forEach(n=>{if(r()<.07)return;const t=n[0]+(r()-.5)*.24;if(n[1]===3){for(let i=0;i<n[4];i++)E.push([n[0]+n[3]*i/n[4],1,i%2*2]);return}(n[1]===1?[0,2]:[n[2]]).forEach(z=>{E.push([t,1,z]);E.push([n[1]===2?n[0]+n[3]*r()*1.2:t+.05,0,z])});if(r()<.05)E.push([t+.3,1,1])});E.sort((a,b)=>a[0]-b[0]);
 const R=[0,.02,.08,.2,'picos'].map(d=>{const j=Juez(N,niv);let q=0,i=0;const C=E.map(e=>{q=Math.max(q,e[0]+(d==='picos'?(r()<.03?.5:.03):d*(.6+.8*r())));return[q,e]});for(let t=0;t<80;t+=1/60){while(i<C.length&&C[i][0]<=t){const e=C[i++][1];e[1]?j.pulsa(e[0],e[2]):j.suelta(e[0],e[2])}j.hasta(t-.32)}const o=j.datos();return JSON.stringify([o.perf,o.bien,o.vale,o.malos,o.extras,o.mejor])});
 es(R.every(x=>x===R[0]),'nivel '+niv+': mismo resultado con 0, 20, 80 y 200 ms y con cortes de medio segundo',R[0])}
for(const c of ['barrio','cumbia','orbita','campanas']){const m=JSON.parse(fs.readFileSync(__dirname+'/../juegos/ritmo/canciones/'+c+'.json'));const q=Object.keys(m.n).map(k=>m.n[k].length);let mal=0;for(const k in m.n){const N=m.n[k];N.forEach((n,i)=>{if(i){const a=N[i-1];if(n[0]<a[0]+(a[1]>1?a[3]:0))mal++;if(n[0]-a[0]<.3&&a[1]===0&&n[1]===0&&n[2]===a[2])mal++}})}es(q[0]<q[1]&&q[1]<q[2]&&q[2]<q[3]&&!mal,c+': cada nivel más difícil, nunca tres dedos ni repetir dedo rápido',q.join('<'))}
total();
