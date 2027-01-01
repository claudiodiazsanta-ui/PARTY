/* Juez: decide si cada toque es acierto, con la hora en que se tocó (no con la de llegada).
   Es el mismo en la tele (el que cuenta) y en el móvil (para responder al instante).
   Nota: [tiempo, tipo, zona, duración, toques]  tipo 0 toque · 1 doble (izq.+der.) · 2 mantener · 3 ráfaga   zona 0 izq. · 1 centro · 2 der. */
(function(g){
const MARGEN={f:1.45,m:1.25,d:1,x:.85},PESO=[0,.5,.8,1];   /* 0 fallo · 1 vale · 2 bien · 3 perfecto */
function Juez(notas,nivel){
 const k=MARGEN[nivel]||1,P=.05*k,B=.1*k,V=.15*k;
 const N=notas.map(n=>({t:n[0],k:n[1],z:n[2],d:n[3]||0,c:n[4]||0,r:null,q:null,h:{},n:0,to:false,fin:null}));
 let extras=0,ptr=0,sucio=true,st=null,dts=[];
 const cal=d=>{d=Math.abs(d);return d<=P+1e-9?3:d<=B+1e-9?2:1};
 const largo=(n,t)=>{const f=(t-n.t)/n.d;return f>=.82?n.q:f>=.45?Math.max(1,n.q-1):0};
 const raf=n=>{const f=n.n/n.c;return f>=1?3:f>=.65?2:f>=.35?1:0};
 const J={N,V,onRes:null,
  poner(i,r){const n=N[i];if(n.r===r)return;n.r=r;sucio=true;if(J.onRes)J.onRes(i,r)},
  busca(t,z){let b=-1,bd=V+1e-9;for(let i=Math.max(0,ptr-6);i<N.length;i++){const n=N[i];if(n.t>t+V+.01)break;if(n.k===3||(n.r!==null&&!n.to))continue;if(n.k===1?z===1||n.h[z]!==undefined:n.z!==z||n.q!==null)continue;const d=Math.abs(t-n.t);if(d<bd){bd=d;b=i}}return b},
  /* alt: zona vecina cuando el dedo cae justo en la raya entre dos zonas */
  pulsa(t,z,alt){
   for(let i=Math.max(0,ptr-4);i<N.length;i++){const n=N[i];if(n.t>t+V)break;
    if(n.k===3&&t>=n.t-V&&t<=n.t+n.d+V){n.n++;sucio=true;if(n.to||n.n>=n.c){const r=raf(n);if(n.r===null||r>n.r)J.poner(i,r)}return{i,r:3,raf:true}}}
   let i=J.busca(t,z);if(i<0&&alt>=0){i=J.busca(t,alt);if(i>=0)z=alt}
   if(i<0){if(nivel!=='f'){extras++;sucio=true}return{i:-1,r:-1}}
   const n=N[i],q=cal(t-n.t);dts.push(t-n.t);if(dts.length>400)dts.shift();sucio=true;
   if(n.k===0)J.poner(i,q);
   else if(n.k===1){n.h[z]=q;if(n.h[0]!==undefined&&n.h[2]!==undefined)J.poner(i,Math.min(n.h[0],n.h[2]))}
   else{n.q=q;if(n.to){n.r=null;n.to=false}}
   return{i,r:q,z,dt:t-n.t};
  },
  suelta(t,z){for(let i=Math.max(0,ptr-6);i<N.length;i++){const n=N[i];if(n.t>t+V)break;
   if(n.k===2&&n.z===z&&n.q!==null&&n.fin===null&&t<n.t+n.d+V){n.fin=t;const r=largo(n,t);J.poner(i,r);return{i,r}}}return null},
  /* avanza hasta la hora t: lo que ya no se puede acertar es fallo. La tele llama con un margen para los toques que aún vienen de camino */
  hasta(t){
   for(let i=ptr;i<N.length;i++){const n=N[i];if(n.t+V>=t)break;
    if(n.r===null){
     if(n.k<2||(n.k===2&&n.q===null)){n.to=true;J.poner(i,0)}
     else if(n.k===2){if(t>=n.t+n.d)J.poner(i,n.q)}
     else if(t>n.t+n.d+V){n.to=true;J.poner(i,raf(n))}}
    if(i===ptr&&n.r!==null)ptr++;}
  },
  datos(){
   if(!sucio&&st)return st;sucio=false;
   const o={perf:0,bien:0,vale:0,malos:0,extras,combo:0,mejor:0,pts:0,hechas:0,total:N.length};let s=0;
   for(const n of N){if(n.r===null)continue;o.hechas++;s+=PESO[n.r];if(n.r){o.combo++;if(o.combo>o.mejor)o.mejor=o.combo;n.r===3?o.perf++:n.r===2?o.bien++:o.vale++}else{o.malos++;o.combo=0}}
   o.fallos=o.malos+extras;const ok=o.hechas-o.malos;o.pct=o.hechas||extras?Math.round(1000*ok/(ok+o.fallos))/10:100;
   o.pts=Math.max(0,Math.round(10000*s/Math.max(1,N.length)-extras*20));
   return st=o;
  },
  /* guardar a medias y seguir otro día: un signo por nota. Lo que estaba en el aire al parar no se cuenta como fallo */
  saca(tp){return{r:N.map(n=>n.r!==null?n.r:n.t>=tp?'-':n.k===2&&n.q?n.q:n.k===3?Math.max(1,raf(n)):2).join(''),x:extras}},
  mete(r,x){for(let i=0;i<N.length&&i<r.length;i++)if(r[i]!=='-'){const n=N[i];n.r=Math.min(3,+r[i]||0);if(n.k===2){n.q=n.r||1;n.fin=0}if(n.k===3)n.av=1}extras=x|0;sucio=true},
  desvio(){if(dts.length<12)return null;const a=dts.slice().sort((x,y)=>x-y);return a[a.length>>1]}
 };
 return J;
}
/* Canción a medida: la deja en «max» segundos como mucho, acabando justo en un «1» de compás con un golpe final de las dos manos.
   Además, las ráfagas de los mapas antiguos pasan a ser toques sueltos. La tele y los móviles lo calculan igual */
function Corta(mapa,max){
 const B=mapa.beats||[],U=(mapa.unos||B.map((_,i)=>i).filter(i=>i%4===0)).map(i=>B[i]).filter(t=>t!==undefined),n={},GX={f:.44,m:.3,d:.2,x:.14};let fin=0,corte=0;
 for(const k in mapa.n){if(!Array.isArray(mapa.n[k])||!GX[k])continue;const L=[];mapa.n[k].forEach(a=>{if(a[1]!==3){L.push(a);return}const c=Math.max(2,Math.min(a[4]||9,Math.floor(a[3]/GX[k])+1));for(let i=0;i<c;i++)L.push([+(a[0]+a[3]*i/(c-1)).toFixed(3),0,i%2*2])});n[k]=L;const u=L[L.length-1];if(u)fin=Math.max(fin,u[0]+(u[1]===2?u[3]:0))}
 if(max&&fin>max+10){let b=-1;U.forEach(t=>{if(t<=max-1&&t>max*.8)b=t});const S=(mapa.av||[]).filter(t=>t<=max-1&&t>max-16);if(S.length)b=S[S.length-1];if(b<0)b=max-1;corte=b;
  for(const k in n){n[k]=n[k].filter(a=>a[0]+(a[1]===2?Math.min(a[3],.6):0)<b-GX[k]).map(a=>a[1]===2&&a[0]+a[3]>b-GX[k]?[a[0],2,a[2],+(b-GX[k]-a[0]).toFixed(3)]:a);n[k].push([b,1,0])}fin=b}
 return{n,corte,fin:corte?corte+1.9:Math.min(mapa.dur||1e9,fin+1.6),av:(mapa.av||[]).filter(t=>!corte||t<corte-6),unos:U};
}
/* pulso de la canción en cada momento, aunque cambie de velocidad */
function Pulso(beats){let i=0;const n=beats.length;return s=>{if(n<2)return s*1.8;if(s<=beats[0])return(s-beats[0])/(beats[1]-beats[0]);if(s>=beats[n-1])return n-1+(s-beats[n-1])/(beats[n-1]-beats[n-2]);if(beats[i]>s)i=0;while(i<n-2&&beats[i+1]<=s)i++;return i+(s-beats[i])/(beats[i+1]-beats[i])}}
g.Juez=Juez;g.Corta=Corta;g.Pulso=Pulso;if(typeof module!=='undefined')module.exports={Juez,Corta,Pulso};
})(typeof window!=='undefined'?window:globalThis);
