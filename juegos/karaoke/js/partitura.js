/* La partitura: pentagrama con clave de sol por donde pasan las notas, y la voz de cada persona dibujada encima en directo */
(function(g){
const ST=[0,.5,1,1.5,2,3,3.5,4,4.5,5,5.5,6],AL=m=>{const k=Math.floor(m),p=((k%12)+12)%12,o=Math.floor(k/12),y=7*o+ST[p],y2=p===11?7*(o+1):7*o+ST[p+1];return y+(y2-y)*(m-k)};
const NEG=p=>p===1||p===3||p===6||p===8||p===10,BAJO=37;          /* la línea de abajo es un mi: escalón 37 */
g.Partitura=function(cv){
 const x=cv.getContext('2d');let W=0,H=0,e=1,G=10,yb=0,fondo=null;
 const Y=m=>yb-(AL(m)-BAJO)*G/2;
 function clave(c,px,py,s){/* clave de sol, de trazo */c.save();c.translate(px,py);c.scale(s,s);c.lineCap='round';c.lineJoin='round';c.strokeStyle='#e9ecff';
  c.lineWidth=.3;c.beginPath();c.moveTo(.05,.35);c.bezierCurveTo(-.75,.25,-.7,-.95,.1,-.95);c.bezierCurveTo(1.15,-.95,1.25,1,0,1);c.bezierCurveTo(-1.6,1,-1.75,-.95,-.45,-2.05);c.bezierCurveTo(.55,-2.9,.75,-3.5,.62,-4.25);c.stroke();
  c.lineWidth=.24;c.beginPath();c.moveTo(.62,-4.25);c.bezierCurveTo(.45,-5.15,-.25,-4.6,-.22,-3.5);c.bezierCurveTo(-.2,-2.4,.25,-.2,.42,1.6);c.bezierCurveTo(.55,2.75,-.55,2.95,-.75,2.2);c.stroke();c.fillStyle='#e9ecff';c.beginPath();c.arc(-.62,2.1,.3,0,7);c.fill();c.restore()}
 function base(){fondo=document.createElement('canvas');fondo.width=cv.width;fondo.height=cv.height;const c=fondo.getContext('2d');c.scale(e,e);
  c.fillStyle='rgba(8,8,40,.66)';c.fillRect(0,0,W,H);c.strokeStyle='rgba(220,228,255,.5)';c.lineWidth=Math.max(1,G*.09);for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,yb-i*G);c.lineTo(W,yb-i*G);c.stroke()}
  clave(c,G*2.1,yb-G,G);c.fillStyle='rgba(255,255,255,.1)';c.fillRect(P.xp-G*.6,0,G*1.2,H);c.fillStyle='#00f0ff';c.fillRect(P.xp-G*.1,0,G*.2,H)}
 function caja(x0,y0,w,h,r){r=Math.min(r,w/2,h/2);x.beginPath();x.moveTo(x0+r,y0);x.arcTo(x0+w,y0,x0+w,y0+h,r);x.arcTo(x0+w,y0+h,x0,y0+h,r);x.arcTo(x0,y0+h,x0,y0,r);x.arcTo(x0,y0,x0+w,y0,r);x.fill()}
 const P={xp:0,pps:100,ve:4.2,
  tam(w,h,esc){W=w;H=h;e=esc;cv.width=Math.round(w*esc);cv.height=Math.round(h*esc);cv.style.width=w+'px';cv.style.height=h+'px';G=h/11;yb=h/2+2*G;P.xp=w*.24;P.pps=(w-P.xp)/P.ve;base()},
  /* sube o baja octavas enteras para que la canción quede centrada en el pentagrama */
  coloca(N){const a=N.map(n=>n[2]).sort((a,b)=>a-b);if(!a.length)return 0;let d=0;const lo=a[Math.floor(a.length*.04)],hi=a[Math.floor(a.length*.96)],m=(lo+hi)/2;while(m+d<65)d+=12;while(m+d>77)d-=12;return d},
  /* o: {s segundo, N notas, oc octava, af, js:[{col, pts:[[s,m]], seg(i): trozos acertados, img}], mia(frase): colores de quien canta} */
  pinta(o){
   x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);if(!fondo)return;x.drawImage(fondo,0,0);x.setTransform(e,0,0,e,0,0);
   const s=o.s,ini=s-P.xp/P.pps-.2,fin=s+P.ve+.2,N=o.N,al=G*.94,n=o.js.length;if(o.i0===undefined||o.us>s)o.i0=0;o.us=s;while(o.i0<N.length&&N[o.i0][0]+N[o.i0][1]<ini)o.i0++;
   for(let i=o.i0;i<N.length;i++){const q=N[i];if(q[0]>fin)break;const px=P.xp+(q[0]-s)*P.pps,w=Math.max(G*.9,q[1]*P.pps-2),y=Y(q[2]+o.oc),C=o.mia(q[3]),toca=C.length>0;
    /* líneas de más, por arriba o por abajo */const a=AL(q[2]+o.oc);x.fillStyle='rgba(220,228,255,.55)';for(let k=BAJO-2;k>=Math.ceil(a-.6);k-=2)x.fillRect(px-G*.5,yb-(k-BAJO)*G/2-G*.045,G*2.2,G*.09);for(let k=BAJO+10;k<=Math.floor(a+.6);k+=2)x.fillRect(px-G*.5,yb-(k-BAJO)*G/2-G*.045,G*2.2,G*.09);
    x.globalAlpha=q[0]+q[1]<s-.1?.45:1;
    if(q[4]){/* hablado: sin nota */x.fillStyle=toca?'rgba(255,214,120,.5)':'rgba(255,255,255,.16)';caja(px,y-al*.28,w,al*.56,al*.28)}
    else{x.fillStyle=toca?C.length===1&&n>1?C[0]+'88':'rgba(190,200,255,.55)':'rgba(255,255,255,.17)';caja(px,y-al*.4,w,al*.8,al*.4);
     x.fillStyle=toca?'#fff':'rgba(255,255,255,.35)';/* la figura sale de lo que dura respecto al compás: corchea, negra o blanca */const u=q[1]/(o.pu||.5);x.beginPath();x.ellipse(px+G*.55,y,G*.62,G*.44,-.35,0,7);if(u>1.6){x.strokeStyle=x.fillStyle;x.lineWidth=G*.24;x.stroke()}else x.fill();x.fillRect(px+G*1.06,y-G*2.5,G*.13,G*2.4);if(u<.62){x.strokeStyle=x.fillStyle;x.lineWidth=G*.2;x.beginPath();x.moveTo(px+G*1.1,y-G*2.45);x.quadraticCurveTo(px+G*1.25,y-G*1.7,px+G*1.95,y-G*1.25);x.stroke()}
     if(NEG((((q[2]+o.oc)%12)+12)%12)){x.font='700 '+G*1.25+'px Baloo,sans-serif';x.fillText('♯',px-G*.72,y+G*.45)}}
    /* lo que se ha clavado se rellena con el color de cada uno */
    let k=0;for(const j of o.js){const L=j.seg(i);if(L&&L.length){x.fillStyle=j.col;const h=al*.8/Math.max(1,Math.min(4,n)),yy=y-al*.4+(k%4)*h;for(const z of L){const a=P.xp+(z[0]-s)*P.pps;caja(a,yy,Math.max(3,(z[1]-z[0])*P.pps),h,h/2)}}k++}
    x.globalAlpha=1}
   /* cada palabra, debajo de la nota en la que se canta. En dos alturas, para que no se pisen */
   if(o.L){const L=o.L,f0=G*1.2,fin2=[-1e9,-1e9];x.textBaseline='alphabetic';for(let i=0;i<L.length;i++){const l=L[i];if(l[1]<ini)continue;if(l[0]>fin)break;const toca=!o.mia||o.mia(i).length>0;for(const w of l[2]){const px=P.xp+(w[0]-s)*P.pps;if(px>W)break;
     x.font='800 '+f0+'px Baloo,sans-serif';const an=w.an||(w.an=x.measureText(w[2]).width/f0),b=w.fi===undefined?(w.fi=px>=fin2[0]?0:px>=fin2[1]?1:fin2[0]<=fin2[1]?0:1):w.fi;fin2[b]=px+an*f0+G*.35;if(fin2[b]<0)continue;
     x.fillStyle=s>=w[0]&&s<w[1]+.05?'#00f0ff':w[1]<s?'rgba(255,255,255,.4)':toca?'#fff':'rgba(255,255,255,.4)';x.fillText(w[2],px,H-G*(b?.35:1.5))}}}
   /* la voz en directo */
   x.lineCap='round';x.lineJoin='round';let nj=0;for(const j of o.js){const k=nj++,p=j.pts;let on=false,ly=0,lx=0,lt=-9;x.strokeStyle=j.col;x.lineWidth=G*(n>4?.26:.36);x.shadowBlur=0;x.beginPath();
    for(let i=Math.max(0,p.length-90);i<p.length;i++){const q=p[i];if(q[0]<ini||!q[1]){on=false;continue}const a=P.xp+(q[0]-s)*P.pps,y=Math.max(G*.4,Math.min(H-G*.4,Y(q[1]+o.oc)));if(!on||q[0]-lt>.12||Math.abs(y-ly)>G*3)x.moveTo(a,y);else x.quadraticCurveTo(lx,ly,(lx+a)/2,(ly+y)/2);on=true;lx=a;ly=y;lt=q[0]}x.stroke();
    if(lt>s-.45){x.fillStyle='#fff';x.beginPath();x.arc(lx,ly,G*.5,0,7);x.fill();x.fillStyle=j.col;x.beginPath();x.arc(lx,ly,G*.38,0,7);x.fill();if(n>1&&n<4){/* con más gente manda el color: los nombres se pisarían */x.font='800 '+G*1.05+'px Baloo,sans-serif';x.fillStyle='#fff';x.fillText(j.n.slice(0,8),lx+G*.8,ly+G*[-.6,1.3,2.4][k])}}}
  }};
 return P};
g.Partitura.AL=AL;
})(window);
