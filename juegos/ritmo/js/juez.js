/* Juez: decide si cada toque es acierto, con la hora en que se tocó (no con la de llegada).
   Es el mismo en la tele (el que cuenta) y en el móvil (para responder al instante).
   Nota: [tiempo, tipo, zona, duración, toques]  tipo 0 toque · 1 doble (izq.+der.) · 2 mantener · 3 ráfaga · 4 bomba trampa (no hay que tocarla)   zona 0 izq. · 1 centro · 2 der. */
(function(g){
const MARGEN={f:1.45,m:1.25,d:1,x:.85},PESO=[0,.5,.8,1];   /* 0 fallo · 1 vale · 2 bien · 3 perfecto */
function Juez(notas,nivel){
 const k=MARGEN[nivel]||1,P=.05*k,B=.1*k,V=.15*k;
 const N=notas.map(n=>({t:n[0],k:n[1],z:n[2],d:n[3]||0,c:n[4]||0,r:null,q:null,h:{},n:0,to:false,fin:null}));/* par: la nota que va en la misma línea que la calavera */N.forEach((n,i)=>{if(n.k!==4)return;if(n.c)n.r=-1;for(let j=Math.max(0,i-4);j<Math.min(N.length,i+4);j++)if(N[j].k!==4&&Math.abs(N[j].t-n.t)<.002)n.par=N[j]});
 const W=Math.min(.13,V),NB=N.filter(n=>n.k===4).length;let extras=0,ptr=0,sucio=true,st=null,dts=[];
 const cal=d=>{d=Math.abs(d);return d<=P+1e-9?3:d<=B+1e-9?2:1};
 const largo=(n,t)=>{const f=(t-n.t)/n.d;return f>=.82?n.q:f>=.45?Math.max(1,n.q-1):0};
 const raf=n=>{const f=n.n/n.c;return f>=1?3:f>=.65?2:f>=.35?1:0};
 const J={N,V,onRes:null,
  poner(i,r){const n=N[i];if(n.r===r)return;n.r=r;sucio=true;if(J.onRes)J.onRes(i,r)},
  busca(t,z){let b=-1,bd=V+1e-9;for(let i=Math.max(0,ptr-6);i<N.length;i++){const n=N[i];if(n.t>t+V+.01)break;if(n.k>=3||(n.r!==null&&!n.to))continue;if(n.k===1?z===1||n.h[z]!==undefined:n.z!==z||n.q!==null)continue;const d=Math.abs(t-n.t);if(d<bd){bd=d;b=i}}return b},
  /* alt: zona vecina cuando el dedo cae justo en la raya entre dos zonas */
  pulsa(t,z,alt){
   for(let i=Math.max(0,ptr-4);i<N.length;i++){const n=N[i];if(n.t>t+V)break;
    if(n.k===3&&t>=n.t-V&&t<=n.t+n.d+V){n.n++;sucio=true;if(n.to||n.n>=n.c){const r=raf(n);if(n.r===null||r>n.r)J.poner(i,r)}return{i,r:3,raf:true}}}
   let i=J.busca(t,z);if(i<0&&alt>=0){i=J.busca(t,alt);if(i>=0)z=alt}
   /* la bomba solo explota si no había una nota de verdad a mano, y nunca por tocar en la raya de al lado */
   if(i<0&&NB)for(let b=Math.max(0,ptr-6);b<N.length;b++){const n=N[b];if(n.t>t+W)break;if(n.k===4&&n.z===z&&(n.r===null||n.r===3)&&t-n.t<=W){J.poner(b,0);return{i:b,r:4,z}}}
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
    /* calavera al lado de una nota: si la nota se escapa, esquivarla no cuenta. No sale a cuenta quedarse quieto */if(n.r===null&&n.k===4){const q=n.par;if(q&&q.q===null&&!(q.r>0)){n.r=-1;sucio=true}else J.poner(i,3)}
    if(n.r===null){
     if(n.k<2||(n.k===2&&n.q===null)){n.to=true;J.poner(i,0)}
     else if(n.k===2){if(t>=n.t+n.d)J.poner(i,n.q)}
     else if(t>n.t+n.d+V){n.to=true;J.poner(i,raf(n))}}
    if(i===ptr&&n.r!==null)ptr++;}
  },
  datos(){
   if(!sucio&&st)return st;sucio=false;
   const o={perf:0,bien:0,vale:0,malos:0,extras,combo:0,mejor:0,pts:0,hechas:0,total:N.length-NB,esq:0,bom:0};let s=0;
   for(const n of N){if(n.r===null||n.r<0)continue;if(n.k===4){if(n.r)o.esq++;else{o.bom++;o.combo=0}continue}o.hechas++;s+=PESO[n.r];if(n.r){o.combo++;if(o.combo>o.mejor)o.mejor=o.combo;n.r===3?o.perf++:n.r===2?o.bien++:o.vale++}else{o.malos++;o.combo=0}}
   o.fallos=o.malos+extras;const ok=o.hechas-o.malos;o.pct=o.hechas||extras?Math.round(1000*ok/(ok+o.fallos))/10:100;
   o.pts=Math.max(0,Math.round(10000*s/Math.max(1,N.length-NB)-extras*20+o.esq*60-o.bom*250));
   return st=o;
  },
  /* guardar a medias y seguir otro día: un signo por nota. Lo que estaba en el aire al parar no se cuenta como fallo */
  saca(tp){return{r:N.map(n=>n.r!==null?n.r<0?'s':n.r:n.t>=tp?'-':n.k===4?3:n.k===2&&n.q?n.q:n.k===3?Math.max(1,raf(n)):2).join(''),x:extras}},
  mete(r,x){for(let i=0;i<N.length&&i<r.length;i++)if(r[i]==='s')N[i].r=-1;else if(r[i]==='-')N[i].r=null;else{const n=N[i];n.r=Math.min(3,+r[i]||0);if(n.k===2){n.q=n.r||1;n.fin=0}if(n.k===3)n.av=1}extras=x|0;sucio=true},
  /* quien vuelve a la partida no paga las notas que pasaron mientras estaba fuera: ni acierto ni fallo */
  salta(t){N.forEach(n=>{if(n.r===null&&n.t<t)n.r=-1});sucio=true},
  /* turnos: cierra lo que queda (ya no es cosa suya) y lo vuelve a abrir desde una hora */
  cierra(){N.forEach(n=>{if(n.r===null&&n.q===null)n.r=-1});sucio=true},
  abre(t){N.forEach(n=>{if(n.r===-1&&n.t>=t){n.r=null;n.q=null;n.h={};n.fin=null;n.to=false}});sucio=true},
  /* despierta una tanda de calaveras desde una hora */
  sube(k,t){N.forEach(n=>{if(n.k===4&&n.c===k&&n.r===-1&&n.t>=t)n.r=null});sucio=true},
  desvio(){if(dts.length<12)return null;const a=dts.slice().sort((x,y)=>x-y);return a[a.length>>1]}
 };
 return J;
}
/* Canción a medida: las primeras notas llegan unos 4 segundos después de que empiece la música, para situarse.
   La deja en «max» segundos como mucho, acabando donde termina una frase de la canción (o en un «1» de compás): las notas se van espaciando y cierra un golpe final de las dos manos.
   Además, las ráfagas de los mapas antiguos pasan a ser toques sueltos. La tele y los móviles lo calculan igual */
function Corta(mapa,max){
 const B=mapa.beats||[],U=(mapa.unos||B.map((_,i)=>i).filter(i=>i%4===0)).map(i=>B[i]).filter(t=>t!==undefined),n={},GX={f:.44,m:.3,d:.2,x:.14};let fin=0,corte=0;
 for(const k in mapa.n){if(!Array.isArray(mapa.n[k])||!GX[k])continue;const L=[];mapa.n[k].forEach(a=>{if(a[1]!==3){L.push(a);return}const c=Math.max(2,Math.min(a[4]||9,Math.floor(a[3]/GX[k])+1));for(let i=0;i<c;i++)L.push([+(a[0]+a[3]*i/(c-1)).toFixed(3),0,i%2*2])});n[k]=L;const u=L[L.length-1];if(u)fin=Math.max(fin,u[0]+(u[1]===2?u[3]:0))}
 if(mapa.dur>45){let a=U.filter(t=>t>=3.7&&t<=5.6)[0];if(a===undefined)a=4;for(const k in n)n[k]=n[k].filter(x=>x[0]>=a-.06)}
 if(max&&fin>max+10){let b=-1;U.forEach(t=>{if(t<=max-1&&t>max*.8)b=t});const ult=(L,a)=>L.filter(t=>t<=max-1&&t>max*.82&&t>max-a).pop(),S=ult(mapa.pa||[],24)||ult(mapa.av||[],14);if(S)b=S;if(b<0)b=max-1;corte=b;
  /* recta final: dos compases solo con los pulsos y luego uno de cada dos */const i0=B.reduce((m,t,i)=>Math.abs(t-b)<Math.abs(B[m]-b)?i:m,0),en=t=>{for(let i=Math.max(0,i0-9);i<=i0;i++)if(Math.abs(B[i]-t)<.07)return i0-i;return -1};
  if(B.length>20)for(const k in n){let fl=-9;n[k]=n[k].filter(a=>{const q=i0-8>=0?B[i0-8]:b-4;if(a[0]<q-.07){if(a[1]===2)fl=a[0]+a[3];return true}const d=en(a[0]);if(a[0]<fl+.1||a[1]!==2&&(d<0||d<=4&&d%2))return false;if(a[1]===2)fl=a[0]+a[3];return true});
   /* que no se quede un vacío: los pulsos 4 y 2 antes del golpe final siempre tienen nota */[4,2].forEach(d=>{const t=B[i0-d];if(t&&!n[k].some(a=>a[0]<b-.1&&a[0]-.35<t&&a[0]+(a[1]===2?a[3]:0)+.35>t))n[k].push([t,0,1])});n[k].sort((x,y)=>x[0]-y[0])}
  for(const k in n){n[k]=n[k].filter(a=>a[0]+(a[1]===2?Math.min(a[3],.6):0)<b-GX[k]).map(a=>a[1]===2&&a[0]+a[3]>b-GX[k]?[a[0],2,a[2],+(b-GX[k]-a[0]).toFixed(3)]:a);n[k].push([b,1,0])}fin=b}
 return{n,corte,fin:corte?corte+2.4:Math.min(mapa.dur||1e9,fin+1.6),av:(mapa.av||[]).filter(t=>!corte||t<corte-6),unos:U};
}
/* Crazy Bomb: añade bombas trampa a una canción sin tocar ni una de sus notas. Caen siempre en la rejilla del compás y, con la misma semilla, la tele y los móviles ponen las mismas.
   cuantas: 1 pocas, 2 normales, 3 muchas. Van apretando según avanza la canción */
/* mas: el doble de calaveras y, además, cinco tandas dormidas (n[4]=1..5, un 25 % más cada una). La tanda k solo se despierta si pasan 30 s sin pisar ninguna, así que no hace falta que empiece antes de 30·k. Con mas = 3, además, líneas con la nota buena entre dos calaveras */
function Trampas(notas,beats,nivel,cuantas,semilla,corte,mas){
 if(!cuantas||notas.length<12||beats.length<12)return notas;let a=semilla>>>0;const az=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const CADA=([0,11,7.2,4.6,1.7][cuantas]||7.2)/(mas?2.2:1),PEG=mas?.8:1.4,MISMA={f:.6,m:.45,d:.38,x:.32}[nivel]||.45,OTRA={f:.38,m:.3,d:.22,x:.16}[nivel]||.3,JUNTAS={f:.3,m:.6,d:.8,x:.9}[nivel]||.6,L=notas.map(n=>({t:n[0],e:n[0]+(n[1]===2?n[3]:0),z:n[1]===1?[0,2]:[n[2]],k:n[1]}));
 const t0=L[0].t+5,t1=Math.min(L[L.length-1].t,corte||1e9)-5,G=[];
 beats.forEach((b,i)=>{G.push([b,1]);if(nivel!=='f'&&i+1<beats.length)G.push([(b+beats[i+1])/2,.35])});
 const C=[];let p=0;G.forEach(([g,peso])=>{if(g<t0||g>t1)return;while(p<L.length&&L[p].t<g-9)p++;const cer=[];for(let i=p;i<L.length&&L[i].t<g+3;i++)cer.push(L[i]);
  /* a la vez que una nota: se pega a ella, para que se vean en la misma línea */
  const j=cer.find(n=>Math.abs(n.t-g)<.07),t=j?j.t:g;const an=cer.filter(n=>n.t<t-.05).slice(-2);
  for(let z=0;z<3;z++){if(cer.some(n=>n.z.includes(z)?t>n.t-MISMA&&t<n.e+MISMA:n!==j&&(Math.abs(n.t-t)>.03&&Math.abs(n.t-t)<OTRA||nivel==='f'&&t>n.t&&t<n.e+.3)))continue;
   let s=peso+(j?JUNTAS:.9);/* la que más engaña: la que seguiría el dibujo de las dos notas de antes */if(an.length===2&&t-an[0].t<1.6&&an[0].k!==1&&an[1].k!==1){const d=an[1].z[0]-an[0].z[0];if(d&&an[1].z[0]+d===z||!d&&an[1].z[0]===z)s+=1}C.push({t,z,s,j:!!j})}});
 const B=[],otra=(m,k)=>{if(!(mas>2)||!m.j||az()>.75)return;const c=C.find(c=>c.j&&c.z!==m.z&&Math.abs(c.t-m.t)<.002);if(c)B.push(k?[+c.t.toFixed(3),4,c.z,0,k]:[+c.t.toFixed(3),4,c.z])};let ult=t0-CADA*.5,zu=-1,ju=null;while(ult<t1){const iv=CADA*(1.25-.55*(ult-t0)/Math.max(1,t1-t0))*(.8+.4*az()),q=C.filter(c=>c.t>ult+Math.max(PEG,iv*.7)&&c.t<ult+iv*1.5);if(!q.length){ult+=iv*.5;continue}let m=null,ms=-9;q.forEach(c=>{const s=c.s+(mas>2&&c.j?.5:0)+az()*1.3-(c.z===zu?.6:0)-(c.j===ju?.7:0);if(s>ms){ms=s;m=c}});B.push([+m.t.toFixed(3),4,m.z]);otra(m);ult=m.t;zu=m.z;ju=m.j}
 if(mas)for(let k=1;k<=5;k++){const a=Math.max(t0,30*k),n=Math.round(.25*B.filter(b=>!b[4]&&b[0]>=a).length);if(t1-a<8)break;for(let i=0;i<n;i++){const w=(t1-a)/n,x=a+w*i;let m=null,ms=-9;C.forEach(c=>{if(c.t<x||c.t>=x+w||B.some(b=>Math.abs(b[0]-c.t)<.45))return;const s=c.s+az()*1.3;if(s>ms){ms=s;m=c}});if(m){B.push([+m.t.toFixed(3),4,m.z,0,k]);otra(m,k)}}}
 return notas.concat(B).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
}
/* pulso de la canción en cada momento, aunque cambie de velocidad */
function Pulso(beats){let i=0;const n=beats.length;return s=>{if(n<2)return s*1.8;if(s<=beats[0])return(s-beats[0])/(beats[1]-beats[0]);if(s>=beats[n-1])return n-1+(s-beats[n-1])/(beats[n-1]-beats[n-2]);if(beats[i]>s)i=0;while(i<n-2&&beats[i+1]<=s)i++;return i+(s-beats[i])/(beats[i+1]-beats[i])}}
g.Juez=Juez;g.Corta=Corta;g.Pulso=Pulso;g.Trampas=Trampas;if(typeof module!=='undefined')module.exports={Juez,Corta,Pulso,Trampas};
})(typeof window!=='undefined'?window:globalThis);
