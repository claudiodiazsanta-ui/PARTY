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
const pausa=()=>new Promise(r=>setTimeout(r,0));
/* x: audio en un canal a 44100. Devuelve {golpes, beats, bpm, dur, regular} */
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
  let m0=0;for(let i=bi-1;i<=bi+1;i++)m0=Math.max(m0,S[A*KB+i]);let q=bi,k=A,bajo=0;
  for(;k<F&&k<A+4*HZ;k++){let m=0,mi=q;for(let i=Math.max(4,q-2);i<=Math.min(KB-1,q+2);i++)if(S[k*KB+i]>m){m=S[k*KB+i];mi=i}q=Math.abs(mi-bi)>6?q:mi;const fondo=E[k]/KB;if(m<m0*.38||m<fondo*2.2){if(++bajo>6)break}else bajo=0}
  o.s=Math.max(0,(k-bajo-f)/HZ)});
 /* compás */
 let bpm=100,bs=-1;const P=Math.min(F,Math.round(150*HZ)),med0=ac[F]/Math.max(1,F);
 for(let b=55;b<=190;b+=.5){const lag=60/b*HZ;let s=0;const cor=l=>{let r=0;const i0=Math.floor(l),fr=l-i0;for(let f=0;f+i0+1<P;f+=1)r+=(env[f]-med0)*((env[f+i0]*(1-fr)+env[f+i0+1]*fr)-med0);return r/(P-i0)};
  s=cor(lag)+.5*cor(lag*2)+.25*cor(lag*4);s*=Math.exp(-.5*Math.pow(Math.log2(b/108)/.75,2));if(s>bs){bs=s;bpm=b}if(b%15===0)await pausa()}
 const per=60/bpm*HZ,sc=new Float32Array(F),from=new Int32Array(F).fill(-1),nv=env.map(v=>Math.min(1.5,v/p95));
 /* los graves (bombo, bajo) marcan el pulso más que el resto: se miran sin comprimir */
 const gr=new Float32Array(F);for(let f=3;f<F;f++){let d=0;for(let i=2;i<8;i++)d+=S[f*KB+i]-S[(f-3)*KB+i];gr[f]=Math.max(0,d)}
 const g9=Float32Array.from(gr).sort()[Math.floor(F*.985)]||1;for(let f=0;f<F;f++)nv[f]=nv[f]*.6+Math.min(1.3,gr[f]/g9);
 for(let f=0;f<F;f++){let b=0,bi=-1;for(let q=Math.round(f-1.6*per);q<=f-per*.6;q++){if(q<0)continue;const l=Math.log((f-q)/per),v=sc[q]-25*l*l;if(v>b){b=v;bi=q}}sc[f]=nv[f]+b;from[f]=bi}
 let e=F-1;for(let f=Math.max(0,F-Math.round(per*1.2));f<F;f++)if(sc[f]>sc[e])e=f;
 const beats=[];for(let f=e;f>=0;f=from[f])beats.unshift((f*H+W/2)/SR);
 /* ¿el pulso está corrido media nota o un cuarto? El bombo y el bajo suelen decir dónde cae */
 if(beats.length>8){const pv=t=>{let m=0;const c=Math.round((t*SR-W/2)/H);for(let k=-3;k<=3;k++)if(c+k>=0&&c+k<F)m=Math.max(m,nv[c+k]);return m};
  const sh=u=>beats.map((t,i)=>{const L=i+1<beats.length?beats[i+1]-t:t-beats[i-1];return t+u*L});
  const pt=[0,.25,.5,.75].map(u=>sh(u).reduce((q,t)=>q+pv(t),0)),mj=pt.indexOf(Math.max(...pt));
  if(mj&&pt[mj]>pt[0]*1.12){const v=sh(mj/4);for(let i=0;i<v.length;i++)beats[i]=v[i];if(beats[beats.length-1]>x.length/44100)beats.pop()}}
 /* ajusta cada pulso al golpe real más cercano */
 let j=0,aj=0;for(let i=0;i<beats.length;i++){while(j<O.length-1&&Math.abs(O[j+1].t-beats[i])<=Math.abs(O[j].t-beats[i]))j++;if(O.length&&Math.abs(O[j].t-beats[i])<.075){beats[i]=O[j].t;aj++}}
 /* dónde hay música y dónde silencio, cada cuarto de segundo */
 const A4=Math.max(1,Math.round(HZ/4)),act=[];for(let f=0;f<F;f+=A4){let s=0,c=0;for(let k=f;k<Math.min(F,f+A4);k++){s+=E[k];c++}act.push(s/c)}const a9=act.slice().sort((a,b)=>a-b)[Math.floor(act.length*.9)]||1;
 prog&&prog(1);
 return{act:act.map(v=>v>a9*.1?1:0),golpes:O.map(o=>({t:o.t,f:o.f,p:o.p,s:o.s,w:o.w})),beats,bpm:beats.length>3?Math.round(600*(beats.length-1)/(beats[beats.length-1]-beats[0]))/10:bpm,dur:x.length/44100,regular:beats.length?aj/beats.length:0};
}
/* mezcla a un canal. Si los dos lados se anulan entre sí (pasa en algunos karaokes), usa solo uno */
analizar.mono=au=>{const n=au.length,k=au.numberOfChannels,x=new Float32Array(n);let a=0,b=0;const C=[];for(let c=0;c<k;c++)C.push(au.getChannelData(c));for(let c=0;c<k;c++){const y=C[c];for(let i=0;i<n;i++)x[i]+=y[i]/k}
 if(k>1){for(let i=0;i<n;i+=11){a+=x[i]*x[i];for(let c=0;c<k;c++)b+=C[c][i]*C[c][i]/k}if(a<b*.12)x.set(C[0])}for(let i=0;i<n;i++)if(x[i]!==x[i])x[i]=0;return x};
g.Analizar=analizar;if(typeof module!=='undefined')module.exports={analizar};
})(typeof self!=='undefined'?self:globalThis);
