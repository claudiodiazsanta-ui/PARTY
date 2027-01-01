/* Pista: dibuja las autopistas de notas. Un solo lienzo WebGL y una sola orden de dibujo para todos los jugadores.
   Si el aparato no tiene WebGL, usa un dibujo 2D sencillo con las mismas piezas. */
(function(g){
const C=[[.06,.82,1],[.60,.45,1],[1,.27,.72]],BL=[1,1,1],RA=[1,.62,.15],HEX=['#10d2ff','#9a73ff','#ff45b8'];
const AHEAD={f:2.3,m:2,d:1.7,x:1.4},TX=1024;
const PAL=['¡FALLO!','VALE','¡BIEN!','¡PERFECTO!'],PC=['#ff5b6e','#ffffff','#6dffb0','#5df2ff'];
function atlas(){
 const c=document.createElement('canvas');c.width=c.height=TX;const x=c.getContext('2d'),S={};
 const en=(n,px,py,w,h,f)=>{x.save();x.beginPath();x.rect(px,py,w,h);x.clip();x.translate(px,py);f(w,h);x.restore();S[n]=[(px+1)/TX,(py+1)/TX,(px+w-1)/TX,(py+h-1)/TX]};
 x.fillStyle='#fff';en('liso',0,0,16,16,(w,h)=>x.fillRect(0,0,w,h));
 en('luz',20,0,128,128,(w,h)=>{const q=x.createRadialGradient(64,64,0,64,64,63);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.55)');q.addColorStop(.6,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,w,h)});
 en('filo',150,0,64,16,(w,h)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.38,'rgba(255,255,255,.22)');q.addColorStop(.47,'rgba(255,255,255,1)');q.addColorStop(.53,'rgba(255,255,255,1)');q.addColorStop(.62,'rgba(255,255,255,.22)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,w,h)});
 en('haz',150,20,64,16,(w,h)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.14,'rgba(255,255,255,.35)');q.addColorStop(.5,'rgba(255,255,255,.55)');q.addColorStop(.86,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,.9)');x.fillStyle=q;x.fillRect(0,0,w,h)});
 en('aro',220,0,192,128,(w,h)=>{x.strokeStyle='#fff';x.lineWidth=7;x.shadowColor='#fff';x.shadowBlur=12;x.beginPath();x.ellipse(w/2,h/2,w/2-16,h/2-16,0,0,7);x.stroke();x.globalAlpha=.25;x.fill()});
 const gema=(n,i,px,f)=>en(n,px,140,256,112,(w,h)=>{const r=30,q=x.createLinearGradient(0,10,0,h-8);q.addColorStop(0,'#fff');q.addColorStop(.18,i);q.addColorStop(1,i);x.shadowColor=i;x.shadowBlur=14;x.fillStyle=q;x.beginPath();x.moveTo(14+r,14);x.lineTo(w-14-r,14);x.quadraticCurveTo(w-14,14,w-14,h/2);x.quadraticCurveTo(w-14,h-14,w-14-r,h-14);x.lineTo(14+r,h-14);x.quadraticCurveTo(14,h-14,14,h/2);x.quadraticCurveTo(14,14,14+r,14);x.fill();x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=6;x.stroke();x.fillStyle='#fff';x.beginPath();f(w/2,h/2);x.fill()});
 gema('g0',HEX[0],0,(a,b)=>{x.moveTo(a-26,b);x.lineTo(a+16,b-26);x.lineTo(a+16,b+26)});
 gema('g1',HEX[1],258,(a,b)=>x.arc(a,b,23,0,7));
 gema('g2',HEX[2],516,(a,b)=>{x.moveTo(a+26,b);x.lineTo(a-16,b-26);x.lineTo(a-16,b+26)});
 en('raf',776,140,240,112,(w,h)=>{x.fillStyle='rgba(255,255,255,.28)';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=15;for(let i=-1;i<5;i++){x.beginPath();x.moveTo(i*60,h);x.lineTo(i*60+45,0);x.stroke()}});
 x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 const txt=(n,t,col,px,py,w,h,fs)=>en(n,px,py,w,h,()=>{x.font='italic 900 '+fs+'px system-ui,Roboto,sans-serif';while(x.measureText(t).width>w-30&&fs>12){fs-=2;x.font='italic 900 '+fs+'px system-ui,Roboto,sans-serif'}x.lineWidth=fs*.2;x.strokeStyle='#0b0a2a';x.strokeText(t,w/2,h/2+2);x.shadowColor=col;x.shadowBlur=12;x.fillStyle=col;x.fillText(t,w/2,h/2+2)});
 PAL.forEach((t,i)=>txt('j'+i,t,PC[i],(i%2)*512,260+(i>>1)*120,510,118,84));txt('rap','¡RÁPIDO!',"#ffc24a",0,500,510,118,84);txt('man','MANTÉN',"#ffffff",512,500,510,118,76);
 for(let i=0;i<10;i++)txt('d'+i,String(i),'#ffffff',i*100,620,98,118,92);
 x.setTransform(1,0,0,1,0,0);return{c,S};
}
function fondo(){                                   /* espacio: nebulosas azules y estrellas, pintado una sola vez */
 const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');let q=x.createLinearGradient(0,0,0,512);q.addColorStop(0,'#060720');q.addColorStop(.45,'#0c1146');q.addColorStop(.7,'#101a5c');q.addColorStop(1,'#050616');x.fillStyle=q;x.fillRect(0,0,1024,512);
 let s=11;const r=()=>{s=s*16807%2147483647;return s/2147483647};
 [['40,120,255',.34],['140,60,255',.3],['0,210,255',.2],['255,60,190',.14],['30,90,255',.3],['110,60,240',.22]].forEach(([k,a])=>{const px=r()*1024,py=60+r()*260,R=150+r()*190;q=x.createRadialGradient(px,py,0,px,py,R);q.addColorStop(0,'rgba('+k+','+a+')');q.addColorStop(1,'rgba('+k+',0)');x.fillStyle=q;x.fillRect(0,0,1024,512)});
 for(let i=0;i<260;i++){x.fillStyle='rgba(255,255,255,'+(.25+r()*.7)+')';const z=r()<.1?2:1;x.fillRect(r()*1024,r()*512,z,z)}return c;
}
function Pista(cv,op){
 op=op||{};const A=atlas(),FO=fondo(),S=A.S;let gl=null,c2=null,W=1,H=1,esc=1,prog,buf,uS,locs,t1,t2;
 const MAXQ=3200,D=new Float32Array(MAXQ*4*9),IX=new Uint16Array(MAXQ*6);let nq=0;
 for(let i=0;i<MAXQ;i++){const o=i*6,v=i*4;IX[o]=v;IX[o+1]=v+1;IX[o+2]=v+2;IX[o+3]=v;IX[o+4]=v+2;IX[o+5]=v+3}
 function ini(){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 u;attribute vec4 c;uniform vec2 s;varying vec2 v;varying vec4 k;void main(){v=u;k=c;vec2 q=vec2(p.x/s.x*2.-1.,1.-p.y/s.y*2.);gl_Position=vec4(q*p.z,0.,p.z);}'));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;varying vec4 k;uniform sampler2D a;uniform sampler2D b;void main(){gl_FragColor=v.x>=2.?vec4(texture2D(b,v-vec2(2.,0.)).rgb*k.rgb,1.):texture2D(a,v)*k;}'));
  gl.linkProgram(prog);gl.useProgram(prog);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,D.byteLength,gl.DYNAMIC_DRAW);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IX,gl.STATIC_DRAW);
  [['p',3,0],['u',2,12],['c',4,20]].forEach(([n,k,o])=>{const l=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,36,o)});
  const tex=(u,im,n,mip)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(prog,n),u)};
  tex(0,A.c,'a',true);tex(1,FO,'b',false);uS=gl.getUniformLocation(prog,'s');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 }
 if(!op.solo2d)try{gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(gl)ini()}catch(e){gl=null}
 if(!gl){c2=cv.getContext('2d');if(!c2){const n=cv.cloneNode();cv.parentNode.replaceChild(n,cv);cv=n;c2=cv.getContext('2d')}}
 cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{try{ini();gl.viewport(0,0,cv.width,cv.height)}catch(e){}});
 /* cuatro esquinas [x,y,w]; luz=1 suma brillo en vez de tapar */
 function q(s,a,b,c,d,col,al,luz,al2){
  const t=S[s];al2=al2===undefined?al:al2;
  if(c2){const sol=(p,ca)=>{c2.globalAlpha=Math.min(1,ca);c2.fillStyle='rgb('+col.map(v=>v*255|0).join()+')';c2.beginPath();c2.moveTo(a[0],a[1]);c2.lineTo(b[0],b[1]);c2.lineTo(c[0],c[1]);c2.lineTo(d[0],d[1]);c2.fill();c2.globalAlpha=1};
   if(/^(liso|haz|filo|raf)$/.test(s)){if(s==='filo'){c2.globalAlpha=Math.min(1,al2);c2.strokeStyle='rgb('+col.map(v=>v*255|0).join()+')';c2.lineWidth=2;c2.beginPath();c2.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);c2.lineTo((c[0]+d[0])/2,(c[1]+d[1])/2);c2.stroke();c2.globalAlpha=1}else sol(s,(al+al2)/2*(s==='haz'?.5:1))}
   else if(s!=='luz'){c2.globalAlpha=Math.min(1,al);const x0=Math.min(a[0],d[0]),x1=Math.max(b[0],c[0]);c2.drawImage(A.c,t[0]*TX,t[1]*TX,(t[2]-t[0])*TX,(t[3]-t[1])*TX,x0,a[1],x1-x0,d[1]-a[1]);c2.globalAlpha=1}
   return}
  if(nq>=MAXQ)return;let o=nq*36;const P=[a,b,c,d],U=[t[0],t[1],t[2],t[1],t[2],t[3],t[0],t[3]];
  for(let i=0;i<4;i++){const k=i<2?al:al2;D[o++]=P[i][0];D[o++]=P[i][1];D[o++]=P[i][2]||1;D[o++]=U[i*2];D[o++]=U[i*2+1];D[o++]=col[0]*k;D[o++]=col[1]*k;D[o++]=col[2]*k;D[o++]=luz?0:k}nq++;
 }
 const caja=(s,x,y,w,h,col,al,luz)=>q(s,[x,y,1],[x+w,y,1],[x+w,y+h,1],[x,y+h,1],col,al,luz);
 function num(n,cx,cy,h,al){const t=String(n),w=h*.54;[...t].forEach((c,i)=>caja('d'+c,cx-(t.length*w)/2+i*w-h*.1,cy-h/2,h*.83,h,BL,al))}
 const R={webgl:!!gl,C,HEX,AHEAD,
  tam(w,h,e){W=w;H=h;esc=e;const a=Math.round(w*e),b=Math.round(h*e);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}if(gl)gl.viewport(0,0,a,b);else c2.setTransform(e,0,0,e,0,0)},
  empieza(t,golpe){nq=0;if(c2){c2.drawImage(FO,0,0,W,H)}else{const z=.03*Math.sin(t*.07),b=.8+.3*(golpe||0);let o=0;[[0,0,0,0],[W,0,1,0],[W,H,1,1],[0,H,0,1]].forEach(p=>{D.set([p[0],p[1],1,2.04+z+p[2]*.92,.04+p[3]*.92,b,b,b,1],o);o+=9});nq=1}},
  /* v: {x,y,w,h, s hora de la canción, N notas del juez, beats, nv, luz[3], fx[], movil, simple, mant[3], alfa} */
  vista(v){
   const linea=v.y+v.h*(v.movil?.70:.84),hor=v.y+v.h*(v.movil?.02:.10),cx=v.x+v.w/2,hw=Math.min(v.w*(v.movil?.485:.455),v.h*(v.movil?9:.62)),DZ=5.2,ah=AHEAD[v.nv]||2;
   const k=dt=>Math.max(v.movil?.69:.87,1+dt/ah*DZ),P=(X,w,up)=>[cx+X*hw/w,hor+(linea-hor)/w-(up||0)*hw/w,w],lz=z=>-1+z*2/3,far=1+DZ,near=v.movil?.69:.83;
   const suelo=(s,x0,x1,w0,w1,col,a0,a1,l)=>q(s,P(x0,w1),P(x1,w1),P(x1,w0),P(x0,w0),col,a1,l,a0);
   /* pista */
   suelo('liso',-1,1,near,2.2,[.02,.03,.13],.86,.8);suelo('liso',-1,1,2.2,far,[.03,.05,.2],.8,0);
   for(let z=0;z<3;z++){const L=v.luz?v.luz[z]:0;suelo('liso',lz(z),lz(z+1),near,2.6,C[z],.10+.05*(z!==1),.02,1);if(L>0)suelo('haz',lz(z),lz(z+1),near,far*.8,C[z],.75*L,0,1);
    if(v.movil){suelo('haz',lz(z)+.02,lz(z+1)-.02,near,.97,C[z],.30+.6*L,.42+.5*L,1)}}
   for(let i=0;i<4;i++){const e=i%3===0,x=lz(i),g=e?.075:.035;suelo('filo',x-g,x+g,near,far,i<2?C[0]:C[2],e?1:.5,0,1)}
   if(v.beats){let i=v.bi||0;while(i<v.beats.length&&v.beats[i]<v.s-.2)i++;v.bi=i;for(;i<v.beats.length&&v.beats[i]<v.s+ah;i++){const w=k(v.beats[i]-v.s),b=i%4===0;suelo('liso',-1,1,w,w*(b?1.022:1.012),[.5,.7,1],(b?.5:.22)*(1-(w-1)/DZ),undefined,1)}}
   /* línea de golpeo */
   suelo('liso',-1,1,.985,1.015,BL,.85,.85,1);
   for(let z=0;z<3;z++){const L=v.luz?v.luz[z]:0,a=P(lz(z)+.02,1),b=P(lz(z+1)-.02,1),h=(b[0]-a[0])*.42;caja('aro',a[0],a[1]-h/2,b[0]-a[0],h,C[z],.75+.25*L,0);if(L>0)caja('luz',a[0]-h*.5,a[1]-h*1.3,b[0]-a[0]+h,h*2.6,C[z],L*.8,1)}
   /* notas, de lejos a cerca */
   const N=v.N||[];let i=v.ni||0;while(i<N.length&&N[i].t+(N[i].d||0)<v.s-.7)i++;v.ni=i;let j=i;while(j<N.length&&N[j].t<v.s+ah)j++;
   const gema=(z,t,al)=>{const w=k(t-v.s),m=.035,a=P(lz(z)+m,w),b=P(lz(z+1)-m,w),h=(b[0]-a[0])*(v.w<v.h*.55&&!v.movil?.5:.4),al2=al*Math.min(1,(far-w)*1.6);
     caja('liso',a[0]+h*.3,a[1]+h*.18,b[0]-a[0]-h*.6,h*.42,[.01,.01,.06],al2*.6);if(!v.simple)caja('luz',a[0]-h*.5,a[1]-h*1.1,b[0]-a[0]+h,h*2,C[z],al2*.35,1);caja('g'+z,a[0],a[1]-h*.72,b[0]-a[0],h,BL,al2)};
   for(let n=j-1;n>=i;n--){const o=N[n],mal=o.r===0,viejo=v.s-o.t;
    if(o.k===3){const w0=k(Math.max(0,o.t-v.s)),w1=k(Math.min(ah,o.t+o.d-v.s));if(w1>w0&&!(o.r===3)){suelo('raf',-.98,.98,w0,w1,RA,mal?.25:.9,mal?.1:.5);const a=P(0,(w0+Math.min(w1,w0*1.9))/2);if(!mal){const q2=o.c-o.n,hh=hw*.3/a[2];if(o.t-v.s<.5&&q2>0)num(q2,a[0],a[1],hh*1.35,1);else caja('rap',a[0]-hh*2.1,a[1]-hh/2,hh*4.3,hh,BL,1)}}continue}
    if(o.k===2){const act=o.q!==null&&o.r===null,w0=k(Math.max(act?0:-1,o.t-v.s)),w1=k(Math.min(ah,o.t+o.d-v.s));if(w1>w0&&!(o.r>0)){const a=lz(o.z)+.1,b=lz(o.z+1)-.1;suelo('haz',a,b,w0,w1,C[o.z],mal?.2:act?1:.75,mal?.1:act?.9:.5);if(act)suelo('haz',a,b,w0,w1,BL,.35+.2*Math.sin(v.s*40),.2,1)}
      if(o.r===null&&!mal&&(act||viejo<.3)){gema(o.z,act?v.s:o.t,1);if(!v.simple&&!act){const a=P((lz(o.z)+lz(o.z+1))/2,k(o.t+o.d*.45-v.s)),hh=hw*.16/a[2];caja('man',a[0]-hh*2,a[1]-hh/2,hh*4.3,hh,BL,.9)}}continue}
    if(o.r!==null&&o.r>0||viejo>.3)continue;const al=(mal?.45:1)*(viejo>.04?Math.max(0,1-(viejo-.04)/.26):1);
    if(o.k===1){const w=k(o.t-v.s);suelo('liso',lz(0)+.3,lz(3)-.3,w*.985,w*1.03,BL,.95*al,.95*al);if(o.h[0]===undefined)gema(0,o.t,al);if(o.h[2]===undefined)gema(2,o.t,al)}
    else gema(o.z,o.t,al)}
   /* efectos: {z,r,t} */
   if(v.fx)for(let n=v.fx.length-1;n>=0;n--){const f=v.fx[n],e=(v.ahora-f.t)/1000;if(e>.75){v.fx.splice(n,1);continue}
    if(f.z>=0&&f.r>0&&e<.4){const a=P((lz(f.z)+lz(f.z+1))/2,1),p=e/.4,s=hw*(.3+.5*p);caja('aro',a[0]-s,a[1]-s*.5,s*2,s,C[f.z],1-p,1);caja('luz',a[0]-s*1.2,a[1]-s*1.5,s*2.4,s*2.4,C[f.z],(1-p)*.9,1);if(!v.simple)for(let m=0;m<7;m++){const an=m*.9+f.t%7,d=hw*.55*p*(1+m%3*.3);caja('luz',a[0]+Math.cos(an)*d-5,a[1]-Math.abs(Math.sin(an))*d*1.3-5,10,10,BL,1-p,1)}}}
   if(v.fx&&v.fx.length){const f=v.fx[v.fx.length-1],e=(v.ahora-f.t)/1000,p=Math.min(1,e*9),a=e>.5?1-(e-.5)*4:1,hh=hw*(v.movil?.27:.34)*(.7+.3*p);if(a>0)caja('j'+Math.max(0,f.r),cx-hh*2.15,v.y+v.h*(v.movil?.30:.40)-hh/2,hh*4.3,hh,BL,a)}
   if(v.combo>4)num(v.combo,cx,v.y+v.h*(v.movil?.19:.29),hw*.34*(1+.15*(v.pulso||0)),.95);
  },
  acaba(){if(!gl)return;gl.uniform2f(uS,W,H);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.subarray(0,nq*36));gl.drawElements(gl.TRIANGLES,nq*6,gl.UNSIGNED_SHORT,0)},
  get piezas(){return nq}
 };
 return R;
}
g.Pista=Pista;
})(window);
