/* Lee un cartón español de papel (3 filas, 9 columnas) en una foto, dentro del propio móvil y sin internet.
   Endereza la cuadrícula, pasa cada casilla por una red pequeña propia (js/leer-red.js, hecha con herramientas/leer-cartones.py)
   y cuadra el resultado con las reglas del cartón. Siempre hay que repasarlo: lo dudoso sale marcado */
(function(G){
const S=32,ME=.06;let RED=null;
function abre(){if(RED)return RED;const q=G.LEER_RED;if(!q)return null;const s=atob(q.b),b=new Int8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);let p=0;RED={};q.c.forEach(c=>{const n=c[1],o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=b[p+i]*c[2];p+=n;RED[c[0]]=o});return RED}
/* de (0..9, 0..3) del cartón a puntos de la foto */
function homo(E){const[a,b,c,d]=E,x1=b[0]-c[0],x2=d[0]-c[0],x3=a[0]-b[0]+c[0]-d[0],y1=b[1]-c[1],y2=d[1]-c[1],y3=a[1]-b[1]+c[1]-d[1],D=x1*y2-x2*y1||1e-9,g=(x3*y2-x2*y3)/D,h=(x1*y3-x3*y1)/D;return[(b[0]-a[0]+g*b[0])/9,(d[0]-a[0]+h*d[0])/3,a[0],(b[1]-a[1]+g*b[1])/9,(d[1]-a[1]+h*d[1])/3,a[1],g/9,h/3]}
const punto=(T,x,y)=>{const w=T[6]*x+T[7]*y+1;return[(T[0]*x+T[1]*y+T[2])/w,(T[3]*x+T[4]*y+T[5])/w]};
/* ordena las esquinas en redondo y pone el lado largo arriba */
function acuesta(E){const x=(E[0][0]+E[1][0]+E[2][0]+E[3][0])/4,y=(E[0][1]+E[1][1]+E[2][1]+E[3][1])/4,A=E.slice().sort((p,q)=>Math.atan2(p[1]-y,p[0]-x)-Math.atan2(q[1]-y,q[0]-x)),l=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);return l(A[0],A[1])+l(A[2],A[3])<l(A[1],A[2])+l(A[3],A[0])?[A[1],A[2],A[3],A[0]]:A}
function gris(c){const w=c.width,h=c.height,d=c.data||c.getContext('2d').getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0,j=0;j<g.length;i+=4,j++)g[j]=d[i]*.299+d[i+1]*.587+d[i+2]*.114;return{w,h,g}}
/* k: un cartón algo doblado tiene las columnas del centro corridas */
function casillas(I,E,k){k=k||0;const T=homo(E),W=9*S,H=3*S,o=new Float32Array(W*H),u=[];for(let i=0;i<S*2;i++)u.push((i+.5)/(S*2)*(1+2*ME)-ME);const g=I.g,w=I.w,mx=I.w-1.001,my=I.h-1.001;
 for(let a=0;a<3;a++)for(let j=0;j<S*2;j++){const y=a+u[j],f=(a*S+(j>>1))*W;for(let c=0;c<9;c++)for(let i=0;i<S*2;i++){const x1=c+u[i],x=x1+k*x1*(9-x1),z=T[6]*x+T[7]*y+1;let px=(T[0]*x+T[1]*y+T[2])/z,py=(T[3]*x+T[4]*y+T[5])/z;px=px<0?0:px>mx?mx:px;py=py<0?0:py>my?my:py;const ix=px|0,iy=py|0,fx=px-ix,fy=py-iy,q=iy*w+ix;o[f+c*S+(i>>1)]+=((g[q]*(1-fx)+g[q+1]*fx)*(1-fy)+(g[q+w]*(1-fx)+g[q+w+1]*fx)*fy)/4}}
 let m=0,v=0;for(let i=0;i<o.length;i++)m+=o[i];m/=o.length;for(let i=0;i<o.length;i++)v+=(o[i]-m)*(o[i]-m);const sd=Math.max(8,Math.sqrt(v/o.length)),L=[];
 for(let a=0;a<3;a++)for(let c=0;c<9;c++){const q=new Float32Array(2*S*S);let n=0,s=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)n+=q[y*S+x]=o[(a*S+y)*W+c*S+x];n/=S*S;for(let i=0;i<S*S;i++)s+=(q[i]-n)*(q[i]-n);s=Math.max(8,Math.sqrt(s/(S*S)));for(let i=0;i<S*S;i++){const z=q[i];q[i]=(z-n)/s;q[S*S+i]=(z-m)/sd}L.push(q)}return{L,o,W,H}}
