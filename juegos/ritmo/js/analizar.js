/* Analizador: escucha una canción y encuentra sus golpes, su compás, las notas largas y lo que suena a la vez */
(function(g){
function fft(n){
 const c=new Float32Array(n/2),s=new Float32Array(n/2),rv=new Uint16Array(n);let b=Math.log2(n)|0;
 for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n);s[i]=Math.sin(2*Math.PI*i/n)}
 for(let i=0;i<n;i++){let r=0;for(let k=0;k<b;k++)if(i>>k&1)r|=1<<(b-1-k);rv[i]=r}
 return(re,im)=>{for(let i=0;i<n;i++){const j=rv[i];if(j>i){const t=re[i];re[i]=re[j];re[j]=t}}
  im.fill(0);
  for(let z=2;z<=n;z*=2){const h=z/2,st=n/z;for(let i=0;i<n;i+=z)for(let j=0,k=0;j<h;j++,k+=st){const a=i+j,d=a+h,x=re[d]*c[k]+im[d]*s[k],y=im[d]*c[k]-re[d]*s[k];re[d]=re[a]-x;im[d]=im[a]-y;re[a]+=x;im[a]+=y}}};
}
/* Compás: sigue el pulso aunque la canción cambie de velocidad y encuentra el «1» de cada compás */
const PAR={al:1.58,p:.19,cen:140,anc:.9,cam:264,wg:.24,wa:2.6,ve:8.7,z:7.6};
function compas(env,gr,act,F,HZ,q){
 q=Object.assign({},PAR,q);
 {/* a 50 por segundo basta: luego cada pulso se ajusta al golpe exacto */const h=a=>{const o=new Float32Array(F>>1);for(let i=0;i<o.length;i++)o[i]=Math.max(a[2*i],a[2*i+1]);return o};env=h(env);gr=h(gr);F=F>>1;HZ/=2}
 const nor=(a,w)=>{/* cada zona se mide con su propio volumen: una entrada suave cuenta igual que un estribillo */const M=Math.round(w*HZ),c=new Float64Array(F+1),d=new Float64Array(F+1);for(let f=0;f<F;f++){c[f+1]=c[f]+a[f];d[f+1]=d[f]+a[f]*a[f]}const o=new Float32Array(F);let gl=Math.sqrt(d[F]/F)||1;for(let f=0;f<F;f++){const x=Math.max(0,f-M),y=Math.min(F,f+M+1),n=y-x,m=(c[y]-c[x])/n,s=Math.sqrt(Math.max(0,(d[y]-d[x])/n-m*m));o[f]=Math.max(-1,Math.min(3.5,(a[f]-m)/(s+.12*gl)))}return o};
 const A=nor(env,4),G=nor(gr,4),N=new Float32Array(F);for(let f=1;f<F-1;f++){const k=i=>A[i]+q.wg*G[i];N[f]=Math.max(k(f),.75*k(f-1),.75*k(f+1))/(1+q.wg)}
 /* cuánto se repite el ritmo con cada separación, en ventanas de 8 s */
 const T0=Math.round(60/215*HZ),T1=Math.round(60/48*HZ),nT=T1-T0+1,PASO=Math.round(HZ),nV=Math.ceil(F/PASO),VT=Math.round(q.ve*HZ/2),tg=new Float32Array(nV*nT);
 const ML=Math.min(F,T1*4+2);
 for(let v=0;v<nV;v++){const c=v*PASO,a=Math.max(0,Math.min(F-2*VT,c-VT)),b=Math.min(F,Math.max(2*VT,c+VT)),ac=new Float32Array(ML);let e=1e-6;for(let f=a;f<b;f++)e+=N[f]*N[f];for(let l=T0;l<ML;l++){let s=0;for(let f=a;f+l<b;f+=1)s+=N[f]*N[f+l];ac[l]=s/e*(b-a)/Math.max((b-a)*.4,b-a-l)}
  const pk=(l,w)=>{let m=-1;l=Math.round(l);for(let i=l-w;i<=l+w;i++)if(i<ML&&ac[i]>m)m=ac[i];return m};
  let mx=-1e9,mn=1e9;for(let t=0;t<nT;t++){const l=T0+t,s=ac[l]+.6*pk(2*l,1)+.3*pk(3*l,2)*.5+.6*pk(4*l,2);tg[v*nT+t]=s;if(s>mx)mx=s;if(s<mn)mn=s}
  for(let t=0;t<nT;t++){const l=T0+t;tg[v*nT+t]=(tg[v*nT+t]-mn)/(mx-mn+1e-6)-q.anc*Math.pow(Math.log2(60*HZ/l/q.cen),2)}}
 /* camino de pulsos: cada uno elige su separación; cambiarla de golpe cuesta */
 const V=new Float32Array(F*nT),B=new Int16Array(F*nT).fill(-1),pot=new Float32Array(nT),ref=.5*HZ;for(let t=0;t<nT;t++)pot[t]=q.wa*Math.pow((T0+t)/ref,q.p);
 const cu=[];for(let t=0;t<nT;t++){const l=[];for(let u=Math.max(0,t-5);u<=Math.min(nT-1,t+5);u++){const r=Math.log((T0+u)/(T0+t));l.push([u,q.cam*r*r*(1)])}cu.push(l)}
 const MV=new Float32Array(F),MI=new Int16Array(F);
 for(let f=0;f<F;f++){const v=Math.min(nV-1,Math.round(f/PASO));let mb=-1e9,mi=0;for(let t=0;t<nT;t++){const l=T0+t,g=f-l;let b=0,bi=-1;if(g>=0){b=MV[g]-q.z;bi=MI[g];/* salto libre, caro */for(const[u,c]of cu[t]){const x=V[g*nT+u]-c;if(x>b){b=x;bi=u}}}
   const val=b+pot[t]*N[f]+q.al*tg[v*nT+t]*l/ref;V[f*nT+t]=val;B[f*nT+t]=bi;if(val>mb){mb=val;mi=t}}MV[f]=mb;MI[f]=mi}
 let bf=F-1;for(let f=Math.max(0,F-T1);f<F;f++)if(MV[f]>MV[bf])bf=f;const be=[];let t=MI[bf],f=bf;while(f>=0&&t>=0){be.unshift(f);const u=B[f*nT+t];f-=T0+t;t=u}
 return{be:be.map(f=>2*f),N,tg}}
