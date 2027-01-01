/* Mapa: convierte los golpes de una canción en las notas de cada nivel.
   golpe: {t, f fuerza 0-1, p grave→agudo 0-1, s segundos que se mantiene, h cuánto destaca esa nota mantenida, w varios instrumentos a la vez 0-1}
   Todo cae en la rejilla del compás: pulso, medio pulso, cuarto o tresillo. Se reparte compás a compás, según lo intenso que suene cada tramo */
(function(g){
/* rit: notas por segundo que se buscan · g: separación mínima · sub: partes del pulso que se usan · lar: parte de la canción con notas largas · jk: rapidez máxima con el mismo dedo */
const NIV={f:{rit:1.2,g:.44,sub:2,dob:.05,lar:.16,jk:.44},m:{rit:2.1,g:.29,sub:2,dob:.08,lar:.17,jk:.31},d:{rit:3.1,g:.185,sub:4,dob:.11,lar:.16,jk:.31},x:{rit:4.4,g:.115,sub:4,dob:.13,lar:.13,jk:.31}};
const red=(v,a,b)=>v<a?a:v>b?b:v;
/* rejilla: cada pulso partido en 4 (y en 3 donde la música va a tresillos). peso: lo importante que es ese sitio del compás */
function rejilla(beats,unos,M,O,dur){
 const U={};unos.forEach(i=>U[i]=1);const R=[];let c=-1,pos=0,o=0;
 for(let i=0;i<beats.length;i++){const a=beats[i],L=i+1<beats.length?beats[i+1]-a:a-beats[i-1];if(U[i]){c++;pos=0}else pos++;
  while(o<O.length&&O[o].t<a-.03)o++;let tr=0,cu=0;for(let j=o;j<O.length&&O[j].t<a+L-.03;j++){const u=(O[j].t-a)/L;[1/3,2/3].forEach(x=>{if(Math.abs(u-x)*L<.03)tr+=O[j].f});[.25,.5,.75].forEach(x=>{if(Math.abs(u-x)*L<.03)cu+=O[j].f})}
  const W=pos===0?1:M===4&&pos===2?.86:.76;
  (L>.4&&tr>cu*1.3&&tr>.3?[[0,W,1],[1/3,.3,3],[2/3,.45,3]]:[[0,W,1],[.25,.18,4],[.5,.5,2],[.75,.22,4]]).forEach(([u,w,s])=>{const t=a+L*u;if(t<dur-.15)R.push({t,w,s,c,i,uno:u===0&&pos===0,L})})}
 return R;
}
function montar(O,beats,dur,act,x){
 x=x||{};O=O.slice().sort((a,b)=>a.t-b.t).filter(o=>o.t>.4&&o.t<dur-.25);
 O.forEach((o,i)=>{const v=O.slice(Math.max(0,i-14),i+15).map(q=>q.p).sort((a,b)=>a-b),k=v.filter(q=>q<o.p).length+v.filter(q=>q===o.p).length/2;o.z=k/v.length<.38?0:k/v.length>.64?2:1});
 if(beats.length<4){const P=O.filter(o=>o.f>.3).map(o=>o.t);beats=P.filter((t,i)=>!i||t-P[i-1]>.3)}
 if(beats.length<4)return{f:[],m:[],d:[],x:[],av:[],fin:dur};
 const M=x.M||4,unos=x.unos&&x.unos.length?x.unos:beats.map((_,i)=>i).filter(i=>i%4===0);
 /* de la primera a la última cosa que suena */
 const suena=t=>!act||act[red(Math.floor(t*4),0,act.length-1)];let ini=0,fin=dur;if(act&&act.some(v=>v)){ini=act.indexOf(1)/4;fin=Math.min(dur,(act.lastIndexOf(1)+1)/4)}ini=Math.max(.5,ini-.1);
 /* silencio de verdad: más de dos pulsos seguidos sin nada */
 const calla=(t,L)=>{for(let u=t-L;u<=t+L;u+=.25)if(suena(u))return false;return true};
 /* cada golpe se engancha a su sitio de la rejilla; lo que no encaja no da nota */
 const R=rejilla(beats,unos,M,O,dur).filter(r=>r.t>=ini&&r.t<=fin-.1&&!calla(r.t,r.L));let j=0;
 R.forEach(r=>{while(j<O.length-1&&O[j+1].t<=r.t)j++;let b=null,bd=Math.min(.05,r.L*.1);for(let k=Math.max(0,j-2);k<Math.min(O.length,j+4);k++){const d=Math.abs(O[k].t-r.t);if(d<bd){bd=d;b=O[k]}}r.o=b;/* golpe flojo y algo corrido: se queda a medio camino de la rejilla */r.T=b?bd>.02&&b.f<.55?(b.t+r.t)/2:b.t:r.t;r.v=b?.35+.65*b.f:0});
 /* compases y lo intenso que es cada uno (volumen y golpes), suavizado: de ahí salen las partes de la canción */
 const C=[];R.forEach(r=>{const q=C[C.length-1];if(!q||q.c!==r.c||q.R.length>=32)C.push({c:r.c,R:[r],t:r.t});else q.R.push(r)});
 C.forEach((q,i)=>{q.fin=i+1<C.length?C[i+1].t:Math.min(fin,q.R[q.R.length-1].t+.3);const d=Math.max(.3,q.fin-q.t);let e=0,n=0;for(let t=q.t;t<q.fin;t+=.25){e+=x.en?x.en[red(Math.floor(t*4),0,x.en.length-1)]:1;n++}q.d=d;q.e=(n?e/n:0)+.12*q.R.reduce((s,r)=>s+(r.o?r.o.f:0),0)/d});
 const su=C.map((_,i)=>{const w=C.slice(Math.max(0,i-1),i+3);return w.reduce((s,q)=>s+q.e,0)/w.length}),so=su.slice().sort((a,b)=>a-b),q1=so[Math.floor(so.length*.1)],q9=so[Math.floor(so.length*.9)]||1;
 C.forEach((q,i)=>q.I=red((su[i]-q1)/(q9-q1+1e-6),0,1));
 /* avisos: cuando la canción se viene arriba */
 const av=[];for(let i=2;i<C.length-3;i++){const a=(C[i-1].I+C[i-2].I)/2,b=(C[i].I+C[i+1].I+(C[i+2]||C[i]).I)/3;if(b-a>.27&&C[i].t>8&&C[i].t<fin-12&&(!av.length||C[i].t-av[av.length-1]>22))av.push(+C[i].t.toFixed(3))}
 const out={av,fin:+fin.toFixed(2)};
 for(const k in NIV){
  const c=NIV[k],N=[],oc=[],libre=t=>oc.every(q=>t<q[0]||t>q[1]);
  /* notas largas: voz, guitarra o bajo que se quedan sonando. Acaban en un pulso o medio pulso */
  const H=R.filter(r=>r.o&&r.s<=2&&r.o.s>=Math.max(.5,r.L*1.15)&&r.o.h>3.2&&r.T<fin-.8).map(r=>{
    let f=null;const mx=Math.min(4,r.o.s+.12);R.forEach(q=>{if(q.s<=2&&q.t>r.t+.48&&q.t-r.t<=mx)f=q});return f?{r,d:f.t-r.T,v:Math.min(2.2,f.t-r.T)*(.5+r.o.f)*Math.min(8,r.o.h)*(r.s===1?1.25:1)}:null}).filter(Boolean).sort((a,b)=>b.v-a.v);
  let cupo=c.lar*(fin-ini);const aire=Math.max(c.g,.28);
  H.forEach(h=>{const a=h.r.T,z=a+h.d;if(cupo<=0||!oc.every(q=>z+aire*1.6<q[0]||a>q[1]+aire*1.6))return;/* que no se junten más de tres seguidas */
   const ce=oc.filter(q=>Math.abs(q[0]-a)<9).length;if(ce>=3)return;oc.push([a-aire*.98,z+aire*.98]);cupo-=h.d;N.push([a,2,h.r.o.z,h.d-.04])});
  /* toques, compás a compás: los sitios fuertes primero y, entre ellos, donde de verdad suena algo */
  const T=[];C.forEach(q=>{const u=(q.t-ini)/(fin-ini),I=red((k==='m'?.8:.72)+.4*q.I+.16*u,.7,1.28);let n=Math.max(1,Math.round(c.rit*I*q.d));
   q.R.filter(r=>r.s<=c.sub||r.s===3&&(r.o||k!=='f')).map(r=>({r,v:r.w*(k==='x'?.6:k==='d'?.75:1)+r.v*(k==='f'?.55:.8)+(r.o&&r.o.w>.4?.08:0)-(r.o||r.s===1?0:.35)})).sort((a,b)=>b.v-a.v||a.r.t-b.r.t).forEach(({r,v})=>{
    if(n<=0||v<.3&&k!=='x'||!r.o&&r.s>2||!libre(r.T))return;for(let i=T.length-1;i>=0&&i>T.length-40;i--)if(Math.abs(T[i].T-r.T)<c.g)return;T.push(r);n--})});
  T.sort((a,b)=>a.T-b.T);
  /* nunca un hueco: si pasa más de lo debido sin nota, entra el pulso que toque */
  const hu={f:1.45,m:.95,d:.8,x:.62}[k];R.forEach(r=>{if(r.s>1&&!(r.s===2&&k!=='f')||!libre(r.T))return;let a=-9,z=1e9;for(const q of T){if(q.T<=r.T&&q.T>a)a=q.T;if(q.T>r.T&&q.T<z)z=q.T}oc.forEach(q=>{if(q[1]<=r.T&&q[1]-aire>a)a=q[1]-aire;if(q[0]>r.T&&q[0]+aire<z)z=q[0]+aire});if(Math.min(z,fin)-Math.max(a,ini-.5)>hu&&r.T-a>=c.g&&z-r.T>=c.g)T.push(r)});
  T.sort((a,b)=>a.T-b.T);
  /* dobles: en golpes fuertes del compás, con tiempo para colocarse */
  const dob=new Set(T.filter((r,i)=>r.o&&r.s===1&&r.w>.8&&r.T-(i?T[i-1].T:-9)>.36&&(i+1<T.length?T[i+1].T:1e9)-r.T>.36&&r.T>ini+(k==='f'?25:10)).sort((a,b)=>(b.o.w+b.o.f+(b.uno?.5:0))-(a.o.w+a.o.f+(a.uno?.5:0))).slice(0,Math.round(T.length*c.dob)));
  /* columnas: siguen los graves y agudos. Golpes iguales seguidos van a la misma (pim, pim, pim); los rápidos, una mano y la otra */
  let p=null,se=0,pr=null;T.forEach((r,i)=>{const gp=i?r.T-T[i-1].T:9;
   if(dob.has(r)){N.push([r.T,1,0]);p=null;se=0;pr=null;return}
   let z=r.o?r.o.z:p===null?1:p===1?2:p===2?0:1;const ig=p!==null&&r.o&&pr!==null&&Math.abs(r.o.p-pr)<.055;
   if(k==='f'&&z===1&&r.T<ini+20)z=p===0?2:0;
   if(p!==null&&gp<c.jk&&(z===p||z===1&&gp<.24))z=p===0?2:p===2?0:(i%2?2:0);
   else if(ig&&gp>=c.jk&&gp<1&&se<4)z=p;else if(z===p&&se>=(gp<1?3:2))z=p===0?1:p===2?1:(i%2?2:0);
   se=z===p?se+1:1;N.push([r.T,0,z]);p=z;pr=r.o?r.o.p:null});
  out[k]=N.sort((a,b)=>a[0]-b[0]).map(n=>{const a=[+n[0].toFixed(3),n[1],n[2]];if(n[1]>1)a.push(+n[3].toFixed(3));return a});
 }
 return out;
}
/* comprobación: qué parte de las notas cae justo sobre un golpe real de la música */
const cuadra=(n,O)=>{let c=0,T=0;n.m.forEach(x=>{T++;if(O.some(o=>Math.abs(o.t-x[0])<.012))c++});return T?Math.round(100*c/T):0};
/* solo las notas, para guardar */
const solo=n=>({f:n.f,m:n.m,d:n.d,x:n.x});
g.Mapa={montar,cuadra,solo};if(typeof module!=='undefined')module.exports={montar,cuadra,solo};
})(typeof self!=='undefined'?self:globalThis);