/* capa de la red: filtros 3×3, sin negativos y a la mitad de tamaño */
function capa(x,ci,n,K,B,co){const o=new Float32Array(co*n*n),h=n/2,r=new Float32Array(co*h*h);for(let c=0;c<co;c++){const base=c*n*n;for(let d=0;d<ci;d++){const k=(c*ci+d)*9,xd=d*n*n;for(let j=0;j<3;j++)for(let i=0;i<3;i++){const w=K[k+j*3+i];if(!w)continue;const dy=j-1,dx=i-1,y0=dy<0?1:0,y1=dy>0?n-1:n,x0=dx<0?1:0,x1=dx>0?n-1:n;for(let y=y0;y<y1;y++){let p=base+y*n+x0,q=xd+(y+dy)*n+x0+dx;for(let x2=x0;x2<x1;x2++)o[p++]+=w*x[q++]}}}
  for(let y=0;y<h;y++)for(let x2=0;x2<h;x2++){const p=base+2*y*n+2*x2;r[c*h*h+y*h+x2]=Math.max(0,B[c]+Math.max(o[p],o[p+1],o[p+n],o[p+n+1]))}}return r}
const plana=(x,K,B,n)=>{const m=x.length,o=new Float32Array(n);for(let i=0;i<n;i++){let s=B[i];for(let j=0,k=i*m;j<m;j++)s+=K[k+j]*x[j];o[i]=s}return o};
function mira(q){const R=abre();let x=capa(q,2,32,R.ak,R.ab,12);x=capa(x,12,16,R.bk,R.bb,24);x=capa(x,24,8,R.ck,R.cb,40);x=plana(x,R.dk,R.db,72);for(let i=0;i<72;i++)if(x[i]<0)x[i]=0;return plana(x,R.ek,R.eb,21)}
const ls=(o,a,n)=>{let m=-1e9;for(let i=0;i<n;i++)m=Math.max(m,o[a+i]);let s=0;for(let i=0;i<n;i++)s+=Math.exp(o[a+i]-m);return Array.from({length:n},(_,i)=>o[a+i]-m-Math.log(s))},lg=x=>x>0?-Math.log(1+Math.exp(-x)):x-Math.log(1+Math.exp(x));
/* mejor cartón posible: 5 por fila, cada número en la columna de su decena y de menor a mayor */
function cuadra(O){const V=[],N=[];O.forEach((o,i)=>{const c=i%9,U=ls(o,1,10),D=ls(o,11,10),L=[];V.push(lg(o[0]));const no=lg(-o[0]);(c===0?[1,2,3,4,5,6,7,8,9]:c===8?[80,81,82,83,84,85,86,87,88,89,90]:[0,1,2,3,4,5,6,7,8,9].map(x=>c*10+x)).forEach(n=>L.push({n,p:no+U[n%10]+.5*D[Math.floor(n/10)]}));L.sort((a,b)=>b.p-a.p);N.push(L)});
 const f=[0,1,2].map(()=>Array(9).fill(0)),duda={};let t=0;for(let a=0;a<3;a++){const Q=[0,1,2,3,4,5,6,7,8].map(c=>({c,g:N[a*9+c][0].p-V[a*9+c]})).sort((x,y)=>y.g-x.g);const hueco=Q[4].g-Q[5].g<3;Q.forEach((x,i)=>{const k=a*9+x.c;if(i<5){f[a][x.c]=N[k][0].n;t+=N[k][0].p;if(N[k][0].p-N[k][1].p<2.6||hueco&&i===4)duda[N[k][0].n]=1}else t+=V[k]})}
 for(let c=0;c<9;c++){const q=[0,1,2].filter(a=>f[a][c]);let mal=false;for(let i=1;i<q.length;i++)if(f[q[i]][c]<=f[q[i-1]][c])mal=true;if(mal){let b=null;const rec=(i,ant,s,L)=>{if(i===q.length){if(!b||s>b.s)b={s,L};return}N[q[i]*9+c].slice(0,6).forEach(x=>{if(x.n>ant)rec(i+1,x.n,s+x.p,L.concat(x.n))})};rec(0,0,0,[]);if(b){let s0=0;q.forEach(a=>s0+=N[a*9+c][0].p);t+=b.s-s0;q.forEach((a,i)=>{f[a][c]=b.L[i];duda[b.L[i]]=1})}else{t-=10;q.forEach(a=>duda[f[a][c]]=1)}}
  if(!q.length)t-=4}
 return{f,duda,t}}
