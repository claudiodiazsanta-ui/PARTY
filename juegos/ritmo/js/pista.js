/* Pista: dibuja las autopistas de notas. Un solo lienzo WebGL y una sola orden de dibujo para todos los jugadores.
   Si el aparato no tiene WebGL, usa un dibujo 2D sencillo con las mismas piezas. */
(function(g){
const BL=[1,1,1],RA=[1,.62,.15],ORO=[1,.8,.25],rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const AHEAD={f:2.3,m:2,d:1.7,x:1.4},TX=1024,TY=2048;
/* mensajes de racha: a partir de cuántas seguidas sale cada uno */
const RACHA=[[10,'¡QUÉ RITMO!','#7dffb2'],[20,'¡CALIENTE!','#ffd23c'],[30,'¡EN LLAMAS!','#ff8a2e'],[50,'¡IMPARABLE!','#ff5bd0'],[75,'¡BESTIAL!','#b58cff'],[100,'¡LEYENDA!','#ffe27a'],[150,'¡DE OTRO PLANETA!','#6be7ff']],ROTA=7,METRA=8,LIDER=10,ACEL=11,PASAN=12,ATACA=13,AYUDA=14;
const PAL=['¡FALLO!','VALE','¡BIEN!','¡PERFECTO!'],PC=['#ff5b6e','#ffffff','#6dffb0','#5df2ff'];
function atlas(){
 const c=document.createElement('canvas');c.width=TX;c.height=TY;const x=c.getContext('2d'),S={};
 const en=(n,px,py,w,h,f)=>{x.save();x.beginPath();x.rect(px,py,w,h);x.clip();x.clearRect(px,py,w,h);x.translate(px,py);f(w,h);x.restore();S[n]=[(px+1)/TX,(py+1)/TY,(px+w-1)/TX,(py+h-1)/TY]};
 x.fillStyle='#fff';en('liso',0,0,16,16,(w,h)=>x.fillRect(0,0,w,h));
 en('luz',20,0,128,128,(w,h)=>{const q=x.createRadialGradient(64,64,0,64,64,63);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.55)');q.addColorStop(.6,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,w,h)});
 en('filo',150,0,64,16,(w,h)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.38,'rgba(255,255,255,.22)');q.addColorStop(.47,'rgba(255,255,255,1)');q.addColorStop(.53,'rgba(255,255,255,1)');q.addColorStop(.62,'rgba(255,255,255,.22)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,w,h)});
 en('haz',150,20,64,16,(w,h)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.14,'rgba(255,255,255,.35)');q.addColorStop(.5,'rgba(255,255,255,.55)');q.addColorStop(.86,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,.9)');x.fillStyle=q;x.fillRect(0,0,w,h)});
 en('aro',220,0,192,128,(w,h)=>{x.strokeStyle='#fff';x.lineWidth=7;x.shadowColor='#fff';x.shadowBlur=12;x.beginPath();x.ellipse(w/2,h/2,w/2-16,h/2-16,0,0,7);x.stroke();x.globalAlpha=.25;x.fill()});
 /* ficha con volumen: canto oscuro debajo, cara brillante encima y reflejo */
 const pil=(a,b,c,d,r)=>{x.beginPath();x.moveTo(a+r,b);x.lineTo(c-r,b);x.quadraticCurveTo(c,b,c,(b+d)/2);x.quadraticCurveTo(c,d,c-r,d);x.lineTo(a+r,d);x.quadraticCurveTo(a,d,a,(b+d)/2);x.quadraticCurveTo(a,b,a+r,b)};
 const gema=(n,i,px,f,osc)=>en(n,px,140,256,112,(w,h)=>{x.shadowColor=i;x.shadowBlur=12;x.fillStyle=osc;pil(12,24,w-12,h-10,34);x.fill();x.shadowBlur=0;let q=x.createLinearGradient(0,10,0,82);q.addColorStop(0,'#ffffff');q.addColorStop(.16,i);q.addColorStop(.75,i);q.addColorStop(1,osc);x.fillStyle=q;pil(12,10,w-12,84,34);x.fill();x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=5;x.stroke();q=x.createLinearGradient(0,14,0,44);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;pil(30,15,w-30,42,18);x.fill();x.fillStyle='#fff';x.shadowColor=osc;x.shadowBlur=6;x.beginPath();f(w/2,47);x.fill()});
 en('raf',776,140,240,112,(w,h)=>{x.fillStyle='rgba(255,255,255,.28)';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=15;for(let i=-1;i<5;i++){x.beginPath();x.moveTo(i*60,h);x.lineTo(i*60+45,0);x.stroke()}});
 x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 const txt=(n,t,col,px,py,w,h,fs)=>en(n,px,py,w,h,()=>{x.font=fs+'px Lilita,system-ui,Roboto,sans-serif';while(x.measureText(t).width>w-30&&fs>12){fs-=2;x.font=fs+'px Lilita,system-ui,Roboto,sans-serif'}x.lineWidth=fs*.2;x.strokeStyle='#0b0a2a';x.strokeText(t,w/2,h/2+2);x.shadowColor=col;x.shadowBlur=12;x.fillStyle=col;x.fillText(t,w/2,h/2+2)});
 const pieza=(n,px,w,f)=>en(n,px,894,w,128,f),sw=(c,g)=>{x.strokeStyle=c;x.lineWidth=g;x.stroke()};
 pieza('torso',0,128,(w,h)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'#9a9a9a');q.addColorStop(.35,'#fff');q.addColorStop(1,'#8c8c8c');x.fillStyle=q;x.beginPath();x.moveTo(26,12);x.quadraticCurveTo(64,30,102,12);x.quadraticCurveTo(122,18,118,44);x.lineTo(110,118);x.quadraticCurveTo(64,128,18,118);x.lineTo(10,44);x.quadraticCurveTo(6,18,26,12);x.fill();sw('rgba(0,0,0,.35)',4);x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.moveTo(72,36);x.lineTo(44,76);x.lineTo(62,76);x.lineTo(54,106);x.lineTo(86,64);x.lineTo(67,64);x.fill();sw('rgba(0,0,30,.55)',3)});
 pieza('brazo',132,60,(w,h)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'#8c8c8c');q.addColorStop(.4,'#fff');q.addColorStop(1,'#909090');x.fillStyle=q;x.beginPath();x.moveTo(12,20);x.quadraticCurveTo(30,-4,48,20);x.lineTo(43,88);x.lineTo(17,88);x.fill();sw('rgba(0,0,0,.35)',4)});
 pieza('mano',196,64,(w,h)=>{x.fillStyle='#fff';x.beginPath();x.arc(32,70,24,0,7);x.fill();sw('#26305f',4);x.beginPath();x.moveTo(22,62);x.lineTo(22,80);x.moveTo(32,60);x.lineTo(32,82);x.moveTo(42,62);x.lineTo(42,80);sw('#aab4e6',4)});
 pieza('pierna',264,76,(w,h)=>{x.fillStyle='#1d2a7a';x.beginPath();x.moveTo(20,0);x.lineTo(56,0);x.lineTo(54,96);x.lineTo(22,96);x.fill();sw('rgba(0,0,0,.45)',4);x.fillStyle='#fff';x.beginPath();x.moveTo(14,122);x.quadraticCurveTo(10,92,38,92);x.quadraticCurveTo(66,92,64,122);x.fill();sw('#0c1140',4);x.fillStyle='#10d2ff';x.fillRect(16,114,46,6)});
 pieza('foco',748,128,(w,h)=>{for(let y=0;y<h;y+=2){const q=x.createLinearGradient(0,0,w,0),m=.5*(y/h)+.03,a=(1-y/h)*.8;q.addColorStop(Math.max(0,.5-m),'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,'+a+')');q.addColorStop(Math.min(1,.5+m),'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,y,w,2)}});
 for(let i=0;i<8;i++)S['cab'+i]=[(i*128+1)/TX,743/TY,(i*128+127)/TX,891/TY];
 en('chispa',0,1790,128,128,()=>{x.translate(64,64);x.fillStyle='#fff';x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?9:60;x.lineTo(Math.cos(a)*d,Math.sin(a)*d)}x.fill()});
 /* bomba trampa: ficha negra con una calavera blanca que sobresale */
 en('bomba',416,0,256,138,(w,h)=>{x.shadowColor='#ff2a3a';x.shadowBlur=12;x.fillStyle='#4a0710';pil(12,50,w-12,h-10,34);x.fill();x.fillStyle='#07070c';pil(12,36,w-12,110,34);x.fill();x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=6;x.stroke();x.fillStyle='#ffffff2e';pil(30,42,w-30,62,12);x.fill();const a=w/2;x.shadowColor='#000';x.shadowBlur=8;x.fillStyle='#fff';x.beginPath();x.ellipse(a,48,42,40,0,0,7);x.fill();x.beginPath();x.rect(a-24,76,48,28);x.fill();x.shadowBlur=0;x.fillStyle='#07070c';[-1,1].forEach(s=>{x.beginPath();x.ellipse(a+s*17,52,12,13,0,0,7);x.fill()});x.beginPath();x.moveTo(a,64);x.lineTo(a-7,77);x.lineTo(a+7,77);x.fill();[-10,0,10].forEach(s=>x.fillRect(a+s-2,86,4,18))});
 const rotula=()=>{
 en('int',967,0,56,68,(w,h)=>{x.font='64px Lilita,system-ui,Roboto,sans-serif';x.lineWidth=9;x.strokeStyle='#0b0a2a';x.strokeText('?',w/2,h/2+3);x.fillStyle='#fff';x.fillText('?',w/2,h/2+3)});
 txt('j4','¡BOOM!','#ff8a2e',674,0,292,68,58);txt('j5','¡ESQUIVADA!','#8dffb0',674,70,292,68,52);[['m13',880,894,144,128,'⚡','+1 FALLO','#ff9db0'],['m14',900,1920,124,126,'💚','−1 FALLO','#8dffb0']].forEach(m=>en(m[0],m[1],m[2],m[3],m[4],(w,h)=>{x.fillStyle='#fff';x.font='74px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif';x.fillText(m[5],w/2,46);x.font='27px Lilita,system-ui,Roboto,sans-serif';x.lineWidth=7;x.strokeStyle='#0b0a2a';x.strokeText(m[6],w/2,106);x.fillStyle=m[7];x.fillText(m[6],w/2,106)}));
 PAL.forEach((t,i)=>txt('j'+i,t,PC[i],(i%2)*512,260+(i>>1)*120,510,118,84));txt('rap','¡RÁPIDO!',"#ffc24a",0,500,510,118,84);txt('man','MANTÉN',"#ffffff",512,500,510,118,76);
 for(let i=0;i<10;i++)txt('d'+i,String(i),'#ffffff',i*100,620,98,118,92);
 RACHA.concat([[0,'¡RACHA ROTA!','#ff7d8c'],[0,'¡METRALLETA!','#ffc24a'],[0,'¡ELIMINADO!','#ff5b6e']]).forEach((m,i)=>txt('m'+i,m[1],m[2],(i%2)*512,1030+(i>>1)*150,510,148,100));txt('m10','¡VAS EN CABEZA!','#ffe27a',130,1790,446,126,84);txt('m11','¡ACELERA!','#ff8a2e',578,1790,446,126,92);txt('m12','¡TE ADELANTAN!','#ff9db0',0,1920,446,126,80);txt('dos','¡LAS DOS!','#ffffff',448,1920,330,126,76);txt('dx','x','#ffffff',780,1920,118,126,104);
 };rotula();
 const viste=E=>{
 gema('g0',E.hex[0],0,(a,b)=>{x.moveTo(a-26,b);x.lineTo(a+16,b-26);x.lineTo(a+16,b+26)},E.osc[0]);
 gema('g1',E.hex[1],258,(a,b)=>x.arc(a,b,23,0,7),E.osc[1]);
 gema('g2',E.hex[2],516,(a,b)=>{x.moveTo(a+26,b);x.lineTo(a-16,b-26);x.lineTo(a-16,b+26)},E.osc[2]);
 for(let i=0;i<8;i++){const v=i>>1,al=i%2;pieza('fan'+i,344+i*50,50,(w,h)=>{x.fillStyle='#fff';x.strokeStyle='#fff';x.lineCap='round';x.beginPath();x.arc(25,44,[11,10,11,12][v],0,7);x.fill();if(v===1){x.beginPath();x.ellipse(25,50,14,19,0,0,7);x.fill()}if(v===2){x.fillRect(12,32,26,6);x.fillRect(16,24,18,10)}if(v===3){x.beginPath();x.arc(25,30,7,0,7);x.fill()}x.beginPath();x.moveTo(13,70);x.quadraticCurveTo(25,52,37,70);x.lineTo(39,128);x.lineTo(11,128);x.fill();x.lineWidth=7;x.beginPath();if(al){x.moveTo(14,72);x.lineTo(7,48);x.lineTo(v%2?4:12,24);x.moveTo(36,72);x.lineTo(43,48);x.lineTo(v%2?46:38,24)}else{x.moveTo(14,72);x.lineTo(5,86);x.lineTo(14,98);x.moveTo(36,72);x.lineTo(45,60);x.lineTo(44,38)}x.stroke()})}
 };
 x.setTransform(1,0,0,1,0,0);return{c,S,x,viste,rotula};
}
function Pista(cv,op){
 op=op||{};const A=atlas(),S=A.S;let E=ESCENAS.galaxia,quien='galaxia',fino=true,C=E.hex.map(rgb),FAN=E.gente.map(rgb),FO=pintaEscena('galaxia',2048);A.viste(E);let gl=null,txB,U0=0,UW=1,pv=null,c2=null,W=1,H=1,esc=1,prog,buf,uS,txA;
 const MAXQ=3200,D=new Float32Array(MAXQ*4*9),IX=new Uint16Array(MAXQ*6);let nq=0;
 for(let i=0;i<MAXQ;i++){const o=i*6,v=i*4;IX[o]=v;IX[o+1]=v+1;IX[o+2]=v+2;IX[o+3]=v;IX[o+4]=v+2;IX[o+5]=v+3}
 function ini(){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 u;attribute vec4 c;uniform vec2 s;varying vec2 v;varying vec4 k;void main(){v=u;k=c;vec2 q=vec2(p.x/s.x*2.-1.,1.-p.y/s.y*2.);gl_Position=vec4(q*p.z,0.,p.z);}'));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;varying vec4 k;uniform sampler2D a;uniform sampler2D b;void main(){gl_FragColor=v.x>=2.?vec4(texture2D(b,v-vec2(2.,0.)).rgb*k.rgb,1.):texture2D(a,v)*k;}'));
  gl.linkProgram(prog);gl.useProgram(prog);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,D.byteLength,gl.DYNAMIC_DRAW);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IX,gl.STATIC_DRAW);
  [['p',3,0],['u',2,12],['c',4,20]].forEach(([n,k,o])=>{const l=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,36,o)});
  const tex=(u,im,n,mip)=>{gl.activeTexture(gl.TEXTURE0+u);const o=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(prog,n),u);return o};
  txA=tex(0,A.c,'a',true);txB=tex(1,FO,'b',false);uS=gl.getUniformLocation(prog,'s');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 }
 if(!op.solo2d)try{gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(gl)ini()}catch(e){gl=null}
 if(!gl){c2=cv.getContext('2d');if(!c2){const n=cv.cloneNode();cv.parentNode.replaceChild(n,cv);cv=n;c2=cv.getContext('2d')}}
 cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{try{ini();gl.viewport(0,0,cv.width,cv.height)}catch(e){}});
 /* cuatro esquinas [x,y,w]; luz=1 suma brillo en vez de tapar */
 function q(s,a,b,c,d,col,al,luz,al2){
  const t=S[s];al2=al2===undefined?al:al2;
  if(c2){const sol=(p,ca)=>{c2.globalAlpha=Math.min(1,ca);c2.fillStyle='rgb('+col.map(v=>v*255|0).join()+')';c2.beginPath();c2.moveTo(a[0],a[1]);c2.lineTo(b[0],b[1]);c2.lineTo(c[0],c[1]);c2.lineTo(d[0],d[1]);c2.fill();c2.globalAlpha=1};
   if(/^(liso|haz|filo|raf)$/.test(s)){if(s==='filo'){c2.globalAlpha=Math.min(1,al2);c2.strokeStyle='rgb('+col.map(v=>v*255|0).join()+')';c2.lineWidth=2;c2.beginPath();c2.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);c2.lineTo((c[0]+d[0])/2,(c[1]+d[1])/2);c2.stroke();c2.globalAlpha=1}else sol(s,(al+al2)/2*(s==='haz'?.5:1))}
   else if(s!=='luz'){c2.globalAlpha=Math.min(1,al);const x0=Math.min(a[0],d[0]),x1=Math.max(b[0],c[0]);c2.drawImage(A.c,t[0]*TX,t[1]*TY,(t[2]-t[0])*TX,(t[3]-t[1])*TY,x0,a[1],x1-x0,d[1]-a[1]);c2.globalAlpha=1}
   return}
  if(nq>=MAXQ)return;let o=nq*36;const P=[a,b,c,d],U=[t[0],t[1],t[2],t[1],t[2],t[3],t[0],t[3]];
  for(let i=0;i<4;i++){const k=i<2?al:al2;D[o++]=P[i][0];D[o++]=P[i][1];D[o++]=P[i][2]||1;D[o++]=U[i*2];D[o++]=U[i*2+1];D[o++]=col[0]*k;D[o++]=col[1]*k;D[o++]=col[2]*k;D[o++]=luz?0:k}nq++;
 }
 /* pieza girada alrededor de un punto: (px,py) es el eje; la pieza cuelga de él */
 const cuelga=(s,px,py,w,h,g,col,al,ey,luz)=>{const C0=Math.cos(g),S0=Math.sin(g),y0=-(ey||0)*h,y1=y0+h,P=(a,b)=>[px+a*C0-b*S0,py+a*S0+b*C0,1];if(c2){c2.save();c2.translate(px,py);c2.rotate(g);const t=S[s];c2.globalAlpha=al;c2.drawImage(A.c,t[0]*TX,t[1]*TY,(t[2]-t[0])*TX,(t[3]-t[1])*TY,-w/2,y0,w,h);c2.restore();return}q(s,P(-w/2,y0),P(w/2,y0),P(w/2,y1),P(-w/2,y1),col,al,luz)};
 const caja=(s,x,y,w,h,col,al,luz)=>q(s,[x,y,1],[x+w,y,1],[x+w,y+h,1],[x,y+h,1],col,al,luz);
 function num(n,cx,cy,h,al){const t=String(n),w=h*.54;[...t].forEach((c,i)=>caja('d'+c,cx-(t.length*w)/2+i*w-h*.1,cy-h/2,h*.83,h,BL,al))}
 const R={webgl:!!gl,C,AHEAD,RACHA,
  tam(w,h,e){W=w;H=h;esc=e;const a=Math.round(w*e),b=Math.round(h*e);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}if(gl)gl.viewport(0,0,a,b);else c2.setTransform(e,0,0,e,0,0)},
  /* cambia de escenario: dibujo de fondo, colores de las notas y público. rapido: solo para verlo mientras se elige */
  escenario(id,rapido){if(!ESCENAS[id])id='galaxia';if(quien===id&&(fino||rapido))return;if(quien!==id){E=ESCENAS[id];C=E.hex.map(rgb);FAN=E.gente.map(rgb);R.C=C;A.viste(E);R.sube()}quien=id;fino=!rapido;FO=pintaEscena(id,rapido?512:2048);if(gl){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,txB);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,FO)}},
  get quien(){return quien},
  sube(){if(gl){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,txA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,A.c);gl.generateMipmap(gl.TEXTURE_2D)}},
  /* fondo sin deformar, con un vaivén lento, y encima las luces del escenario */
  empieza(t,golpe,b,to){nq=0;golpe=golpe||0;const z=.015*Math.sin(t*.11),vw=Math.min(.94,.94*(W/H)/2),u0=.5-vw/2+z,vh=.94,v0=.03+.01*Math.cos(t*.09);
   if(c2)c2.drawImage(FO,u0*FO.width,v0*FO.height,vw*FO.width,vh*FO.height,0,0,W,H);else{const l=.86+.26*golpe;let o=0;[[0,0,0,0],[W,0,1,0],[W,H,1,1],[0,H,0,1]].forEach(p=>{D.set([p[0],p[1],1,2+u0+p[2]*vw,v0+p[3]*vh,l,l,l,1],o);o+=9});nq=1}
   const X=x=>(x/2048-u0)/vw*W,Y=y=>(y/1024-v0)/vh*H,k=H/1024/vh;
   const L={t,b:b===undefined?t*1.8:b,gol:golpe,to:to||[0,0,0],C,
    p(x,y,d,col,al,ach){const a=X(x),w=d*k*(ach&&ach>1?ach:1),h=d*k*(ach||1)/(ach&&ach>1?ach:1);if(al>.01&&a>-w&&a<W+w)caja('luz',a-w/2,Y(y)-h/2,w,h,col,al>1?1:al,1)},
    v(x,y,w,h,g,col,al){const a=X(x),m=(w+h)*k;if(al>.01&&a>-m&&a<W+m)cuelga('liso',a,Y(y),w*k,h*k,g,col,al>1?1:al,.5)},
    f(x,y,l,an,g,col,al){cuelga('foco',X(x),Y(y),an*k*1.6,l*k,g,col,al,1,1)}};E.anima(L);reacciona(quien,L)},
  /* caras de los jugadores: foto o emoji, recortadas y con borde. Se llama al empezar cada canción */
  cabezas(L){return Promise.all(L.slice(0,8).map((c,i)=>new Promise(ok=>{const x=A.x,X=i*128,Y=742,pinta=im=>{x.save();x.clearRect(X,Y,128,150);x.beginPath();x.rect(X,Y,128,150);x.clip();x.translate(X+64,Y+76);
     if(im){x.beginPath();x.ellipse(0,0,54,67,0,0,7);x.fillStyle='#fff';x.fill();x.save();x.beginPath();x.ellipse(0,0,50,63,0,0,7);x.clip();const k=Math.max(102/im.width,128/im.height);x.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);x.restore();x.beginPath();x.ellipse(0,0,54,67,0,0,7);x.strokeStyle=c.col||'#10d2ff';x.lineWidth=5;x.stroke()}
     else{x.font='104px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(c.e||'🙂',0,6)}x.restore();ok()};
    if(c.f){const im=new Image();im.onload=()=>pinta(im);im.onerror=()=>pinta(null);im.src=c.f}else pinta(null)}))).then(()=>R.sube())},
  /* personaje cabezón que baila con el pulso y mueve las manos con cada toque. o: {i cara, col, b pulso, L luces[3], mal 0-1, fiesta} */
  personaje(cx,pie,alto,o){
   const u=alto/10.2;cx+=(o.mx||0)*u;const sombra=pie;pie-=(o.sal||0)*u;const L=o.L||[0,0,0],gi=o.giro?Math.cos(o.giro*2*Math.PI):1,ag=gi<0?Math.min(-.3,gi):Math.max(.3,gi),se=Math.sin(Math.PI*o.b),bo=Math.abs(se)*(o.fiesta?.9:.38)*u,mal=o.mal||0,ba=se*.10+(o.inc||0),d=(se*.35+(o.inc||0)*3.2)*u,T=o.col,cen=L[1]>.3?1:0;
   caja('luz',cx-2.6*u,sombra-.5*u,5.2*u,1*u,[0,0,0],.55/(1+(o.sal||0)*.5));const inc=(o.inc||0);
   cuelga('pierna',cx-.72*u,pie-2.55*u-bo*.6,1.35*u,2.6*u+bo*.5,.10+se*.13,BL,1);cuelga('pierna',cx+.72*u,pie-2.55*u-bo*.6,1.35*u,2.6*u+bo*.5,-.10+se*.13,BL,1);
   const hy=pie-4.75*u-bo,brazo=(sg,lu)=>{const idle=.55+.28*se*sg+(o.fiesta?1.7:0),ac=Math.max(lu,cen),g=sg*(idle+(2.35+(cen?.45:0)-idle)*Math.min(1,ac*1.3))*(1-mal*.7),x=cx+d*.5-sg*1.35*u*ag;cuelga('brazo',x,hy,1.05*u,2.3*u,g,T,1,.06);cuelga('mano',x-Math.sin(g)*1.75*u,hy+Math.cos(g)*1.75*u,1.35*u,2.7*u,g,BL,1,.5)};
   brazo(1,L[0]);brazo(-1,L[2]);
   cuelga('torso',cx+d*.4,pie-2.15*u-bo,3.5*u*ag,3.3*u,ba*.5,T,1,1);
   cuelga('cab'+o.i,cx+d,pie-4.95*u-bo+mal*.35*u,4.3*u*Math.abs(ag),5.05*u,ba*1.6+mal*.28,BL,1,1);
  },
  /* v: {x,y,w,h, s hora de la canción, N notas del juez, beats, nv, luz[3], fx[], movil, simple, mant[3], alfa} */
  vista(v){
   const fin=v.movil?.262:.345,linea=v.y+v.h*(v.movil?.71:.79),DZ=5.2,hor=v.y+v.h*((fin*(1+DZ)-(v.movil?.71:.79))/DZ),cx=v.x+v.w/2,hw=Math.min(v.w*(v.movil?.485:.455),v.h*(v.movil?9:.64)),ah=(AHEAD[v.nv]||2)*(v.ahk||1),pu=v.b||0,gol=Math.max(0,1-3.2*(pu-Math.floor(pu))),yf=v.y+v.h*fin;
   /* el muñeco responde: se lanza al lado que tocas, salta con los dobles y da una vuelta entera en cada racha grande */
   if(v.per){const p=v.per;if(p.x===undefined){p.x=p.vx=p.y=p.vy=0;p.ft=-1;p.gt=-9e9;p.at=v.ahora}const dt=Math.min(.05,Math.max(0,(v.ahora-p.at)/1000));p.at=v.ahora;
    for(let n=v.fx?v.fx.length-1:-1;n>=0&&v.fx[n].t>p.ft;n--){const f=v.fx[n];if(f.r===4)p.vy=Math.max(p.vy,19);else if(f.r>0&&f.r<4&&f.z>=0){p.vx+=(f.z-1)*26;if(p.y<.6)p.vy=Math.max(p.vy,f.z===1?15:f.r===3?11:8)}}if(v.fx&&v.fx.length)p.ft=Math.max(p.ft,v.fx[v.fx.length-1].t);
    const ob=v.luz?(v.luz[2]-v.luz[0])*1.5:0;p.vx+=((ob-p.x)*120-p.vx*13)*dt;p.x=Math.max(-2.6,Math.min(2.6,p.x+p.vx*dt));p.vy-=62*dt;p.y+=p.vy*dt;if(p.y<0){p.y=0;p.vy=0}}
   const k=dt=>Math.max(v.movil?.69:.87,1+dt/ah*DZ),P=(X,w,up)=>[cx+X*hw/w,hor+(linea-hor)/w-(up||0)*hw/w,w],lz=z=>-1+z*2/3,far=1+DZ,near=v.movil?.69:.83;
   const suelo=(s,x0,x1,w0,w1,col,a0,a1,l)=>q(s,P(x0,w1),P(x1,w1),P(x1,w0),P(x0,w0),col,a1,l,a0);
   /* escenario: focos, ecualizador, público y suelo de luz */
   if(v.per){const T=v.per.col,R0=v.h*.3,x0=v.x+2,x1=v.x+v.w-2;
    const cl=E.claro?.35:1;caja('luz',cx-R0*1.25,yf-R0*1.5,R0*2.5,R0*2.1,T,(.30+.28*gol)*cl,1);
    if(!v.simple)[[-.75,C[0]],[.75,C[2]]].forEach(([k0,c])=>{const a=Math.sin(pu*.8+k0*2)*.16,xx=cx+k0*Math.min(v.w*.42,R0*1.25),ht=R0*1.25,an=R0*.42,ox=Math.tan(a)*ht;q('foco',[xx-an*.2+ox,yf-ht,1],[xx+an*.2+ox,yf-ht,1],[xx+an,yf,1],[xx-an,yf,1],c,.5*cl,1)});
    const nb=v.simple?9:15,an=Math.min(v.w*.94,R0*3.6),bw=an/nb;for(let i=0;i<nb;i++){const e=Math.abs(i-(nb-1)/2)/(nb/2),hh=R0*(.16+.42*(1-e*.5)*Math.abs(Math.sin(i*2.3+Math.floor(pu*2)*1.7))*(.45+.55*gol));caja('liso',cx-an/2+i*bw+bw*.16,yf-hh,bw*.68,hh,i<nb/2?C[0]:C[2],E.claro?.2:.34,1)}
    const gh=R0*.46,pa=gh*.36,ani=v.combo>=10?1.7:1;for(let fi=v.simple?1:0;fi<2;fi++)for(let sd=-1;sd<2;sd+=2){const de=cx+sd*(R0*.40+(fi?0:pa*.5)),n=Math.min(v.simple?6:12,Math.floor(((sd<0?de-x0:x1-de)-pa*.2)/pa));for(let i=0;i<n;i++){const id=i*7+fi*3+(sd>0?5:0),f=(id*.37)%1,ba=pu+f*.35,hop=Math.abs(Math.sin(Math.PI*ba))*gh*.13*ani*(.5+f),po=(Math.floor(ba)+id)%2||v.combo>=30?1:0,gx=de+sd*(i+.5)*pa,g=Math.sin(Math.PI*ba)*.09*ani,co=id%5===0?T.map((c,k)=>c*.45+FAN[fi][k]*.55):FAN[fi],yy=yf-(fi?0:gh*.16);cuelga('fan'+(id%4*2+po),gx,yy-hop+gh*.06,pa*1.22,gh,g,co,1,1);if(v.combo>=10&&po&&id%3===0&&!v.simple)caja('luz',gx-pa*.5+g*gh,yy-hop-gh*.95,pa,pa,C[id%3],.95,1)}}
    if(v.beats&&!v.simple){let i=v.bi||0;for(;i<v.beats.length&&v.beats[i]<v.s+ah;i++){if(v.beats[i]<v.s-.15)continue;const w=k(v.beats[i]-v.s),lim=v.w/2/hw*w;if(lim>1.1)[-1,1].forEach(m=>suelo('liso',Math.min(1.05*m,lim*m),Math.max(1.05*m,lim*m),w,w*1.014,m<0?C[0]:C[2],.20*(1-(w-1)/DZ),undefined,1))}}
    if(v.combo>=20)caja('luz',cx-R0*.8,yf-R0*1.25,R0*1.6,R0*1.5,[1,.75,.2],.35+.3*gol,1);
    R.personaje(cx,yf+v.h*.012,v.h*(v.movil?.20:.315),{i:v.per.i,col:T,b:pu,L:v.luz,mal:v.per.mal||0,fiesta:v.combo>=30,mx:v.per.x,sal:v.per.y,inc:Math.max(-.3,Math.min(.3,v.per.x*.12)),giro:v.ahora-v.per.gt<620?(v.ahora-v.per.gt)/620:0});
   }
   /* pista */
   suelo('liso',-1,1,near,2.2,E.piso[0],.9,.84);suelo('liso',-1,1,2.2,far,E.piso[1],.84,.12);
   for(let z=0;z<3;z++){const L=v.luz?v.luz[z]:0;suelo('liso',lz(z),lz(z+1),near,2.6,C[z],.10+.05*(z!==1),.02,1);if(L>0)suelo('haz',lz(z),lz(z+1),near,far*.8,C[z],.75*L,0,1);
    if(v.movil){suelo('haz',lz(z)+.02,lz(z+1)-.02,near,.97,C[z],.30+.6*L,.42+.5*L,1)}}
   for(let i=0;i<4;i++){const e=i%3===0,x=lz(i),g=e?.075:.035;suelo('filo',x-g,x+g,near,far,i<2?C[0]:C[2],e?1:.5,e?.35:0,1)}
   if(v.beats){let i=v.bi||0;while(i<v.beats.length&&v.beats[i]<v.s-.2)i++;v.bi=i;for(;i<v.beats.length&&v.beats[i]<v.s+ah;i++){const w=k(v.beats[i]-v.s),b=v.uno?v.uno[i]:i%4===0;suelo('liso',-1,1,w,w*(b?1.03:1.012),b?[.75,.9,1]:[.5,.7,1],(b?.62:.2)*(1-(w-1)/DZ),undefined,1)}}
   {const yb=Math.min(v.y+v.h,P(0,near)[1]);caja('liso',v.x,yb,v.w,v.y+v.h-yb+1,E.piso[0],.9)}
   /* línea de golpeo */
   suelo('filo',-1,1,.985,1.015,BL,0,0,1);suelo('liso',-1,1,.991,1.009,BL,.9,.9,1);
   for(let z=0;z<3;z++){const L=v.luz?v.luz[z]:0,a=P(lz(z)+.02,1),b=P(lz(z+1)-.02,1),w=b[0]-a[0],h=w*.42,m=(a[0]+b[0])/2,c=C[z],e=1+.06*gol-.10*L,gw=w*.9*e,gh=h*.86*e;
     caja('aro',m-w/2,a[1]-h/2,w,h,c,.55+.3*gol+.15*L,1);if(L>0)caja('luz',m-w*.75,a[1]-h*1.5,w*1.5,h*3,c,L*.9,1);
     caja('g'+z,m-gw/2,a[1]-gh*(.62-.16*L),gw,gh,[.34+.66*L,.34+.66*L,.38+.62*L],.55+.45*L)}
   /* notas, de lejos a cerca */
   const N=v.ko?[]:v.N||[];let i=v.ni||0;while(i<N.length&&N[i].t+(N[i].d||0)<v.s-.7)i++;v.ni=i;let j=i;while(j<N.length&&N[j].t<v.s+ah)j++;
   const gema=(z,t,al)=>{const w=k(t-v.s),m=.035,a=P(lz(z)+m,w),b=P(lz(z+1)-m,w),h=(b[0]-a[0])*(v.w<v.h*.55&&!v.movil?.5:.4),al2=al*Math.min(1,(far-w)*1.6);
     caja('liso',a[0]+h*.3,a[1]+h*.18,b[0]-a[0]-h*.6,h*.42,[.01,.01,.06],al2*.6);if(!v.simple)caja('luz',a[0]-h*.5,a[1]-h*1.1,b[0]-a[0]+h,h*2,C[z],al2*.35,1);caja('g'+z,a[0],a[1]-h*.72,b[0]-a[0],h,BL,al2)};
   /* relevos: raya del color de quien recoge el turno */
   if(v.rel)for(const r of v.rel){const d=r[0]-v.s;if(d<-.25||d>ah)continue;const w=k(d),a=Math.min(1,(far-w)*1.6);suelo('liso',-1.12,1.12,w*.985,w*1.045,r[1],.9*a,.9*a);suelo('liso',-1.12,1.12,w,w*1.016,BL,a,a)}
   /* a ciegas: niebla desde la línea hacia arriba; dentro solo se ve cuándo, no dónde */
   if(v.cie&&!v.ko){const w=k(v.cie);suelo('liso',-1,1,near,w,[.04,.05,.2],.72,.5);suelo('filo',-1.05,1.05,w*.985,w*1.03,[.4,.9,1],1,1,1);suelo('liso',-1,1,w*.995,w*1.012,[.5,.95,1],.9,.9,1)}
   const ciega=(o,al)=>{const w=k(o.t-v.s),a=P(0,w),h=hw*.34/a[2],al2=al*Math.min(1,(far-w)*1.6);if(o.k===2){const w1=k(Math.min(v.cie,o.t+o.d-v.s));if(w1>w)suelo('haz',-.93,.93,w,w1,[.6,.75,1],.4*al2,.18*al2)}suelo('liso',-.97,.97,w*.96,w*1.05,[.02,.03,.14],al2,al2);suelo('liso',-.95,.95,w*.975,w*1.032,[.72,.9,1],al2,al2);caja('int',a[0]-h*.42,a[1]-h*.62,h*.84,h,BL,al2)};
   /* la bomba late en rojo; al cruzar la línea sin que la toquen se apaga */
   const bomba=(z,t,al)=>{const w=k(t-v.s),m=.01,a=P(lz(z)+m,w),b=P(lz(z+1)-m,w),h=(b[0]-a[0])*(v.w<v.h*.55&&!v.movil?.5:.4),al2=al*Math.min(1,(far-w)*1.6),l=.55+.45*Math.sin(v.s*11);caja('luz',a[0]-h*.7,a[1]-h*1.6,b[0]-a[0]+h*1.4,h*2.6,[1,.1,.16],al2*(.45+.4*l),1);caja('bomba',a[0],a[1]-h*.953,b[0]-a[0],h*1.233,BL,al2)};
   for(let n=j-1;n>=i;n--){const o=N[n],mal=o.r===0,viejo=v.s-o.t;
    if(o.k===4){if(o.r===null&&viejo<.3||o.r===3&&viejo<.3)bomba(o.z,o.t,viejo>.06?Math.max(0,1-(viejo-.06)/.24):1);continue}
    const ap=o.r<0||o.oj?.3:1;if(v.cie&&o.r===null&&(o.k!==2||o.q===null)&&o.t-v.s<v.cie){if(viejo<.3)ciega(o,viejo>.04?Math.max(0,1-(viejo-.04)/.26):1);continue}
    if(o.k===3){if(o.n>=o.c&&!o.av){o.av=1;v.msg={m:METRA,t:v.ahora}}const w0=k(Math.max(0,o.t-v.s)),w1=k(Math.min(ah,o.t+o.d-v.s));if(o.r===null&&w1>w0){suelo('haz',-.98,.98,w0,w1,RA,mal?.15:.5,mal?.05:.25);const a=P(0,(w0+Math.min(w1,w0*1.9))/2);if(!mal){const q2=o.c-o.n,hh=hw*.3/a[2];if(o.t-v.s<.5&&q2>0)num(q2,a[0],a[1],hh*1.35,1);else caja('rap',a[0]-hh*2.1,a[1]-hh/2,hh*4.3,hh,BL,1)}}continue}
    if(o.k===2){const act=o.q!==null&&o.r===null,w0=k(Math.max(act?0:-1,o.t-v.s)),w1=k(Math.min(ah,o.t+o.d-v.s));if(w1>w0&&!(o.r>0)){const a=lz(o.z)+.1,b=lz(o.z+1)-.1;suelo('haz',a,b,w0,w1,C[o.z],(mal?.2:act?1:.75)*ap,(mal?.1:act?.9:.5)*ap);if(act)suelo('haz',a,b,w0,w1,BL,.35+.2*Math.sin(v.s*40),.2,1)}
      if((o.r===null||o.r<0)&&!mal&&(act||viejo<.3)){gema(o.z,act?v.s:o.t,ap);if(!v.simple&&!act&&ap===1){const a=P((lz(o.z)+lz(o.z+1))/2,k(o.t+o.d*.45-v.s)),hh=hw*.16/a[2];caja('man',a[0]-hh*2,a[1]-hh/2,hh*4.3,hh,BL,.9)}}continue}
    if(o.r!==null&&o.r>0||viejo>.3)continue;const al=(mal?.45:ap)*(viejo>.04?Math.max(0,1-(viejo-.04)/.26):1);
    if(o.k===1){const w=k(o.t-v.s);suelo('liso',lz(0)+.3,lz(3)-.3,w*.97,w*1.05,ORO,.95*al,.95*al);suelo('liso',lz(0)+.3,lz(3)-.3,w*.99,w*1.03,BL,al,al);{const a=P(0,w),hh=hw*.3/a[2];if(al>.5)caja('dos',a[0]-hh*1.3,a[1]-hh*.72,hh*2.6,hh,BL,al*Math.min(1,(far-w)*1.6))}if(o.h[0]===undefined)gema(0,o.t,al);if(o.h[2]===undefined)gema(2,o.t,al)}
    else gema(o.z,o.t,al)}
   /* efectos: {z,r,t} */
   if(v.fx)for(let n=v.fx.length-1;n>=0;n--){const f=v.fx[n],e=(v.ahora-f.t)/1000;if(e>.75){v.fx.splice(n,1);continue}
    if(f.z<0||f.r<=0||e>.62)continue;
    const a=P((lz(f.z)+lz(f.z+1))/2,1),bum=f.r===4,c=bum?[1,.36,.08]:f.r===5?[.4,1,.6]:C[f.z],top=f.r===3||bum,zw=hw*2/3*(bum?1.5:f.r===5?.7:1),U=Math.min(1,e/.32),q1=1-U,y=a[1];
    /* columna de luz, destello, dos ondas y trozos de la ficha que saltan */
    if(U<1){const bh=v.h*(top?.5:.3)*(.5+.5*U),bw=zw*(.95-.5*U);q('haz',[a[0]-bw*.35,y-bh,1],[a[0]+bw*.35,y-bh,1],[a[0]+bw/2,y,1],[a[0]-bw/2,y,1],c,0,1,q1*(top?.95:.6));
     const s=zw*(.6+.9*U);caja('luz',a[0]-s,y-s*.9,s*2,s*1.8,c,q1,1);caja('luz',a[0]-s*.45,y-s*.45,s*.9,s*.9,BL,q1,1);caja('aro',a[0]-s,y-s*.45,s*2,s*.9,c,q1,1);
     if(!v.simple){const s2=zw*(.3+1.25*U);caja('aro',a[0]-s2,y-s2*.45,s2*2,s2*.9,BL,q1*.7,1)}
     if(top){const k=zw*(.55+.5*U)*(1-U*.4);cuelga('chispa',a[0],y-zw*.1,k*2,k*2,U*.9+f.t%3,ORO,q1,.5,1);caja('luz',a[0]-zw*1.5,y-zw*.05,zw*3,zw*.1,BL,q1,1)}}
    const cn=v.simple||f.mudo?4:top?12:8,p=e/.62;for(let m=0;m<cn;m++){const an=(m+.5)/cn*Math.PI+((f.t*7+m*13)%10)/18,vl=zw*(1.1+(m*37%10)/8),dx=Math.cos(an)*vl*p,dy=Math.sin(an)*vl*1.25*p-zw*1.7*p*p,k=zw*(m%3?.075:.13)*(1-p*.6);if(m%3===0&&!v.simple)cuelga('chispa',a[0]+dx,y-dy,k*2.6,k*2.6,p*6+m,top?ORO:c,1-p,.5,1);else caja('luz',a[0]+dx-k*1.3,y-dy-k*1.3,k*2.6,k*2.6,m%2?BL:c,1-p,1)}}
   /* mensajes de racha */
   if(v.cu===undefined)v.cu=v.combo;if(v.combo!==v.cu){for(let m=0;m<RACHA.length;m++)if(v.cu<RACHA[m][0]&&v.combo>=RACHA[m][0]&&v.combo-v.cu<6){v.msg={m,t:v.ahora,n:RACHA[m][0],g:m};if(v.per)v.per.gt=v.ahora}if(v.combo>150&&v.combo%50===0&&v.combo-v.cu<6)v.msg={m:6,t:v.ahora,n:v.combo,g:6};if(v.combo%10===0&&v.combo>v.cu&&!v.msg)v.msg={m:-1,t:v.ahora,n:v.combo,g:Math.min(6,v.combo/25|0)};if(v.combo<3&&v.cu>=15)v.msg={m:ROTA,t:v.ahora};v.cu=v.combo}
   /* la canción se viene arriba: aviso un compás antes */
   if(v.av){if(v.ai===undefined||v.ai&&v.av[v.ai-1]>v.s+4)v.ai=0;while(v.ai<v.av.length&&v.av[v.ai]<v.s-1)v.ai++;if(v.ai<v.av.length&&v.av[v.ai]-v.s<1.6&&!v.msg){v.ai++;v.msg={m:ACEL,t:v.ahora}}}
   if(v.msg){const e=(v.ahora-v.msg.t)/1000,m=v.msg.m,ro=m===ROTA,ra=v.msg.n>0,gr=ra?v.msg.g:0,du=ro?.9:ra?1.25+gr*.08:1.35;if(e>du)v.msg=null;else{
     const en=Math.min(1,e/.13),sa=e>du-.3?(du-e)/.3:1,pr=m>=LIDER?3.54:3.45,/* los mensajes van arriba, sobre el personaje: nunca encima de los botones que vienen */hh=Math.min(v.w*.62/3.45,v.h*(v.movil?.062:.09))*(ro?.85:1),z=(1+.5*(1-en)*(1-en))*(1+.05*Math.sin(e*22)*Math.max(0,1-e*2)),
      co=ro?[1,.3,.4]:m===LIDER?ORO:m===PASAN||m===ATACA?[1,.45,.55]:m===AYUDA?[.4,1,.6]:m===ACEL?[1,.5,.15]:m===METRA?RA:rgb(RACHA[m<0?Math.min(6,gr):m][2]),dx=e<.3&&!ro?Math.sin(e*90)*hh*.06*(1-e/.3):0,
      /* la racha asoma con un saltito */
      sub=ra?1-Math.pow(1-Math.min(1,e/.45),3):1,yy=v.y+v.h*(v.movil?.17:.20)+(ra?hh*(1-sub)*.8:0);
     if(!ro){if(!v.simple)for(let i=0;i<8+gr;i++)cuelga('foco',cx,yy,hh*.6,hh*(2.5+gr*.35),i*2*Math.PI/(8+gr)+e*.8,co,.5*sa*en,1,1);caja('luz',cx-hh*3,yy-hh*1.5,hh*6,hh*3,co,.7*sa,1);for(let r=0;r<(gr>1&&!v.simple?3:1);r++){const q0=e-r*.12;if(q0>0&&q0<.4){const s=hh*(.6+q0*(9+gr*2));caja('aro',cx-s,yy-s*.6,s*2,s*1.2,co,1-q0/.4,1)}}}
     if(ra){
      if(!v.simple||gr>1){const nc=v.simple?8:14+gr*5;for(let i=0;i<nc;i++){const an=i*2.4,vl=hh*(2+(i*37%10)*.34)*(1+gr*.14),pq=Math.min(1,e/1.05),x=cx+Math.cos(an)*vl*pq,y=Math.min(yf,yy-Math.sin(an)*vl*pq+v.h*.05*pq*pq),kk=hh*(.1+(i%3)*.05)*(1-pq*.7);cuelga('chispa',x,y,kk*2.6,kk*2.6,e*7+i,i%3?co:BL,(1-pq)*.95,.5,1)}}
      const t=String(v.msg.n),H2=hh*(1.15+gr*.05)*z,w=H2*.54,an=(t.length+.8)*w,Y=yy-(m<0?0:hh*.5+H2*.42);caja('dx',cx-an/2+dx,Y-H2*.34,w*.95,H2*.8,co,en*sa);[...t].forEach((c,i)=>caja('d'+c,cx-an/2+(i+.8)*w+dx,Y-H2/2,H2*.83,H2,i%2?BL:[1,.95,.8],en*sa))}
     if(m>=ATACA){const l=hh*1.9*z;caja('m'+m,cx-l/2+dx,yy-l/2,l,l,BL,en*sa)}else if(m>=0)caja('m'+m,cx-hh*pr/2*z+dx,yy-hh/2*z,hh*pr*z,hh*z,BL,en*sa)}}
   if(v.fx&&v.fx.length){const f=v.fx[v.fx.length-1],e=(v.ahora-f.t)/1000,p=Math.min(1,e*9),a=e>.5?1-(e-.5)*4:1;/* el «¡perfecto!» sale debajo de la línea, en la columna que se ha tocado: por ahí ya han pasado los botones. En pistas bajitas (5 o más jugadores), a los pies del personaje */if(a>0){const zo=f.z<0?1:f.z,hh=Math.min(hw*.165,v.h*.058)*(.75+.25*p),xj=Math.max(v.x+hh*2.1,Math.min(v.x+v.w-hh*2.1,P((lz(zo)+lz(zo+1))/2,.92)[0]));caja('j'+Math.max(0,f.r),xj-hh*2.15,(!v.movil&&v.h<300?v.y+v.h*.32:linea+v.h*(v.movil?.10:.078))-hh/2,hh*4.3,hh,BL,a)}}
   if(v.ko){caja('liso',v.x+1,v.y,v.w-2,v.h,[.01,0,.04],.62);const hh=Math.min(v.w*.9/3.45,v.h*.17);caja('m9',cx-hh*1.725,v.y+v.h*.5-hh/2,hh*3.45,hh,BL,1);return}
   if(v.combo>4&&!(v.msg&&v.msg.n))num(v.combo,v.movil?v.x+v.w*.84:v.x+v.w-Math.min(v.w*.15,v.h*.22),v.y+v.h*(v.movil?.19:.16),Math.min(hw*.36,v.h*.17)*(1+.14*gol),.95);
  },
  bola(x,y,d,col,al){caja('luz',x-d/2,y-d/2,d,d,col,al,1)},
  /* confeti para el final */
  confeti(t){const c=[...C,ORO,BL];for(let i=0;i<64;i++){const v=.07+(i*37%17)/17*.09,y=((t*v+(i*.137)%1)%1.12-.06)*H,x=((i*.618)%1)*W+Math.sin(t*1.3+i)*W*.018,g=t*(1+i%4)+i,a=H*.011*(1+i%3*.35);cuelga('liso',x,y,a*1.1*Math.abs(Math.cos(t*3+i))+1,a*1.9,g,c[i%c.length],.95,.5)}},
  acaba(){if(!gl)return;gl.uniform2f(uS,W,H);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.subarray(0,nq*36));gl.drawElements(gl.TRIANGLES,nq*6,gl.UNSIGNED_SHORT,0)},
  get piezas(){return nq}
 };
 if(document.fonts&&document.fonts.load)document.fonts.load('40px Lilita').then(f=>{if(f.length){A.rotula();R.sube()}}).catch(()=>{});
 return R;
}
g.Pista=Pista;
})(window);
