/* El oído del karaoke: de lo que entra por el micrófono saca la nota que se canta, 50 veces por segundo. Todo ocurre en el móvil: la voz no sale de aquí.
   Lo usan el móvil y las pruebas (Node). Mismo método que voz.py en el servidor: así se comparan cosas iguales */
(function(g){
/* sr: muestras por segundo. da({t, m nota (0 si no hay), v volumen en dB, c claridad 0-1}); t en segundos del propio sonido */
function Oido(sr,da){
 const K=Math.max(1,Math.round(sr/11500)),S=sr/K,W=Math.round(S*.0465),M=Math.round(S/65),L0=Math.max(4,Math.floor(S/1000)),H=S/50,FL=8*K+1,fir=new Float32Array(FL);
 {let s=0;for(let i=0;i<FL;i++)s+=fir[i]=.5-.5*Math.cos(2*Math.PI*(i+1)/(FL+1));for(let i=0;i<FL;i++)fir[i]/=s}
 const cola=new Float32Array(FL);let pc=0,fa=0,n=0,N=Math.ceil(S*9),an=new Float32Array(N),tot=0,sig=W+M,r=new Float32Array(M+2),t0=null;
 function mide(){
  const ini=tot-(W+M);const x=new Float32Array(W+M);for(let i=0;i<W+M;i++)x[i]=an[(ini+i)%N];
  let e0=0,eT=0,me=0;for(let i=0;i<W;i++)me+=x[i];me/=W;for(let i=0;i<W+M;i++)x[i]-=me;for(let i=0;i<W;i++)e0+=x[i]*x[i];eT=e0;let mx=0;
  for(let l=0;l<M;l++){if(l>=L0){let s=0;for(let i=0;i<W;i++)s+=x[i]*x[i+l];r[l]=s/Math.sqrt(e0*eT+1e-12);if(r[l]>mx)mx=r[l]}else r[l]=0;eT+=x[l+W]*x[l+W]-x[l]*x[l];if(eT<0)eT=0}
  const v=10*Math.log10(e0/W+1e-12),t=t0+(ini+(W+M)/2)/S-FL/2/sr;let m=0;
  if(mx>.3){let l=-1;for(let i=L0+1;i<M-1;i++)if(r[i]>=r[i-1]&&r[i]>r[i+1]&&r[i]>.9*mx){l=i;break}
   if(l>0){const a=r[l-1],b=r[l],c=r[l+1],d=.5*(a-c)/(a-2*b+c-1e-9);m=69+12*Math.log2(S/(l+Math.max(-1,Math.min(1,d)))/440);mx=b}else mx=0}
  da({t,m,v,c:mx});
 }
 return{sr:S,
  /* b: trozo de sonido; ts: segundo en que empezó */
  mete(b,ts){if(t0===null||Math.abs(t0+tot/S+fa/sr-ts)>.03)t0=ts-tot/S-fa/sr;for(let i=0;i<b.length;i++){cola[pc]=b[i];pc=(pc+1)%FL;if(++fa>=K){fa=0;let s=0;for(let j=0;j<FL;j++)s+=fir[j]*cola[(pc+j)%FL];an[tot%N]=s;tot++;if(tot>=sig){sig+=H;mide()}}}},
  /* busca los pitidos de la tele: dónde suenan de verdad respecto a cuándo se mandaron. T: segundos en los que tocaban */
  busca(T,max){
   const P=pitido(S),n=P.length,Q=Math.round((max||.8)*S),sum=new Float32Array(Q);let hay=0;
   for(const t of T){const i0=Math.round((t-t0)*S);if(i0<tot-N+4||i0+Q+n>tot||i0<0)continue;hay++;const z=new Float32Array(Q);let md=0;
    for(let q=0;q<Q;q+=2){let a=0,b=0,e=0;for(let i=0;i<n;i+=1){const x=an[(i0+q+i)%N];a+=x*P[i].c;b+=x*P[i].s;e+=x*x}z[q]=(a*a+b*b)/(e+1e-7)/n*2;md+=z[q]}for(let q=0;q<Q;q++)sum[q]+=z[q]}
   if(hay<3)return null;let m=0;for(let q=1;q<Q;q++)if(sum[q]>sum[m])m=q;const o=Array.from(sum).filter((x,i)=>i%2===0).sort((a,b)=>a-b),med=o[o.length>>1];
   return{ret:m/S+FL/2/sr,q:sum[m]/(med+1e-6),pico:sum[m]/hay,hay}}};
}
const PIT={f0:1200,f1:2800,d:.08};
function pitido(S){const n=Math.round(PIT.d*S),L=[];for(let i=0;i<n;i++){const t=i/S,f=2*Math.PI*(PIT.f0*t+(PIT.f1-PIT.f0)*t*t/2/PIT.d),w=Math.sin(Math.PI*i/n);L.push({c:w*Math.cos(f),s:w*Math.sin(f)})}return L}
/* Distingue a quien canta de la música de la tele. Donde no toca cantar se aprende cuánto se cuela (ru) y donde toca, lo fuerte que se oye (vo).
   Ojo: mucha gente canta también donde no hay letra. Por eso cuenta lo habitual y no lo más fuerte, y nunca se pone el listón por encima de la propia voz */
function Puerta(){let A=[],B=[],ru=-53,vo=null,k=0,u=-46,um=0,ut=-9,cal=null,sal=0;const pc=(L,p)=>{const o=L.slice().sort((a,b)=>a-b);return o[Math.floor(o.length*p)]},
 fija=()=>{u=ru+7;if(vo!==null&&vo-ru>9)u=Math.max(u,Math.min(u+2,vo-10));u=Math.max(-54,Math.min(-16,u))};return{
 callado(v){A.push(v);if(A.length>500)A.shift();if(A.length>=25&&++k%10===0){ru=pc(A,.5);/* los pitidos de la prueba dicen cuánto se cuela de verdad: más que eso es que alguien canta */if(cal!==null)ru=Math.min(ru,cal+8);fija()}},
 cantando(v){B.push(v);if(B.length>600)B.shift();if(B.length>=50&&B.length%5===0){vo=pc(B,.75);fija()}},
 /* la prueba de micrófono: lo que suena la tele en este sitio */
 empieza(v){cal=v;ru=v-3;vo=null;A=[];B=[];fija()},
 nueva(){cal=vo=null;ru=-42;A=[];B=[];fija()},
 get umbral(){return u},canta(f){return f.v>u},
 /* para empezar una nota hace falta claridad; para seguirla, menos: así no se corta en las consonantes ni en el vibrato */
 nota(f){const sigue=f.t-ut<.14&&f.t>=ut,d=sigue?Math.abs(vuelve(f.m-um)):9;if(!(f.v>u&&f.c>.62||sigue&&d<1.6&&f.c>.48&&f.v>u-5))return 0;
  /* un salto de octava de un instante es un despiste del medidor; si dura, es de verdad */let m=f.m;const o=m-um;if(sigue&&Math.abs(Math.abs(o)-12)<1.3&&sal<3){sal++;m-=o>0?12:-12}else sal=0;um=m;ut=f.t;return m}}}
const vuelve=d=>{d=((d+6)%12+12)%12-6;return d};
const X={Oido,Puerta,PIT,pitido};if(typeof module!=='undefined'&&module.exports)module.exports=X;else g.OIDO=X;
})(typeof self!=='undefined'?self:this);