const prueba=(I,E,k)=>cuadra(casillas(I,E,k).L.map(mira));
function lee(c,E0,rapido){if(!abre())return null;const I=gris(c),A=acuesta(E0);let b=null;[A,[A[2],A[3],A[0],A[1]]].forEach(E=>[0,.011,-.011].forEach(k=>{const r=prueba(I,E,k);if(!b||r.t>b.t)b=Object.assign(r,{E,k})}));
 /* ajuste fino: mueve un poco las esquinas y la curva mientras mejore la lectura */
 if(!rapido){let paso=.16;const t0=Date.now();for(let v=0;v<5&&Date.now()-t0<5000&&b.t<-2.5;v++){let mejor=false;const va=(E,k)=>{const r=prueba(I,E,k);if(r.t>b.t+.05){b=Object.assign(r,{E,k});mejor=true}};
  for(const d of [1,-1])va(b.E,b.k+d*paso*.04);
  for(let i=0;i<8&&Date.now()-t0<5000;i++)for(let d=0;d<4;d++){/* primero lados enteros, luego cada esquina */const E=b.E.map(p=>p.slice()),ax=[(E[1][0]-E[0][0])/9,(E[1][1]-E[0][1])/9],ay=[(E[3][0]-E[0][0])/3,(E[3][1]-E[0][1])/3],u=d<2?ax:ay,s=(d%2?-1:1)*paso;(i<4?[i,(i+1)%4]:[i-4]).forEach(j=>{E[j][0]+=u[0]*s;E[j][1]+=u[1]*s});va(E,b.k)}
  if(!mejor)paso/=2}}
 b.mal=b.t<-32;if(typeof document!=='undefined'&&c.getContext)b.img=recorte(c,b.E);return b}
/* la cuadrícula enderezada, para compararla a la vista */
function recorte(c,E){const T=homo(E),W=720,H=260,o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d'),s=c.getContext('2d').getImageData(0,0,c.width,c.height),d=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=punto(T,-.08+(i+.5)/W*9.16,-.06+(j+.5)/H*3.12),a=Math.max(0,Math.min(c.width-1,Math.round(p[0]))),b=Math.max(0,Math.min(c.height-1,Math.round(p[1]))),k=(b*c.width+a)*4,q=(j*W+i)*4;d.data[q]=s.data[k];d.data[q+1]=s.data[k+1];d.data[q+2]=s.data[k+2];d.data[q+3]=255}x.putImageData(d,0,0);return o.toDataURL('image/jpeg',.8)}
const L={homo,punto,acuesta,lee,gris,prueba};if(typeof module!=='undefined')module.exports=L;G.LEER=L;
})(typeof window!=='undefined'?window:globalThis);
