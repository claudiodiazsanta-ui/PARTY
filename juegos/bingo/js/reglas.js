/* Reglas del bingo, sin pantallas: sorteo, cartones, línea, bingo y dinero. Las usan la tele, el móvil y las pruebas */
(function(G){
const CR=typeof crypto!=='undefined'&&crypto.getRandomValues?crypto:typeof require==='function'?require('crypto').webcrypto:null,bolsa=CR?new Uint32Array(64):null;let bi=64;
/* número al azar de 0 a k-1 sin favoritos: se descartan los valores que sobrarían al repartir */
function azar(k){if(!CR)return Math.random()*k|0;const t=4294967296-4294967296%k;for(;;){if(bi>=64){CR.getRandomValues(bolsa);bi=0}const x=bolsa[bi++];if(x<t)return x%k}}
const baraja=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=azar(i+1),x=a[i];a[i]=a[j];a[j]=x}return a};
/* saca una bola de las que quedan en el bombo; 0 si no queda ninguna */
function saca(N,sac){const q=[],ya={};sac.forEach(n=>ya[n]=1);for(let i=1;i<=N;i++)if(!ya[i])q.push(i);return q.length?q[azar(q.length)]:0}
/* formato del cartón: 75 es el americano (5×5 con el centro libre); el resto, el español: 3 filas y una columna por decena */
function forma(N){if(N===75)return{fil:5,col:5,por:5,tot:24,us:true};const c=Math.ceil(N/10),por={3:2,4:2,5:3,6:3,7:4,8:4,9:5}[c]||Math.max(1,Math.round(c*5/9));return{fil:3,col:c,por,tot:por*3,us:false}}
function colDe(N,n){return N===75?Math.floor((n-1)/15):Math.min(Math.floor(n/10),forma(N).col-1)}
function enCol(N,c){const L=[];for(let n=1;n<=N;n++)if(colDe(N,n)===c)L.push(n);return L}
const letra=n=>'BINGO'[Math.floor((n-1)/15)]||'';
/* cartón al azar: 90 bolas = 3 filas de 5 números. El reglamento español deja 1, 2 o 3 por decena y ninguna vacía.
   Casi siempre salen de 1 y 2; uno de cada cuatro lleva una columna de 3, nunca más de una. dosMax: nunca 3 */
function carton(N,dosMax){
 const F=forma(N);if(F.us){const C=[0,1,2,3,4].map(c=>baraja(enCol(75,c)).slice(0,5));return[0,1,2,3,4].map(f=>[0,1,2,3,4].map(c=>f===2&&c===2?0:C[c][f]))}
 const so=F.tot-F.col,tres=!dosMax&&so>=2&&azar(4)===0?1:0,dos=so-2*tres;let M;
 for(;;){const cu=baraja(Array.from({length:F.col},(_,i)=>i<tres?3:i<tres+dos?2:1)),s=[0,0,0];if(cu.some((k,c)=>k===3&&enCol(N,c).length<3))continue;M=cu.map(k=>{const r=baraja([0,1,2]).slice(0,k);r.forEach(x=>s[x]++);return r});if(s.every(x=>x===F.por))break}
 const f=[0,1,2].map(()=>Array(F.col).fill(0));M.forEach((r,c)=>{const n=baraja(enCol(N,c)).slice(0,r.length).sort((a,b)=>a-b);r.sort().forEach((x,i)=>f[x][c]=n[i])});return f;
}
const nums=f=>{const L=[];f.forEach(r=>r.forEach(n=>{if(n>0)L.push(n)}));return L},clave=f=>nums(f).sort((a,b)=>a-b).join('.');
/* cartón que no esté ya en la lista de claves usadas */
function cartonNuevo(N,usadas,dosMax){let f;for(let i=0;i<500;i++){f=carton(N,dosMax);if(!usadas||usadas.indexOf(clave(f))<0)return f}return f}
/* de una lista de filas con sus números sueltos a la cuadrícula ordenada; null si no cabe */
function monta(N,filas){const F=forma(N);if(F.us)return null;return filas.map(r=>{const o=Array(F.col).fill(0);r.forEach(n=>{const c=colDe(N,n);if(o[c])o.mal=1;o[c]=n});return o})}
/* qué le pasa a un cartón copiado de papel: lista de errores en palabras (vacía si está bien) */
function revisa(N,f){const F=forma(N),E=[],v={},L=nums(f);if(!Array.isArray(f)||f.length!==F.fil||f.some(r=>!Array.isArray(r)||r.length!==F.col||r.some(n=>typeof n!=='number'||n!==Math.floor(n)||n<0||n>N)))return['El cartón no tiene la forma correcta'];
 L.forEach(n=>{if(v[n])E.push('El '+n+' está repetido');v[n]=1});
 f.forEach((r,i)=>{const k=r.filter(n=>n>0).length,q=F.us&&i===2?4:F.por;if(k!==q)E.push('La fila '+(i+1)+' tiene '+k+(k===1?' número':' números')+' y deben ser '+q);r.forEach((n,c)=>{if(n&&colDe(N,n)!==c)E.push('El '+n+' no va en esa columna')})});
 if(!F.us)for(let c=0;c<F.col;c++){const q=f.map(r=>r[c]).filter(Boolean);for(let i=1;i<q.length;i++)if(q[i]<q[i-1]){E.push('En la columna de los '+(c?c+'0':'unos')+' los números no van de menor a mayor');break}}
 return E}
