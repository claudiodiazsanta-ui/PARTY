/* Mapa: convierte los golpes de una canción en las notas de cada nivel.
   golpe: {t, f fuerza 0-1, p grave→agudo 0-1, s segundos que se mantiene, w varios instrumentos a la vez 0-1} */
(function(g){
const NIV={f:{g:.84,peso:.72,min:.34,dob:.05,largo:.9,rit:2.4,cen:.25},m:{g:.5,peso:.6,min:.26,dob:.09,largo:.75,rit:3.3,cen:.08},d:{g:.29,peso:.5,min:.18,dob:.13,largo:.65,rit:4.3,cen:0},x:{g:.165,peso:.42,min:.1,dob:.16,largo:.6,rit:0,cen:0}};
function metrica(O,beats){
 if(beats.length<4){O.forEach(o=>o.m=.3);return}
 let j=0;const sum=[0,0,0,0];
 O.forEach(o=>{while(j<beats.length-2&&beats[j+1]<=o.t)j++;const a=beats[j],L=(beats[j+1]-a)||.5,ph=(o.t-a)/L;
  let best=.1;[[0,1],[1,1],[.5,.62],[.25,.34],[.75,.34]].forEach(([p,v])=>{if(Math.abs(ph-p)*L<.045&&v>best)best=v});
  o.m=best;o.b=Math.round((o.t-beats[0])/((beats[beats.length-1]-beats[0])/(beats.length-1)));if(best===1)sum[((o.b%4)+4)%4]+=o.f});
 const d=sum.indexOf(Math.max(...sum));O.forEach(o=>{if(o.m===1&&((o.b%4)+4)%4===d)o.m=1.15});
}
/* ráfagas: muchos golpes rápidos seguidos que destacan (no un plato que suena toda la canción) */
function rafagas(O){
 const R=[];let i=0;
 while(i<O.length){let j=i;while(j+1<O.length&&O[j+1].t-O[j].t<=.205)j++;const d=O[j].t-O[i].t,n=j-i+1;
  if(n>=5&&d>=.6&&d<=3.2){const f=O.slice(i,j+1).reduce((s,o)=>s+o.f,0)/n;if(f>.35&&(!R.length||O[i].t-R[R.length-1].t>9))R.push({t:O[i].t,d,n,i,j})}
  i=j+1}
 return R;
}
/* huecos largos con música pero sin golpes claros (voz, cuerdas): se rellenan con el compás para que nadie se quede mirando */
function rellena(N,k,O,beats,dur,act){
 const mx={f:5,m:3.6,d:2.8,x:2.2}[k],paso={f:1.15,m:.8,d:.52,x:.42}[k],suena=t=>act[Math.min(act.length-1,Math.floor(t*4))],L=N.slice().sort((a,b)=>a[0]-b[0]);let fin=Math.min(1.5,dur),out=[],z=0;
 L.concat([[dur-.6,0,0]]).forEach(n=>{if(n[0]-fin>mx){let u=fin;beats.forEach(b=>{if(b<fin+.45||b>n[0]-.45||b-u<paso*.93||!suena(b))return;let t=b,d=.07;O.forEach(o=>{if(Math.abs(o.t-b)<d){d=Math.abs(o.t-b);t=o.t}});if(t-u<paso*.85)return;out.push([t,0,z=z===0?2:z===2&&k!=='f'?1:0]);u=t})}fin=Math.max(fin,n[0]+(n[3]||0))});
 return N.concat(out);
}
function montar(O,beats,dur,act){
 O=O.slice().sort((a,b)=>a.t-b.t).filter(o=>o.t>.8&&o.t<dur-.3);metrica(O,beats);
 O.forEach((o,i)=>{const v=O.slice(Math.max(0,i-14),i+15).map(x=>x.p).sort((a,b)=>a-b);const k=v.filter(x=>x<o.p).length+v.filter(x=>x===o.p).length/2;o.z=k/v.length<.38?0:k/v.length>.64?2:1});
 if(beats.length<4&&O.length>3){const P=O.filter(o=>o.f>.3).map(o=>o.t);beats=P.filter((t,i)=>!i||t-P[i-1]>.3)}
 const RAF=rafagas(O),out={};
 for(const k in NIV){
  const c=NIV[k],ocup=[],N=[];
  const libre=(a,b)=>ocup.every(q=>b<q[0]||a>q[1]);
  if(c.rit)RAF.forEach(r=>{const d=Math.max(.7,r.d);ocup.push([r.t-.45,r.t+d+.45]);N.push([r.t,3,1,d,Math.max(3,Math.min(r.n,Math.round(d*c.rit)))])});
  /* notas largas */
  let ult=-9;O.forEach(o=>{if(o.s>=c.largo&&o.f>.3&&o.t-ult>(k==='f'?5:3.5)){const d=Math.min(o.s,3.2);if(o.t+d<dur-.2&&libre(o.t-.3,o.t+d+.3)){ocup.push([o.t-c.g*.9,o.t+d+Math.max(.28,c.g*.6)]);N.push([o.t,2,o.z,d]);ult=o.t+d}}});
  /* toques: primero los golpes más claros, dejando hueco entre ellos. Empieza suave y va a más */
  const T=[];O.map(o=>({o,v:o.f*(1-c.peso)+Math.min(1,o.m)*c.peso+(o.m>1?.08:0)})).filter(x=>x.v>=c.min).sort((a,b)=>b.v-a.v||a.o.t-b.o.t).forEach(({o})=>{
   const u=o.t/dur,gap=c.g*(u<.5?1.55-1.1*u:u>.75?.94:1)*.96;
   if(libre(o.t,o.t)&&T.every(x=>Math.abs(x.t-o.t)>=gap))T.push(o)});
  T.sort((a,b)=>a.t-b.t);
  const dob=new Set(T.filter((o,i)=>o.w>.3&&o.t>dur*(k==='f'?.45:.2)&&o.t-(i?T[i-1].t:-9)>.38&&(i+1<T.length?T[i+1].t:1e9)-o.t>.38).sort((a,b)=>b.w*b.f-a.w*a.f).slice(0,Math.round(T.length*c.dob)));
  let p=null,pp=null;T.forEach((o,i)=>{
   if(dob.has(o)){N.push([o.t,1,0]);pp=p=null;return}
   let z=o.z;const gp=i?o.t-T[i-1].t:9;
   if(o.t<dur*c.cen&&z===1)z=p===0?2:0;                       /* al principio solo izquierda y derecha */
   if(gp<.3&&p!==null&&(z===p||z===1))z=p===0?2:0;             /* rápido: una mano y la otra, que es lo cómodo */
   else if(z===p&&p===pp&&gp<1.5)z=z===0?2:0;
   N.push([o.t,0,z]);pp=p;p=z});
  out[k]=(act?rellena(N,k,O,beats,dur,act):N).sort((a,b)=>a[0]-b[0]).map(n=>{const a=[+n[0].toFixed(3),n[1],n[2]];if(n[1]>1)a.push(+n[3].toFixed(3));if(n[1]===3)a.push(n[4]);return a});
 }
 return out;
}
/* comprobación: qué parte de las notas cae justo sobre un golpe real de la música */
const cuadra=(n,O)=>{let c=0,T=0;n.m.forEach(x=>{T++;if(O.some(o=>Math.abs(o.t-x[0])<.012))c++});return T?Math.round(100*c/T):0};
g.Mapa={montar,cuadra};if(typeof module!=='undefined')module.exports={montar,cuadra};
})(typeof self!=='undefined'?self:globalThis);