/* deja un pulso parejo (ni al doble ni a la mitad por tramos) y busca el primer tiempo de cada compás de 4 (o de 3) */
function pareja(b,fz,HZ){
 if(b.length<12)return b;const sep=b=>{const d=b.slice(1).map((x,i)=>x-b[i]);return i=>{const v=d.slice(Math.max(0,i-5),i+6).sort((a,c)=>a-c);return v[v.length>>1]}};
 /* quita uno de cada dos donde «rap» diga que va al doble; en cada tramo se queda con la mitad que más suena */
 const quita=(b,rap)=>{const m=sep(b),o=[];let i=0;while(i<b.length){if(!rap(m(Math.min(i,b.length-2)))){o.push(b[i++]);continue}let z=i;while(z<b.length&&rap(m(Math.min(z,b.length-2))))z++;
   if(z-i<6){while(i<z)o.push(b[i++]);continue}const n=z-i,V=[0,0],B=[];for(let k=0;k<n;k++){const e=fz(b[i+k]),p=k%2,x=V[p]+e,y=V[1-p]-7+e;B.push([V[p]>=V[1-p]-7,0]);V[p]=x>=y?x:y}/* fase con memoria: cambiarla cuesta. Al salir del tramo, la mitad buena enlaza sin tropiezo con el pulso que sigue */const un=.45*Math.min(40,(V[0]+V[1])/2),T=2*m(Math.max(i,z-8)),en=p=>{const u=b[i+n-1-((n-1-p)%2+2)%2],g=b[z];return z>=b.length?0:Math.abs(g-u-T)<.3*T||Math.abs(g-u-.8*T)<.2*T?un:0};sa=p=>{if(!i||n>150)return 0;const g=b[i+p]-b[i-1],T=2*m(Math.min(z-1,i+8));return Math.abs(g-T)<.3*T?un:0};let p=V[0]+en(0)+sa(0)>=V[1]+en(1)+sa(1)?0:1;const q=[];for(let k=n-1;k>=0;k--){if(k%2===p)q.unshift(b[i+k]);if(k%2===p&&!B[k][0]){p=1-p}}q.forEach((t,k)=>{const a=o[o.length-1];if(a===undefined||t-a>.3*HZ*.9)o.push(t)});i=z}return o};
 b=quita(b,x=>x<.345*HZ);const d=b.slice(1).map((x,i)=>x-b[i]).sort((a,c)=>a-c),P=d[d.length>>1];b=quita(b,x=>x<.58*P);
 const m=sep(b),o=[b[0]];for(let i=0;i<b.length-1;i++){if(b[i+1]-b[i]>.66*HZ&&m(i)/P>1.75&&m(i)/P<2.3)o.push(Math.round((b[i]+b[i+1])/2));o.push(b[i+1])}
 return o}