/* todas las líneas posibles de un cartón. libre: también columnas y diagonales (solo en el de 75) */
function lineasDe(f,libre){const L=f.map((r,i)=>({n:'fila '+(i+1),q:r.filter(Boolean)}));if(libre&&f.length===5){for(let c=0;c<5;c++)L.push({n:'columna '+'BINGO'[c],q:f.map(r=>r[c]).filter(Boolean)});L.push({n:'diagonal',q:f.map((r,i)=>r[i]).filter(Boolean)},{n:'diagonal',q:f.map((r,i)=>r[4-i]).filter(Boolean)})}return L}
/* comprueba un premio en un cartón con las bolas que han salido. Devuelve si está y qué falta para tenerlo */
function mira(f,sac,pre,libre){const S={};sac.forEach(n=>S[n]=1);const fal=q=>q.filter(n=>!S[n]);
 if(pre==='bingo'||pre==='segundo'||pre==='extra'){const q=fal(nums(f));return{ok:!q.length,faltan:q,de:'cartón completo',n:nums(f)}}
 const L=lineasDe(f,libre).map(l=>({l,q:fal(l.q)})).sort((a,b)=>a.q.length-b.q.length),k=pre==='doble'?2:1,T=L.slice(0,k),q=[];T.forEach(x=>x.q.forEach(n=>{if(q.indexOf(n)<0)q.push(n)}));
 return{ok:!q.length,faltan:q,de:T.map(x=>x.l.n).join(' y '),n:T.reduce((s,x)=>s.concat(x.l.q),[])}}
/* ---------- premios y dinero, siempre en céntimos enteros ---------- */
const PRE={linea:{n:'Línea',i:'➖',g:'línea'},doble:{n:'Dos líneas',i:'🟰',g:'dos líneas'},bingo:{n:'Bingo',i:'🏆',g:'bingo'},segundo:{n:'Segundo bingo',i:'🥈',g:'segundo bingo'},extra:{n:'Otro bingo',i:'🎉',g:'bingo'}};
/* En las salas españolas la línea se llevaba un 8 % y el bingo un 55 % de lo recaudado: 13 y 87 de cada 100 repartidos. Redondeado, 15 y 85 */
const PCT={linea:15,doble:15,bingo:85,segundo:10};
const porciento=L=>{const o={};let q=100;L.forEach(k=>{if(k!=='bingo'){o[k]=PCT[k];q-=PCT[k]}});o.bingo=q;return o};
/* cada premio se redondea a 5 céntimos para pagarlo con monedas normales; el bingo se lleva justo lo que queda: nunca falta ni sobra nada */
function reparte(bote,L,pc){const o={};let q=bote;L.forEach(k=>{if(k==='bingo')return;const x=Math.min(q,Math.floor(bote*(pc[k]||0)/500)*5);o[k]=x;q-=x});o.bingo=q;return o}
/* entre varios ganadores: los céntimos sueltos van de uno en uno a los primeros */
function parte(t,n){const b=Math.floor(t/n),r=t-b*n;return Array.from({length:n},(_,i)=>b+(i<r?1:0))}
const euros=c=>{const s=c<0?'-':'';c=Math.abs(c);return s+Math.floor(c/100)+','+String(c%100).padStart(2,'0')+' €'};
const R={azar,baraja,saca,forma,colDe,enCol,letra,carton,cartonNuevo,nums,clave,monta,revisa,lineasDe,mira,PRE,porciento,reparte,parte,euros};
if(typeof module!=='undefined')module.exports=R;else G.REGLAS=R;
})(typeof window!=='undefined'?window:this);
