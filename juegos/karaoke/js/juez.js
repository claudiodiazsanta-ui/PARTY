/* El juez del karaoke. Cada persona canta en su registro (un hombre puede cantar a una mujer una octava más abajo), pero dentro de la frase lo grave tiene que ser grave y lo agudo, agudo. Cuenta también la entrada a tiempo y aguantar las notas largas. Lo usan la tele y las pruebas */
(function(g){
/* hasta cuántos semitonos se da todo el punto, a partir de cuántos nada, qué parte de la nota hay que cubrir y cuánto vale la nota cantada en la octava que no es */
const NIV={f:{n:'Fácil',a:1.3,b:2.6,k:.6,e:.35,o:1},m:{n:'Medio',a:.7,b:1.5,k:.72,e:.25,o:.6},d:{n:'Difícil',a:.5,b:1.1,k:.82,e:.18,o:.35},x:{n:'Experto',a:.35,b:.75,k:.9,e:.12,o:.15}};
const vuelta=d=>{d=((d+6)%12+12)%12-6;return d};
/* M: mapa {n:[[t,d,nota,frase,habla,octava dudosa]], af}; nv: nivel; mia(frase): si le toca a esta persona; desde: segundo en que se engancha */
function JuezK(M,nv,mia,desde){
 const Q=NIV[nv]||NIV.f,F={},N=M.n.map((n,i)=>({i,t:n[0],d:n[1],n:n[2],f:n[3],h:n[4],du:n[5],/* octava dudosa en la grabación: valen las dos */ok:0,oc:{},seg:[]})).filter(n=>(!mia||mia(n.f))&&n.t>=(desde||0)).sort((a,b)=>a.t-b.t);
 N.forEach(n=>{const f=F[n.f]||(F[n.f]={f:n.f,t:n.t,fin:0,w:0,L:[],en:null});f.L.push(n);f.fin=Math.max(f.fin,n.t+n.d);f.w+=Math.max(.12,n.d)});
 const FR=Object.keys(F).map(k=>F[k]).sort((a,b)=>a.t-b.t),W=FR.reduce((s,f)=>s+f.w,0)||1;let i0=0,fi=0,pts=0,hecho=0,racha=0,mejor=0,ult=-1,perf=0,ent=0,ento=0,son=0,sono=0,reg={};
 const gana=o=>{let k=0,x=0;for(const q in o)if(o[q]>x){x=o[q];k=+q}return k};
 /* en qué octava ha cantado la frase: la que más se repite */
 const octava=f=>{const o={};f.L.forEach(n=>{for(const k in n.oc)o[k]=(o[k]||0)+n.oc[k]});return gana(o)};
 const J={N,FR,nv,onFrase:null,
  /* octavas de distancia entre esta voz y la canción, en los últimos segundos */
  get reg(){return gana(reg)},
  /* s: segundo de la canción en que se cantó; m: nota (0 = sin nota clara); activo: se oye voz por encima de la música */
  oye(s,m,activo){
   const dt=Math.max(0,Math.min(.05,ult<0?.02:s-ult));if(s<=ult)return 0;ult=s;while(i0<N.length&&N[i0].t+N[i0].d<s-.3)i0++;
   if(activo)for(let k=fi;k<FR.length&&FR[k].t<s+1;k++){const f=FR[k];if(f.en===null&&s>f.t-.45&&s<f.t+.9)f.en=s-f.t}
   if(m>0&&i0<N.length&&N[i0].t<s+.05&&!N[i0].h&&!N[i0].du){const k=Math.round((m-(M.af||0)-N[i0].n)/12);for(const x in reg)reg[x]*=.993;reg[k]=(reg[k]||0)+1}
   let mj=0,q=null;for(let i=i0;i<N.length&&N[i].t<=s+.05;i++){const n=N[i];if(s>n.t+n.d+.05)continue;let c=0;if(n.h)c=activo?1:0;else if(m>0){const d=Math.abs(vuelta(m-(M.af||0)-n.n));c=d<=Q.a?1:d>=Q.b?0:Math.pow((Q.b-d)/(Q.b-Q.a),1.5)}if(c>mj||!q){mj=c;q=n}}
   if(q&&mj>0){/* lo de fuera de la nota no suma */if(s>=q.t&&s-dt<=q.t+q.d){q.ok+=dt*mj;if(!q.h&&!q.du){const k=Math.round((m-(M.af||0)-q.n)/12);q.oc[k]=(q.oc[k]||0)+dt*mj}}if(mj>.3){const z=q.seg[q.seg.length-1],a=Math.max(q.t,s-dt),b=Math.min(q.t+q.d,s);if(z&&a-z[1]<.07)z[1]=Math.max(z[1],b);else if(b>a)q.seg.push([a,b])}}
   return mj},
  parte(n,k){/* las notas largas piden aguantar un poco más */return(k!==undefined&&!n.h&&!n.du&&n.ok>0&&gana(n.oc)!==k?Q.o:1)*Math.min(1,n.ok/Math.max(.05,n.d*(n.d>1?Math.min(.95,Q.k+.08):Q.k)))},
  cierra(f){const k=octava(f);let s=0;f.L.forEach(n=>s+=J.parte(n,k)*Math.max(.12,n.d));const a=s/f.w,x=f.en===null?0:Math.abs(f.en)<=Q.e?1:Math.max(0,1-(Math.abs(f.en)-Q.e)/Q.e);son+=s;sono+=f.w;ento++;ent+=x*(a>.1?1:0);const p=a<.05?0:.9*a+.1*x;f.p=p;f.a=a;hecho+=f.w;pts+=p*f.w;if(p>=.72){racha++;mejor=Math.max(mejor,racha)}else racha=0;if(p>=.9)perf++;return p},
  /* se cierran las frases que ya han pasado, con margen para lo que tarda en llegar */
  hasta(s){while(fi<FR.length&&FR[fi].fin+.45<s){const f=FR[fi++],p=J.cierra(f);if(J.onFrase)J.onFrase(f,p)}},
  /* los puntos que ya se ven subir durante la frase, antes de cerrarla */
  get vivo(){let p=0;for(let k=fi;k<FR.length&&k<fi+2;k++){if(FR[k].t>ult)break;const o=octava(FR[k]);let s=0;FR[k].L.forEach(n=>s+=J.parte(n,o)*Math.max(.12,n.d));if(s/FR[k].w>=.05)p+=.9*s}return Math.round(10000*(pts+p)/W)},
  datos(){const r=x=>Math.round(x*10)/10;return{pts:Math.round(10000*pts/W),pct:r(hecho?100*pts/hecho:0),total:r(100*pts/W),afina:r(sono?100*son/sono:0),entra:r(ento?100*ent/ento:0),racha,mejor,perf,frases:fi,de:FR.length}}};
 return J;
}
const estrellas=p=>p>=90?5:p>=75?4:p>=58?3:p>=38?2:p>=18?1:0;
/* quién canta cada frase. js: ids en orden. Las frases que se repiten (el estribillo) las cantan todos en dueto, parejas y por turnos */
function reparto(M,modo,js,eq){
 const k=x=>x[2].map(w=>w[2]).join(' ').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,''),V={};M.l.forEach(l=>{const q=k(l);V[q]=(V[q]||0)+1});const R=[];let n=0;
 M.l.forEach((l,i)=>{const coro=V[k(l)]>1&&l[2].length>2;if(js.length<2||modo==='todos'||modo==='libre'||modo==='solo'){R.push(js.slice());return}
  if(coro){R.push(js.slice());return}
  if(modo==='parejas'){const E={};js.forEach((j,q)=>{(E[eq[q]]=E[eq[q]]||[]).push(j)});R.push(Object.keys(E).map(e=>E[e][Math.floor(n/2)%E[e].length]))}
  else if(modo==='dueto')R.push([js[Math.floor(n/2)%js.length]]);
  else R.push([js[Math.floor(n/4)%js.length]]);n++});return R}
const X={JuezK,NIV,vuelta,estrellas,reparto};if(typeof module!=='undefined'&&module.exports)module.exports=X;else g.KJ=X;
})(typeof self!=='undefined'?self:this);