function unos(b,x,q){
 q=Object.assign({wg:1,wc:.7,we:.3,ws:.5,cam:4},q);const n=b.length,K=64,S=x.S,F=x.F,mx=(a,f)=>{let m=0;for(let k=-4;k<=5;k++)if(f+k>=0&&f+k<F&&a[f+k]>m)m=a[f+k];return m};
 const sp=[];for(let i=0;i<n;i++){const a=b[i]+2,z=Math.min(F,i+1<n?b[i+1]-2:b[i]+30),v=new Float32Array(K);for(let f=a;f<z;f+=2)for(let k=3;k<K;k++)v[k]+=S[f*K+k];let s=0;for(let k=3;k<K;k++){v[k]=Math.sqrt(v[k]);s+=v[k]*v[k]}s=Math.sqrt(s)||1;for(let k=0;k<K;k++)v[k]/=s;sp.push(v)}
 const dis=(i,w)=>{const u=new Float32Array(K),v=new Float32Array(K);for(let j=1;j<=w;j++)for(let k=0;k<K;k++){if(i-j>=0)u[k]+=sp[i-j][k];if(i+j-1<n)v[k]+=sp[i+j-1][k]}let a=0,c=0,d=0;for(let k=0;k<K;k++){a+=u[k]*v[k];c+=u[k]*u[k];d+=v[k]*v[k]}return 1-a/(Math.sqrt(c*d)||1)};
 const z=v=>{const o=[];for(let i=0;i<n;i++){const w=v.slice(Math.max(0,i-16),i+17),m=w.reduce((a,c)=>a+c,0)/w.length,s=Math.sqrt(w.reduce((a,c)=>a+(c-m)*(c-m),0)/w.length)||1;o.push(Math.max(-2,Math.min(2.5,(v[i]-m)/s)))}return o};
 const G=z(b.map(f=>mx(x.gr,f))),E=z(b.map(f=>mx(x.env,f))),H=z(b.map(f=>mx(x.hi,f))),C=z(b.map((_,i)=>dis(i,2))),C1=z(b.map((_,i)=>dis(i,1)));
 const D=b.map((_,i)=>q.wg*G[i]+q.wc*(C[i]+.5*C1[i])+q.we*E[i]-q.ws*H[i]);let mej=null;
 for(const M of[4,3]){/* fase p en el pulso i: (i-p)%M. Cambiar de fase a mitad de canción cuesta */let V=new Float32Array(M),B=[];for(let i=0;i<n;i++){let bi=0;for(let p=1;p<M;p++)if(V[p]>V[bi])bi=p;const W=new Float32Array(M),r=[];for(let p=0;p<M;p++){const a=V[p],c=V[bi]-q.cam*2;r.push(a>=c?p:bi);let g=(i%M)===p?D[i]:0;if(M===4&&(i+2)%4===p)g+=.25*G[i];W[p]=Math.max(a,c)+g}V=W;B.push(r)}
  let p=0;for(let k=1;k<M;k++)if(V[k]>V[p])p=k;const sc=V[p]/(n/M)*(M===3?q.t3||.72:1),u=[];for(let i=n-1;i>=0;i--){if(i%M===p)u.unshift(i);p=B[i][p]}if(!mej||sc>mej.sc)mej={sc,u,M}}
 return mej}
/* Pulso firme: donde la canción va a velocidad fija se quita el temblor de medir golpe a golpe. Si un tramo cambia de velocidad o se toca libre, se deja como está */
function firme(b){return b.map((t,i)=>{let L=[];for(let k=Math.max(0,i-7);k<=Math.min(b.length-1,i+7);k++)L.push([k-i,b[k]]);if(L.length<8)return t;let A=0,r=[];
 const recta=Q=>{let n=Q.length,x=0,y=0,xx=0,xy=0;Q.forEach(q=>{x+=q[0];y+=q[1];xx+=q[0]*q[0];xy+=q[0]*q[1]});const m=(n*xy-x*y)/(n*xx-x*x);return[(y-m*x)/n,m]};
 for(let v=0;v<3;v++){const[c,m]=recta(L);A=c;r=L.map(q=>Math.abs(q[1]-c-m*q[0]));const s=r.slice().sort((a,c)=>a-c)[r.length>>1];if(s>.012)return t;const q=L.filter((_,k)=>r[k]<=Math.max(.012,2.5*s));if(q.length<7)return t;L=q}
 return Math.abs(A-t)<.045?A:t})}
