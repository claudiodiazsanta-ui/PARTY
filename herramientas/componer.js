// Compone las 4 canciones propias del juego, las graba en mp3 y crea sus mapas con las notas exactas.
// Uso: node herramientas/componer.js   (necesita ffmpeg)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),{montar}=require('../juegos/ritmo/js/mapa.js');
const OUT=path.join(__dirname,'../juegos/ritmo/canciones'),SR=44100,hz=m=>440*Math.pow(2,(m-69)/12);
let sd=7;const rnd=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x3fffffff-1};
function Mesa(seg){
 const N=Math.ceil(seg*SR),L=new Float32Array(N),R=new Float32Array(N),eL=new Float32Array(N),eR=new Float32Array(N);
 const put=(t,d,fn,g,pan,eco)=>{const a=Math.round(t*SR),n=Math.min(N-a,Math.round(d*SR)),gl=g*Math.sqrt((1-pan)/2),gr=g*Math.sqrt((1+pan)/2);for(let i=0;i<n;i++){const v=fn(i/SR,i);L[a+i]+=v*gl;R[a+i]+=v*gr;if(eco){eL[a+i]+=v*gl*eco;eR[a+i]+=v*gr*eco}}};
 const I={
  bombo(t,g=1){put(t,.32,s=>Math.sin(2*Math.PI*(46*s+ 9*(1-Math.exp(-s*34))))*Math.exp(-s*9)+Math.exp(-s*300)*.4,g*.95,0)},
  caja(t,g=1){let lp=0;put(t,.2,s=>{const r=rnd();lp+=.45*(r-lp);return(r-lp*.6)*Math.exp(-s*20)*.75+Math.sin(2*Math.PI*190*s)*Math.exp(-s*28)*.6},g*.6,.05,.12)},
  palma(t,g=1){let a=0,b=0;put(t,.17,s=>{const r=rnd();a+=.3*(r-a);b+=.08*(a-b);const e=s<.03?Math.exp(-(s%.01)*260):Math.exp(-(s-.03)*26);return(a-b)*e*2.1},g*.55,-.1,.25)},
  plato(t,g=1,d=.05){let p=0;put(t,d+.03,s=>{const r=rnd(),v=r-p;p=r;return v*Math.exp(-s/d*3.2)},g*.16,.3)},
  guiro(t,g=1,d=.16){let p=0;put(t,d,s=>{const r=rnd(),v=r-p;p=r;return v*(.4+.6*Math.max(0,Math.sin(2*Math.PI*78*s)))*Math.min(1,s*60)*(1-s/d)},g*.2,-.35)},
  bajo(t,d,m,g=1){const f=hz(m);let lp=0;put(t,d+.04,s=>{const x=2*((f*s)%1)-1,q=Math.sin(2*Math.PI*f*s);lp+=(.05+.16*Math.exp(-s*9))*(x-lp);return(lp*.8+q*.6)*Math.min(1,s*300)*(s>d?Math.max(0,1-(s-d)/.04):1)*Math.exp(-s*1.2)},g*.5,0)},
  marimba(t,d,m,g=1,pan=.2){const f=hz(m);put(t,.5,s=>(Math.sin(2*Math.PI*f*s)*Math.exp(-s*8)+.35*Math.sin(2*Math.PI*f*3.93*s)*Math.exp(-s*26))*Math.min(1,s*700),g*.42,pan,.35)},
  acorde(t,d,ms,g=1){ms.forEach((m,i)=>{const f=hz(m);let lp=0;put(t,d+.25,s=>{const x=(2*((f*s)%1)-1)+(2*((f*1.006*s+.3)%1)-1);lp+=.07*(x-lp);return lp*Math.min(1,s*25)*(s>d?Math.exp(-(s-d)*16):1)},g*.13,i%2?.5:-.5,.3)})},
  acordeon(t,d,m,g=1){const f=hz(m);let lp=0;put(t,d+.05,s=>{const v=1+.004*Math.sin(2*Math.PI*5.5*s);const x=((f*v*s)%1<.32?1:-.5)+((f*1.008*s)%1<.32?1:-.5);lp+=.3*(x-lp);return lp*Math.min(1,s*70)*(s>d?Math.max(0,1-(s-d)/.05):1)},g*.17,.15,.18)},
  campana(t,d,m,g=1,pan=.2){const f=hz(m);put(t,1.1,s=>(Math.sin(2*Math.PI*f*s+1.6*Math.exp(-s*6)*Math.sin(2*Math.PI*f*3.5*s))*Math.exp(-s*3.6)+.25*Math.sin(2*Math.PI*f*2*s)*Math.exp(-s*6))*Math.min(1,s*900),g*.34,pan,.35)},
  cascabel(t,g=1){let p=0;put(t,.12,s=>{const r=rnd(),v=r-p;p=r;return v*Math.exp(-s*26)*(.6+.4*Math.sin(2*Math.PI*6200*s))},g*.15,-.3)},
  guitarra(t,d,m,g=1){const f=hz(m);let lp=0,ph=0;put(t,d+.08,s=>{const vib=s>.25?1+.008*Math.sin(2*Math.PI*5.6*s):1;ph+=f*vib/SR;const x=(2*(ph%1)-1)+.7*(2*((ph*1.5)%1)-1)+.5*(2*((ph*2.003)%1)-1);const y=Math.tanh(x*3.2);lp+=.2*(y-lp);return lp*Math.min(1,s*250)*(s>d?Math.max(0,1-(s-d)/.08):.85+.15*Math.exp(-s*5))},g*.27,.1,.4)},
  sinte(t,d,m,g=1,pan=-.2){const f=hz(m);let lp=0;put(t,d+.06,s=>{const x=(2*((f*s)%1)-1)+(2*((f*1.01*s)%1)-1);lp+=(.06+.3*Math.exp(-s*12))*(x-lp);return lp*Math.min(1,s*300)*Math.exp(-s*3)*(s>d?Math.max(0,1-(s-d)/.06):1)},g*.24,pan,.35)}
 };
 return{I,fin(ecoT){const d=Math.round(ecoT*SR);for(let i=d;i<N;i++){eL[i]+=eR[i-d]*.38;eR[i]+=eL[i-d]*.38}let mx=0;for(let i=0;i<N;i++){L[i]+=i>=d?eL[i-d]*.5:0;R[i]+=i>=d?eR[i-d]*.5:0;L[i]=Math.tanh(L[i]*1.15);R[i]=Math.tanh(R[i]*1.15);mx=Math.max(mx,Math.abs(L[i]),Math.abs(R[i]))}
  const b=Buffer.alloc(44+N*4);b.write('RIFF',0);b.writeUInt32LE(36+N*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40);
  for(let i=0;i<N;i++){const fd=Math.min(1,(N-i)/(SR*.5));b.writeInt16LE(Math.round(L[i]/mx*.92*fd*32767),44+i*4);b.writeInt16LE(Math.round(R[i]/mx*.92*fd*32767),46+i*4)}return b}};
}
/* qué instrumento es «grave» (izquierda), «medio» (centro) o «agudo» (derecha), y cuánto destaca */
const PAPEL={bombo:[.12,.62],caja:[.8,.66],palma:[.5,.7],guiro:[.6,.2],plato:[.95,.06],bajo:[.1,.34],cascabel:[.9,.1],acorde:[.5,.3]};
function cancion(o){
 const paso=60/o.bpm/4,t0=1.2,bars=o.partes.reduce((s,p)=>s+p[1],0),dur=t0+bars*16*paso+1.6,M=Mesa(dur),ev=[];
 const nota=(ins,t,d,m,g=1,pan)=>{if(PAPEL[ins]&&!['bajo','acorde'].includes(ins)){M.I[ins](t,g);ev.push({t,p:PAPEL[ins][0],f:PAPEL[ins][1]*Math.min(1,g),s:0,i:ins})}
  else if(ins==='acorde'){M.I.acorde(t,d,m,g);ev.push({t,p:.5,f:.28,s:0,i:ins})}
  else{M.I[ins](t,d,m,g,pan);const P=PAPEL[ins];ev.push({t,p:P?P[0]:Math.max(0,Math.min(1,(m-o.tono[0])/(o.tono[1]-o.tono[0]))),f:P?P[1]:.85*Math.min(1,g),s:P?0:d>=.6?d:0,i:ins})}};
 let bar=0;for(const [nom,nb] of o.partes){for(let k=0;k<nb;k++){const bt=t0+(bar+k)*16*paso;o.toca({nom,k,nb,bar:bar+k,
   rit:(ins,s,g=1)=>[...s].forEach((c,i)=>{if(c!=='.')nota(ins,bt+i*paso,0,0,c==='X'?g*1.3:c==='o'?g*.6:g)}),
   mel:(ins,L,g=1,pan)=>L.forEach(([i,d,m])=>nota(ins,bt+i*paso,d*paso*.94,m,g,pan)),
   aco:(L,g=1)=>L.forEach(([i,d,ms])=>nota('acorde',bt+i*paso,d*paso*.9,ms,g))})}bar+=nb}
 ev.sort((a,b)=>a.t-b.t);const G=[];
 for(const e of ev){const u=G[G.length-1];if(u&&e.t-u.t<.02){u.ins.push(e);continue}G.push({t:e.t,ins:[e]})}
 const golpes=G.map(x=>{const b=x.ins.slice().sort((a,c)=>c.f-a.f)[0],gr=x.ins.filter(e=>e.p<.3).reduce((m,e)=>Math.max(m,e.f),0),ag=x.ins.filter(e=>e.p>=.45).reduce((m,e)=>Math.max(m,e.f),0);return{t:x.t,p:b.p,f:Math.min(1,b.f+.12*(x.ins.length>2)),s:Math.max(...x.ins.map(e=>e.s)),w:Math.min(1,1.6*Math.min(gr,ag))}}).filter(x=>x.f>.15);
 const beats=[];for(let i=0;i<=bars*4;i++)beats.push(+(t0+i*4*paso).toFixed(3));
 const n=montar(golpes,beats,dur);fs.mkdirSync(OUT,{recursive:true});const wav='/tmp/'+o.id+'.wav';fs.writeFileSync(wav,M.fin(paso*3));
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',wav,'-codec:a','libmp3lame','-b:a','128k',path.join(OUT,o.id+'.mp3')]);
 fs.writeFileSync(path.join(OUT,o.id+'.json'),JSON.stringify({v:1,id:o.id,titulo:o.titulo,tema:o.tema,bpm:o.bpm,dur:+dur.toFixed(2),beats,n}));
 if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],o.id+'.golpes.json'),JSON.stringify({golpes,beats,bpm:o.bpm}));
 const c=k=>n[k].length+'('+[0,1,2,3].map(z=>n[k].filter(a=>a[1]===z).length)+')';
 console.log(o.id,dur.toFixed(1)+'s','f',c('f'),'m',c('m'),'d',c('d'),'x',c('x'));
 return{id:o.id,titulo:o.titulo,tema:o.tema,bpm:o.bpm,dur:+dur.toFixed(1),icono:o.icono,audio:'canciones/'+o.id+'.mp3',mapa:'canciones/'+o.id+'.json'};
}
const T=(r,men)=>[r,r+(men?3:4),r+7];
const lista=[
cancion({id:'barrio',titulo:'Noche de Barrio',tema:'Fiesta',icono:'🌃',bpm:94,tono:[62,84],partes:[['intro',2],['a',8],['b',8],['solo',4],['a',6],['fin',2]],toca(c){
 const R=[57,53,60,55][c.bar%4],men=c.bar%4===0;
 if(c.nom!=='intro')c.rit('bombo','x...x...x...x...');c.rit('caja',c.nom==='solo'&&c.k%2?'...x..x....xxxxx':'...x..x....x..x.',.9);if(c.nom!=='intro')c.rit('plato','..x...x...x...x.');
 if(c.nom!=='intro'||c.k)c.mel('bajo',[[0,3,R-12],[3,3,R-12],[6,4,R-12],[11,2,R-5],[14,2,R-12]]);
 if(c.nom==='b'||c.nom==='fin')c.aco([[0,6,T(R,men)],[8,6,T(R,men)]]);
 const A=[[[0,3,76],[3,3,74],[6,2,72],[8,4,69]],[[0,3,69],[3,3,72],[6,2,74],[8,6,72]],[[0,3,76],[3,3,79],[6,2,76],[8,4,72]],[[0,2,74],[2,2,74],[4,2,76],[6,2,74],[8,8,71]]];
 const B=[[[0,2,81],[3,2,81],[6,2,79],[8,2,76],[11,2,79],[14,2,76]],[[0,8,77],[8,4,76],[12,4,72]],[[0,2,79],[3,2,79],[6,2,76],[8,2,79],[11,2,81],[14,2,79]],[[0,14,74]]];
 if(c.nom==='a')c.mel('marimba',A[c.k%4]);if(c.nom==='b')c.mel('sinte',B[c.k%4],1.1);
 if(c.nom==='solo')c.mel('marimba',c.k%2?[[0,2,76],[2,2,74],[4,2,72],[6,2,69]]:[0,1,2,3,4,5,6,7].map((i)=>[i,1,[69,72,74,76,74,76,79,81][i]]).concat([[8,8,81]]),1.1);
 if(c.nom==='fin')c.mel('marimba',c.k?[[0,10,69]]:A[3])}}),
cancion({id:'cumbia',titulo:'La Cumbia del Salón',tema:'Fiesta',icono:'🪗',bpm:98,tono:[60,84],partes:[['intro',2],['a',8],['b',8],['a',4],['solo',4],['b',4],['fin',2]],toca(c){
 const R=[62,62,57,57,55,57,62,62][c.bar%8],men=R===62||R===55;
 c.rit('guiro','x.xxx.xxx.xxx.xx');if(c.nom!=='intro'){c.rit('bombo','x.......x.......');c.rit('palma','....x.......x...',.9);c.rit('plato','..x...x...x...x.')}
 c.mel('bajo',[[0,4,R-12],[4,2,R-5],[6,2,R-12],[8,4,R-12],[12,4,R-5]]);if(c.nom!=='intro')c.aco([[2,2,T(R,men)],[6,2,T(R,men)],[10,2,T(R,men)],[14,2,T(R,men)]]);
 const A=[[[0,4,74],[4,2,77],[6,2,76],[8,4,74],[12,4,69]],[[0,4,74],[4,2,77],[6,2,79],[8,8,81]],[[0,4,79],[4,2,77],[6,2,76],[8,4,73],[12,4,76]],[[0,2,73],[2,2,76],[4,2,79],[6,2,76],[8,8,73]],[[0,4,74],[4,4,79],[8,4,77],[12,4,74]],[[0,4,76],[4,4,73],[8,4,69],[12,4,73]],[[0,2,74],[2,2,76],[4,4,77],[8,2,76],[10,2,73],[12,4,69]],[[0,14,74]]];
 const B=[[[0,2,81],[2,2,81],[4,4,77],[8,2,81],[10,2,81],[12,4,77]],[[0,2,79],[2,2,77],[4,4,74],[8,8,77]],[[0,2,79],[2,2,79],[4,4,76],[8,2,79],[10,2,79],[12,4,76]],[[0,2,77],[2,2,76],[4,12,73]]];
 if(c.nom==='a')c.mel('acordeon',A[c.bar%8]);if(c.nom==='b')c.mel('acordeon',B[c.k%4],1.1);
 if(c.nom==='solo')c.mel('acordeon',c.k%2?[[0,12,[74,81,0,74][c.k]||74]]:[0,1,2,3,4,5,6,7,8].map(i=>[i,1,[69,73,76,79,81,79,76,79,81][i]]).concat([[10,2,79],[12,4,76]]),1.15);
 if(c.nom==='fin')c.mel('acordeon',c.k?[[0,2,74],[4,2,69],[8,7,74]]:A[6])}}),
cancion({id:'orbita',titulo:'Órbita Eléctrica',tema:'Eléctrica',icono:'🚀',bpm:126,tono:[60,86],partes:[['intro',4],['a',8],['b',8],['solo',8],['b',8],['fin',2]],toca(c){
 const R=[57,57,53,55][c.bar%4],men=R===57;
 if(c.nom!=='intro'||c.k>1)c.rit('bombo','x...x...x...x...');if(c.nom!=='intro'){c.rit('palma','....x.......x...');c.rit('plato','..x...x...x...x.',1.3)}
 if(c.nom==='b'||c.nom==='solo')c.rit('caja',c.k%8===7?'....x...x.x.xxxx':'....x.......x...',.8);
 if(c.nom!=='intro')c.mel('bajo',[2,6,10,14].map(i=>[i,2,R-12]));
 const arp=[0,7,12,7,15,12,7,12].map((x,i)=>[i*2,2,R+(men?x:x===15?16:x)]);if(c.nom!=='solo')c.mel('sinte',arp,c.nom==='a'?.9:.6);
 if(c.nom==='b')c.aco([[0,14,T(R,men)]],1.3);
 const B=[[[0,6,81],[6,2,79],[8,4,76],[12,4,79]],[[0,4,81],[4,4,84],[8,8,83]],[[0,6,81],[6,2,79],[8,4,77],[12,4,72]],[[0,4,74],[4,4,76],[8,8,79]]];
 if(c.nom==='b')c.mel('guitarra',B[c.k%4],.9);
 const S=[[[0,16,81]],[[0,2,79],[2,2,81],[4,2,84],[6,2,81],[8,8,76]],[0,2,4,6,8,10,12,14].map((i,j)=>[i,2,[77,81,84,81,77,81,84,86][j]]),[[0,12,83],[12,4,79]],[[0,16,84]],[[0,4,83],[4,4,81],[8,4,79],[12,4,76]],[[0,2,77],[2,2,77],[4,2,81],[6,2,81],[8,2,84],[10,2,84],[12,4,86]],[[0,6,86]]];
 if(c.nom==='solo')c.mel('guitarra',S[c.k],1.15);if(c.nom==='fin')c.mel('guitarra',c.k?[[0,12,81]]:B[3])}}),
cancion({id:'campanas',titulo:'Campanas en Casa',tema:'Peques y Navidad',icono:'🔔',bpm:112,tono:[65,86],partes:[['intro',2],['a',8],['b',8],['a',8],['fin',2]],toca(c){
 const R=[60,65,67,60,57,65,67,60][c.bar%8]-0,men=R===57;
 c.rit('cascabel','x.x.x.x.x.x.x.x.');if(c.nom!=='intro'){c.rit('bombo','x.......x.......',.9);c.rit('palma','....x.......x...',.9)}
 if(c.nom!=='intro')c.mel('bajo',[[0,4,R-24],[8,4,R-17]]);if(c.nom!=='intro')c.aco([[4,3,T(R,men)],[12,3,T(R,men)]]);
 const A=[[[0,4,79],[4,4,76],[8,4,79],[12,4,84]],[[0,4,81],[4,4,77],[8,8,81]],[[0,4,79],[4,4,74],[8,4,79],[12,4,83]],[[0,14,79]],[[0,4,76],[4,4,81],[8,4,84],[12,4,81]],[[0,4,77],[4,4,81],[8,8,84]],[[0,2,83],[2,2,81],[4,4,79],[8,4,77],[12,4,74]],[[0,12,72]]];
 const B=[[[0,2,84],[2,2,84],[4,4,84],[8,2,79],[10,2,79],[12,4,79]],[[0,2,81],[2,2,81],[4,2,84],[6,2,81],[8,8,77]],[[0,2,83],[2,2,83],[4,4,79],[8,4,74],[12,4,79]],[[0,1,84],[1,1,86],[2,1,84],[3,1,83],[4,1,84],[5,1,86],[6,2,84],[8,8,84]]];
 if(c.nom==='a')c.mel('campana',A[c.k%8]);if(c.nom==='b')c.mel('campana',B[c.k%4],1.05);
 if(c.nom==='intro')c.mel('campana',[[0,4,84],[4,4,79],[8,8,76]],.8);if(c.nom==='fin')c.mel('campana',c.k?[[0,10,84]]:A[6])}})];
fs.writeFileSync(path.join(OUT,'lista.json'),JSON.stringify(lista,null,1));
