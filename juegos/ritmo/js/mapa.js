/* Mapa: convierte los golpes de una canción en las notas de cada nivel.
   golpe: {t, f fuerza 0-1, p grave→agudo 0-1, s segundos que se mantiene, h cuánto destaca esa nota mantenida, w varios instrumentos a la vez 0-1}
   Todo cae en la rejilla del compás: pulso, medio pulso, cuarto o tresillo. Se reparte compás a compás, según lo intenso que suene cada tramo */
(function(g){
/* rit: notas por segundo que se buscan · g: separación mínima · sub: partes del pulso que se usan · jk: rapidez máxima con el mismo dedo */
const NIV={f:{rit:1.2,g:.44,sub:2,dob:.05,jk:.44},m:{rit:2.1,g:.29,sub:2,dob:.08,jk:.31},d:{rit:3.1,g:.185,sub:4,dob:.11,jk:.31},x:{rit:4.4,g:.115,sub:4,dob:.13,jk:.31}};
const red=(v,a,b)=>v<a?a:v>b?b:v;
/* rejilla: cada pulso partido en 4 (y en 3 donde la música va a tresillos). peso: lo importante que es ese sitio del compás */
function rejilla(beats,unos,M,O,dur){
 const U={};unos.forEach(i=>U[i]=1);const R=[];let c=-1,pos=0,o=0;
 for(let i=0;i<beats.length;i++){const a=beats[i],L=i+1<beats.length?beats[i+1]-a:a-beats[i-1];if(U[i]){c++;pos=0}else pos++;
  while(o<O.length&&O[o].t<a-.03)o++;let tr=0,cu=0;for(let j=o;j<O.length&&O[j].t<a+L-.03;j++){const u=(O[j].t-a)/L;[1/3,2/3].forEach(x=>{if(Math.abs(u-x)*L<.03)tr+=O[j].f});[.25,.5,.75].forEach(x=>{if(Math.abs(u-x)*L<.03)cu+=O[j].f})}
  const W=pos===0?1:M===4&&pos===2?.86:.76;
  (L>.4&&tr>cu*1.3&&tr>.3?[[0,W,1],[1/3,.3,3],[2/3,.45,3]]:[[0,W,1],[.25,.18,4],[.5,.5,2],[.75,.22,4]]).forEach(([u,w,s])=>{const t=a+L*u;if(t<dur-.15)R.push({t,w,s,c,i,pos,uno:u===0&&pos===0,L,fi:i>0&&i+2<beats.length&&Math.abs(beats[i+1]-2*a+beats[i-1])<.006})})}
 return R;
}
/* Notas largas: solo donde la canción de verdad se queda en una nota.
   Voz: viene medida de la pista de voz separada (x.voz.l: [empieza, dura, tono, fuerza]); vale aunque la batería siga debajo.
   Instrumento: una nota que destaca mucho, dura más que el pulso y no tiene golpes encima. Si hay golpes, manda el ritmo */
function largas(R,O,x,fin){
 const V=x.voz&&Array.isArray(x.voz.l)?x.voz.l:null,S=x.voz&&x.voz.s||[],L=[],canta=(a,z)=>S.some(s=>s[0]<z-.15&&s[1]>a+.15),cerca=(t,s)=>{let b=null;for(const r of R)if(r.s<=s&&(!b||Math.abs(r.t-t)<Math.abs(b.t-t)))b=r;return b};
 if(V)V.forEach((v,i)=>{const r=cerca(v[0],4);if(!r||v[0]>fin-.8)return;const a=Math.abs(r.t-v[0])<=.07?r.T:v[0],e=cerca(v[0]+v[1],2),z=Math.abs(e.t-v[0]-v[1])<=.16?e.t:v[0]+v[1],d=Math.min(4.5,z-a);if(d<Math.max(.7,Math.min(1.1,r.L*1.15)))return;
  const w=V.slice(Math.max(0,i-5),i+6).map(q=>q[2]),k=(w.filter(q=>q<v[2]-.4).length+w.filter(q=>Math.abs(q-v[2])<=.4).length/2)/w.length;L.push({T:a,d,z:k<.38?0:k>.62?2:1,v:d*(.6+v[3])+2})});
 R.forEach(r=>{const o=r.o;if(!o||r.s>2||o.s<Math.max(.8,r.L*1.4)||o.h<5||r.T>fin-.8||canta(r.T,r.T+Math.min(4,o.s)))return;
  let f=null;R.forEach(q=>{if(q.s<=2&&q.t>r.t+.6&&q.t-r.t<=Math.min(4,o.s+.1))f=q});if(!f)return;const d=f.t-r.T;let g=0;O.forEach(q=>{if(q.t>r.T+.12&&q.t<f.t-.1)g+=q.f>.42?1:0});if(g/d>.8)return;L.push({T:r.T,d,z:o.z,v:d*(.4+o.f)})});
 return L.sort((a,b)=>b.v-a.v);
}
/* finales de frase: los «1» de compás en los que la voz acaba de callar. Ahí se puede terminar una canción recortada sin cortar a nadie */
function frases(beats,unos,S){if(!S||!S.length)return[];return unos.map(i=>beats[i]).filter((t,k,U)=>{const c=k?t-U[k-1]:2;let e=-9,n=1e9;for(const s of S){if(s[0]<t+.1&&s[1]>t+.3)return false;if(s[1]<=t+.3)e=Math.max(e,s[1]);else n=Math.min(n,s[0])}return t-e<c*1.3&&n-t>.12&&n-e>c*.45}).map(t=>+t.toFixed(3))}
function montar(O,beats,dur,act,x){
 x=x||{};O=O.slice().sort((a,b)=>a.t-b.t).filter(o=>o.t>.4&&o.t<dur-.25);
 O.forEach((o,i)=>{const v=O.slice(Math.max(0,i-14),i+15).map(q=>q.p).sort((a,b)=>a-b),k=v.filter(q=>q<o.p).length+v.filter(q=>q===o.p).length/2;o.z=k/v.length<.38?0:k/v.length>.64?2:1});
 if(beats.length<4){const P=O.filter(o=>o.f>.3).map(o=>o.t);beats=P.filter((t,i)=>!i||t-P[i-1]>.3)}
 if(beats.length<4)return{f:[],m:[],d:[],x:[],av:[],pa:[],fin:dur};
 const M=x.M||4,unos=x.unos&&x.unos.length?x.unos:beats.map((_,i)=>i).filter(i=>i%4===0);
 /* de la primera a la última cosa que suena */
 const suena=t=>!act||act[red(Math.floor(t*4),0,act.length-1)];let ini=0,fin=dur;if(act&&act.some(v=>v)){ini=act.indexOf(1)/4;fin=Math.min(dur,(act.lastIndexOf(1)+1)/4)}ini=Math.max(.5,ini-.1);
 /* silencio de verdad: más de dos pulsos seguidos sin nada */
 const calla=(t,L)=>{for(let u=t-L;u<=t+L;u+=.25)if(suena(u))return false;return true};
 /* cada golpe se engancha a su sitio de la rejilla; lo que no encaja no da nota */
 const R=rejilla(beats,unos,M,O,dur).filter(r=>r.t>=ini&&r.t<=fin-.1&&!calla(r.t,r.L));let j=0;
 R.forEach(r=>{while(j<O.length-1&&O[j+1].t<=r.t)j++;let b=null,bd=Math.min(.05,r.L*.1);for(let k=Math.max(0,j-2);k<Math.min(O.length,j+4);k++){const d=Math.abs(O[k].t-r.t);if(d<bd){bd=d;b=O[k]}}r.o=b;/* golpe flojo y algo corrido: se queda a medio camino de la rejilla */r.T=b?r.fi?r.t+(b.t-r.t)*.3:bd>.02&&b.f<.55?(b.t+r.t)/2:b.t:r.t;/* a velocidad fija manda el compás */r.v=b?.35+.65*b.f:0});
 /* compases y lo intenso que es cada uno (volumen y golpes), suavizado: de ahí salen las partes de la canción */
 const C=[];R.forEach(r=>{const q=C[C.length-1];if(!q||q.c!==r.c||q.R.length>=32)C.push({c:r.c,R:[r],t:r.t});else q.R.push(r)});
 C.forEach((q,i)=>{q.fin=i+1<C.length?C[i+1].t:Math.min(fin,q.R[q.R.length-1].t+.3);const d=Math.max(.3,q.fin-q.t);let e=0,n=0;for(let t=q.t;t<q.fin;t+=.25){e+=x.en?x.en[red(Math.floor(t*4),0,x.en.length-1)]:1;n++}q.d=d;q.e=(n?e/n:0)+.12*q.R.reduce((s,r)=>s+(r.o?r.o.f:0),0)/d});
 const su=C.map((_,i)=>{const w=C.slice(Math.max(0,i-1),i+3);return w.reduce((s,q)=>s+q.e,0)/w.length}),so=su.slice().sort((a,b)=>a-b),q1=so[Math.floor(so.length*.1)],q9=so[Math.floor(so.length*.9)]||1;
 C.forEach((q,i)=>q.I=red((su[i]-q1)/(q9-q1+1e-6),0,1));
 /* avisos: cuando la canción se viene arriba */
 const av=[];for(let i=2;i<C.length-3;i++){const a=(C[i-1].I+C[i-2].I)/2,b=(C[i].I+C[i+1].I+(C[i+2]||C[i]).I)/3;if(b-a>.27&&C[i].t>8&&C[i].t<fin-12&&(!av.length||C[i].t-av[av.length-1]>22))av.push(+C[i].t.toFixed(3))}
 const out={av,pa:frases(beats,unos,x.voz&&x.voz.s),fin:+fin.toFixed(2)},H=largas(R,O,x,fin);
 for(const k in NIV){
  const c=NIV[k],N=[],oc=[],libre=t=>oc.every(q=>t<q[0]||t>q[1]);
  const aire=Math.max(c.g,.28);H.forEach(h=>{const a=h.T,z=a+h.d;if(!oc.every(q=>z+aire*1.3<q[0]||a>q[1]+aire*1.3))return;oc.push([a-aire*.98,z+aire*.98]);N.push([a,2,h.z,h.d-.04]);
   /* en Difícil y Experto, mientras una mano mantiene, la otra sigue el pulso */
   if((k==='d'||k==='x')&&h.d>=1.1&&h.z!==1)R.forEach(r=>{if(r.s===1&&r.o&&r.T>a+.34&&r.T<z-.34)N.push([r.T,0,2-h.z])})});
  /* toques, compás a compás: los sitios fuertes primero y, entre ellos, donde de verdad suena algo */
  /* en Fácil, un dibujo que se repite: uno de cada compás, uno sí y uno no, «pum, pum-pum» o todos los pulsos. Se decide cada 4 compases, para que se sienta el ritmo */
  const dib=[];if(k==='f')C.forEach((q,i)=>{if(i%4){dib.push(dib[i-1]);return}const w=C.slice(i,i+4),u=(q.t-ini)/(fin-ini),n=c.rit*w.reduce((s,x)=>s+x.d*red(.72+.4*x.I+.16*u,.7,1.28),0)/w.length,L=q.R[0].L;dib.push(M===3?(n<1.9?[0]:[0,1,2]):n<1.3?[0]:n<2.55?[0,2]:n<3.3||L<.46?[0,2,3]:[0,1,2,3])});
  const T=[];C.forEach((q,qi)=>{const u=(q.t-ini)/(fin-ini),I=red((k==='m'?.8:.72)+.4*q.I+.16*u,.7,1.28);let n=Math.max(1,Math.round(c.rit*I*q.d));
   if(dib[qi]){q.R.forEach(r=>{if(r.s!==1||!dib[qi].includes(r.pos%M)||!libre(r.T))return;for(let i=T.length-1;i>=0&&i>T.length-9;i--)if(Math.abs(T[i].T-r.T)<c.g*.9)return;T.push(r)});return}
   q.R.filter(r=>r.s<=c.sub||r.s===3&&(r.o||k!=='f')).map(r=>({r,v:r.w*(k==='x'?.6:k==='d'?.75:1)+r.v*(k==='f'?.55:.8)+(r.o&&r.o.w>.4?.08:0)-(r.o||r.s===1?0:.35)})).sort((a,b)=>b.v-a.v||a.r.t-b.r.t).forEach(({r,v})=>{
    if(n<=0||v<.3&&k!=='x'||!r.o&&r.s>2||!libre(r.T))return;for(let i=T.length-1;i>=0&&i>T.length-40;i--)if(Math.abs(T[i].T-r.T)<c.g)return;T.push(r);n--})});
  T.sort((a,b)=>a.T-b.T);
  /* nunca un hueco: si pasa más de lo debido sin nota, entra el pulso que toque */
  const hu={f:1.15,m:.8,d:.66,x:.56}[k];R.forEach(r=>{if(r.s>1&&!(r.s===2&&k!=='f')||!libre(r.T))return;let a=-9,z=1e9;for(const q of T){if(q.T<=r.T&&q.T>a)a=q.T;if(q.T>r.T&&q.T<z)z=q.T}oc.forEach(q=>{if(q[1]<=r.T&&q[1]-aire>a)a=q[1]-aire;if(q[0]>r.T&&q[0]+aire<z)z=q[0]+aire});if(Math.min(z,fin)-Math.max(a,ini-.5)>hu&&r.T-a>=c.g&&z-r.T>=c.g)T.push(r)});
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