const pausa=()=>new Promise(r=>setTimeout(r,0));
/* x: audio en un canal a 44100. Devuelve {golpes, beats, unos (qué pulsos abren compás), M (pulsos por compás), bpm, dur, regular, act, en} */
async function analizar(x,prog){
 const SR=22050,n=x.length>>1,y=new Float32Array(n);for(let i=0;i<n;i++)y[i]=(x[2*i]+x[2*i+1])/2;
 const W=1024,H=220,HZ=SR/H,F=Math.max(0,Math.floor((n-W)/H)),tr=fft(W),win=Float32Array.from({length:W},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/W));
 const KB=190,NB=26,ed=[];for(let i=0;i<=NB;i++)ed.push(Math.max(i+2,Math.round(70*Math.pow(140,i/NB)/(SR/W))));
 const S=new Float32Array(F*KB),L=new Float32Array(F*NB),re=new Float32Array(W),im=new Float32Array(W),E=new Float32Array(F);
 let rms=0;for(let i=0;i<n;i+=7)rms+=y[i]*y[i];rms=Math.sqrt(rms/(n/7))||1e-9;
 const G=.1/rms;
 for(let f=0;f<F;f++){
  for(let i=0;i<W;i++)re[i]=y[f*H+i]*win[i]*G;tr(re,im);
  let e=0;const mag=i=>Math.sqrt(re[i]*re[i]+im[i]*im[i]);for(let i=0;i<KB;i++){const m=mag(i);S[f*KB+i]=m;e+=m}E[f]=e;
  for(let b=0;b<NB;b++){let s=0;const a=ed[b],z=Math.max(a+1,ed[b+1]);for(let i=a;i<z&&i<W/2;i++)s+=mag(i);L[f*NB+b]=Math.log1p(s*.8)}
  if(f%1500===0){prog&&prog(.75*f/F);await pausa()}
 }
 /* novedad: cuánta energía nueva aparece en cada banda */
 const env=new Float32Array(F),lo=new Float32Array(F),hi=new Float32Array(F),cen=new Float32Array(F);
 for(let f=3;f<F;f++){let s=0,a=0,h=0,c=0;for(let b=0;b<NB;b++){const q=(f-3)*NB+b,ant=Math.max(L[q],b?L[q-1]:0,b<NB-1?L[q+1]:0),d=L[f*NB+b]-ant;if(d>0){s+=d;c+=d*b;if(b<8)a+=d;else if(b>=14)h+=d}}env[f]=s;lo[f]=a/8;hi[f]=h/12;cen[f]=s>0?c/s/(NB-1):.5}
 const ord=Float32Array.from(env).sort(),p95=ord[Math.floor(F*.97)]||1;
 /* picos */
 const pk=[];let med=0;const M=Math.round(.35*HZ);const ac=new Float64Array(F+1);for(let f=0;f<F;f++)ac[f+1]=ac[f]+env[f];
 for(let f=4;f<F-4;f++){const v=env[f];let mx=true;for(let k=-4;k<=4&&mx;k++)if(k&&(env[f+k]>v||(k<0&&env[f+k]===v)))mx=false;if(!mx)continue;
  const a=Math.max(0,f-M),b=Math.min(F,f+M);med=(ac[b]-ac[a])/(b-a);if(v>med*1.55+p95*.07)pk.push(f)}
 /* hora exacta del golpe: dónde salta la energía, mirado de 2 en 2 milésimas */
 const Q=Math.round(SR*.002),fino=f=>{const c=f*H+W/2;let bt=c,bv=-1;const a=Math.max(Q*5,c-Math.round(.04*SR)),z=Math.min(n-Q*6,c+Math.round(.035*SR));
  for(let p=a;p<z;p+=Q){let u=1e-7,d=1e-7;for(let i=1;i<Q*5;i++){const k=y[p-i]-y[p-i-1]*.6,m=y[p+i]-y[p+i-1]*.6;u+=k*k;d+=m*m}const v=Math.log(d/(u+1e-3*rms*rms*Q*5))*Math.sqrt(d);if(v>bv){bv=v;bt=p}}
  return bt/SR};
 const O=[];for(const f of pk){const t=fino(f);if(O.length&&t-O[O.length-1].t<.055){const u=O[O.length-1];if(env[f]>u.v){u.v=env[f];u.fr=f;u.t=t}continue}O.push({t,fr:f,v:env[f]})}
 prog&&prog(.85);await pausa();
 const vs=O.map(o=>o.v).sort((a,b)=>a-b),v9=vs[Math.floor(vs.length*.9)]||1;
 O.forEach(o=>{const f=o.fr;o.f=Math.min(1,o.v/v9);let c=0,w=0;for(let k=-1;k<=2;k++){c+=cen[f+k]*env[f+k];w+=env[f+k]}o.p=w?c/w:.5;o.w=Math.min(1,2*Math.min(lo[f],hi[f])/(v9/NB*1.2));
  /* nota larga: la frecuencia que acaba de nacer, ¿cuánto aguanta? */
  const A=Math.min(F-1,f+5),B=Math.max(0,f-4);let bi=0,bm=0;for(let i=7;i<KB-3;i++){const d=S[A*KB+i]-S[B*KB+i];if(d>bm){bm=d;bi=i}}
  let m0=0;for(let i=bi-1;i<=bi+1;i++)m0=Math.max(m0,S[A*KB+i]);let q=bi,k=A,bajo=0,hs=0;
  for(;k<F&&k<A+4*HZ;k++){let m=0,mi=q;for(let i=Math.max(4,q-2);i<=Math.min(KB-1,q+2);i++)if(S[k*KB+i]>m){m=S[k*KB+i];mi=i}q=Math.abs(mi-bi)>6?q:mi;const fondo=E[k]/KB;hs+=Math.min(20,m/(fondo+1e-6));if(m<m0*.38||m<fondo*2.2){if(++bajo>6)break}else bajo=0}
  o.s=Math.max(0,(k-bajo-f)/HZ);o.h=hs/(k-A+1)});
 /* compás: los graves (bombo, bajo) marcan el pulso más que el resto */
 const gr=new Float32Array(F);for(let f=3;f<F;f++){let d=0;for(let i=2;i<8;i++)d+=S[f*KB+i]-S[(f-3)*KB+i];gr[f]=Math.max(0,d)}
 const g9=Float32Array.from(gr).sort()[Math.floor(F*.985)]||1;let be=F>HZ*6?compas(env,gr,null,F,HZ).be:[];await pausa();be=pareja(be,f=>{let m=0,e=0;for(let k=-3;k<=3;k++){m=Math.max(m,(gr[f+k]||0)/g9);e=Math.max(e,(env[f+k]||0)/p95)}return Math.min(1.5,m)+.4*Math.min(1.5,e)},HZ);
 const S6=new Float32Array(F*64);for(let f=0;f<F;f++)for(let k=0;k<64;k++)S6[f*64+k]=S[f*KB+k];const un=be.length>12?unos(be,{S:S6,F,env,hi,gr}):{u:[],M:4};
 /* cada pulso se ajusta al golpe real que tiene al lado, si lo hay */
 let beats=be.map(f=>(f*H+W/2)/SR);let j=0,aj=0;for(let i=0;i<beats.length;i++){while(j<O.length-1&&Math.abs(O[j+1].t-beats[i])<=Math.abs(O[j].t-beats[i]))j++;if(O.length&&Math.abs(O[j].t-beats[i])<.06){beats[i]=O[j].t;aj++}}beats=firme(beats);
 const di=beats.slice(1).map((t,i)=>t-beats[i]).sort((a,b)=>a-b),bpm=di.length?Math.round(600/di[di.length>>1])/10:100;
 /* dónde hay música y dónde silencio, cada cuarto de segundo */
 const A4=Math.max(1,Math.round(HZ/4)),act=[];for(let f=0;f<F;f+=A4){let s=0,c=0;for(let k=f;k<Math.min(F,f+A4);k++){s+=E[k];c++}act.push(s/c)}const a9=act.slice().sort((a,b)=>a-b)[Math.floor(act.length*.9)]||1;
 prog&&prog(1);
 return{act:act.map(v=>v>a9*.05?1:0),en:act.map(v=>v/a9),unos:un.u,M:un.M,golpes:O.map(o=>({t:o.t,f:o.f,p:o.p,s:o.s,w:o.w,h:o.h})),beats,bpm,dur:x.length/44100,regular:beats.length?aj/beats.length:0};
}
/* mezcla a un canal. Si los dos lados se anulan entre sí (pasa en algunos karaokes), usa solo uno */
analizar.mono=au=>{const n=au.length,k=au.numberOfChannels,x=new Float32Array(n);let a=0,b=0;const C=[];for(let c=0;c<k;c++)C.push(au.getChannelData(c));for(let c=0;c<k;c++){const y=C[c];for(let i=0;i<n;i++)x[i]+=y[i]/k}
 if(k>1){for(let i=0;i<n;i+=11){a+=x[i]*x[i];for(let c=0;c<k;c++)b+=C[c][i]*C[c][i]/k}if(a<b*.12)x.set(C[0])}for(let i=0;i<n;i++)if(x[i]!==x[i])x[i]=0;return x};
g.Analizar=analizar;if(typeof module!=='undefined')module.exports={analizar};
})(typeof self!=='undefined'?self:globalThis);
