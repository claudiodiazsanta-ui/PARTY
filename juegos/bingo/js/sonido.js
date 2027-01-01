/* Sonidos del bingo: efectos y música hechos con cuentas al arrancar (no pesan nada) y la voz grabada que va en la app */
(function(G){
const SR=22050;let sd=11;const rn=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x3fffffff-1},PI2=Math.PI*2,hz=m=>440*Math.pow(2,(m-69)/12);
function Sonido(o){                                  /* o: {ef,mu,vo} volúmenes de 0 a 1 */
 let ac=null,ga={},bu={},bom=null,rod=null,mus=null,voz={},hab=null,finV=0,tarea=0;const V={ef:.8,mu:.25,vo:1};Object.assign(V,o||{});
 const onda=(seg,f)=>{const n=Math.ceil(seg*SR),b=ac.createBuffer(1,n,SR),d=b.getChannelData(0);f(d,n);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));if(m>1)for(let i=0;i<n;i++)d[i]/=m;return b};
 /* golpe de bola contra bola: madera dura, cortito, con dos o tres tonos */
 const toc=(d,t,f,g,q)=>{const a=Math.round(t*SR);for(let i=0;i<SR*.07&&a+i<d.length;i++){const s=i/SR;d[a+i]+=g*(Math.sin(PI2*f*s)*.6+Math.sin(PI2*f*1.83*s)*.35+rn()*.3*Math.exp(-s*900))*Math.exp(-s*(q||95))}};
 const nota=(d,t,m,g,dur,tim)=>{const a=Math.round(t*SR),f=hz(m),n=Math.round(dur*SR);for(let i=0;i<n&&a+i<d.length;i++){const s=i/SR,e=Math.min(1,s*250)*Math.exp(-s*(tim===1?3:tim===2?1.6:6))*Math.min(1,(dur-s)*30);d[a+i]+=g*e*(tim===1?Math.sin(PI2*f*s)+.4*Math.sin(PI2*f*2*s)+.25*Math.sin(PI2*f*3*s)+.12*Math.sin(PI2*f*4*s):tim===2?Math.sin(PI2*f*s+1.2*Math.exp(-s*4)*Math.sin(PI2*f*2.01*s)):Math.sin(PI2*f*s)+.3*Math.exp(-s*20)*Math.sin(PI2*f*3.9*s))}};
 const metal=(d,t,m,g,dur)=>{const a=Math.round(t*SR),n=Math.round(dur*SR),f=hz(m);let l=0;for(let i=0;i<n&&a+i<d.length;i++){const s=i/SR,v=f*(1+.004*Math.sin(PI2*5.5*s)*Math.min(1,s*4)),x=2*((v*s)%1)-1+.6*(2*((v*1.004*s)%1)-1);const c=.12+.3*Math.min(1,s*14)*Math.exp(-s*1.5);l+=c*(x-l);d[a+i]+=g*l*Math.min(1,s*60)*Math.min(1,(dur-s)*18)}};
 const HAZ={
  bombo:()=>onda(3,(d,n)=>{for(let k=0;k<150;k++)toc(d,Math.abs(rn())*2.9,900+Math.abs(rn())*1900,.10+.32*Math.abs(rn())**2);let a=0,b=0;for(let i=0;i<n;i++){a+=.05*(rn()-a);b+=.01*(a-b);d[i]+=(a-b)*.55*(.7+.3*Math.sin(PI2*i/n*6))}/* sin salto al repetir */for(let i=0;i<1500;i++){const k=i/1500;d[i]=d[i]*k+d[n-1500+i]*(1-k)}}),
  rueda:()=>onda(2,(d,n)=>{let a=0,b=0;for(let i=0;i<n;i++){const s=i/SR;a+=.16*(rn()-a);b+=.03*(a-b);d[i]=(a-b)*1.5*(.55+.45*Math.sin(PI2*17*s))+.1*Math.sin(PI2*210*s)*(a>0?1:.4)}for(let i=0;i<1000;i++){const k=i/1000;d[i]=d[i]*k+d[n-1000+i]*(1-k)}}),
  cae:()=>onda(.5,d=>{toc(d,0,620,.9,40);toc(d,.1,780,.45,55);toc(d,.17,820,.25,60);for(let i=0;i<d.length;i++){const s=i/SR;d[i]+=.5*Math.sin(PI2*(150-90*s)*s)*Math.exp(-s*22)}}),
  tope:()=>onda(.55,d=>{for(let i=0;i<d.length;i++){const s=i/SR;d[i]=1.1*Math.sin(PI2*(95+120*Math.exp(-s*45))*s)*Math.exp(-s*17)+rn()*.7*Math.exp(-s*190)}toc(d,0,540,.8,38);toc(d,.13,690,.28,60);toc(d,.21,720,.14,70)}),
  zum:()=>onda(.7,(d,n)=>{let a=0,b=0;for(let i=0;i<n;i++){const s=i/n,c=.02+.42*s*s;a+=c*(rn()-a);b+=c*.35*(a-b);d[i]=(a-b)*2.6*Math.pow(s,1.5)*(s>.86?(1-s)/.14:1)}}),
  sale:()=>onda(1.3,d=>{[76,80,83,88].forEach((m,i)=>nota(d,i*.035,m,.26,1.1,2));nota(d,0,52,.3,.5,1)}),
  pasa:()=>onda(.35,d=>{nota(d,0,79,.35,.2,0);nota(d,.07,84,.4,.27,0)}),
  tic:()=>onda(.06,d=>toc(d,0,1500,.5,120)),
  canta:()=>onda(1.5,d=>{[0,.13,.26].forEach((t,i)=>metal(d,t,[67,72,76][i],.5,.12));[72,76,79].forEach(m=>metal(d,.4,m,.42,.95));toc(d,.4,300,.7,20)}),
  linea:()=>onda(2.7,d=>{[[0,67],[.14,67],[.28,67],[.42,72],[.84,71],[.98,72],[1.12,74]].forEach(x=>metal(d,x[0],x[1],.42,.16));[72,76,79].forEach(m=>metal(d,1.3,m,.36,1.2));[84,88,91,96].forEach((m,i)=>nota(d,1.3+i*.09,m,.2,1,2));[0,.42,.84,1.3].forEach(t=>{for(let i=0;i<4000;i++){const s=i/SR,a=Math.round(t*SR)+i;d[a]+=.7*Math.sin(PI2*(55+70*Math.exp(-s*40))*s)*Math.exp(-s*14)}});aplau(d,1.2,1.5,.22)}),
  bingo:()=>onda(6,d=>{const M=[[0,60,.14],[.15,60,.14],[.3,60,.14],[.45,65,.5],[1,69,.5],[1.5,67,.14],[1.65,65,.14],[1.8,67,.14],[1.95,69,.4],[2.4,72,1.9]];M.forEach(x=>{metal(d,x[0],x[1]+5,.42,x[2]);metal(d,x[0],x[1]+9,.26,x[2])});[65,69,72,77].forEach(m=>metal(d,2.4,m,.28,2));for(let i=0;i<22;i++)nota(d,2.4+i*.075,77+[0,4,7,12][i%4]+12*(i>>3),.16,.8,2);[0,.45,1,1.5,1.95,2.4,2.9,3.4].forEach(t=>{for(let i=0;i<5000;i++){const s=i/SR,a=Math.round(t*SR)+i;if(a<d.length)d[a]+=.8*Math.sin(PI2*(50+80*Math.exp(-s*40))*s)*Math.exp(-s*11)}});aplau(d,2,3.9,.34)}),
  mal:()=>onda(1,d=>{metal(d,0,58,.5,.28);metal(d,.32,53,.5,.6)}),
  fin:()=>onda(1.6,d=>{[72,67,64,60].forEach((m,i)=>nota(d,i*.2,m,.4,.9,2))})};
 const aplau=(d,t,dur,g)=>{const a=Math.round(t*SR),n=Math.round(dur*SR);for(let k=0;k<dur*190;k++){const p=Math.abs(rn())*n|0,e=Math.sin(Math.PI*Math.min(1,p/n));let l=0;for(let i=0;i<500&&a+p+i<d.length;i++){l+=.5*(rn()-l);d[a+p+i]+=g*e*l*Math.exp(-i/110)}}};
 /* música propia: un chachachá suave de ocho compases que se repite sin cortes */
 function musica(){const bpm=112,b=60/bpm,c=8*4*b;return onda(c,d=>{const A=[[48,[64,67,71]],[45,[64,67,72]],[50,[65,69,72]],[43,[65,67,71]],[48,[64,67,71]],[45,[61,67,70]],[50,[65,69,72]],[43,[65,69,71]]],W=(t,f)=>f(((t%c)+c)%c);
   A.forEach((x,k)=>{const t=k*4*b;[[0,0],[1.5,7],[2,12],[3,7]].forEach(q=>W(t+q[0]*b,z=>nota(d,z,x[0]-12+q[1],.5,b*.9,1)));[.5,1.5,2,2.5,3.5].forEach((q,i)=>x[1].forEach(m=>W(t+q*b,z=>nota(d,z,m,.10+.03*(i%2),b*.4,0))));
    for(let i=0;i<8;i++)W(t+i*b/2,z=>{const a=Math.round(z*SR);let p=0;for(let j=0;j<900&&a+j<d.length;j++){const r=rn();d[a+j]+=(r-p)*.05*(i%2?.5:1)*Math.exp(-j/260);p=r}});[2,3,3.5].forEach(q=>W(t+q*b,z=>toc(d,z,q===2?760:610,.12,60)))});
   const L=[[0,76],[1,79],[1.5,83],[2.5,81],[4,79],[5,76],[6.5,74],[8,77],[9,81],[9.5,84],[10.5,83],[12,79],[13,77],[14.5,74],[16,76],[17,79],[17.5,83],[18.5,86],[20,85],[21,82],[22.5,79],[24,77],[25,76],[25.5,74],[26.5,77],[28,74],[29,71],[30,67]];L.forEach((x,i)=>W(x[0]*b,z=>nota(d,z,x[1],.17,b*1.3,2)))})}
 function abre(){if(ac)return ac;try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}const m=ac.createDynamicsCompressor();m.threshold.value=-10;m.ratio.value=5;const sal=ac.createGain();sal.gain.value=.85;m.connect(sal);sal.connect(ac.destination);['ef','mu','vo'].forEach(k=>{ga[k]=ac.createGain();ga[k].gain.value=V[k];ga[k].connect(m)});
  /* los efectos se preparan de uno en uno para no parar la imagen */const K=Object.keys(HAZ);const f=()=>{const k=K.shift();if(!k||!ac)return;if(!bu[k])bu[k]=HAZ[k]();tarea=setTimeout(f,15)};f();return ac}
 const listo=()=>{if(!abre())return false;if(ac.state==='suspended')ac.resume().catch(()=>{});return true};
 const toca=(b,k,g,v,lazo)=>{const s=ac.createBufferSource(),a=ac.createGain();s.buffer=b;s.loop=!!lazo;s.playbackRate.value=v||1;a.gain.value=g;s.connect(a);a.connect(ga[k]);s.start();return{s,a,para(t){try{a.gain.setTargetAtTime(0,ac.currentTime,t||.05);s.stop(ac.currentTime+(t||.05)*6)}catch(e){}}}};
 const ef=(k,g,v)=>{if(!V.ef||!listo())return;if(!bu[k])bu[k]=HAZ[k]();toca(bu[k],'ef',g===undefined?1:g,v)};
 const sigue=(q,k,g,v)=>{if(g<=.01||!V.ef){if(q)q.para(.06);return null}if(!listo())return null;if(!bu[k])return null;if(!q)q=toca(bu[k],'ef',0,1,true);q.a.gain.setTargetAtTime(g,ac.currentTime,.05);q.s.playbackRate.setTargetAtTime(v,ac.currentTime,.05);return q};
 async function graba(c,k){const q=c+k;if(!voz[q]){const K=Object.keys(voz);if(K.length>60)K.slice(0,20).forEach(x=>delete voz[x]);voz[q]=(async()=>{const d=await(await fetch('voz/'+c+'/'+k+'.mp3')).arrayBuffer();return new Promise((a,b)=>{const p=ac.decodeAudioData(d,a,b);if(p&&p.catch)p.catch(b)})})();voz[q].catch(()=>{delete voz[q]})}return voz[q]}
 let nv=0;
 return{ef,listo,get ac(){return ac},get hablando(){return ac?Math.max(0,finV-ac.currentTime):0},
  /* ruido continuo del bombo y de la bola que rueda: volumen y velocidad */
  bombo(g){bom=sigue(bom,'bombo',Math.min(.9,g*.9),.8+g*.35)},rueda(g,v){rod=sigue(rod,'rueda',g,v||1)},
  choque(q){if(V.ef&&bu.tic&&Math.random()<.5)toca(bu.tic,'ef',Math.min(.3,q*.1),.6+Math.random()*.7)},
  musica(on,bajo){if(!on||!V.mu){if(mus){mus.para(.3);mus=null}return}if(!listo())return;if(!bu.mus){if(bu.mus===undefined){bu.mus=null;setTimeout(()=>{if(ac)bu.mus=musica()},400)}return}if(!mus)mus=toca(bu.mus,'mu',0,1,true);mus.a.gain.setTargetAtTime(bajo?.35:1,ac.currentTime,.15)},
  volumen(k,v){V[k]=v;if(ga[k])ga[k].gain.setTargetAtTime(v,ac.currentTime,.03);if(k==='mu'&&!v&&mus){mus.para(.1);mus=null}},
  /* dice varias grabaciones seguidas. Devuelve los segundos que dura */
  async di(c,L,pausa){const yo=++nv;if(hab){hab.forEach(x=>x.para(.02));hab=null}finV=0;if(!V.vo||!L.length||!listo())return 0;let B;try{B=await Promise.all(L.map(k=>graba(c,k)))}catch(e){return 0}if(yo!==nv)return 0;let t=ac.currentTime+.03;const t0=t;hab=B.map(b=>{const s=ac.createBufferSource(),a=ac.createGain();s.buffer=b;s.connect(a);a.connect(ga.vo);s.start(t);t+=b.duration+(pausa===undefined?.12:pausa);return{s,a,para(q){try{a.gain.setTargetAtTime(0,ac.currentTime,q);s.stop(ac.currentTime+q*5)}catch(e){}}}});finV=t;return t-t0},
  prepara(c,L){if(V.vo&&ac)L.forEach(k=>graba(c,k).catch(()=>{}))},calla(){nv++;finV=0;if(hab){hab.forEach(x=>x.para(.03));hab=null}},
  silencio(){this.calla();this.bombo(0);this.rueda(0)},duerme(){if(ac&&ac.state==='running')ac.suspend()},despierta(){if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})}}}
G.Sonido=Sonido;
})(window);
